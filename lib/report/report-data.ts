import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNum, formatCurrency } from "@/lib/format";
import { todayUtc } from "@/lib/dates";
import { getBankBalances } from "@/lib/dashboard-data";
import { getAllFacilitiesWithSchedule } from "@/lib/facilities-data";
import { getSupplierExposures } from "@/lib/suppliers-data";
import { getOverdueReceivables } from "@/lib/dashboard-data";
import { getAppThresholds } from "@/lib/thresholds";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";

const SCHEDULE_HORIZON_DAYS = 14;

export type ReportBank = { name: string; balance: number | null; date: Date | null };
export type ReportScheduleItem = { counterpartyName: string; amount: number; dueDate: Date };
export type ReportFacility = { bankName: string; type: string; plafond: number; usedAmount: number; pct: number };

export type WeeklyReportData = {
  generatedAt: Date;
  banks: ReportBank[];
  totalLiquidity: number;
  scheduleHorizonDays: number;
  receivables: ReportScheduleItem[];
  payables: ReportScheduleItem[];
  facilities: ReportFacility[];
  alerts: string[];
};

export async function getWeeklyReportData(companyId: string): Promise<WeeklyReportData> {
  const start = todayUtc();
  const horizonEnd = addDays(start, SCHEDULE_HORIZON_DAYS);
  const thresholds = await getAppThresholds(companyId);

  const [balances, facilities, supplierData, overdue, receivables, payables] = await Promise.all([
    getBankBalances(companyId),
    getAllFacilitiesWithSchedule(companyId),
    getSupplierExposures(companyId),
    getOverdueReceivables(companyId, thresholds.receivableOverdueDays.value),
    prisma.receivable.findMany({
      where: { companyId, status: "aperto", dueDate: { gte: start, lte: horizonEnd } },
      include: { counterparty: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.payable.findMany({
      where: { companyId, status: "aperto", dueDate: { gte: start, lte: horizonEnd } },
      include: { counterparty: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  const alerts: string[] = [];

  if (balances.total < thresholds.liquidityMin.value) {
    alerts.push(
      `Liquidità sotto soglia: ${formatCurrency(balances.total)} disponibili, soglia minima ${formatCurrency(thresholds.liquidityMin.value)}.`
    );
  }

  for (const f of facilities) {
    if (f.pct > thresholds.facilityUtilizationMax.value) {
      alerts.push(
        `${f.bankName} · ${FACILITY_TYPE_LABELS[f.type] ?? f.type}: utilizzo al ${f.pct.toFixed(1)}%, oltre la soglia del ${thresholds.facilityUtilizationMax.value}%.`
      );
    }
  }

  if (overdue.count > 0) {
    alerts.push(
      `${overdue.count} credito/i aperto/i scaduto/i da oltre ${thresholds.receivableOverdueDays.value} giorni, per un totale di ${formatCurrency(overdue.total)}.`
    );
  }

  for (const s of supplierData.suppliers) {
    if (s.pct > thresholds.supplierConcentrationMax.value) {
      alerts.push(
        `Concentrazione fornitore: ${s.name} rappresenta il ${s.pct.toFixed(1)}% dei debiti fornitori aperti, oltre la soglia del ${thresholds.supplierConcentrationMax.value}%.`
      );
    }
  }

  return {
    generatedAt: new Date(),
    banks: balances.banks,
    totalLiquidity: balances.total,
    scheduleHorizonDays: SCHEDULE_HORIZON_DAYS,
    receivables: receivables.map((r) => ({
      counterpartyName: r.counterparty.name,
      amount: toNum(r.amount),
      dueDate: r.dueDate,
    })),
    payables: payables.map((p) => ({
      counterpartyName: p.counterparty.name,
      amount: toNum(p.amount),
      dueDate: p.dueDate,
    })),
    facilities: facilities.map((f) => ({
      bankName: f.bankName,
      type: f.type,
      plafond: f.plafond,
      usedAmount: f.usedAmount,
      pct: f.pct,
    })),
    alerts,
  };
}
