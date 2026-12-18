import type { Metadata } from "next";
import Link from "next/link";
import { Clause, LegalPage } from "@/components/legal/legal-page";
import { BUSINESS, REFUND_WINDOW_DAYS } from "@/constants/legal";
import { CONTACT_EMAIL } from "@/constants/links";

export const metadata: Metadata = {
  title: "Refund policy · Smart Invoice AI",
  description: "When Pro is refunded, how to ask, and how long it takes.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      label="Refunds & cancellation"
      title="Refund policy"
      path="/refund-policy"
      summary={[
        <>
          <strong>Try before you buy.</strong> The Free plan has every feature, so you can see if the app suits you
          before paying anything.
        </>,
        <>
          <strong>No refunds once Pro is on</strong>, including for days or limits you don&apos;t use.
        </>,
        <>
          <strong>Our mistakes are always refunded</strong>: a double charge, a wrong amount, or Pro not turning on.
        </>,
        <>Nothing to cancel: Pro never renews, so you are never charged again.</>,
        <>
          Refunds go back to how you paid. We start them within 2 working days; your bank usually shows them in 5 to 7
          working days.
        </>,
      ]}
    >
      <Clause n={1} title="Why there are no refunds once Pro is on">
        <p>
          Pro is a digital service that starts the moment you pay. Because the Free plan lets you try every feature
          first, we don&apos;t refund Pro after it is on, whether or not you use all 31 days or all its limits.
        </p>
      </Clause>

      <Clause n={2} title="When we do refund">
        <p>We refund the full amount when the mistake is ours or our payment system&apos;s:</p>
        <ul>
          <li>you were charged twice, or more than once, for the same purchase;</li>
          <li>you were charged a different amount from the price shown;</li>
          <li>money left your account but Pro did not turn on, and we couldn&apos;t fix it within 24 hours;</li>
          <li>
            Pro didn&apos;t work for you for more than 3 days in a row because of a problem on our side. In this case
            we refund the days you lost, or add them to your Pro, whichever you choose.
          </li>
        </ul>
        <p>
          If a payment you didn&apos;t make shows up, tell us and your bank straight away.
        </p>
      </Clause>

      <Clause n={3} title="How to ask for a refund">
        <p>
          Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> within {REFUND_WINDOW_DAYS} days of the
          payment, from the email address of your account, with:
        </p>
        <ul>
          <li>the payment ID (it&apos;s on the Plan &amp; billing page, and in Razorpay&apos;s receipt email);</li>
          <li>the date and amount;</li>
          <li>what went wrong.</li>
        </ul>
        <p>We reply within {BUSINESS.replyWithin} and tell you if the refund is approved.</p>
      </Clause>

      <Clause n={4} title="How long a refund takes">
        <ul>
          <li>We start an approved refund within 2 working days.</li>
          <li>It goes back to the same UPI account, card or bank account you paid from.</li>
          <li>Banks usually show it within 5 to 7 working days. We&apos;ll send you the refund reference to follow up.</li>
        </ul>
        <p>Once a payment is refunded, the Pro it bought ends.</p>
      </Clause>

      <Clause n={5} title="Cancellation">
        <p>
          There is nothing to cancel. Pro is a single payment that never renews, and we don&apos;t keep your card or
          set up auto-pay. When the 31 days end, your account goes back to Free on its own. You can simply stop using
          the app at any time.
        </p>
      </Clause>

      <Clause n={6} title="Delivery">
        <p>
          Pro is delivered online, in the app. It turns on as soon as your payment goes through, usually within a
          minute. If it hasn&apos;t turned on within 15 minutes, write to us with your payment ID and we&apos;ll sort
          it out.
        </p>
      </Clause>

      <Clause n={7} title="More">
        <p>
          This policy is part of our <Link href="/terms">terms</Link>. Questions? Write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </Clause>
    </LegalPage>
  );
}
