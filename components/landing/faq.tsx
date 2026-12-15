import { FAQS } from "@/constants/faq";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Section } from "@/components/landing/section";

export function FAQ() {
  return (
    <Section
      id="faq"
      title="Frequently Asked Questions"
      subtitle="Got questions? We’ve got answers."
    >
      <Accordion type="single" collapsible className="w-full border-t">
        {FAQS.map((faq) => (
          <AccordionItem key={faq.question} value={faq.question}>
            <AccordionTrigger className="gap-4 text-left">{faq.question}</AccordionTrigger>
            <AccordionContent className="max-w-[68ch] text-[15px] text-muted-foreground">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  );
}
