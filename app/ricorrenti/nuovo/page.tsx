import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { RecurringItemForm } from "../RecurringItemForm";

export const dynamic = "force-dynamic";

export default async function NuovoRecurringItemPage() {
  const companyId = await requireActiveCompanyId();
  const counterparties = await prisma.counterparty.findMany({
    where: { companyId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, type: true },
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Nuova voce ricorrente</h1>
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
          <RecurringItemForm counterparties={counterparties} />
        </div>
      </Card>
    </div>
  );
}
