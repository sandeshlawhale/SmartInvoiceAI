import { Brand } from "@/components/brand";
import { InvoiceWall } from "@/components/invoice-wall";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

/** Form on the left, a wall of invoices on the right on wide screens. */
export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex items-center justify-center bg-background px-6 py-10">
        <div className="w-full max-w-[360px]">
          <Brand className="w-fit" />
          <h1 className="mt-6 text-[26px] font-semibold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">{description}</p>
          {children}
        </div>
      </main>
      <div className="sticky top-0 hidden h-screen bg-background p-3 lg:block">
        <InvoiceWall className="rounded-2xl" />
      </div>
    </div>
  );
}
