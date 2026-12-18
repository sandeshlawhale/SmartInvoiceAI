// One-time database update for the email plans: Free sends 20 emails a month
// through the app (Resend), and Pro sends 300 a month and may send them from the
// account's own email (SMTP). Only the two starter plans are changed, and only
// their email limit, their "own email" switch and their features list.
// Run with: npm run db:update-email-plans
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGODB_URI);
const plans = mongoose.connection.collection("plans");

const free = await plans.updateOne(
  { seedKey: "free" },
  {
    $set: {
      "limits.emailsPerMonth": 20,
      ownEmail: false,
      features: ["30 invoices a month", "20 emails a month", "AI Auto Fill"],
    },
  }
);
const pro = await plans.updateOne(
  { seedKey: "pro" },
  {
    $set: {
      "limits.emailsPerMonth": 300,
      ownEmail: true,
      features: ["Unlimited invoices", "300 emails a month", "Send from your own email", "Priority support"],
    },
  }
);

console.log(`Free plan ${free.matchedCount ? "updated" : "not found"}, Pro plan ${pro.matchedCount ? "updated" : "not found"}.`);
console.log("Other plans are unchanged: turn on \"Send from own email\" for them on the Admin > Plans page.");
await mongoose.disconnect();
