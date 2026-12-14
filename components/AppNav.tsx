"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CompanySwitcher } from "@/components/aziende/CompanySwitcher";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/scadenzario/attivo", label: "Scadenzario attivo" },
  { href: "/scadenzario/passivo", label: "Scadenzario passivo" },
  { href: "/fornitori", label: "Fornitori" },
  { href: "/ricorrenti", label: "Ricorrenti" },
  { href: "/cashflow", label: "Cash flow 13w" },
  { href: "/scenario", label: "Scenario" },
  { href: "/banche", label: "Banche & finanziamenti" },
  { href: "/saldi", label: "Saldi banca" },
  { href: "/controparti", label: "Controparti" },
  { href: "/impostazioni", label: "Impostazioni" },
];

type Company = { id: string; name: string };

export function AppNav({
  companies,
  activeCompanyId,
}: {
  companies: Company[];
  activeCompanyId: string | null;
}) {
  const pathname = usePathname();
  const hasActiveCompany = activeCompanyId !== null;

  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800">
      <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-6 py-3 text-sm">
        <span className="font-semibold whitespace-nowrap">Tesoreria</span>
        <CompanySwitcher companies={companies} activeCompanyId={activeCompanyId} />
        {hasActiveCompany && (
          <div className="flex flex-1 items-center gap-1 overflow-x-auto">
            {LINKS.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 font-medium ${
                    isActive
                      ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                      : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </header>
  );
}
