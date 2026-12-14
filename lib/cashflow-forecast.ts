import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";
import { todayUtc } from "@/lib/dates";
import { getBankBalances } from "@/lib/dashboard-data";
import { computeForecast, FORECAST_WEEKS, type WeeklyForecast } from "@/lib/forecast-engine";
import { REVOLVING_FACILITY_TYPES } from "@/lib/interest";
import { getAppThresholds } from "@/lib/thresholds";

export type { WeeklyForecast } from "@/lib/forecast-engine";

export type ThirteenWeekForecast = {
  openingBalance: number;
  minThreshold: number;
  weeks: WeeklyForecast[];
};

export async function getThirteenWeekForecast(companyId: string): Promise<ThirteenWeekForecast> {
  const start = todayUtc();
  const horizonEnd = addDays(start, FORECAST_WEEKS * 7);

  const [balances, thresholds, receivables, payables, loanRows, recurringItems, revolvingFacilities] =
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
        where: { companyId, type: { in: REVOLVING_FACILITY_TYPES } },
        select: { id: true, usedAmount: true, interestRate: true },
      }),
    ]);

  const weeks = computeForecast({
    start,
    openingBalance: balances.total,
    minThreshold: thresholds.liquidityMin.value,
    receivables: receivables.map((r) => ({ amount: toNum(r.amount), dueDate: r.dueDate })),
    payables: payables.map((p) => ({ amount: toNum(p.amount), dueDate: p.dueDate })),
    loanRows: loanRows.map((l) => ({
      facilityId: l.bankFacilityId,
      dueDate: l.dueDate,
      principalAmount: toNum(l.principalAmount),
      interestAmount: toNum(l.interestAmount),
    })),
    recurringItems: recurringItems.map((i) => ({
      type: i.type,
      amount: toNum(i.amount),
      frequency: i.frequency,
      nextDueDate: i.nextDueDate,
    })),
    revolvingFacilities: revolvingFacilities.map((f) => ({
      facilityId: f.id,
      usedAmount: toNum(f.usedAmount),
      interestRate: f.interestRate !== null ? toNum(f.interestRate) : null,
    })),
  });

  return { openingBalance: balances.total, minThreshold: thresholds.liquidityMin.value, weeks };
}
