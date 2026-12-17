import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Customer from "@/models/Customer";
import { findList } from "@/lib/list-query";

export const dynamic = "force-dynamic";

import { formatPhoneNumber } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const customers = await findList(Customer, session.user.id, new URL(request.url).searchParams, {
      search: ["name", "email", "phone"],
      filters: ["state", "city"],
    });

    return NextResponse.json(customers, { status: 200 });
  } catch (error: unknown) {
    console.error("Get customers error:", error);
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

    const body = await request.json();
    const { name, email, phone, address, city, state, pincode, gstin, shippingAddress } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const customer = await Customer.create({
      userId: session.user.id,
      name,
      email,
      phone: formatPhoneNumber(phone),
      address,
      city,
      state,
      pincode,
      gstin,
      shippingAddress,
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error: unknown) {
    console.error("Create customer error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

