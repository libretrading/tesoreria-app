import { prisma } from "@/lib/prisma";
import { formatDate, toNum } from "@/lib/format";
import { estimateWeeklyInterest, REVOLVING_FACILITY_TYPES } from "@/lib/interest";

export type FacilityScheduleRow = {
  id: string;
  dueDate: Date;
  outstandingPrincipal: number;
  principalAmount: number;
  interestAmount: number;
  paid: boolean;
};

export type FacilityWithSchedule = {
  id: string;
  bankName: string;
  bankId: string;
  type: string;
  plafond: number;
  usedAmount: number;
  available: number;
  pct: number;
  interestRate: number | null;
  endDate: Date | null;
  scheduleRows: FacilityScheduleRow[];
  /** true se il conto_corrente e' l'unico della sua banca: l'utilizzato si sincronizza dal saldo. */
  isAutoSynced: boolean;
  weeklyInterestEstimate: number;
  annualInterestEstimate: number;
};

export async function getAllFacilitiesWithSchedule(companyId: string): Promise<FacilityWithSchedule[]> {
  const facilities = await prisma.bankFacility.findMany({
    where: { companyId },
    include: {
      bank: { select: { name: true } },
      scheduleRows: { orderBy: { dueDate: "asc" } },
    },
    orderBy: [{ bank: { name: "asc" } }, { type: "asc" }],
  });

  const ccCountByBank = new Map<string, number>();
  for (const f of facilities) {
    if (f.type === "conto_corrente") {
      ccCountByBank.set(f.bankId, (ccCountByBank.get(f.bankId) ?? 0) + 1);
    }
  }

  return facilities.map((f) => {
    const plafond = toNum(f.plafond);
    const usedAmount = toNum(f.usedAmount);
    const interestRate = f.interestRate !== null ? toNum(f.interestRate) : null;
    const isRevolving = REVOLVING_FACILITY_TYPES.includes(f.type);
    const weeklyInterestEstimate = isRevolving ? estimateWeeklyInterest(usedAmount, interestRate) : 0;

    return {
      id: f.id,
      bankName: f.bank.name,
      bankId: f.bankId,
      type: f.type,
      plafond,
      usedAmount,
      available: plafond - usedAmount,
      pct: plafond > 0 ? (usedAmount / plafond) * 100 : 0,
      interestRate,
      endDate: f.endDate,
      scheduleRows: f.scheduleRows.map((r) => ({
        id: r.id,
        dueDate: r.dueDate,
        outstandingPrincipal: toNum(r.outstandingPrincipal),
        principalAmount: toNum(r.principalAmount),
        interestAmount: toNum(r.interestAmount),
        paid: r.paid,
      })),
      isAutoSynced: f.type === "conto_corrente" && ccCountByBank.get(f.bankId) === 1,
      weeklyInterestEstimate,
      annualInterestEstimate: weeklyInterestEstimate * 52,
    };
  });
}

export type AmortizationPoint = {
  date: string;
  label: string;
  outstandingPrincipal: number;
};

export function toAmortizationPoints(rows: FacilityScheduleRow[]): AmortizationPoint[] {
  return rows.map((r) => ({
    date: r.dueDate.toISOString(),
    label: formatDate(r.dueDate),
    outstandingPrincipal: r.outstandingPrincipal,
  }));
}
