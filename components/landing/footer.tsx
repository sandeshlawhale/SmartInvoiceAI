import Link from "next/link";
import { FOOTER_LINKS, SOCIAL_LINKS } from "@/constants/links";
import { Mail, MapPin } from "lucide-react";

const iconMap: { [key: string]: React.ElementType } = {
  Mail,
  MapPin,
};

const LinkColumn = ({ title, links }: { title: string; links: { name: string; href: string }[] }) => (
  <div>
    <h3 className="mb-3 text-sm font-semibold text-white">{title}</h3>
    <ul>
      {links.map((link) => (
        <li key={link.name}>
          <Link href={link.href} className="inline-block py-1.5 hover:text-white">
            {link.name}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export function Footer() {
  return (
    <footer className="overflow-hidden bg-[#0b1220] pt-14 text-sm text-slate-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-[2fr_1fr_1fr_1.6fr]">
          <div className="max-sm:col-span-2">
            <h2 className="mb-2.5 text-[22px] font-semibold leading-tight text-white">
              Smart Invoicing for
              <br />
              Modern Businesses
            </h2>
            <p className="max-w-[38ch]">
              Streamline your billing process with AI-powered automation. Create, track, and manage
              invoices effortlessly.
            </p>
            <div className="mt-4 flex gap-2">
              {SOCIAL_LINKS.map(({ name, href, icon: Icon }) => (
                <Link
                  key={name}
                  href={href}
                  aria-label={name}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700 hover:bg-slate-800 hover:text-white max-lg:h-11 max-lg:w-11"
                >
                  <Icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>
          <LinkColumn title="Product" links={FOOTER_LINKS.product} />
          <LinkColumn title="Company" links={FOOTER_LINKS.company} />
          <div className="max-sm:col-span-2">
            <h3 className="mb-3 text-sm font-semibold text-white">Contact</h3>
            <ul>
              {FOOTER_LINKS.contact.map((item) => {
                const Icon = iconMap[item.icon];
                const content = (
                  <>
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.name}
                  </>
                );
                return (
                  <li key={item.name}>
                    {item.href ? (
                      <a href={item.href} className="flex items-center gap-2 py-1.5 hover:text-white">
                        {content}
                      </a>
                    ) : (
                      <span className="flex items-center gap-2 py-1.5">{content}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap justify-between gap-3 border-t border-slate-800 py-5 text-[13px] text-slate-400">
          <p>&copy; {new Date().getFullYear()} SmartInvoiceAi. All rights reserved.</p>
          <div className="flex gap-5">
            {FOOTER_LINKS.legal.map((link) => (
              <Link key={link.name} href={link.href} className="hover:text-white">
                {link.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="select-none whitespace-nowrap text-center text-[13.2vw] font-bold leading-[0.74] tracking-[-0.045em] text-slate-800"
      >
        SMARTINVOICE
      </p>
    </footer>
  );
}
