import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { formatCurrency, formatDate, toNum } from "@/lib/format";
import {
  RECURRING_ANNUAL_MULTIPLIER,
  RECURRING_CATEGORY_LABELS,
  RECURRING_FREQUENCY_LABELS,
  RECURRING_TYPE_LABELS,
} from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import type { Prisma } from "@/app/generated/prisma/client";
import { deleteRecurringItem, toggleRecurringItemActive } from "./actions";

export const dynamic = "force-dynamic";

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  iva: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  ires: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  irap: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  dipendenti: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  altro: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

type SearchParams = { category?: string };

export default async function RicorrentiPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const companyId = await requireActiveCompanyId();

  const where: Prisma.RecurringItemWhereInput = sp.category
    ? { companyId, category: sp.category }
    : { companyId };

  const items = await prisma.recurringItem.findMany({
    where,
    include: { counterparty: { select: { id: true, name: true } } },
    orderBy: [{ active: "desc" }, { nextDueDate: "asc" }],
  });

  // riepilogo annualizzato per categoria, solo voci attive (segno per entrata/uscita)
  const activeItems = await prisma.recurringItem.findMany({ where: { companyId, active: true } });
  const annualByCategory = new Map<string, number>();
  for (const item of activeItems) {
    const multiplier = RECURRING_ANNUAL_MULTIPLIER[item.frequency] ?? 1;
    const signedAmount = (item.type === "entrata" ? 1 : -1) * toNum(item.amount) * multiplier;
    annualByCategory.set(item.category, (annualByCategory.get(item.category) ?? 0) + signedAmount);
  }
  const summaryRows = Object.keys(RECURRING_CATEGORY_LABELS)
    .map((category) => ({ category, annual: annualByCategory.get(category) ?? 0 }))
    .filter((r) => r.annual !== 0);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Voci ricorrenti</h1>
        <Link
          href="/ricorrenti/nuovo"
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          + Nuova voce
        </Link>
      </div>

      {summaryRows.length > 0 && (
        <Card>
          <CardTitle>Stima annua per categoria (voci attive)</CardTitle>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {summaryRows.map((r) => (
              <div key={r.category}>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE_CLASS[r.category] ?? ""}`}
                >
                  {RECURRING_CATEGORY_LABELS[r.category] ?? r.category}
                </span>
                <p
                  className={`mt-1 text-lg font-semibold tabular-nums ${
                    r.annual < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {r.annual > 0 ? "+" : ""}
                  {formatCurrency(r.annual)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <Link
            href="/ricorrenti"
            className={`rounded-md px-3 py-1.5 font-medium ${
              !sp.category
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "border border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
            }`}
          >
            Tutte
          </Link>
          {Object.entries(RECURRING_CATEGORY_LABELS).map(([value, label]) => (
            <Link
              key={value}
              href={`/ricorrenti?category=${value}`}
              className={`rounded-md px-3 py-1.5 font-medium ${
                sp.category === value
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "border border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessuna voce ricorrente trovata.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Descrizione</th>
                <th className="pb-2 font-medium">Categoria</th>
                <th className="pb-2 font-medium">Tipo</th>
                <th className="pb-2 text-right font-medium">Importo</th>
                <th className="pb-2 font-medium">Frequenza</th>
                <th className="pb-2 font-medium">Prossima scadenza</th>
                <th className="pb-2 font-medium">Controparte</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {items.map((item) => (
                <tr key={item.id} className={item.active ? "" : "opacity-50"}>
                  <td className="py-2">{item.description}</td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE_CLASS[item.category] ?? ""}`}
                    >
                      {RECURRING_CATEGORY_LABELS[item.category] ?? item.category}
                    </span>
                  </td>
                  <td className="py-2 text-neutral-500">
                    {RECURRING_TYPE_LABELS[item.type] ?? item.type}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {item.type === "entrata" ? "+" : "-"}
                    {formatCurrency(toNum(item.amount))}
                  </td>
                  <td className="py-2 text-neutral-500">
                    {RECURRING_FREQUENCY_LABELS[item.frequency] ?? item.frequency}
                  </td>
                  <td className="py-2 text-neutral-500">{formatDate(item.nextDueDate)}</td>
                  <td className="py-2 text-neutral-500">
                    {item.counterparty ? (
                      <Link href={`/controparti/${item.counterparty.id}`} className="hover:underline">
                        {item.counterparty.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-2">
                      <form
                        action={async () => {
                          "use server";
                          await toggleRecurringItemActive(item.id, item.active);
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs font-medium text-neutral-500 hover:underline"
                        >
                          {item.active ? "Disattiva" : "Riattiva"}
                        </button>
                      </form>
                      <Link
                        href={`/ricorrenti/${item.id}`}
                        className="text-xs font-medium text-neutral-500 hover:underline"
                      >
                        Modifica
                      </Link>
                      <DeleteButton
                        action={deleteRecurringItem.bind(null, item.id)}
                        confirmMessage={`Eliminare "${item.description}"? L'operazione non è reversibile.`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
