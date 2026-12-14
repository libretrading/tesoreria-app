import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { formatCurrency, toNum } from "@/lib/format";
import { deleteReceivable } from "../actions";
import { ReceivableForm } from "../ReceivableForm";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export default async function ModificaReceivablePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();

  const [receivable, counterparties] = await Promise.all([
    prisma.receivable.findUnique({
      where: { id, companyId },
      include: { counterparty: { select: { name: true } } },
    }),
    prisma.counterparty.findMany({
      where: { companyId, type: "cliente" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!receivable) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica credito</h1>
        <Link
          href="/scadenzario/attivo"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna allo scadenzario
        </Link>
      </div>

      <Card>
        <CardTitle>Dati credito</CardTitle>
        <div className="mt-4">
          <ReceivableForm
            counterparties={counterparties}
            receivable={{
              id: receivable.id,
              counterpartyId: receivable.counterpartyId,
              amount: toNum(receivable.amount),
              dueDate: toDateInputValue(receivable.dueDate)!,
              businessLine: receivable.businessLine,
              status: receivable.status,
              collectedDate: toDateInputValue(receivable.collectedDate),
              note: receivable.note,
            }}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina credito</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">L&apos;operazione non è reversibile.</p>
        <div className="mt-3">
          <DeleteButton
            action={deleteReceivable.bind(null, receivable.id)}
            confirmMessage={`Eliminare il credito verso ${receivable.counterparty.name} da ${formatCurrency(toNum(receivable.amount))}? L'operazione non è reversibile.`}
            label="Elimina credito"
            redirectTo="/scadenzario/attivo"
          />
        </div>
      </Card>
    </div>
  );
}
