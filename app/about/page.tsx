import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { CallToAction, Section, ctaButton } from "@/components/landing/section";
import { DemoInvoice } from "@/components/landing/demo-invoice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { about } from "@/constants/about";
import { CheckCircle2, Mail, Github, Linkedin, Globe } from "lucide-react";
import Link from "next/link";

const iconMap: { [key: string]: React.ElementType } = {
  Mail,
  Github,
  Linkedin,
  Globe,
};

/** The texts are wrapped by hand in the source: blank lines separate the paragraphs. */
const Paragraphs = ({ text }: { text: string }) => (
  <div className="max-w-[64ch] space-y-3.5 text-muted-foreground">
    {text
      .trim()
      .split(/\n\s*\n/)
      .map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
  </div>
);

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main>
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-[72px]">
          <h1 className="text-[40px] font-bold leading-[1.06] tracking-[-0.035em] md:text-6xl">
            {about.hero.heading}
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">{about.hero.subheading}</p>
        </section>

        <Section tinted>
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
            <div>
              <h2 className="mb-4 text-[26px] font-bold leading-tight tracking-tight md:text-4xl">
                Our Story
              </h2>
              <Paragraphs text={about.story} />
            </div>
            <div className="min-w-0 rounded-2xl bg-desk p-4 sm:p-6">
              <DemoInvoice />
            </div>
          </div>
        </Section>

        <Section
          title="What We Do"
          subtitle="Empowering you with tools to manage your business finances."
        >
          <ul className="grid gap-px overflow-hidden rounded-[14px] border bg-border md:grid-cols-2 lg:grid-cols-3">
            {about.whatWeDo.map((item) => (
              <li key={item} className="flex items-start gap-3 bg-background p-6 font-medium">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-link" />
                {item}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Our Mission" tinted>
          <p className="-mt-5 max-w-[56ch] text-xl leading-normal">{about.mission.trim()}</p>
        </Section>

        <Section>
          <div className="flex flex-wrap items-start gap-8">
            <span
              aria-hidden="true"
              className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-info-bg text-[32px] font-semibold text-info"
            >
              {about.creator.name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </span>
            <div className="min-w-0 flex-[1_1_320px]">
              <h2 className="text-[26px] font-bold leading-tight tracking-tight md:text-4xl">
                {about.creator.name}
              </h2>
              <p className="mb-3.5 mt-1 font-medium text-muted-foreground">Creator & Developer</p>
              <Paragraphs text={about.creator.description} />
              <div className="mt-5 flex gap-2">
                {about.creator.socials.map((social) => {
                  const Icon = iconMap[social.icon];
                  return (
                    <Button key={social.name} variant="outline" size="icon" asChild>
                      <Link
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={social.name}
                        aria-label={social.name}
                      >
                        <Icon className="h-4 w-4" />
                      </Link>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </Section>

        <Section title="Roadmap" subtitle="What’s coming next for Smart AI Invoice." tinted>
          <Card className="max-w-2xl">
            <ul className="divide-y">
              {about.roadmap.map((item) => {
                const [name, when] = item.split(" — ");
                return (
                  <li key={item} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <span className="font-medium">{name}</span>
                    {when && (
                      <span className="whitespace-nowrap rounded-full bg-neu-bg px-2 py-0.5 text-xs font-medium text-neu">
                        {when}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </Section>

        <Section>
          <CallToAction
            title="Get in Touch"
            text="Have questions, feedback, or just want to say hi?"
          >
            <Button size="lg" className={ctaButton} asChild>
              <Link href={`mailto:${about.contact.email}`}>
                <Mail className="h-4 w-4" />
                {about.contact.email}
              </Link>
            </Button>
          </CallToAction>
        </Section>
      </main>
      <Footer />
    </div>
  );
}
