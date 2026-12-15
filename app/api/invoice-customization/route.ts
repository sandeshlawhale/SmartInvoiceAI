import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import InvoiceCustomization from "@/models/InvoiceCustomization";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    let customization = await InvoiceCustomization.findOne({ userId: session.user.id });

    if (!customization) {
      // Return default branding config
      customization = new InvoiceCustomization({ userId: session.user.id });
    }

    // Drop a name that was filled in automatically, so the seller's name is used
    if (
      !customization.businessNameChosen &&
      [session.user.name, "Smart Invoice AI"].includes(customization.businessName)
    ) {
      customization.businessName = "";
    }

    return NextResponse.json(customization, { status: 200 });
  } catch (error: unknown) {
    console.error("Get invoice customization error:", error);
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
    
    await connectDB();

    const customization = await InvoiceCustomization.findOneAndUpdate(
      { userId: session.user.id },
      {
        ...body,
        businessNameChosen: true,
        userId: session.user.id, // Ensure we don't overwrite user ID
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json(customization, { status: 200 });
  } catch (error: unknown) {
    console.error("Update invoice customization error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
