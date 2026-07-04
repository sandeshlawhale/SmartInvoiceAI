import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";
import Seller from "@/models/Seller";

import { formatPhoneNumber } from "@/lib/utils";

interface InvoiceRequestBody {
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  customerState?: string;
  customerPincode?: string;
  status?: string;
  notes?: string;
  items: { name: string; quantity: number; price: number; gst: number; total: number; hsnCode?: string; description?: string }[];
  subtotal: number;
  totalGst: number;
  grandTotal: number;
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
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: InvoiceRequestBody = await request.json();
    const {
      invoiceNumber,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      customerCity,
      customerState,
      customerPincode,
      status = "draft",
      notes,
      items,
      subtotal,
      totalGst,
      grandTotal,
      discountName,
      discountDescription,
      discountType,
      discountValue,
    } = body;

    const seller = await Seller.findOne({
      userId: session.user.id,
      isDefault: true,
    }).sort({ createdAt: -1 });

    const fallbackSeller = await Seller.findOne({
      userId: session.user.id,
    }).sort({ createdAt: -1 });

    const selectedSeller = seller || fallbackSeller;

    const invoice = await Invoice.create({
      invoiceNumber,
      userId: session.user.id,
      customerId,
      customerName,
      customerEmail,
      customerPhone: formatPhoneNumber(customerPhone),
      customerAddress,
      customerCity,
      customerState,
      customerPincode,
      status,
      notes,
      items,
      subtotal,
      totalGst,
      grandTotal,
      discountName,
      discountDescription,
      discountType,
      discountValue,
      sellerDetails: selectedSeller
        ? {
          businessName: selectedSeller.businessName,
          address: selectedSeller.address,
          city: selectedSeller.city,
          state: selectedSeller.state,
          pincode: selectedSeller.pincode,
          gstin: selectedSeller.gstin,
          phone: formatPhoneNumber(selectedSeller.phone),
          email: selectedSeller.email,
        }
        : undefined,
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error: unknown) {
    console.error("Create invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

