import { FAQS } from "@/constants/faq";
import { CONTACT_EMAIL } from "@/constants/links";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Section, SectionHeading } from "@/components/landing/section";

/** Questions, numbered like the terms and conditions at the foot of an invoice. */
export function FAQ() {
  return (
    <Section id="faq" className="bg-canvas dark:bg-card/40">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <SectionHeading label="Terms & conditions" title="Questions, answered." />
          <p className="mt-6 max-w-[36ch] text-[17px] leading-relaxed text-muted-foreground">
            Something we missed? Write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-link underline-offset-4 hover:underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>

        <Accordion type="single" collapsible className="border-t">
          {FAQS.map((faq, i) => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger className="gap-5 rounded-md py-5 text-left text-[17px] hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-canvas [&>svg]:text-muted-foreground">
                <span className="flex gap-5">
                  <span className="w-6 shrink-0 pt-0.5 font-ledger text-[13px] font-normal text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {faq.question}
                </span>
              </AccordionTrigger>
              <AccordionContent className="pl-11 pr-8 text-[15.5px] leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Section>
  );
}
