import { addDays } from "date-fns";
import { ScenarioSimulator } from "@/components/scenario/ScenarioSimulator";
import { getBankBalances } from "@/lib/dashboard-data";
import { todayUtc } from "@/lib/dates";
import { toNum } from "@/lib/format";
import { FORECAST_WEEKS } from "@/lib/forecast-engine";
import { REVOLVING_FACILITY_TYPES } from "@/lib/interest";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getAppThresholds } from "@/lib/thresholds";
import { requireActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

export default async function ScenarioPage() {
  const companyId = await requireActiveCompanyId();
  const start = todayUtc();
  const horizonEnd = addDays(start, FORECAST_WEEKS * 7);

  const [balances, thresholds, receivables, payables, loanRows, recurringItems, facilities, revolvingFacilities] =
    await Promise.all([
      getBankBalances(companyId),
      getAppThresholds(companyId),
      prisma.receivable.findMany({
        where: { companyId, status: "aperto", dueDate: { gte: start, lt: horizonEnd } },
        select: { amount: true, dueDate: true },
      }),
      prisma.payable.findMany({
        where: { companyId, status: "aperto", dueDate: { gte: start, lt: horizonEnd } },
        select: { amount: true, dueDate: true },
      }),
      prisma.loanScheduleRow.findMany({
        where: { companyId, paid: false, dueDate: { gte: start, lt: horizonEnd } },
        select: { bankFacilityId: true, principalAmount: true, interestAmount: true, dueDate: true },
      }),
      prisma.recurringItem.findMany({ where: { companyId, active: true } }),
      prisma.bankFacility.findMany({
        where: { companyId, type: { in: ["mutuo", "leasing"] } },
        include: { bank: { select: { name: true } } },
        orderBy: [{ bank: { name: "asc" } }],
      }),
      prisma.bankFacility.findMany({
        where: { companyId, type: { in: REVOLVING_FACILITY_TYPES } },
        include: { bank: { select: { name: true } } },
        orderBy: [{ bank: { name: "asc" } }],
      }),
    ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Scenario</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Simulatore di stress test sulla proiezione di cassa a 13 settimane. I parametri non
          vengono salvati: cambia i valori per ricalcolare live.
        </p>
      </div>

      <ScenarioSimulator
        start={start.toISOString()}
        openingBalance={balances.total}
        minThreshold={thresholds.liquidityMin.value}
        receivables={receivables.map((r) => ({ amount: toNum(r.amount), dueDate: r.dueDate.toISOString() }))}
        payables={payables.map((p) => ({ amount: toNum(p.amount), dueDate: p.dueDate.toISOString() }))}
        loanRows={loanRows.map((l) => ({
          facilityId: l.bankFacilityId,
          dueDate: l.dueDate.toISOString(),
          principalAmount: toNum(l.principalAmount),
          interestAmount: toNum(l.interestAmount),
        }))}
        recurringItems={recurringItems.map((i) => ({
          type: i.type,
          amount: toNum(i.amount),
          frequency: i.frequency,
          nextDueDate: i.nextDueDate.toISOString(),
        }))}
        revolvingFacilities={revolvingFacilities.map((f) => ({
          facilityId: f.id,
          usedAmount: toNum(f.usedAmount),
          interestRate: f.interestRate !== null ? toNum(f.interestRate) : null,
        }))}
        facilities={[...facilities, ...revolvingFacilities].map((f) => ({
          id: f.id,
          label: `${f.bank.name} · ${FACILITY_TYPE_LABELS[f.type] ?? f.type}`,
        }))}
      />
    </div>
  );
}
