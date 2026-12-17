import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, User } from "lucide-react";
import { LegalPage } from "@/components/legal/legal-page";
import { BUSINESS } from "@/constants/legal";
import { CONTACT_EMAIL } from "@/constants/links";

export const metadata: Metadata = {
  title: "Contact · Smart Invoice AI",
  description: "How to reach the people behind Smart Invoice AI.",
};

export default function ContactPage() {
  const rows = [
    { icon: Mail, label: "Email", value: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> },
    { icon: Clock, label: "Replies", value: `Within ${BUSINESS.replyWithin}` },
    { icon: User, label: "Run by", value: BUSINESS.legalName },
    { icon: MapPin, label: "Address", value: BUSINESS.address || BUSINESS.city },
  ];

  return (
    <LegalPage label="Contact" title="Contact us" path="/contact">
      <dl className="divide-y rounded-2xl border">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="grid gap-1 px-5 py-4 sm:grid-cols-[160px_minmax(0,1fr)]">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Icon className="h-4 w-4" />
              {label}
            </dt>
            <dd className="font-medium [&_a]:text-link hover:[&_a]:underline">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">About a payment?</h2>
        <p>
          Please write from your account&apos;s email and include the payment ID from the Plan &amp; billing page. That
          lets us find it straight away. Refunds are covered in the{" "}
          <Link href="/refund-policy" className="text-link hover:underline">
            refund policy
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  );
}
