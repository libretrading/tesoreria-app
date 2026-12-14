import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { prisma } from "@/lib/prisma";
import { CompanyForm } from "../CompanyForm";

export const dynamic = "force-dynamic";

export default async function NuovaAziendaPage() {
  const hasCompanies = (await prisma.company.count()) > 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {hasCompanies ? "Nuova azienda" : "Benvenuto: crea la tua prima azienda"}
        </h1>
        {hasCompanies && (
          <Link
            href="/aziende"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            ← Torna alle aziende
          </Link>
        )}
      </div>

      {!hasCompanies && (
        <p className="text-sm text-neutral-500">
          Per iniziare a usare la tesoreria devi creare almeno un&apos;azienda. Potrai
          aggiungerne altre in seguito e passare dall&apos;una all&apos;altra in qualsiasi momento.
        </p>
      )}

      <Card>
        <CardTitle>Dati azienda</CardTitle>
        <div className="mt-4">
          <CompanyForm />
        </div>
      </Card>
    </div>
  );
}
