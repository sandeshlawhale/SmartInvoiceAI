import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getExchangeRate } from "@/lib/exchange-rate";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rate = await getExchangeRate();
  return rate
    ? NextResponse.json(rate)
    : NextResponse.json({ error: "The live exchange rate could not be loaded" }, { status: 503 });
}
