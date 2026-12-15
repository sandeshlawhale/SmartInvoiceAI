import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import EmailSettings from "@/models/EmailSettings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    let settings = await EmailSettings.findOne({ userId: session.user.id });

    if (!settings) {
      // Create default email settings for the user
      settings = new EmailSettings({
        userId: session.user.id,
      });
    }

    return NextResponse.json(settings, { status: 200 });
  } catch (error: unknown) {
    console.error("Get email settings error:", error);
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

    const settings = await EmailSettings.findOneAndUpdate(
      { userId: session.user.id },
      {
        ...body,
        userId: session.user.id, // Ensure we don't overwrite user ID
      },
      { upsert: true, new: true, runValidators: true }
    );

    return NextResponse.json(settings, { status: 200 });
  } catch (error: unknown) {
    console.error("Update email settings error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
