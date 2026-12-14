import { addDays, addMonths } from "date-fns";
import { estimateWeeklyInterest } from "@/lib/interest";

/**
 * Motore di calcolo puro della proiezione a 13 settimane: nessuna
 * dipendenza da Prisma, cosi' puo' essere importato sia lato server
 * (proiezione base in /cashflow) sia lato client (simulatore di scenario
 * in /scenario, dove serve ricalcolare live senza andare al server).
 */

export const FORECAST_WEEKS = 13;

const RECURRING_INTERVAL_MONTHS: Record<string, number> = {
  mensile: 1,
  trimestrale: 3,
  semestrale: 6,
  annuale: 12,
};

/**
 * Proietta le occorrenze di una voce ricorrente tra `start` (incluso) e
 * `horizonEnd` (escluso), avanzando da `nextDueDate` con il proprio
 * intervallo. Se `nextDueDate` e' nel passato la fa avanzare fino alla
 * prima occorrenza utile, cosi' una voce con la data non aggiornata da
 * un po' viene comunque proiettata correttamente in avanti.
 */
export function projectRecurringOccurrences(
  nextDueDate: Date,
  frequency: string,
  start: Date,
  horizonEnd: Date
): Date[] {
  const months = RECURRING_INTERVAL_MONTHS[frequency];
  if (!months) {
    return nextDueDate >= start && nextDueDate < horizonEnd ? [nextDueDate] : [];
  }

  let current = nextDueDate;
  let guard = 0;
  while (current < start && guard < 240) {
    current = addMonths(current, months);
    guard++;
  }

  const occurrences: Date[] = [];
  guard = 0;
  while (current < horizonEnd && guard < 60) {
    occurrences.push(current);
    current = addMonths(current, months);
    guard++;
  }
  return occurrences;
}

export type WeeklyForecast = {
  weekIndex: number;
  weekStart: Date;
  weekEnd: Date;
  inflow: number;
  outflow: number;
  net: number;
  cumulative: number;
  isNegative: boolean;
  isBelowThreshold: boolean;
};

export type ForecastReceivable = { amount: number; dueDate: Date };
export type ForecastPayable = { amount: number; dueDate: Date };
export type ForecastLoanRow = {
  facilityId: string;
  dueDate: Date;
  principalAmount: number;
  interestAmount: number;
};
export type ForecastRecurringItem = {
  type: string;
  amount: number;
  frequency: string;
  nextDueDate: Date;
};

export type ForecastRevolvingFacility = {
  facilityId: string;
  usedAmount: number;
  interestRate: number | null;
};

export type ForecastInput = {
  start: Date;
  openingBalance: number;
  minThreshold: number;
  receivables: ForecastReceivable[];
  payables: ForecastPayable[];
  loanRows: ForecastLoanRow[];
  recurringItems: ForecastRecurringItem[];
  /** fidi conto corrente/SBF: generano una stima di interessi settimanali sull'utilizzato corrente */
  revolvingFacilities: ForecastRevolvingFacility[];
};

export type StressParams = {
  /** variazione % sui ricavi attesi, es. -10 = riduzione del 10% */
  revenueChangePct: number;
  /** giorni di ritardo aggiuntivo applicati alle scadenze dei crediti aperti */
  collectionDelayDays: number;
  /** id delle BankFacility da escludere dal calcolo (simula mancato rinnovo) */
  excludedFacilityIds: string[];
  /** punti base aggiuntivi sul tasso delle linee revolving (conto corrente/SBF) */
  rateIncreaseBps: number;
};

export const NO_STRESS: StressParams = {
  revenueChangePct: 0,
  collectionDelayDays: 0,
  excludedFacilityIds: [],
  rateIncreaseBps: 0,
};

export function computeForecast(input: ForecastInput, stress: StressParams = NO_STRESS): WeeklyForecast[] {
  const {
    start,
    openingBalance,
    minThreshold,
    receivables,
    payables,
    loanRows,
    recurringItems,
    revolvingFacilities,
  } = input;
  const horizonEnd = addDays(start, FORECAST_WEEKS * 7);

  function weekIndexOf(date: Date): number {
    return Math.floor((date.getTime() - start.getTime()) / (7 * 86_400_000));
  }

  const inflowByWeek = new Array<number>(FORECAST_WEEKS).fill(0);
  const outflowByWeek = new Array<number>(FORECAST_WEEKS).fill(0);

  const revenueMultiplier = 1 + stress.revenueChangePct / 100;

  for (const r of receivables) {
    const adjustedDueDate =
      stress.collectionDelayDays !== 0 ? addDays(r.dueDate, stress.collectionDelayDays) : r.dueDate;
    const idx = weekIndexOf(adjustedDueDate);
    if (idx >= 0 && idx < FORECAST_WEEKS) inflowByWeek[idx] += r.amount * revenueMultiplier;
  }

  for (const p of payables) {
    const idx = weekIndexOf(p.dueDate);
    if (idx >= 0 && idx < FORECAST_WEEKS) outflowByWeek[idx] += p.amount;
  }

  for (const l of loanRows) {
    if (stress.excludedFacilityIds.includes(l.facilityId)) continue;
    const idx = weekIndexOf(l.dueDate);
    if (idx >= 0 && idx < FORECAST_WEEKS) outflowByWeek[idx] += l.principalAmount + l.interestAmount;
  }

  for (const item of recurringItems) {
    const occurrences = projectRecurringOccurrences(item.nextDueDate, item.frequency, start, horizonEnd);
    for (const occurrence of occurrences) {
      const idx = weekIndexOf(occurrence);
      if (idx < 0 || idx >= FORECAST_WEEKS) continue;
      if (item.type === "entrata") inflowByWeek[idx] += item.amount;
      else outflowByWeek[idx] += item.amount;
    }
  }

  // interessi stimati su fidi revolving (conto corrente/SBF): utilizzo assunto costante nel periodo
  let weeklyInterest = 0;
  for (const f of revolvingFacilities) {
    if (stress.excludedFacilityIds.includes(f.facilityId)) continue;
    const stressedRate = f.interestRate !== null ? f.interestRate + stress.rateIncreaseBps / 100 : null;
    weeklyInterest += estimateWeeklyInterest(f.usedAmount, stressedRate);
  }
  if (weeklyInterest > 0) {
    for (let i = 0; i < FORECAST_WEEKS; i++) outflowByWeek[i] += weeklyInterest;
  }

  const weeks: WeeklyForecast[] = [];
  let cumulative = openingBalance;
  for (let i = 0; i < FORECAST_WEEKS; i++) {
    const inflow = inflowByWeek[i];
    const outflow = outflowByWeek[i];
    const net = inflow - outflow;
    cumulative += net;
    weeks.push({
      weekIndex: i,
      weekStart: addDays(start, i * 7),
      weekEnd: addDays(start, i * 7 + 6),
      inflow,
      outflow,
      net,
      cumulative,
      isNegative: cumulative < 0,
      isBelowThreshold: cumulative < minThreshold,
    });
  }

  return weeks;
}
