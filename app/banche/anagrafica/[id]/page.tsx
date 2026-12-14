import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { deleteBank } from "../actions";
import { BankForm } from "../BankForm";

export const dynamic = "force-dynamic";

export default async function ModificaBancaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();

  const bank = await prisma.bank.findUnique({
    where: { id, companyId },
    include: { _count: { select: { facilities: true, balanceSnapshots: true } } },
  });

  if (!bank) notFound();

  const parts: string[] = [];
  if (bank._count.facilities > 0) parts.push(`${bank._count.facilities} linee di credito`);
  if (bank._count.balanceSnapshots > 0) parts.push(`${bank._count.balanceSnapshots} saldi storici`);
  const impactNote =
    parts.length > 0
      ? `Verranno eliminati anche ${parts.join(" e ")}. L'operazione non è reversibile.`
      : "L'operazione non è reversibile.";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica banca</h1>
        <Link
          href="/banche/anagrafica"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alle banche
        </Link>
      </div>

      <Card>
        <CardTitle>Dati banca</CardTitle>
        <div className="mt-4">
          <BankForm bank={{ id: bank.id, name: bank.name, note: bank.note }} />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina banca</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">{impactNote}</p>
        <div className="mt-3">
          <DeleteButton
            action={deleteBank.bind(null, bank.id)}
            confirmMessage={`Eliminare "${bank.name}"? ${impactNote}`}
            label="Elimina banca"
            redirectTo="/banche/anagrafica"
          />
        </div>
      </Card>
    </div>
  );
}
