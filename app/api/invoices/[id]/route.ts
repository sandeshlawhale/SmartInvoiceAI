import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import Seller from "@/models/Seller";
import { formatCurrency, formatPhoneNumber } from "@/lib/utils";
import { calculateInvoiceTotals } from "@/lib/invoice-totals";
import { prepareItems, toSellerDetails } from "@/lib/invoice-input";
import { isRate, toCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/exchange-rate";
import { resolveGst } from "@/lib/gst";
import { paymentPlanError, preparePaymentPlan, statusFromPayments, sumPayments } from "@/lib/payments";
import { invoiceNumberError, isDuplicateKeyError } from "@/lib/invoice-number";
import { keepCurrentDesign } from "@/lib/design-store";
import { addMissingProducts } from "@/lib/sync-products";

// Fields copied as they are, and only when the request contains them
const PLAIN_FIELDS = [
  "invoiceNumber",
  "customerName",
  "customerEmail",
  "customerAddress",
  "customerCity",
  "customerState",
  "customerPincode",
  "customerGstin",
  "customerShippingAddress",
  "status",
  "notes",
  "customField",
  "discountName",
  "discountDescription",
  "discountType",
  "discountValue",
];

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const invoice = await Invoice.findOne({
      _id: params.id,
      userId: session.user.id,
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(invoice, { status: 200 });
  } catch (error: unknown) {
    console.error("Get invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    await connectDB();

    const userId = session.user.id;
    const invoice = await Invoice.findOne({ _id: params.id, userId });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const oldCurrency = toCurrency(invoice.currency);
    const currency = body.currency === undefined ? oldCurrency : toCurrency(body.currency);
    if (currency !== oldCurrency) {
      if (invoice.payments.length > 0) {
        return NextResponse.json(
          { error: "Payments are recorded in the current currency. Remove them to change it." },
          { status: 400 }
        );
      }
      // Without converted prices only the symbol would change
      if (!body.items) {
        return NextResponse.json({ error: "Send the converted items as well" }, { status: 400 });
      }
      const exchangeRate = isRate(body.exchangeRate)
        ? body.exchangeRate
        : (await getExchangeRate())?.usdToInr;
      invoice.set({ currency, exchangeRate });
    }

    const numberChanged =
      body.invoiceNumber !== undefined && body.invoiceNumber !== invoice.invoiceNumber;

    // Drafts follow the seller's design until they are sent. After that, the
    // design only changes with the seller or when the user asks for it.
    const takesCurrentDesign =
      body.useLatestDesign === true ||
      (invoice.status === "draft" && body.items) ||
      (body.sellerId && String(body.sellerId) !== String(invoice.sellerId));

    for (const field of PLAIN_FIELDS) {
      if (body[field] !== undefined) invoice.set(field, body[field]);
    }
    if (body.customerId) invoice.set("customerId", body.customerId);
    if (body.customerPhone !== undefined) {
      invoice.customerPhone = formatPhoneNumber(body.customerPhone);
    }
    if (body.invoiceDate) invoice.invoiceDate = new Date(body.invoiceDate);
    // An empty due date means the user cleared it
    if (body.dueDate !== undefined) {
      invoice.dueDate = body.dueDate ? new Date(body.dueDate) : undefined;
    }

    if (body.paymentPlan !== undefined) {
      const paymentPlan = preparePaymentPlan(body.paymentPlan);
      const planError = paymentPlanError(paymentPlan);
      if (planError) {
        return NextResponse.json({ error: planError }, { status: 400 });
      }
      invoice.set("paymentPlan", paymentPlan);
    }

    if (body.sellerId) {
      const seller = await Seller.findOne({ _id: body.sellerId, userId });
      if (!seller) {
        return NextResponse.json({ error: "Seller not found" }, { status: 400 });
      }
      invoice.set({ sellerId: seller._id, sellerDetails: toSellerDetails(seller) });
    }

    const isRegistered = Boolean(invoice.sellerDetails?.gstin);
    const numberError =
      numberChanged && isRegistered ? invoiceNumberError(invoice.invoiceNumber) : null;
    if (numberError) {
      return NextResponse.json({ error: numberError }, { status: 400 });
    }

    const tax = resolveGst(
      invoice.sellerDetails,
      { gstin: invoice.customerGstin, state: invoice.customerState },
      {
        placeOfSupply: body.placeOfSupply ?? invoice.placeOfSupply,
        reverseCharge: body.reverseCharge ?? invoice.reverseCharge,
      }
    );
    const items = body.items ? prepareItems(body.items, tax, invoice.invoiceDate) : null;
    if (items) {
      if (!tax.taxType) {
        return NextResponse.json(
          { error: "Add a valid GSTIN or state to the seller, so GST can be worked out" },
          { status: 400 }
        );
      }
      invoice.set({
        taxType: tax.taxType,
        placeOfSupply: tax.placeOfSupply,
        reverseCharge: tax.reverseCharge,
      });
      invoice.set("items", items);
      const { subtotal, totalGst, grandTotal } = calculateInvoiceTotals(
        items,
        invoice.discountType,
        invoice.discountValue,
        tax
      );
      const received = sumPayments(invoice.payments);
      if (received > grandTotal) {
        return NextResponse.json(
          { error: `The new total is less than the ${formatCurrency(received, currency)} already received` },
          { status: 400 }
        );
      }
      // With a new total, "paid" has to be worked out again from the payments
      if (received > 0 && grandTotal !== invoice.grandTotal && invoice.status === "paid") {
        invoice.status = "sent";
      }
      invoice.set({ subtotal, totalGst, grandTotal });
    }
    invoice.status = statusFromPayments(invoice.status, invoice.grandTotal, invoice.payments);

    if (takesCurrentDesign) {
      invoice.set("designId", await keepCurrentDesign(session.user, invoice.sellerId));
    }

    await invoice.save();

    const newProducts = items ? await addMissingProducts(userId, items, currency) : [];

    return NextResponse.json({ ...invoice.toObject(), newProducts }, { status: 200 });
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json({ error: "This invoice number is already used" }, { status: 409 });
    }
    console.error("Update invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const invoice = await Invoice.findOneAndDelete({
      _id: params.id,
      userId: session.user.id,
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Invoice deleted successfully" },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Delete invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

