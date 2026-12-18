// One-time database update. Invoice numbers used to be unique across ALL users;
// they are now unique per seller. This removes the old rule (an index) only.
// No invoices are changed. Run with: npm run db:update-invoice-index
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGODB_URI);
const invoices = mongoose.connection.collection("invoices");
const indexes = await invoices.indexes().catch(() => []);

if (indexes.some((index) => index.name === "invoiceNumber_1")) {
  await invoices.dropIndex("invoiceNumber_1");
  console.log("Done: the old invoice number rule was removed.");
} else {
  console.log("Nothing to do: the old rule is not there.");
}
await mongoose.disconnect();
