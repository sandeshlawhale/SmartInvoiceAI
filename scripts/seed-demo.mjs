// Demo account for screenshots of the app, such as the ones on the landing page.
// Creates (or rebuilds) one user with a seller profile, customers, products and
// six months of invoices. Only that user's data is touched.
// Run with: npm run db:seed-demo
//
// Sign in with:  demo@smartinvoice.test  /  demo-ledger-2627
// Local databases only: pass --force to run it against any other database.
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// The UPI ID and bank details are made up: "@demo" is no real UPI handle, so the QR codes
// in screenshots cannot send money to anyone.
const DEMO_EMAIL = "demo@smartinvoice.test";
const DEMO_PASSWORD = "demo-ledger-2627";

const uri = process.env.MONGODB_URI || "";
const isLocal = /^mongodb:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(uri);
if (!isLocal && !process.argv.includes("--force")) {
  console.error("Stopped: MONGODB_URI is not a local database. Add --force to seed it anyway.");
  process.exit(1);
}

/** Adds the check digit to the first 14 characters of a GSTIN. */
function gstin(first14) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum = 0;
  [...first14].forEach((char, i) => {
    const product = chars.indexOf(char) * (i % 2 ? 2 : 1);
    sum += Math.floor(product / 36) + (product % 36);
  });
  return first14 + chars[(36 - (sum % 36)) % 36];
}

await mongoose.connect(uri);
const db = mongoose.connection;
const { ObjectId } = mongoose.Types;
const now = new Date();

// Start clean: the demo user and everything it owns
const users = db.collection("users");
const old = await users.findOne({ email: DEMO_EMAIL });
if (old) {
  for (const name of ["sellers", "customers", "products", "invoices", "saveddesigns", "sellerdesigns", "invoicecustomizations", "companyprofiles", "emailsettings", "senderemails", "usages"]) {
    await db.collection(name).deleteMany({ userId: old._id });
  }
  await users.deleteOne({ _id: old._id });
}

const userId = new ObjectId();
await users.insertOne({
  _id: userId,
  name: "Aditi Kulkarni",
  email: DEMO_EMAIL,
  password: await bcrypt.hash(DEMO_PASSWORD, 10),
  createdAt: new Date("2026-04-02T10:00:00+05:30"),
  updatedAt: now,
});

const seller = {
  _id: new ObjectId(),
  userId,
  businessName: "Pixelwise Labs",
  address: "Office 7, Baner Road",
  city: "Pune",
  state: "Maharashtra",
  pincode: "411045",
  gstin: gstin("27AAKCP4821M1Z"),
  phone: "+91 98220 41736",
  email: "hello@pixelwise.example",
  pan: "AAKCP4821M",
  accountHolder: "Pixelwise Labs",
  bankName: "HDFC Bank",
  accountNumber: "001234567890",
  ifscCode: "HDFC0000001",
  upiId: "pixelwise@demo",
  currency: "INR",
  isDefault: true,
  createdAt: now,
  updatedAt: now,
};
await db.collection("sellers").insertOne(seller);

const CUSTOMERS = [
  ["Asha Textiles", "Ring Road, Udhna", "Surat", "Gujarat", "395002", "24AAQFA1234K1Z", "accounts@ashatextiles.example"],
  ["Harbour Cafe", "12 Church Street", "Bengaluru", "Karnataka", "560001", "29AAGCH4821K1Z", "owner@harbourcafe.example"],
  ["Nimbus Retail", "Lower Parel", "Mumbai", "Maharashtra", "400013", "27AADCN5521P1Z", "finance@nimbusretail.example"],
  ["Kaveri Interiors", "Vani Vilas Road", "Mysuru", "Karnataka", "570004", "29AAJFK7781L1Z", "meera@kaveri.example"],
  ["Green Basket Foods", "College Road", "Nashik", "Maharashtra", "422005", "27AAHFG3310Q1Z", "orders@greenbasket.example"],
  ["Monsoon Travels", "18th June Road", "Panaji", "Goa", "403001", "30AAMFM6604D1Z", "vikram@monsoontravels.example"],
  ["Sunrise Apartments", "Aundh", "Pune", "Maharashtra", "411007", null, "society@sunrise.example"],
  ["Clay Street Pottery", "C-Scheme", "Jaipur", "Rajasthan", "302001", "08AAQFC2290B1Z", "isha@claystreet.example"],
  ["Dev & Co. Legal", "Civil Lines", "Nagpur", "Maharashtra", "440001", "27AAEFD8812H1Z", "office@devco.example"],
  ["Hotel Sahyadri", "Station Road", "Kolhapur", "Maharashtra", "416001", "27AACCH4471N1Z", "gm@hotelsahyadri.example"],
];
const customers = CUSTOMERS.map(([name, address, city, state, pincode, gst, email], i) => ({
  _id: new ObjectId(),
  userId,
  name,
  email,
  phone: `+91 9${String(812300450 + i * 7919).slice(0, 9)}`,
  address,
  city,
  state,
  pincode,
  ...(gst ? { gstin: gstin(gst) } : {}),
  createdAt: new Date(Date.UTC(2026, 3, 5 + i * 9)),
  updatedAt: now,
}));
await db.collection("customers").insertMany(customers);
const customer = (name) => customers.find((c) => c.name === name);

const PRODUCTS = [
  ["Website build", 65000, "998314", "service", "Design and build of a responsive website"],
  ["Landing page", 18000, "998314", "service", "One page, designed and built"],
  ["Logo & identity", 24000, "998391", "service", "Logo, colours and type"],
  ["Brand guidelines", 15000, "998391", "service", "A guide to using the brand"],
  ["SEO retainer", 12000, "998365", "service", "Monthly search optimisation", { value: 1, unit: "month" }],
  ["Hosting", 7200, "998315", "service", "Managed hosting", { value: 1, unit: "year" }],
  ["Maintenance", 18000, "998314", "service", "Updates, fixes and backups", { value: 6, unit: "month" }],
  ["App UI design", 85000, "998391", "service", "Screens and prototype for a mobile app"],
  ["Social media kit", 9500, "998391", "service", "Templates for posts and stories"],
  ["Content writing", 1800, "998399", "service", "Copy, per page"],
];
const products = PRODUCTS.map(([name, price, hsnCode, type, description, duration], i) => ({
  _id: new ObjectId(),
  userId,
  name,
  price,
  currency: "INR",
  gst: 18,
  hsnCode,
  type,
  description,
  unit: name === "Content writing" ? "page" : "nos",
  ...(duration ? { duration } : {}),
  createdAt: new Date(Date.UTC(2026, 3, 3 + i)),
  updatedAt: now,
}));
await db.collection("products").insertMany(products);
const product = (name) => products.find((p) => p.name === name);

// Date, customer, items as [product, quantity], status, paid share for partial
const INVOICES = [
  ["2026-07-03", "Asha Textiles", [["Website build", 1], ["Hosting", 1]], "paid"],
  ["2026-07-11", "Harbour Cafe", [["Logo & identity", 1]], "paid"],
  ["2026-07-19", "Dev & Co. Legal", [["Landing page", 1], ["Content writing", 4]], "paid"],
  ["2026-07-28", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-08-04", "Kaveri Interiors", [["Website build", 1], ["Maintenance", 1]], "paid"],
  ["2026-08-12", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-08-21", "Clay Street Pottery", [["Logo & identity", 1], ["Brand guidelines", 1]], "paid"],
  ["2026-08-29", "Monsoon Travels", [["Social media kit", 2]], "paid"],
  ["2026-09-06", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-09-14", "Green Basket Foods", [["Landing page", 1], ["Hosting", 1]], "paid"],
  ["2026-09-23", "Hotel Sahyadri", [["Website build", 1]], "paid"],
  ["2026-09-30", "Sunrise Apartments", [["Content writing", 6]], "paid"],
  ["2026-10-03", "Harbour Cafe", [["App UI design", 1]], "paid"],
  ["2026-10-09", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-10-15", "Asha Textiles", [["Social media kit", 1], ["Content writing", 5]], "paid"],
  ["2026-10-22", "Dev & Co. Legal", [["Maintenance", 1]], "paid"],
  ["2026-10-29", "Monsoon Travels", [["Website build", 1], ["Hosting", 1]], "partial", 0.5],
  ["2026-11-04", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-11-08", "Kaveri Interiors", [["Brand guidelines", 1], ["Social media kit", 1]], "paid"],
  ["2026-11-13", "Green Basket Foods", [["App UI design", 1]], "partial", 0.5],
  ["2026-11-18", "Clay Street Pottery", [["Landing page", 2]], "overdue"],
  ["2026-11-24", "Hotel Sahyadri", [["Maintenance", 1], ["SEO retainer", 1]], "paid"],
  ["2026-11-28", "Asha Textiles", [["Website build", 1], ["Content writing", 8]], "paid"],
  ["2026-12-02", "Nimbus Retail", [["SEO retainer", 1]], "paid"],
  ["2026-12-05", "Harbour Cafe", [["Landing page", 1], ["Social media kit", 1]], "sent"],
  ["2026-12-09", "Dev & Co. Legal", [["Website build", 1], ["Maintenance", 1]], "partial", 0.5],
  ["2026-12-11", "Kaveri Interiors", [["App UI design", 1]], "sent"],
  ["2026-12-14", "Sunrise Apartments", [["Hosting", 1]], "paid"],
  ["2026-12-16", "Monsoon Travels", [["Social media kit", 1], ["Content writing", 3]], "draft"],
];

const round = (value) => Math.round(value * 100) / 100;
const invoices = INVOICES.map(([day, buyerName, lines, status, share], i) => {
  const buyer = customer(buyerName);
  const sameState = buyer.state === seller.state;
  const items = lines.map(([name, quantity]) => {
    const p = product(name);
    return {
      productId: p._id,
      name: p.name,
      quantity,
      unit: p.unit,
      price: p.price,
      gst: p.gst,
      total: round(p.price * quantity * (1 + p.gst / 100)),
      hsnCode: p.hsnCode,
      description: p.description,
    };
  });
  const subtotal = round(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
  const totalGst = round(subtotal * 0.18);
  const grandTotal = round(subtotal + totalGst);
  const invoiceDate = new Date(`${day}T11:00:00+05:30`);
  const dueDate = new Date(invoiceDate.getTime() + 15 * 24 * 60 * 60 * 1000);
  const paidOn = new Date(invoiceDate.getTime() + (6 + (i % 5)) * 24 * 60 * 60 * 1000);
  const payments =
    status === "partial"
      ? [{ _id: new ObjectId(), amount: round(grandTotal * share), date: paidOn, method: "UPI" }]
      : status === "paid"
        ? [{ _id: new ObjectId(), amount: grandTotal, date: paidOn, method: i % 3 ? "UPI" : "Bank transfer" }]
        : [];
  return {
    userId,
    // Own series, so it never meets numbers in databases that still have the old global rule
    invoiceNumber: `PXL/26-27/${String(i + 1).padStart(3, "0")}`,
    customerId: buyer._id,
    customerName: buyer.name,
    customerEmail: buyer.email,
    customerPhone: buyer.phone,
    customerAddress: buyer.address,
    customerCity: buyer.city,
    customerState: buyer.state,
    customerPincode: buyer.pincode,
    ...(buyer.gstin ? { customerGstin: buyer.gstin } : {}),
    sellerId: seller._id,
    sellerDetails: {
      businessName: seller.businessName,
      address: seller.address,
      city: seller.city,
      state: seller.state,
      pincode: seller.pincode,
      gstin: seller.gstin,
      phone: seller.phone,
      email: seller.email,
      pan: seller.pan,
      accountHolder: seller.accountHolder,
      bankName: seller.bankName,
      accountNumber: seller.accountNumber,
      ifscCode: seller.ifscCode,
      upiId: seller.upiId,
    },
    taxType: sameState ? "intra" : "inter",
    placeOfSupply: (buyer.gstin || seller.gstin).slice(0, 2),
    reverseCharge: false,
    items,
    subtotal,
    totalGst,
    grandTotal,
    invoiceDate,
    dueDate,
    status,
    currency: "INR",
    paymentPlan: share ? [{ label: "Advance", percent: 50 }, { label: "On completion", percent: 50 }] : [],
    payments,
    notes: "Thank you for your business!",
    emailSent: status !== "draft",
    ...(status !== "draft" ? { emailSentAt: invoiceDate, emailRecipient: buyer.email } : {}),
    createdAt: invoiceDate,
    updatedAt: status === "draft" ? invoiceDate : paidOn,
  };
});
await db.collection("invoices").insertMany(invoices);

console.log(`Done: ${DEMO_EMAIL} with ${customers.length} customers, ${products.length} products and ${invoices.length} invoices.`);
await mongoose.disconnect();
