import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { nextInvoiceNumber } from "@/lib/invoice-number";
import Seller from "@/models/Seller";
import { isValidObjectId } from "mongoose";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const sellerId = searchParams.get("sellerId");
    const seller =
      sellerId && isValidObjectId(sellerId)
        ? await Seller.findOne({ _id: sellerId, userId: session.user.id }).select("invoicePrefix").lean<{
            _id: unknown;
            invoicePrefix?: string;
          }>()
        : null;
    const invoiceNumber = await nextInvoiceNumber(session.user.id, seller, searchParams.get("date") || undefined);

    return NextResponse.json({ invoiceNumber }, { status: 200 });
  } catch (error: unknown) {
    console.error("Next invoice number error:", error);
    return NextResponse.json({ error: "Could not get the next invoice number" }, { status: 500 });
  }
}
