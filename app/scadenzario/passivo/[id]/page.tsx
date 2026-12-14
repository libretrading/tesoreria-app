import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { formatCurrency, toNum } from "@/lib/format";
import { deletePayable } from "../actions";
import { PayableForm } from "../PayableForm";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export default async function ModificaPayablePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();

  const [payable, counterparties] = await Promise.all([
    prisma.payable.findUnique({
      where: { id, companyId },
      include: { counterparty: { select: { name: true } } },
    }),
    prisma.counterparty.findMany({
      where: { companyId, type: "fornitore" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!payable) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica debito</h1>
        <Link
          href="/scadenzario/passivo"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna allo scadenzario
        </Link>
      </div>

      <Card>
        <CardTitle>Dati debito</CardTitle>
        <div className="mt-4">
          <PayableForm
            counterparties={counterparties}
            payable={{
              id: payable.id,
              counterpartyId: payable.counterpartyId,
              amount: toNum(payable.amount),
              dueDate: toDateInputValue(payable.dueDate)!,
              status: payable.status,
              paidDate: toDateInputValue(payable.paidDate),
              note: payable.note,
            }}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina debito</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">L&apos;operazione non è reversibile.</p>
        <div className="mt-3">
          <DeleteButton
            action={deletePayable.bind(null, payable.id)}
            confirmMessage={`Eliminare il debito verso ${payable.counterparty.name} da ${formatCurrency(toNum(payable.amount))}? L'operazione non è reversibile.`}
            label="Elimina debito"
            redirectTo="/scadenzario/passivo"
          />
        </div>
      </Card>
    </div>
  );
}
