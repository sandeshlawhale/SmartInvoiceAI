import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import SellerDesign from "@/models/SellerDesign";

export const dynamic = "force-dynamic";

/** Ids of the sellers that have a design of their own. */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    return NextResponse.json(await SellerDesign.distinct("sellerId", { userId: session.user.id }));
  } catch (error) {
    console.error("Get seller designs error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
