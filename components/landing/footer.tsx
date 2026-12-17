import Link from "next/link";
import { Scissors } from "lucide-react";
import { Brand } from "@/components/brand";
import { container } from "@/components/landing/section";
import { CONTACT_EMAIL, FOOTER_LINKS, SOCIAL_LINKS } from "@/constants/links";
import { LEGAL_LINKS } from "@/constants/legal";
import { cn } from "@/lib/utils";

function LinkColumn({ title, links }: { title: string; links: { name: string; href: string }[] }) {
  return (
    <div>
      <h3 className="font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{title}</h3>
      <ul className="mt-4 space-y-1">
        {links.map((link) => (
          <li key={link.name}>
            <Link href={link.href} className="inline-block py-1.5 text-[15px] transition-colors hover:text-link">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The page ends like a receipt book: a counterfoil below a perforated line. */
export function Footer() {
  return (
    <footer className="bg-canvas dark:bg-card">
      <div aria-hidden="true" className="relative h-6">
        <div className="perforation absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2" />
        <div className={cn(container, "relative flex h-full items-center")}>
          <Scissors className="h-4 w-4 -rotate-90 bg-canvas text-muted-foreground dark:bg-card" />
        </div>
      </div>

      <div className={cn(container, "grid grid-cols-2 gap-10 pb-10 pt-14 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]")}>
        <div className="col-span-2 lg:col-span-1">
          <Brand />
          <p className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-muted-foreground">
            GST invoices from one plain sentence. Made for shops, studios and freelancers across India.
          </p>
        </div>
        <LinkColumn title="Product" links={FOOTER_LINKS.product} />
        <LinkColumn title="Company" links={FOOTER_LINKS.company} />
        <div className="col-span-2 lg:col-span-1">
          <h3 className="font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Contact</h3>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mt-4 inline-block py-1.5 text-[15px] transition-colors hover:text-link">
            {CONTACT_EMAIL}
          </a>
          <ul className="mt-3 flex gap-2">
            {SOCIAL_LINKS.map(({ name, href, icon: Icon }) => (
              <li key={name}>
                <a
                  href={href}
                  aria-label={name}
                  title={name}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="grid h-10 w-10 place-items-center rounded-lg border bg-background text-muted-foreground transition-colors hover:text-foreground max-lg:h-11 max-lg:w-11"
                >
                  <Icon className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={container}>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t py-6 text-[13px] text-muted-foreground">
          <p>
            &copy; {new Date().getFullYear()} Smart Invoice AI · Made in Nagpur, India
          </p>
          <nav aria-label="Policies" className="flex flex-wrap gap-x-5 gap-y-1">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="transition-colors hover:text-link">
                {link.name}
              </Link>
            ))}
          </nav>
          <p className="font-ledger text-xs">E.&nbsp;&amp;&nbsp;O.E. · This page is computer-generated and needs no signature.</p>
        </div>
      </div>
    </footer>
  );
}
