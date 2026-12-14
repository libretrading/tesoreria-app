import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { toNum } from "@/lib/format";
import { deleteRecurringItem } from "../actions";
import { RecurringItemForm } from "../RecurringItemForm";

export const dynamic = "force-dynamic";

export default async function ModificaRecurringItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();
  const [item, counterparties] = await Promise.all([
    prisma.recurringItem.findUnique({ where: { id, companyId } }),
    prisma.counterparty.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, type: true },
    }),
  ]);

  if (!item) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica voce ricorrente</h1>
        <Link
          href="/ricorrenti"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alle ricorrenti
        </Link>
      </div>

      <Card>
        <CardTitle>Dati voce ricorrente</CardTitle>
        <div className="mt-4">
          <RecurringItemForm
            counterparties={counterparties}
            item={{
              id: item.id,
              description: item.description,
              type: item.type,
              category: item.category,
              amount: toNum(item.amount),
              frequency: item.frequency,
              nextDueDate: item.nextDueDate.toISOString().slice(0, 10),
              counterpartyId: item.counterpartyId,
              note: item.note,
            }}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina voce ricorrente</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">L&apos;operazione non è reversibile.</p>
        <div className="mt-3">
          <DeleteButton
            action={deleteRecurringItem.bind(null, item.id)}
            confirmMessage={`Eliminare "${item.description}"? L'operazione non è reversibile.`}
            label="Elimina voce ricorrente"
            redirectTo="/ricorrenti"
          />
        </div>
      </Card>
    </div>
  );
}
