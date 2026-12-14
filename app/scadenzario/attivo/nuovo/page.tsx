import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { ReceivableForm } from "../ReceivableForm";

export const dynamic = "force-dynamic";

export default async function NuovoReceivablePage() {
  const companyId = await requireActiveCompanyId();
  const counterparties = await prisma.counterparty.findMany({
    where: { companyId, type: "cliente" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Nuovo credito</h1>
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
          {counterparties.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Nessun cliente censito. Aggiungi prima una{" "}
              <Link href="/controparti/nuova" className="underline">
                controparte
              </Link>{" "}
              di tipo &quot;cliente&quot;.
            </p>
          ) : (
            <ReceivableForm counterparties={counterparties} />
          )}
        </div>
      </Card>
    </div>
  );
}
