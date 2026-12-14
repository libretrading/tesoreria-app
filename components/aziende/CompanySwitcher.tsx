"use client";

import Link from "next/link";
import { useTransition } from "react";
import { setActiveCompany } from "@/app/aziende/actions";

type Company = { id: string; name: string };

export function CompanySwitcher({
  companies,
  activeCompanyId,
}: {
  companies: Company[];
  activeCompanyId: string | null;
}) {
  const [isPending, startTransition] = useTransition();

  if (companies.length === 0) {
    return (
      <Link
        href="/aziende/nuova"
        className="whitespace-nowrap rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
      >
        + Crea la tua azienda
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={activeCompanyId ?? ""}
        disabled={isPending}
        onChange={(e) => {
          const companyId = e.target.value;
          startTransition(() => {
            setActiveCompany(companyId);
          });
        }}
        className="rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm font-medium disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900"
      >
        {companies.map((company) => (
          <option key={company.id} value={company.id}>
            {company.name}
          </option>
        ))}
      </select>
      <Link
        href="/aziende"
        className="whitespace-nowrap text-xs font-medium text-neutral-500 hover:underline"
      >
        Gestisci aziende
      </Link>
    </div>
  );
}
