import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getSellerDesign, keepDesignOfOlderInvoices } from "@/lib/design-store";
import { readDesign } from "@/lib/invoice-design";
import InvoiceCustomization from "@/models/InvoiceCustomization";
import Seller from "@/models/Seller";
import SellerDesign from "@/models/SellerDesign";

export const dynamic = "force-dynamic";

function failure(action: string, error: unknown) {
  console.error(`${action} invoice customization error:`, error);
  const message = error instanceof Error ? error.message : "Internal server error";
  return NextResponse.json({ error: message }, { status: 500 });
}

// With ?sellerId= these work on the design of that seller, without it on the shared one

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const sellerId = request.nextUrl.searchParams.get("sellerId");
    return NextResponse.json(await getSellerDesign(session.user, sellerId));
  } catch (error) {
    return failure("Get", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { design: changes, invalid } = readDesign(await request.json());
    if (invalid.length > 0) {
      return NextResponse.json({ error: `Not valid: ${invalid.join(", ")}` }, { status: 400 });
    }

    await connectDB();
    const userId = session.user.id;
    const sellerId = request.nextUrl.searchParams.get("sellerId");

    if (sellerId) {
      if (!isValidObjectId(sellerId) || !(await Seller.exists({ _id: sellerId, userId }))) {
        return NextResponse.json({ error: "Seller not found" }, { status: 404 });
      }
      // The first time, the seller starts with a copy of the shared design
      const design = { ...(await getSellerDesign(session.user, sellerId)), ...changes };
      await SellerDesign.updateOne({ userId, sellerId }, { $set: { design } }, { upsert: true });
      return NextResponse.json(design);
    }

    await keepDesignOfOlderInvoices(session.user);
    await InvoiceCustomization.updateOne(
      { userId },
      { $set: { ...changes, ...("businessName" in changes && { businessNameChosen: true }) } },
      { upsert: true, runValidators: true }
    );
    return NextResponse.json(await getSellerDesign(session.user));
  } catch (error) {
    return failure("Update", error);
  }
}

/** Removes a seller's own design, so it uses the shared one again. */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sellerId = request.nextUrl.searchParams.get("sellerId");
    if (!sellerId || !isValidObjectId(sellerId)) {
      return NextResponse.json({ error: "Seller not found" }, { status: 404 });
    }

    await connectDB();
    await SellerDesign.deleteOne({ userId: session.user.id, sellerId });
    return NextResponse.json({ message: "The seller uses the shared design again" });
  } catch (error) {
    return failure("Delete", error);
  }
}
