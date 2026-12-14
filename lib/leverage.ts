import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";
import { getBankBalances } from "@/lib/dashboard-data";

/** Facility che concorrono al debito finanziario nel calcolo della PFN. */
const DEBT_FACILITY_TYPES = ["mutuo", "leasing", "anticipo_fatture_sbf"];

const DEFAULT_THRESHOLDS = {
  pfnEbitdaWarning: 3,
  pfnEbitdaCritical: 4,
  pfnEquityWarning: 2,
  pfnEquityCritical: 3,
};

export type LeverageStatus = "ok" | "warning" | "critical" | "unavailable";

export type LeverageThresholds = {
  pfnEbitdaWarning: number;
  pfnEbitdaCritical: number;
  pfnEquityWarning: number;
  pfnEquityCritical: number;
};

export type LeverageMetrics = {
  pfn: number;
  liquidity: number;
  totalDebt: number;
  equity: number | null;
  ebitda: number | null;
  financialSnapshotDate: Date | null;
  pfnEquityRatio: number | null;
  pfnEquityStatus: LeverageStatus;
  pfnEbitdaRatio: number | null;
  pfnEbitdaStatus: LeverageStatus;
  thresholds: LeverageThresholds;
};

async function getLeverageThresholds(companyId: string): Promise<LeverageThresholds> {
  const rows = await prisma.alertThreshold.findMany({
    where: {
      companyId,
      type: { in: ["pfn_ebitda_warning", "pfn_ebitda_critical", "pfn_equity_warning", "pfn_equity_critical"] },
      active: true,
    },
  });
  const byType = new Map(rows.map((r) => [r.type, toNum(r.value)]));

  return {
    pfnEbitdaWarning: byType.get("pfn_ebitda_warning") ?? DEFAULT_THRESHOLDS.pfnEbitdaWarning,
    pfnEbitdaCritical: byType.get("pfn_ebitda_critical") ?? DEFAULT_THRESHOLDS.pfnEbitdaCritical,
    pfnEquityWarning: byType.get("pfn_equity_warning") ?? DEFAULT_THRESHOLDS.pfnEquityWarning,
    pfnEquityCritical: byType.get("pfn_equity_critical") ?? DEFAULT_THRESHOLDS.pfnEquityCritical,
  };
}

function statusFor(ratio: number | null, warning: number, critical: number): LeverageStatus {
  if (ratio === null) return "unavailable";
  // PFN <= 0 (o ratio non positivo) significa piu' cassa che debito: nessun rischio di leva
  if (ratio <= 0) return "ok";
  if (ratio > critical) return "critical";
  if (ratio > warning) return "warning";
  return "ok";
}

export async function getLeverageMetrics(companyId: string): Promise<LeverageMetrics> {
  const [balances, facilities, latestFinancials, thresholds] = await Promise.all([
    getBankBalances(companyId),
    prisma.bankFacility.findMany({
      where: { companyId, type: { in: DEBT_FACILITY_TYPES } },
      select: { usedAmount: true },
    }),
    prisma.financialSnapshot.findFirst({ where: { companyId }, orderBy: { date: "desc" } }),
    getLeverageThresholds(companyId),
  ]);

  const totalDebt = facilities.reduce((sum, f) => sum + toNum(f.usedAmount), 0);
  const liquidity = balances.total;
  const pfn = totalDebt - liquidity;

  const equity = latestFinancials ? toNum(latestFinancials.equity) : null;
  const ebitda = latestFinancials ? toNum(latestFinancials.ebitda) : null;

  const pfnEquityRatio = equity !== null && equity > 0 ? pfn / equity : null;
  const pfnEbitdaRatio = ebitda !== null && ebitda > 0 ? pfn / ebitda : null;

  // patrimonio netto o EBITDA non positivi sono di per se' un campanello d'allarme critico
  const pfnEquityStatus: LeverageStatus =
    equity !== null && equity <= 0
      ? "critical"
      : statusFor(pfnEquityRatio, thresholds.pfnEquityWarning, thresholds.pfnEquityCritical);

  const pfnEbitdaStatus: LeverageStatus =
    ebitda !== null && ebitda <= 0
      ? "critical"
      : statusFor(pfnEbitdaRatio, thresholds.pfnEbitdaWarning, thresholds.pfnEbitdaCritical);

  return {
    pfn,
    liquidity,
    totalDebt,
    equity,
    ebitda,
    financialSnapshotDate: latestFinancials?.date ?? null,
    pfnEquityRatio,
    pfnEquityStatus,
    pfnEbitdaRatio,
    pfnEbitdaStatus,
    thresholds,
  };
}
