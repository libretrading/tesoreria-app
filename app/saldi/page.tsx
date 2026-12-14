import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { getAllFacilitiesWithSchedule } from "@/lib/facilities-data";
import { formatCurrency, formatDate, toNum } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import { BalanceForm } from "./BalanceForm";
import { FacilityUsageForm } from "./FacilityUsageForm";

export const dynamic = "force-dynamic";

export default async function SaldiPage() {
  const companyId = await requireActiveCompanyId();
  const [banks, facilities, recentSnapshots] = await Promise.all([
    prisma.bank.findMany({ where: { companyId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getAllFacilitiesWithSchedule(companyId),
    prisma.bankBalanceSnapshot.findMany({
      where: { companyId },
      orderBy: { date: "desc" },
      take: 15,
      include: { bank: { select: { name: true } } },
    }),
  ]);

  const editableFacilities = facilities.filter((f) => !f.isAutoSynced);
  const autoSyncedFacilities = facilities.filter((f) => f.isAutoSynced);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Aggiorna saldi</h1>
        <Link
          href="/"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alla dashboard
        </Link>
      </div>

      <Card>
        <CardTitle>Saldo banca</CardTitle>
        <p className="mb-4 mt-1 text-xs text-neutral-500">
          Inserisci il saldo di una banca a una data. È l&apos;unico dato che
          alimenta la liquidità totale e il grafico di andamento.
        </p>
        <BalanceForm banks={banks} />
      </Card>

      <Card>
        <CardTitle>Utilizzo linee di credito</CardTitle>
        <p className="mb-4 mt-1 text-xs text-neutral-500">
          Aggiorna quanto è attualmente utilizzato di ciascuna linea —
          anticipo fatture SBF, o capitale residuo per mutuo/leasing. Vedi{" "}
          <Link href="/banche" className="underline">
            Banche &amp; finanziamenti
          </Link>{" "}
          per il dettaglio completo.
        </p>
        {autoSyncedFacilities.length > 0 && (
          <p className="mb-4 rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-950 dark:text-sky-200">
            {autoSyncedFacilities
              .map((f) => `${f.bankName} · ${FACILITY_TYPE_LABELS[f.type] ?? f.type}`)
              .join(", ")}{" "}
            si aggiorna/aggiornano da soli in base al saldo banca (se negativo, quello è lo
            scoperto utilizzato) — non compare/compaiono qui sotto.
          </p>
        )}
        {editableFacilities.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Tutte le linee di credito sono sincronizzate automaticamente.
          </p>
        ) : (
          <FacilityUsageForm facilities={editableFacilities} />
        )}
      </Card>

      <Card>
        <CardTitle>Ultimi saldi inseriti</CardTitle>
        {recentSnapshots.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">Nessun saldo inserito.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Banca</th>
                <th className="pb-2 font-medium">Data</th>
                <th className="pb-2 pr-0 text-right font-medium">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {recentSnapshots.map((s) => (
                <tr key={s.id}>
                  <td className="py-2">{s.bank.name}</td>
                  <td className="py-2 text-neutral-500">{formatDate(s.date)}</td>
                  <td className="py-2 text-right tabular-nums">
                    {formatCurrency(toNum(s.balance))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
