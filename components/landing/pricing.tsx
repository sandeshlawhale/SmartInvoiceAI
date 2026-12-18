import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { INCLUDED } from "@/constants/pricing";
import { CONTACT_EMAIL } from "@/constants/links";
import { connectDB } from "@/lib/db";
import { listPublicPlans, type PublicPlan } from "@/lib/public-plans";
import { razorpayConfigured } from "@/lib/razorpay";
import { extraFeatures, rupees } from "@/components/billing/format";
import { Section, SectionHeading } from "@/components/landing/section";
import { BuyLink, StartFreeLink } from "@/components/landing/buy-button";
import { planButton } from "@/components/landing/plan-button";
import { cn } from "@/lib/utils";

/** The plans as the admins set them. The page still shows if the database can't be reached. */
async function loadPlans(): Promise<PublicPlan[]> {
  try {
    await connectDB();
    return await listPublicPlans();
  } catch (error) {
    console.error("Pricing could not load the plans:", error);
    return [];
  }
}

type Limits = PublicPlan["limits"];

const LIMIT_ROWS: { key: keyof Limits; label: string }[] = [
  { key: "invoicesPerMonth", label: "Tax invoices" },
  { key: "emailsPerMonth", label: "Emails sent" },
  { key: "aiFillsPerMonth", label: "AI Auto Fill" },
];

const mailto = (subject: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

/** A cell's value: a number, "Unlimited", a tick or a dash */
type Cell = string | boolean;

interface Column {
  key: string;
  name: string;
  price: string;
  caption: string;
  /** The plan we suggest: tinted, with the solid button */
  featured?: boolean;
  limits: Cell[];
  extras: Cell[];
  cta: React.ReactNode;
}

function quantity(value: number | null | undefined, perMonth: boolean): Cell {
  if (value === undefined) return false;
  if (value === null) return "Unlimited";
  if (value === 0) return false;
  return `${value.toLocaleString("en-IN")}${perMonth ? " a month" : ""}`;
}

function CellValue({ value }: { value: Cell }) {
  if (value === true) return <Check aria-label="Included" className="h-4 w-4 text-ok" />;
  if (value === false) return <Minus aria-label="Not included" className="h-4 w-4 text-muted-foreground/60" />;
  return <span className="tabular-nums">{value}</span>;
}

export async function Pricing() {
  const plans = await loadPlans();
  const free = plans.find((plan) => plan.isDefault);
  const pro = plans.find((plan) => plan.price > 0);
  const onSale = razorpayConfigured();
  const extras = pro ? extraFeatures(pro.features) : [];

  const columns: Column[] = [
    {
      key: "free",
      name: "Free",
      price: rupees(0),
      caption: "every month",
      limits: LIMIT_ROWS.map(({ key }) => quantity(free?.limits[key], true)),
      extras: extras.map(() => false),
      cta: <StartFreeLink />,
    },
    ...(pro
      ? [
          {
            key: "pro",
            name: pro.name,
            price: rupees(pro.price),
            caption: `for ${pro.days} days, never renews`,
            featured: true,
            limits: LIMIT_ROWS.map(({ key }) => quantity(pro.limits[key], false)),
            extras: extras.map(() => true),
            cta: onSale ? (
              <BuyLink label={`Get ${pro.name}`} />
            ) : (
              <a href={mailto(`Upgrade to ${pro.name}`)} className={planButton(true)}>
                Contact to upgrade
              </a>
            ),
          },
        ]
      : []),
    {
      key: "custom",
      name: "Custom",
      price: "Let’s talk",
      caption: "limits and price set for you",
      limits: LIMIT_ROWS.map(() => "Your choice"),
      extras: extras.map(() => true),
      cta: (
        <a href={mailto("A custom plan for Smart Invoice AI")} className={planButton(false)}>
          Contact us
        </a>
      ),
    },
  ];

  const rows = [...LIMIT_ROWS.map((row) => row.label), ...extras];
  const valueAt = (column: Column, row: number) =>
    row < LIMIT_ROWS.length ? column.limits[row] : column.extras[row - LIMIT_ROWS.length];
  const tint = "bg-primary/[0.06] dark:bg-primary/[0.1]";

  return (
    <Section id="pricing">
      <SectionHeading
        label="Amount chargeable"
        title="Pricing, itemised."
        intro="Free has every feature and enough for most small businesses. Pro is for the busy months, and Custom fits larger teams."
      />

      <div className="mt-8 overflow-hidden rounded-2xl border bg-card md:mt-10">
        {/* Wide screens: one table, so the plans compare line by line */}
        <table className="w-full table-fixed border-collapse text-left text-[14px] max-md:hidden">
          <caption className="sr-only">Plans compared</caption>
          <colgroup>
            <col className="w-[28%]" />
            {columns.map((column) => (
              <col key={column.key} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b align-top">
              <td className="px-6 py-5 text-[13px] text-muted-foreground">Prices include everything. No hidden fees.</td>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={cn("px-5 py-5 font-normal", column.featured && tint)}>
                  <span className="block text-sm font-semibold">{column.name}</span>
                  <span
                    className={cn(
                      "mt-2 block font-display text-[30px] font-bold leading-none tracking-[-0.03em]",
                      column.featured && "text-link"
                    )}
                  >
                    {column.price}
                  </span>
                  <span className="mt-1.5 block text-[13px] text-muted-foreground">{column.caption}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((label, row) => (
              <tr key={label} className="border-b">
                <th scope="row" className="px-6 py-3 font-medium">
                  {label}
                </th>
                {columns.map((column) => (
                  <td key={column.key} className={cn("px-5 py-3", column.featured && tint)}>
                    <CellValue value={valueAt(column, row)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="px-6 py-4" />
              {columns.map((column) => (
                <td key={column.key} className={cn("px-5 py-4", column.featured && tint)}>
                  {column.cta}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>

        {/* Phones: each plan in turn */}
        <div className="divide-y md:hidden">
          {columns.map((column) => (
            <section key={column.key} aria-label={`${column.name} plan`} className={cn("p-5", column.featured && tint)}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold">{column.name}</h3>
                <p className="text-right">
                  <span className={cn("font-display text-[24px] font-bold tracking-[-0.03em]", column.featured && "text-link")}>
                    {column.price}
                  </span>
                  <span className="block text-[13px] text-muted-foreground">{column.caption}</span>
                </p>
              </div>
              <dl className="mt-3 space-y-1.5 text-[14px]">
                {rows.map((label, row) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>
                      <CellValue value={valueAt(column, row)} />
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4">{column.cta}</div>
            </section>
          ))}
        </div>

        {/* What every plan has, once */}
        <div className="border-t px-5 py-5 md:px-6">
          <p className="text-sm font-semibold">On every plan</p>
          <ul className="mt-3 grid gap-x-8 gap-y-3 text-[14px] sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((item) => (
              <li key={item.name} className="flex gap-2.5">
                <Check aria-hidden="true" className="mt-[3px] h-4 w-4 shrink-0 text-ok" />
                <span>
                  <span className="font-medium">{item.name}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {pro && (
        <p className="mt-4 text-[13px] text-muted-foreground">
          {pro.name} lasts {pro.days} days and never renews. See the{" "}
          <Link href="/terms" className="text-link hover:underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/refund-policy" className="text-link hover:underline">
            refund policy
          </Link>
          .
        </p>
      )}
    </Section>
  );
}
