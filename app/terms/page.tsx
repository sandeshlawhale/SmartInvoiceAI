import type { Metadata } from "next";
import Link from "next/link";
import { Clause, LegalPage } from "@/components/legal/legal-page";
import { BUSINESS } from "@/constants/legal";
import { CONTACT_EMAIL } from "@/constants/links";

export const metadata: Metadata = {
  title: "Terms · Smart Invoice AI",
  description: "The terms for using Smart Invoice AI and buying Pro, in plain words.",
};

export default function TermsPage() {
  return (
    <LegalPage
      label="Terms"
      title="Terms of use"
      path="/terms"
      summary={[
        <>The Free plan is free. You don&apos;t need a card.</>,
        <>
          Pro is <strong>one payment for 31 days</strong>. It is not a subscription: it never renews and we never
          charge you again on our own.
        </>,
        <>When the 31 days end, you go back to Free. Your data stays.</>,
        <>
          <strong>No refunds once Pro is on</strong>, so try Free first. If we make a mistake with your payment, we
          refund it. See the <Link href="/refund-policy">refund policy</Link>.
        </>,
        <>Your invoices are yours. Check them before you send them: you are responsible for what they say.</>,
      ]}
    >
      <Clause n={1} title="Who we are">
        <p>
          {BUSINESS.brand} is run by {BUSINESS.legalName}, from {BUSINESS.city}. &ldquo;We&rdquo; and &ldquo;us&rdquo;
          mean us. &ldquo;You&rdquo; means the person or business using the app.
        </p>
        <p>
          By creating an account or buying a plan, you agree to these terms. If you don&apos;t agree, please
          don&apos;t use the app.
        </p>
      </Clause>

      <Clause n={2} title="Your account">
        <ul>
          <li>Give your real name and an email address you can read.</li>
          <li>Keep your password to yourself. You are responsible for what happens in your account.</li>
          <li>You must be at least 18, or allowed by law to make a contract for your business.</li>
          <li>One account is for one person or business. Please don&apos;t share it or sell it.</li>
        </ul>
      </Clause>

      <Clause n={3} title="The Free plan">
        <p>
          The Free plan costs nothing. It comes with a monthly limit on invoices, emails and AI Auto Fill, shown on the
          pricing section and in the app. The limits start fresh on the 1st of each month (India time).
        </p>
        <p>We may change the Free plan&apos;s limits. If we lower them, we&apos;ll show it in the app first.</p>
      </Clause>

      <Clause n={4} title="Buying Pro">
        <ul>
          <li>
            <strong>One payment.</strong> You pay the price shown when you buy. There are no hidden fees and nothing
            is added at checkout.
          </li>
          <li>
            <strong>31 days.</strong> Pro starts the moment your payment goes through and lasts exactly 31 days. The
            app shows the date and time it ends.
          </li>
          <li>
            <strong>Never renews.</strong> We don&apos;t save your card or set up auto-pay. When the 31 days end, your
            account goes back to Free on its own, and nothing more is charged.
          </li>
          <li>
            <strong>Your limits.</strong> Pro&apos;s limits are counted from the moment you pay until it ends, not by
            calendar month. Anything you don&apos;t use by then does not carry over.
          </li>
          <li>
            <strong>One at a time.</strong> While Pro is on, you can&apos;t buy it again or switch plans. You can buy
            it again after it ends.
          </li>
          <li>
            <strong>Price changes.</strong> We may change the price for future purchases. It never changes a Pro you
            have already paid for.
          </li>
        </ul>
      </Clause>

      <Clause n={5} title="Payments">
        <p>
          Payments are handled by Razorpay, a licensed payment company in India. You pay by UPI, card, netbanking or
          another method Razorpay offers. We never see or store your card number, UPI PIN or bank password.
        </p>
      </Clause>

      <Clause n={6} title="Refunds">
        <p>
          Pro is not refunded once it is on, including for days you don&apos;t use. We do refund our own mistakes,
          like a double charge. The <Link href="/refund-policy">refund policy</Link> explains when and how.
        </p>
      </Clause>

      <Clause n={7} title="Your invoices and data">
        <ul>
          <li>Everything you put in, like invoices, customers and products, belongs to you.</li>
          <li>We only use it to run the app for you. We don&apos;t sell it.</li>
          <li>
            The app works out GST, totals and amounts in words, but it is not tax advice. Check every invoice before
            you send it. You are responsible for its details and for your tax filings.
          </li>
          <li>
            AI Auto Fill can get things wrong. Always read what it filled in before you save.
          </li>
          <li>Keep your own copies of important invoices, for example as PDFs.</li>
        </ul>
        <p>
          How we handle personal data is in the <Link href="/privacy">privacy policy</Link>.
        </p>
      </Clause>

      <Clause n={8} title="Fair use">
        <p>Please don&apos;t use the app to:</p>
        <ul>
          <li>make fake invoices, or invoices for anything illegal;</li>
          <li>send spam or emails people didn&apos;t ask for;</li>
          <li>break into, overload or copy the app, or get around its limits.</li>
        </ul>
        <p>
          If you do, we may stop your account. If we stop it for breaking these rules, we don&apos;t refund any Pro
          time left.
        </p>
      </Clause>

      <Clause n={9} title="If the app goes down or closes">
        <p>
          We work to keep the app running, but we can&apos;t promise it will never be down. If we ever close the app
          for good, we&apos;ll tell you in advance so you can download your invoices, and refund any Pro days you
          haven&apos;t had.
        </p>
      </Clause>

      <Clause n={10} title="Our responsibility">
        <p>
          We provide the app as it is. As far as the law allows, we are not responsible for indirect losses, like lost
          business or profit. If we are responsible for something, the most we pay is what you paid us for your
          current Pro period.
        </p>
      </Clause>

      <Clause n={11} title="Changes to these terms">
        <p>
          We may update these terms. The date at the top shows the last change, and we&apos;ll tell you in the app
          about any big change. A Pro you already bought keeps the terms you agreed to when you bought it.
        </p>
      </Clause>

      <Clause n={12} title="Law">
        <p>
          These terms follow the laws of India. Any dispute goes to the courts in {BUSINESS.courts}. Before that,
          please write to us: most things are sorted out quickly.
        </p>
      </Clause>

      <Clause n={13} title="Contact">
        <p>
          Questions? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We reply within{" "}
          {BUSINESS.replyWithin}. More ways to reach us are on the <Link href="/contact">contact page</Link>.
        </p>
      </Clause>
    </LegalPage>
  );
}
