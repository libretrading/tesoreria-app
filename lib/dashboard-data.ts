import { addDays, subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";
import { todayUtc, toUtcDateOnly } from "@/lib/dates";
import { estimateWeeklyInterest, REVOLVING_FACILITY_TYPES } from "@/lib/interest";

export type BankBalanceCard = {
  id: string;
  name: string;
  balance: number | null;
  date: Date | null;
};

export async function getBankBalances(companyId: string): Promise<{
  banks: BankBalanceCard[];
  total: number;
}> {
  const banks = await prisma.bank.findMany({ where: { companyId }, orderBy: { name: "asc" } });

  // Un'unica query per tutti gli snapshot (ordinati piu' recenti prima), poi
  // si tiene solo il primo incontrato per banca: evita N round-trip (uno per
  // banca) verso il DB.
  const snapshots = await prisma.bankBalanceSnapshot.findMany({
    where: { companyId },
    orderBy: { date: "desc" },
  });
  const latestByBank = new Map<string, (typeof snapshots)[number]>();
  for (const snapshot of snapshots) {
    if (!latestByBank.has(snapshot.bankId)) latestByBank.set(snapshot.bankId, snapshot);
  }

  const cards: BankBalanceCard[] = banks.map((bank) => {
    const snapshot = latestByBank.get(bank.id);
    return {
      id: bank.id,
      name: bank.name,
      balance: snapshot ? toNum(snapshot.balance) : null,
      date: snapshot?.date ?? null,
    };
  });

  const total = cards.reduce((sum, c) => sum + (c.balance ?? 0), 0);

  return { banks: cards, total };
}

export type FacilityUtilization = {
  totalPlafond: number;
  totalUsed: number;
  available: number;
  pct: number;
  totalWeeklyInterest: number;
  facilities: {
    id: string;
    bankName: string;
    type: string;
    plafond: number;
    usedAmount: number;
  }[];
};

export async function getFacilityUtilization(companyId: string): Promise<FacilityUtilization> {
  const facilities = await prisma.bankFacility.findMany({
    where: { companyId, type: { in: REVOLVING_FACILITY_TYPES } },
    include: { bank: { select: { name: true } } },
    orderBy: [{ bank: { name: "asc" } }, { type: "asc" }],
  });

  const mapped = facilities.map((f) => ({
    id: f.id,
    bankName: f.bank.name,
    type: f.type,
    plafond: toNum(f.plafond),
    usedAmount: toNum(f.usedAmount),
    interestRate: f.interestRate !== null ? toNum(f.interestRate) : null,
  }));

  const totalPlafond = mapped.reduce((sum, f) => sum + f.plafond, 0);
  const totalUsed = mapped.reduce((sum, f) => sum + f.usedAmount, 0);
  const available = totalPlafond - totalUsed;
  const pct = totalPlafond > 0 ? (totalUsed / totalPlafond) * 100 : 0;
  const totalWeeklyInterest = mapped.reduce(
    (sum, f) => sum + estimateWeeklyInterest(f.usedAmount, f.interestRate),
    0
  );

  return { totalPlafond, totalUsed, available, pct, totalWeeklyInterest, facilities: mapped };
}

export type LiquidityPoint = { date: string; total: number };

/** Andamento della liquidita' totale, forward-fillando l'ultimo saldo noto per banca. */
export async function getLiquidityTrend(companyId: string, lookbackDays = 90): Promise<LiquidityPoint[]> {
  const banks = await prisma.bank.findMany({ where: { companyId }, select: { id: true } });
  const since = toUtcDateOnly(subDays(todayUtc(), lookbackDays));

  // Un'unica query per i saldi antecedenti alla finestra (piu' recenti prima),
  // poi si tiene solo il primo incontrato per banca come baseline.
  const priorSnapshots = await prisma.bankBalanceSnapshot.findMany({
    where: { companyId, date: { lt: since } },
    orderBy: { date: "desc" },
  });
  const baselineByBank = new Map<string, (typeof priorSnapshots)[number]>();
  for (const snapshot of priorSnapshots) {
    if (!baselineByBank.has(snapshot.bankId)) baselineByBank.set(snapshot.bankId, snapshot);
  }

  const running = new Map<string, number>();
  for (const bank of banks) {
    const baseline = baselineByBank.get(bank.id);
    running.set(bank.id, baseline ? toNum(baseline.balance) : 0);
  }

  const snapshotsInWindow = await prisma.bankBalanceSnapshot.findMany({
    where: { companyId, date: { gte: since } },
    orderBy: { date: "asc" },
  });

  const byDate = new Map<string, typeof snapshotsInWindow>();
  for (const snapshot of snapshotsInWindow) {
    const key = snapshot.date.toISOString().slice(0, 10);
    const bucket = byDate.get(key);
    if (bucket) bucket.push(snapshot);
    else byDate.set(key, [snapshot]);
  }

  const points: LiquidityPoint[] = [];
  for (const key of [...byDate.keys()].sort()) {
    for (const snapshot of byDate.get(key)!) {
      running.set(snapshot.bankId, toNum(snapshot.balance));
    }
    const total = [...running.values()].reduce((a, b) => a + b, 0);
    points.push({ date: key, total });
  }

  return points;
}

export type CashflowSummary = {
  inflow: number;
  outflow: number;
  loanInstallments: number;
  net: number;
};

export async function getCashflowSummary(companyId: string, days: number): Promise<CashflowSummary> {
  const from = todayUtc();
  const to = addDays(from, days);

  const [receivablesAgg, payablesAgg, loanRows] = await Promise.all([
    prisma.receivable.aggregate({
      _sum: { amount: true },
      where: { companyId, status: "aperto", dueDate: { gte: from, lte: to } },
    }),
    prisma.payable.aggregate({
      _sum: { amount: true },
      where: { companyId, status: "aperto", dueDate: { gte: from, lte: to } },
    }),
    prisma.loanScheduleRow.findMany({
      where: { companyId, paid: false, dueDate: { gte: from, lte: to } },
      select: { principalAmount: true, interestAmount: true },
    }),
  ]);

  const inflow = toNum(receivablesAgg._sum.amount);
  const outflow = toNum(payablesAgg._sum.amount);
  const loanInstallments = loanRows.reduce(
    (sum, row) => sum + toNum(row.principalAmount) + toNum(row.interestAmount),
    0
  );

  return {
    inflow,
    outflow,
    loanInstallments,
    net: inflow - outflow - loanInstallments,
  };
}

export type OverdueReceivable = {
  id: string;
  counterpartyName: string;
  amount: number;
  dueDate: Date;
  daysOverdue: number;
};

/** Crediti aperti scaduti da piu' della soglia configurata (giorni_ritardo_credito). */
export async function getOverdueReceivables(companyId: string, thresholdDays: number): Promise<{
  count: number;
  total: number;
  items: OverdueReceivable[];
}> {
  const today = todayUtc();
  const cutoff = subDays(today, thresholdDays);

  const rows = await prisma.receivable.findMany({
    where: { companyId, status: "aperto", dueDate: { lt: cutoff } },
    include: { counterparty: { select: { name: true } } },
    orderBy: { dueDate: "asc" },
  });

  const items: OverdueReceivable[] = rows.map((r) => ({
    id: r.id,
    counterpartyName: r.counterparty.name,
    amount: toNum(r.amount),
    dueDate: r.dueDate,
    daysOverdue: Math.round((today.getTime() - r.dueDate.getTime()) / 86_400_000),
  }));

  return { count: items.length, total: items.reduce((sum, i) => sum + i.amount, 0), items };
}
