import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { COUNTERPARTY_TYPE_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { deleteCounterparty } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = { type?: string };

export default async function ContropartiPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const companyId = await requireActiveCompanyId();

  const counterparties = await prisma.counterparty.findMany({
    where: sp.type ? { companyId, type: sp.type } : { companyId },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: { _count: { select: { receivables: true, payables: true, recurringItems: true } } },
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Controparti</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Anagrafica di clienti e fornitori. Una controparte con crediti o debiti registrati
            (anche storici) non può essere eliminata.
          </p>
        </div>
        <Link
          href="/controparti/nuova"
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          + Nuova controparte
        </Link>
      </div>

      <Card>
        <div className="mb-4 flex gap-2 text-sm">
          <Link
            href="/controparti"
            className={`rounded-md px-3 py-1.5 font-medium ${
              !sp.type
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "border border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
            }`}
          >
            Tutte
          </Link>
          {Object.entries(COUNTERPARTY_TYPE_LABELS).map(([value, label]) => (
            <Link
              key={value}
              href={`/controparti?type=${value}`}
              className={`rounded-md px-3 py-1.5 font-medium ${
                sp.type === value
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "border border-neutral-300 text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {counterparties.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessuna controparte censita.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Ragione sociale</th>
                <th className="pb-2 font-medium">Tipo</th>
                <th className="pb-2 font-medium">Nota</th>
                <th className="pb-2 text-right font-medium">Crediti</th>
                <th className="pb-2 text-right font-medium">Debiti</th>
                <th className="pb-2 text-right font-medium">Ricorrenti</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {counterparties.map((c) => (
                <tr key={c.id}>
                  <td className="py-2">{c.name}</td>
                  <td className="py-2 text-neutral-500">{COUNTERPARTY_TYPE_LABELS[c.type] ?? c.type}</td>
                  <td className="py-2 text-neutral-500">{c.note ?? "—"}</td>
                  <td className="py-2 text-right tabular-nums">{c._count.receivables}</td>
                  <td className="py-2 text-right tabular-nums">{c._count.payables}</td>
                  <td className="py-2 text-right tabular-nums">{c._count.recurringItems}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/controparti/${c.id}`}
                        className="text-xs font-medium text-neutral-500 hover:underline"
                      >
                        Modifica
                      </Link>
                      <DeleteButton
                        action={deleteCounterparty.bind(null, c.id)}
                        confirmMessage={`Eliminare "${c.name}"? L'operazione non è reversibile.`}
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
