import type { Metadata } from "next";
import Link from "next/link";
import { Clause, LegalPage } from "@/components/legal/legal-page";
import { BUSINESS } from "@/constants/legal";
import { CONTACT_EMAIL } from "@/constants/links";

export const metadata: Metadata = {
  title: "Privacy · Smart Invoice AI",
  description: "What Smart Invoice AI keeps about you, why, and who it is shared with.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      label="Privacy"
      title="Privacy policy"
      path="/privacy"
      summary={[
        <>We keep only what the app needs to make and send your invoices.</>,
        <>We don&apos;t sell your data, show ads or track you across other sites.</>,
        <>We never see your card number or UPI PIN: Razorpay handles payments.</>,
        <>You can ask us to show, fix or delete your data at any time.</>,
      ]}
    >
      <Clause n={1} title="What we keep">
        <ul>
          <li>
            <strong>Your account:</strong> name, email, and your password stored only as a secure hash. If you sign in
            with Google, the name, email and picture Google shares.
          </li>
          <li>
            <strong>Your business:</strong> seller profiles, such as business name, address, GSTIN, UPI ID, logo and
            signature.
          </li>
          <li>
            <strong>Your work:</strong> invoices, customers, products, payments you record, and your designs and email
            template.
          </li>
          <li>
            <strong>Usage:</strong> counts of invoices, emails and AI Auto Fills, to apply your plan&apos;s limits.
          </li>
          <li>
            <strong>Purchases:</strong> the plan, amount, dates and Razorpay&apos;s payment ID. Not your card or bank
            details.
          </li>
        </ul>
      </Clause>

      <Clause n={2} title="Why we keep it">
        <p>
          To run the app for you: sign you in, make, store and send your invoices, apply your plan, take payments and
          answer your questions. We don&apos;t use it for anything else.
        </p>
      </Clause>

      <Clause n={3} title="Who else sees it">
        <p>Only the services the app needs to work, and only what each one needs:</p>
        <ul>
          <li>
            <strong>Google</strong>, if you sign in with Google; and Google&apos;s Gemini AI, which reads the sentence
            you type for AI Auto Fill, or the invoice image you upload to the Invoice Reader.
          </li>
          <li>
            <strong>Razorpay</strong>, to take payments. It receives your name and email to fill in the payment form.
          </li>
          <li>
            <strong>Our email provider</strong>, when you email an invoice: it receives the invoice and the
            recipient&apos;s address.
          </li>
          <li>
            <strong>A GSTIN lookup service</strong>, when you look up a GSTIN: it receives that GSTIN.
          </li>
          <li>
            <strong>Our hosting and database providers</strong>, who store the app and its data for us.
          </li>
        </ul>
        <p>
          We share data with the police or courts only when the law requires it. We never sell it.
        </p>
      </Clause>

      <Clause n={4} title="Cookies">
        <p>
          We use one cookie to keep you signed in, and your browser remembers whether you chose light or dark mode.
          There are no advertising or tracking cookies.
        </p>
      </Clause>

      <Clause n={5} title="How long we keep it">
        <p>
          While your account is open. If you ask us to delete your account, we delete your data within 30 days, except
          payment records, which we keep as long as tax and accounting laws require.
        </p>
      </Clause>

      <Clause n={6} title="Keeping it safe">
        <p>
          The app uses HTTPS, passwords are stored only as hashes, and each account can see only its own invoices,
          customers and products. No system is perfectly safe, so please use a strong password.
        </p>
      </Clause>

      <Clause n={7} title="Your choices">
        <p>
          Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from your account&apos;s email to see a copy
          of your data, correct it, or delete your account. We reply within {BUSINESS.replyWithin}.
        </p>
      </Clause>

      <Clause n={8} title="Children">
        <p>The app is for businesses and is not meant for anyone under 18.</p>
      </Clause>

      <Clause n={9} title="Questions and complaints">
        <p>
          The person responsible for your data and for complaints is {BUSINESS.legalName}, at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. See also our <Link href="/terms">terms</Link>.
        </p>
      </Clause>
    </LegalPage>
  );
}
