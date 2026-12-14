import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { toNum } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { deleteFacility } from "../../actions";
import { FacilityForm } from "../FacilityForm";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export default async function ModificaLineaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const companyId = await requireActiveCompanyId();

  const [facility, banks] = await Promise.all([
    prisma.bankFacility.findUnique({ where: { id, companyId }, include: { scheduleRows: true } }),
    prisma.bank.findMany({ where: { companyId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!facility) notFound();

  const scheduleCount = facility.scheduleRows.length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica linea di credito</h1>
        <Link
          href="/banche"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna a Banche &amp; finanziamenti
        </Link>
      </div>

      <Card>
        <CardTitle>Dati linea di credito</CardTitle>
        <div className="mt-4">
          <FacilityForm
            banks={banks}
            facility={{
              id: facility.id,
              bankId: facility.bankId,
              type: facility.type,
              plafond: toNum(facility.plafond),
              interestRate: facility.interestRate !== null ? toNum(facility.interestRate) : null,
              startDate: toDateInputValue(facility.startDate)!,
              endDate: toDateInputValue(facility.endDate),
              note: facility.note,
            }}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina linea di credito</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">
          {scheduleCount > 0
            ? `Verranno eliminate anche le ${scheduleCount} rate del piano di ammortamento collegate. L'operazione non è reversibile.`
            : "L'operazione non è reversibile."}
        </p>
        <div className="mt-3">
          <DeleteButton
            action={deleteFacility.bind(null, facility.id)}
            confirmMessage={
              scheduleCount > 0
                ? `Eliminare questa linea di credito e le sue ${scheduleCount} rate di ammortamento? L'operazione non è reversibile.`
                : "Eliminare questa linea di credito? L'operazione non è reversibile."
            }
            label="Elimina linea di credito"
            redirectTo="/banche"
          />
        </div>
      </Card>
    </div>
  );
}
