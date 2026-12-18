import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getGeminiModel } from "@/lib/gemini";
import { connectDB } from "@/lib/db";
import Customer from "@/models/Customer";
import Product from "@/models/Product";
import { convertPrice, toCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/exchange-rate";
import { normalizeName } from "@/lib/product-utils";
import { cleanDuration, cleanIncludes, parseDuration } from "@/lib/service-period";
import type { Duration, IncludedEntry } from "@/types";
import { reserveUsage } from "@/lib/usage";

export async function POST(request: NextRequest) {
  // Gives back the reserved use if no answer comes back
  let release: (() => Promise<void>) | null = null;
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { text } = body;
    const currency = toCurrency(body.currency);

    if (!text) {
      return NextResponse.json(
        { error: "Text input is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const reservation = await reserveUsage(session.user.id, "aiFills");
    if (!reservation.ok) return reservation.response;
    release = reservation.release;

    // Get existing customers and products for context
    const customers = await Customer.find({ userId: session.user.id }).select(
      "name email phone address gstin"
    );
    const savedProducts = await Product.find({ userId: session.user.id })
      .select("name price currency gst hsnCode unit description duration includes")
      .lean();
    // Prices in the currency of the invoice, or 0 to type in if the live rate is missing
    const needsRate = savedProducts.some((product) => toCurrency(product.currency) !== currency);
    const rate = needsRate ? await getExchangeRate() : null;
    const products = savedProducts.map(({ currency: saved, ...product }) => {
      const from = toCurrency(saved);
      if (from === currency) return product;
      return { ...product, price: rate ? convertPrice(product.price, from, currency, rate.usdToInr) : 0 };
    });

    const systemPrompt = `You are an AI assistant that extracts structured invoice data from unstructured text.

Extract the following information:
1. Buyer/Customer information (name, email, phone, address, GSTIN)
2. Products (name, quantity, price, GST percentage, HSN code if mentioned, and what is included with it)
3. Invoice details (date, notes)

All prices are in ${currency}. Return plain numbers and do not convert them.

Available customers: ${JSON.stringify(customers)}
Available products: ${JSON.stringify(products)}

If a customer name matches an existing customer, use their details and return that customer's _id as customerId. Otherwise, set needsNewCustomer: true and customerId: null.
If a product name matches an existing product, use its price and GST. Otherwise, extract from text.
Things that come along with a product at no separate price (for example "website for 25000 with 6 months maintenance") go in that product's "includes" list. If something has its own price, make it a separate product.
If a product is a service sold for a period (for example "maintenance for 6 months"), set its "duration". Keep the period of included things in their text, for example "6 months maintenance".

Return ONLY valid JSON in this exact format:
{
  "buyer": {
    "name": "string",
    "email": "string or null",
    "phone": "string or null",
    "address": "string or null",
    "gstin": "string or null",
    "customerId": "string or null",
    "needsNewCustomer": boolean
  },
  "products": [
    {
      "name": "string",
      "quantity": number,
      "unit": "string or null",
      "price": number,
      "gst": number,
      "hsnCode": "string or null",
      "duration": { "value": number, "unit": "day" | "month" | "year" } or null,
      "includes": ["string"]
    }
  ],
  "invoice": {
    "date": "YYYY-MM-DD or null",
    "notes": "string or null"
  }
}`;

    const model = getGeminiModel("gemini-2.5-flash", "application/json", 0.3, systemPrompt);

    const result = await model.generateContent(text);
    const responseText = result.response.text();

    if (!responseText) {
      await release();
      return NextResponse.json(
        { error: "Failed to generate response" },
        { status: 500 }
      );
    }

    const parsedData = JSON.parse(responseText);

    // Match the buyer against saved customers: by name first, then by the id
    // the model picked (only trusted if it is one of this user's customers)
    if (parsedData.buyer?.name) {
      const buyer = parsedData.buyer;
      const matchingCustomer =
        customers.find((c) => normalizeName(c.name) === normalizeName(buyer.name)) ||
        customers.find((c) => String(c._id) === buyer.customerId);
      buyer.customerId = matchingCustomer ? String(matchingCustomer._id) : null;
      buyer.needsNewCustomer = !matchingCustomer;
    }

    // Match products with existing products
    if (parsedData.products) {
      parsedData.products = parsedData.products.map((product: { name: string; price: number; gst: number; hsnCode?: string; unit?: string; duration?: Duration; includes?: IncludedEntry[] }) => {
        const matchingProduct = products.find(
          (p) => normalizeName(p.name) === normalizeName(product.name)
        );
        const duration = cleanDuration(product.duration);
        const known = cleanIncludes(matchingProduct?.includes);
        const includes = cleanIncludes(product.includes).map((entry) => ({
          name: entry.name,
          duration:
            known.find((k) => normalizeName(k.name) === normalizeName(entry.name))?.duration ||
            products.find((p) => normalizeName(p.name) === normalizeName(entry.name))?.duration ||
            parseDuration(entry.name),
        }));
        if (matchingProduct) {
          return {
            ...product,
            price: product.price || matchingProduct.price,
            gst: product.gst || matchingProduct.gst,
            hsnCode: product.hsnCode || matchingProduct.hsnCode || null,
            unit: product.unit || matchingProduct.unit,
            description: matchingProduct.description,
            duration: duration || matchingProduct.duration,
            includes: includes.length > 0 ? includes : known,
          };
        }
        return { ...product, duration, includes };
      });
    }

    return NextResponse.json(parsedData, { status: 200 });
  } catch (error: unknown) {
    await release?.();
    console.error("AI fill-invoice error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

