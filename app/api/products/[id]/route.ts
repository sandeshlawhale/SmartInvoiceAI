import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { toCurrency } from "@/lib/currency";
import { cleanDuration, productIncludes } from "@/lib/service-period";
import { isProductNameTaken } from "@/lib/sync-products";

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

    const product = await Product.findOne({
      _id: params.id,
      userId: session.user.id,
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product, { status: 200 });
  } catch (error: unknown) {
    console.error("Get product error:", error);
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
    const { name, price, currency, gst, hsnCode, category, includes, type, description, unit, duration } = body;

    // Only update the fields that were sent
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (price !== undefined) updates.price = Number(price);
    if (currency !== undefined) updates.currency = toCurrency(currency);
    if (gst !== undefined) updates.gst = Number(gst);
    if (hsnCode !== undefined) updates.hsnCode = hsnCode;
    if (category !== undefined) updates.category = category;
    if (type !== undefined) updates.type = type;
    if (description !== undefined) updates.description = description;
    if (unit !== undefined) updates.unit = unit;
    if (duration !== undefined) updates.duration = cleanDuration(duration) || null;
    if (includes !== undefined) updates.includes = productIncludes(includes);

    await connectDB();

    if (name !== undefined && (await isProductNameTaken(session.user.id, name, params.id))) {
      return NextResponse.json(
        { error: `You already have a product called "${name.trim()}"` },
        { status: 409 }
      );
    }

    const product = await Product.findOneAndUpdate(
      { _id: params.id, userId: session.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product, { status: 200 });
  } catch (error: unknown) {
    console.error("Update product error:", error);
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

    const product = await Product.findOneAndDelete({
      _id: params.id,
      userId: session.user.id,
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Product deleted successfully" },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Delete product error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

