import { fontVariables } from "@/components/landing/fonts";
import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";

/** Frame of the public pages: their typefaces, the top bar and the footer. */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${fontVariables} min-h-screen bg-background`}>
      <a
        href="#content"
        className="sr-only z-[60] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="content">{children}</main>
      <Footer />
    </div>
  );
}
