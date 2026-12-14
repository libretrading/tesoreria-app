import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { deleteCompany } from "../actions";
import { CompanyForm } from "../CompanyForm";

export const dynamic = "force-dynamic";

export default async function ModificaAziendaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      _count: { select: { banks: true, counterparties: true, recurringItems: true } },
    },
  });

  if (!company) notFound();

  const parts: string[] = [];
  if (company._count.banks > 0) parts.push(`${company._count.banks} banche`);
  if (company._count.counterparties > 0) parts.push(`${company._count.counterparties} controparti`);
  if (company._count.recurringItems > 0) parts.push(`${company._count.recurringItems} voci ricorrenti`);
  const impactNote =
    parts.length > 0
      ? `Verranno eliminati anche tutti i dati collegati (${parts.join(", ")}, oltre a scadenzario, saldi e soglie). L'operazione non è reversibile.`
      : "L'operazione non è reversibile.";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Modifica azienda</h1>
        <Link
          href="/aziende"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alle aziende
        </Link>
      </div>

      <Card>
        <CardTitle>Dati azienda</CardTitle>
        <div className="mt-4">
          <CompanyForm company={{ id: company.id, name: company.name, note: company.note }} />
        </div>
      </Card>

      <Card>
        <CardTitle>Elimina azienda</CardTitle>
        <p className="mt-2 text-xs text-neutral-500">{impactNote}</p>
        <div className="mt-3">
          <DeleteButton
            action={deleteCompany.bind(null, company.id)}
            confirmMessage={`Eliminare "${company.name}"? ${impactNote}`}
            label="Elimina azienda"
            redirectTo="/aziende"
          />
        </div>
      </Card>
    </div>
  );
}
