import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getInvoiceDesign } from "@/lib/design-store";
import Invoice from "@/models/Invoice";

/** The design this invoice was saved with. */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const invoice = await Invoice.findOne({ _id: params.id, userId: session.user.id })
      .select("designId")
      .lean();
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json(await getInvoiceDesign(session.user, invoice));
  } catch (error) {
    console.error("Get invoice design error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
