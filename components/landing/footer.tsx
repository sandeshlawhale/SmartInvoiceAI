import Link from "next/link";
import { Scissors } from "lucide-react";
import { Brand } from "@/components/brand";
import { container } from "@/components/landing/section";
import { FOOTER_LINKS, SOCIAL_LINKS } from "@/constants/links";
import { cn } from "@/lib/utils";

function LinkColumn({ title, links }: { title: string; links: { name: string; href: string }[] }) {
  return (
    <nav aria-label={title}>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-3 space-y-0.5">
        {links.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              className="inline-block py-1 text-sm text-muted-foreground transition-colors hover:text-foreground max-lg:py-2"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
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

      <div className={cn(container, "grid grid-cols-2 gap-x-8 gap-y-10 pb-10 pt-12 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]")}>
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Brand />
          <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
            GST invoices from one plain sentence. Made for shops, studios and freelancers across India.
          </p>
          <ul className="mt-5 flex gap-1">
            {SOCIAL_LINKS.map(({ name, href, icon: Icon }) => (
              <li key={name}>
                <a
                  href={href}
                  aria-label={name}
                  title={name}
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="grid h-10 w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-lg:h-11 max-lg:w-11"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <LinkColumn title="Product" links={FOOTER_LINKS.product} />
        <LinkColumn title="Company" links={FOOTER_LINKS.company} />
        <LinkColumn title="Legal" links={FOOTER_LINKS.legal} />
      </div>

      <div className={container}>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t py-5 text-[13px] text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Smart Invoice AI · Made in Nagpur, India</p>
          <p className="font-ledger text-xs">E.&nbsp;&amp;&nbsp;O.E. · This page is computer-generated and needs no signature.</p>
        </div>
      </div>
    </footer>
  );
}
