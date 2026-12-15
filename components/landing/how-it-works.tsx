import Image from "next/image";
import { HOW_IT_WORKS } from "@/constants/howItWorks";
import { Section } from "@/components/landing/section";

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      title="How It Works"
      subtitle="Create professional invoices in four simple steps."
    >
      {HOW_IT_WORKS.map((step) => (
        <div
          key={step.step}
          className="grid items-center gap-5 border-t py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-12"
        >
          <div>
            <p className="text-sm font-semibold text-link">Step {step.step}</p>
            <h3 className="my-1.5 text-xl font-semibold tracking-tight">{step.title}</h3>
            <p className="text-muted-foreground">{step.description}</p>
          </div>
          <div className="relative aspect-video overflow-hidden rounded-xl border bg-muted">
            {/* Hidden images are lazy, so only the one for the current theme loads */}
            <Image
              src={step.imageLight}
              alt={step.title}
              fill
              sizes="(min-width: 768px) 600px, 100vw"
              className="object-cover object-left-top dark:hidden"
            />
            <Image
              src={step.imageDark}
              alt={step.title}
              fill
              sizes="(min-width: 768px) 600px, 100vw"
              className="hidden object-cover object-left-top dark:block"
            />
          </div>
        </div>
      ))}
    </Section>
  );
}
