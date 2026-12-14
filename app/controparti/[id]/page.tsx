import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { formatCurrency, formatDate, toNum } from "@/lib/format";
import { RECURRING_FREQUENCY_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { deleteCounterparty } from "../actions";
import { CounterpartyForm } from "../CounterpartyForm";

export const dynamic = "force-dynamic";

export default async function ModificaContropartePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();

  const counterparty = await prisma.counterparty.findUnique({
    where: { id, companyId },
    include: {
      _count: { select: { receivables: true, payables: true } },
      recurringItems: { orderBy: { nextDueDate: "asc" } },
    },
  });

  if (!counterparty) notFound();

  const hasReferences = counterparty._count.receivables > 0 || counterparty._count.payables > 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica controparte</h1>
        <Link
          href="/controparti"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alle controparti
        </Link>
      </div>

      <Card>
        <CardTitle>Dati controparte</CardTitle>
        <div className="mt-4">
          <CounterpartyForm
            counterparty={{
              id: counterparty.id,
              type: counterparty.type,
              name: counterparty.name,
              note: counterparty.note,
            }}
          />
        </div>
      </Card>

      {counterparty.recurringItems.length > 0 && (
        <Card>
          <CardTitle>Voci ricorrenti collegate</CardTitle>
          <p className="mt-1 text-xs text-neutral-500">
            Solo informativo: non entra nei calcoli di esposizione/concentrazione.
          </p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Descrizione</th>
                <th className="pb-2 text-right font-medium">Importo</th>
                <th className="pb-2 font-medium">Frequenza</th>
                <th className="pb-2 font-medium">Prossima scadenza</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {counterparty.recurringItems.map((r) => (
                <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                  <td className="py-2">{r.description}</td>
                  <td className="py-2 text-right tabular-nums">
                    {r.type === "entrata" ? "+" : "-"}
                    {formatCurrency(toNum(r.amount))}
                  </td>
                  <td className="py-2 text-neutral-500">
                    {RECURRING_FREQUENCY_LABELS[r.frequency] ?? r.frequency}
                  </td>
                  <td className="py-2 text-neutral-500">{formatDate(r.nextDueDate)}</td>
                  <td className="py-2 text-right">
                    <Link href={`/ricorrenti/${r.id}`} className="text-xs font-medium text-neutral-500 hover:underline">
                      Modifica
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <CardTitle>Elimina controparte</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">
          {hasReferences
            ? `Ha ${counterparty._count.receivables} credito/i e ${counterparty._count.payables} debito/i registrati (anche storici): non può essere eliminata finché esistono.`
            : "L'operazione non è reversibile."}
        </p>
        <div className="mt-3">
          <DeleteButton
            action={deleteCounterparty.bind(null, counterparty.id)}
            confirmMessage={`Eliminare "${counterparty.name}"? L'operazione non è reversibile.`}
            label="Elimina controparte"
            redirectTo="/controparti"
          />
        </div>
      </Card>
    </div>
  );
}
