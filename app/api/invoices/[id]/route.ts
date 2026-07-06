import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Invoice from "@/models/Invoice";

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

import { formatPhoneNumber } from "@/lib/utils";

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
      customerGstin,
      items,
      invoiceDate,
      dueDate,
      status,
      notes,
      discountName,
      discountDescription,
      discountType,
      discountValue,
    } = body;

    await connectDB();

    // Calculate totals if items are provided
    let subtotal = 0;
    let totalGst = 0;

    if (items && items.length > 0) {
      items.forEach((item: { name: string; quantity: number; price: number; gst: number; total: number; hsnCode?: string; description?: string }) => {
        const itemTotal = item.price * item.quantity;
        const itemGst = (itemTotal * item.gst) / 100;
        subtotal += itemTotal;
        totalGst += itemGst;
      });
    }

    let discountAmount = 0;
    if (discountType === "flat") {
      discountAmount = discountValue || 0;
    } else if (discountType === "percentage") {
      discountAmount = (subtotal * (discountValue || 0)) / 100;
    }

    const grandTotal = Math.max(0, subtotal + totalGst - discountAmount);

    const updateData: {
      invoiceNumber: string;
      customerId?: string;
      customerName: string;
      customerEmail?: string;
      customerPhone?: string;
      customerAddress?: string;
      customerCity?: string;
      customerState?: string;
      customerPincode?: string;
      customerGstin?: string;
      invoiceDate?: Date;
      dueDate?: Date;
      status?: string;
      notes?: string;
      discountName?: string;
      discountDescription?: string;
      discountType?: string;
      discountValue?: number;
      items?: { name: string; quantity: number; price: number; gst: number; total: number; hsnCode?: string; description?: string }[];
      subtotal?: number;
      totalGst?: number;
      grandTotal?: number;
    } = {
      invoiceNumber,
      customerId,
      customerName,
      customerEmail,
      customerPhone: formatPhoneNumber(customerPhone),
      customerAddress,
      customerCity,
      customerState,
      customerPincode,
      customerGstin,
      invoiceDate: invoiceDate ? new Date(invoiceDate) : undefined,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      status,
      notes,
      discountName,
      discountDescription,
      discountType,
      discountValue,
    };

    if (items) {
      updateData.items = items.map((item: { name: string; quantity: number; price: number; gst: number; total: number; hsnCode?: string; description?: string }) => ({
        ...item,
        total: item.price * item.quantity + (item.price * item.quantity * item.gst) / 100,
      }));
      updateData.subtotal = subtotal;
      updateData.totalGst = totalGst;
      updateData.grandTotal = grandTotal;
    }

    const invoice = await Invoice.findOneAndUpdate(
      { _id: params.id, userId: session.user.id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    return NextResponse.json(invoice, { status: 200 });
  } catch (error: unknown) {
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

