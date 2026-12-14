import Link from "next/link";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { BankBalanceCards } from "@/components/dashboard/BankBalanceCards";
import { CashflowSummaryCard } from "@/components/dashboard/CashflowSummaryCard";
import { FacilityUtilizationCard } from "@/components/dashboard/FacilityUtilizationCard";
import { LiquidityChart } from "@/components/dashboard/LiquidityChart";
import { OverdueReceivablesBanner } from "@/components/dashboard/OverdueReceivablesBanner";
import {
  getBankBalances,
  getCashflowSummary,
  getFacilityUtilization,
  getLiquidityTrend,
  getOverdueReceivables,
} from "@/lib/dashboard-data";
import { formatCurrency } from "@/lib/format";
import { getAppThresholds } from "@/lib/thresholds";
import { requireActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const companyId = await requireActiveCompanyId();

  const [thresholds, balances, facilityUtilization, liquidityTrend, cashflow7, cashflow30] =
    await Promise.all([
      getAppThresholds(companyId),
      getBankBalances(companyId),
      getFacilityUtilization(companyId),
      getLiquidityTrend(companyId),
      getCashflowSummary(companyId, 7),
      getCashflowSummary(companyId, 30),
    ]);
  // Solo questa dipende dalla soglia risolta sopra: non blocca le altre query in parallelo.
  const overdue = await getOverdueReceivables(companyId, thresholds.receivableOverdueDays.value);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <AlertBanner
        totalBalance={balances.total}
        threshold={thresholds.liquidityMin.value}
        isDefault={thresholds.liquidityMin.isDefault}
      />
      <OverdueReceivablesBanner
        count={overdue.count}
        total={overdue.total}
        thresholdDays={thresholds.receivableOverdueDays.value}
      />

      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-sm text-neutral-500">Liquidità totale disponibile</p>
          <p className="text-4xl font-semibold tabular-nums">
            {formatCurrency(balances.total)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/report"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Esporta report settimanale
          </a>
          <Link
            href="/saldi"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Aggiorna saldi
          </Link>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-neutral-500">Saldi per banca</h2>
        <BankBalanceCards banks={balances.banks} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FacilityUtilizationCard
          data={facilityUtilization}
          criticalThreshold={thresholds.facilityUtilizationMax.value}
        />
        <CashflowSummaryCard next7={cashflow7} next30={cashflow30} />
      </div>

      <LiquidityChart points={liquidityTrend} />
    </div>
  );
}
