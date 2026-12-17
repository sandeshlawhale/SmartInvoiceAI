import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import Seller from "@/models/Seller";

import { formatPhoneNumber } from "@/lib/utils";
import { calculateInvoiceTotals } from "@/lib/invoice-totals";
import { InvoiceItemInput, prepareItems, toSellerDetails } from "@/lib/invoice-input";
import { isRate, toCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/exchange-rate";
import { resolveGst } from "@/lib/gst";
import { paymentPlanError, preparePaymentPlan, statusFromPayments } from "@/lib/payments";
import type { Invoice as InvoiceData, PaymentPart } from "@/types";
import { invoiceNumberError, isDuplicateKeyError, nextInvoiceNumber } from "@/lib/invoice-number";
import { keepCurrentDesign } from "@/lib/design-store";
import { addMissingProducts } from "@/lib/sync-products";
import { reserveUsage } from "@/lib/usage";

interface InvoiceRequestBody {
  /** Leave empty to get the next number in the series */
  invoiceNumber?: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  customerState?: string;
  customerPincode?: string;
  customerGstin?: string;
  customerShippingAddress?: string;
  sellerId?: string;
  placeOfSupply?: string;
  reverseCharge?: boolean;
  invoiceDate?: string;
  dueDate?: string;
  status?: InvoiceData["status"];
  currency?: string;
  exchangeRate?: number;
  paymentPlan?: PaymentPart[];
  notes?: string;
  customField?: string;
  items: InvoiceItemInput[];
  discountName?: string;
  discountDescription?: string;
  discountType?: "flat" | "percentage";
  discountValue?: number;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = searchParams.get("limit");

    const query: { userId: string; status?: string } = { userId: session.user.id };
    if (status) {
      query.status = status;
    }

    let invoicesQuery = Invoice.find(query).sort({ invoiceDate: -1 });

    if (limit) {
      invoicesQuery = invoicesQuery.limit(Number(limit));
    }

    const invoices = await invoicesQuery;

    return NextResponse.json(invoices, { status: 200 });
  } catch (error: unknown) {
    console.error("Get invoices error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  // Gives back the reserved use if the invoice is not saved
  let release: (() => Promise<void>) | null = null;
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: InvoiceRequestBody = await request.json();
    await connectDB();

    // Use the chosen seller; without one, fall back to the default seller
    const userId = session.user.id;
    const seller = body.sellerId
      ? await Seller.findOne({ _id: body.sellerId, userId })
      : await Seller.findOne({ userId }).sort({ isDefault: -1, createdAt: -1 });

    if (body.sellerId && !seller) {
      return NextResponse.json({ error: "Seller not found" }, { status: 400 });
    }

    const tax = resolveGst(
      seller,
      { gstin: body.customerGstin, state: body.customerState },
      { placeOfSupply: body.placeOfSupply, reverseCharge: body.reverseCharge }
    );
    if (!tax.taxType) {
      return NextResponse.json(
        { error: "Add a valid GSTIN or state to the seller, so GST can be worked out" },
        { status: 400 }
      );
    }

    const givenNumber = body.invoiceNumber?.trim();
    const numberError =
      givenNumber && tax.taxType !== "none" ? invoiceNumberError(givenNumber) : null;
    if (numberError) {
      return NextResponse.json({ error: numberError }, { status: 400 });
    }

    const paymentPlan = preparePaymentPlan(body.paymentPlan);
    const planError = paymentPlanError(paymentPlan);
    if (planError) {
      return NextResponse.json({ error: planError }, { status: 400 });
    }

    const items = prepareItems(body.items, tax, body.invoiceDate || undefined);
    const { subtotal, totalGst, grandTotal } = calculateInvoiceTotals(
      items,
      body.discountType,
      body.discountValue,
      tax
    );

    const currency = toCurrency(body.currency);
    // Kept with the invoice, so the dashboard can add up both currencies
    let exchangeRate = isRate(body.exchangeRate) ? body.exchangeRate : undefined;
    if (!exchangeRate && currency !== "INR") exchangeRate = (await getExchangeRate())?.usdToInr;

    const invoiceData = {
      userId,
      customerId: body.customerId || undefined,
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: formatPhoneNumber(body.customerPhone),
      customerAddress: body.customerAddress,
      customerCity: body.customerCity,
      customerState: body.customerState,
      customerPincode: body.customerPincode,
      customerGstin: body.customerGstin,
      customerShippingAddress: body.customerShippingAddress,
      invoiceDate: body.invoiceDate || undefined,
      dueDate: body.dueDate || undefined,
      status: statusFromPayments(body.status || "draft", grandTotal),
      currency,
      exchangeRate,
      paymentPlan,
      notes: body.notes,
      customField: body.customField,
      taxType: tax.taxType,
      placeOfSupply: tax.placeOfSupply,
      reverseCharge: tax.reverseCharge,
      items,
      subtotal,
      totalGst,
      grandTotal,
      discountName: body.discountName,
      discountDescription: body.discountDescription,
      discountType: body.discountType,
      discountValue: body.discountValue,
      sellerId: seller?._id,
      sellerDetails: seller ? toSellerDetails(seller) : undefined,
      designId: await keepCurrentDesign(session.user, seller?._id),
    };

    const reservation = await reserveUsage(userId, "invoicesCreated");
    if (!reservation.ok) return reservation.response;
    release = reservation.release;

    let invoice;
    let skip = 0;
    let refusedNumber = "";
    for (let attempt = 0; !invoice; attempt++) {
      let invoiceNumber =
        givenNumber || (await nextInvoiceNumber(userId, seller?._id, body.invoiceDate, skip));
      // Skip ahead only if the same number comes up again, so the series has no gaps
      if (!givenNumber && invoiceNumber === refusedNumber) {
        skip++;
        invoiceNumber = await nextInvoiceNumber(userId, seller?._id, body.invoiceDate, skip);
      }
      try {
        invoice = await Invoice.create({ ...invoiceData, invoiceNumber });
      } catch (error) {
        if (!isDuplicateKeyError(error)) throw error;
        refusedNumber = invoiceNumber;
        // An automatic number can be taken by a save at the same moment: try the next one
        if (givenNumber || attempt >= 20) {
          await release?.();
          return NextResponse.json(
            { error: `Invoice number ${invoiceNumber} is already used` },
            { status: 409 }
          );
        }
      }
    }

    release = null;
    const newProducts = await addMissingProducts(userId, items, currency);

    return NextResponse.json({ ...invoice.toObject(), newProducts }, { status: 201 });
  } catch (error: unknown) {
    await release?.();
    console.error("Create invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

