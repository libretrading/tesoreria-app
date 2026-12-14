import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { FacilityForm } from "../FacilityForm";

export const dynamic = "force-dynamic";

export default async function NuovaLineaPage() {
  const companyId = await requireActiveCompanyId();
  const banks = await prisma.bank.findMany({
    where: { companyId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Nuova linea di credito</h1>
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
          {banks.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Nessuna banca censita. Crea prima una{" "}
              <Link href="/banche/anagrafica/nuova" className="underline">
                banca
              </Link>
              .
            </p>
          ) : (
            <FacilityForm banks={banks} />
          )}
        </div>
      </Card>
    </div>
  );
}
