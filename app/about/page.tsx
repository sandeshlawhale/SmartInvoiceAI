import type { Metadata } from "next";
import { Check, CheckCircle2, Clock, Globe, Github, Linkedin, Mail } from "lucide-react";
import { MarketingShell } from "@/components/landing/shell";
import { FormLabel, Section, SectionHeading, container } from "@/components/landing/section";
import { DemoInvoice } from "@/components/landing/demo-invoice";
import { StartButton } from "@/components/landing/start-button";
import { about } from "@/constants/about";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About · Smart Invoice AI",
  description: about.hero.subheading,
};

const iconMap: Record<string, React.ElementType> = { Mail, Github, Linkedin, Globe };

/** The texts are wrapped by hand in the source: blank lines separate the paragraphs. */
const Paragraphs = ({ text, className }: { text: string; className?: string }) => (
  <div className={cn("max-w-[62ch] space-y-4 text-[17px] leading-relaxed text-muted-foreground", className)}>
    {text
      .trim()
      .split(/\n\s*\n/)
      .map((paragraph) => (
        <p key={paragraph}>{paragraph.replace(/\s*\n\s*/g, " ")}</p>
      ))}
  </div>
);

export default function AboutPage() {
  return (
    <MarketingShell>
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="ledger-ruling pointer-events-none absolute inset-0" />
        <div className={cn(container, "relative pb-16 pt-14 md:pb-24 md:pt-20")}>
          <FormLabel>About</FormLabel>
          <h1 className="mt-6 max-w-[18ch] font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.045em] sm:text-[58px] lg:text-[72px]">
            {about.hero.heading}
          </h1>
          <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-muted-foreground">{about.hero.subheading}</p>
        </div>
      </section>

      <Section className="bg-canvas pt-20 dark:bg-card/40">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <SectionHeading label="Our story" title="Built to take the friction out of billing." />
            <Paragraphs text={about.story} className="mt-6" />
          </div>
          <div className="min-w-0 rounded-[24px] border bg-background/60 p-4 sm:p-7">
            <div className="paper-shadow overflow-hidden rounded-lg">
              <DemoInvoice />
            </div>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading
          label="What it does"
          title="Everything a small business bills with."
          intro="Built for freelancers, shops and studios who would rather be doing the work than writing it up."
        />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {about.whatWeDo.map((item) => (
            <li key={item} className="flex items-start gap-3 bg-background p-6 text-[16px] font-medium">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-link" />
              {item}
            </li>
          ))}
        </ul>
      </Section>

      <Section className="bg-canvas dark:bg-card/40">
        <FormLabel>Our mission</FormLabel>
        <blockquote className="mt-8 max-w-[30ch] font-display text-[30px] font-bold leading-[1.15] tracking-[-0.025em] md:text-[44px]">
          {about.mission.trim().replace(/\s*\n\s*/g, " ")}
        </blockquote>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <FormLabel>Made by</FormLabel>
            <div className="mt-8 flex items-center gap-5">
              <span
                aria-hidden="true"
                className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-info-bg font-display text-[28px] font-bold text-info"
              >
                {about.creator.name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <div>
                <h2 className="font-display text-[30px] font-bold leading-tight tracking-[-0.03em]">{about.creator.name}</h2>
                <p className="text-muted-foreground">Creator and developer</p>
              </div>
            </div>
            <ul className="mt-6 flex gap-2">
              {about.creator.socials.map((social) => {
                const Icon = iconMap[social.icon];
                return (
                  <li key={social.name}>
                    <a
                      href={social.href}
                      title={social.name}
                      aria-label={social.name}
                      {...(social.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="grid h-11 w-11 place-items-center rounded-xl border text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
          <Paragraphs text={about.creator.description} />
        </div>
      </Section>

      <Section className="bg-canvas dark:bg-card/40">
        <SectionHeading label="Roadmap" title="Shipped, and what’s next." />
        <ul className="mt-12 max-w-3xl divide-y overflow-hidden rounded-2xl border bg-background">
          {about.roadmap.map((item) => (
            <li key={item.name} className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="font-medium">{item.name}</span>
              {item.shipped ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-1 text-xs font-medium text-ok">
                  <Check className="h-3.5 w-3.5" />
                  Shipped
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-neu-bg px-2.5 py-1 text-xs font-medium text-neu">
                  <Clock className="h-3.5 w-3.5" />
                  Coming soon
                </span>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section label="Get in touch" className="pb-24 md:pb-32">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[28px] border bg-card p-8 md:flex-row md:items-end md:p-12">
          <div>
            <FormLabel>Get in touch</FormLabel>
            <h2 className="mt-5 font-display text-[34px] font-bold leading-[1.05] tracking-[-0.035em] md:text-[46px]">
              Questions, feedback, or just hello?
            </h2>
            <a
              href={`mailto:${about.contact.email}`}
              className="mt-5 inline-flex items-center gap-2 text-lg text-link underline-offset-4 hover:underline"
            >
              <Mail className="h-4 w-4" />
              {about.contact.email}
            </a>
          </div>
          <StartButton />
        </div>
      </Section>
    </MarketingShell>
  );
}
