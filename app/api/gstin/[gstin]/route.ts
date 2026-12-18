import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isValidGstin } from "@/lib/gst";

// GST lookup service. Optional: works only when GSTIN_API_KEY is set.
const LOOKUP_URL = "https://www.gstinapi.in/v1/gstin";

export async function GET(
  request: NextRequest,
  { params }: { params: { gstin: string } }
) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const gstin = params.gstin.toUpperCase();
  if (!isValidGstin(gstin)) {
    return NextResponse.json({ error: "This GSTIN is not valid." }, { status: 400 });
  }

  const apiKey = process.env.GSTIN_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Please type the name and address." }, { status: 501 });
  }

  try {
    // include=profile adds the city, at no extra cost
    const response = await fetch(`${LOOKUP_URL}/${gstin}?include=profile`, {
      headers: { "x-api-key": apiKey, accept: "application/json" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });

    if (response.status === 404) {
      return NextResponse.json({ error: "This GSTIN is not registered." }, { status: 404 });
    }
    if (!response.ok) {
      // For example: wrong key, or no lookups left
      console.error("GSTIN lookup failed with status", response.status);
      return NextResponse.json(
        { error: "The address lookup isn't available now, so please type the address." },
        { status: 502 }
      );
    }

    const { data } = await response.json();
    return NextResponse.json({
      status: data?.status,
      details: {
        name: data?.trade_name || data?.legal_name || undefined,
        address: data?.address || undefined,
        city: data?.address_details?.city || data?.address_details?.district || undefined,
        pincode: data?.pincode ? String(data.pincode) : undefined,
      },
    });
  } catch (error: unknown) {
    console.error("GSTIN lookup error:", error);
    return NextResponse.json(
      { error: "The address lookup isn't available now, so please type the address." },
      { status: 502 }
    );
  }
}
