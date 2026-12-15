import Link from "next/link";
import { Check } from "lucide-react";
import { PRICING_PLANS } from "@/constants/pricing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/landing/section";
import { cn } from "@/lib/utils";

export function Pricing() {
  return (
    <Section
      id="pricing"
      title="Simple Pricing"
      subtitle="Start for free and upgrade as you grow."
      tinted
    >
      <div className="grid gap-5 md:grid-cols-3">
        {PRICING_PLANS.map((plan) => (
          <Card
            key={plan.name}
            className={cn("flex flex-col gap-5 p-6", plan.active && "border-primary ring-1 ring-primary")}
          >
            <div>
              <h3 className="font-semibold capitalize">{plan.name.toLowerCase()}</h3>
              <p className="mt-2">
                <span className="text-[34px] font-bold leading-tight tracking-tight">{plan.price}</span>{" "}
                <span className="text-muted-foreground">{plan.period}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
            </div>
            <ul className="space-y-2.5 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-link" />
                  {feature}
                </li>
              ))}
            </ul>
            {plan.active ? (
              <Button className="mt-auto w-full" asChild>
                <Link href="/register">{plan.buttonText}</Link>
              </Button>
            ) : (
              <Button className="mt-auto w-full" variant="outline" disabled>
                {plan.buttonText}
              </Button>
            )}
          </Card>
        ))}
      </div>
    </Section>
  );
}
