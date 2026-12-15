import { FEATURES } from "@/constants/features";
import { Section } from "@/components/landing/section";
import { cn } from "@/lib/utils";

export function Features() {
  return (
    <Section
      id="features"
      title="Key Features"
      subtitle="Everything you need to manage your invoicing efficiently."
      tinted
    >
      {/* The 1px gaps show the border colour, which draws the dividing lines */}
      <div className="grid gap-px overflow-hidden rounded-[14px] border bg-border md:grid-cols-3">
        {FEATURES.map(({ title, description, icon: Icon, className }) => (
          <div key={title} className={cn("bg-background p-6", className)}>
            <Icon className="h-5 w-5 text-link" />
            <h3 className="mb-1 mt-3.5 font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
