"use client";

import { useMemo, useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  computeForecast,
  NO_STRESS,
  type ForecastInput,
  type StressParams,
} from "@/lib/forecast-engine";
import { ScenarioChart, type ScenarioChartPoint } from "./ScenarioChart";

type PlainReceivable = { amount: number; dueDate: string };
type PlainPayable = { amount: number; dueDate: string };
type PlainLoanRow = { facilityId: string; dueDate: string; principalAmount: number; interestAmount: number };
type PlainRecurringItem = { type: string; amount: number; frequency: string; nextDueDate: string };
type PlainRevolvingFacility = { facilityId: string; usedAmount: number; interestRate: number | null };
type FacilityOption = { id: string; label: string };

export function ScenarioSimulator({
  start,
  openingBalance,
  minThreshold,
  receivables,
  payables,
  loanRows,
  recurringItems,
  revolvingFacilities,
  facilities,
}: {
  start: string;
  openingBalance: number;
  minThreshold: number;
  receivables: PlainReceivable[];
  payables: PlainPayable[];
  loanRows: PlainLoanRow[];
  recurringItems: PlainRecurringItem[];
  revolvingFacilities: PlainRevolvingFacility[];
  facilities: FacilityOption[];
}) {
  const [revenueChangePct, setRevenueChangePct] = useState(0);
  const [collectionDelayDays, setCollectionDelayDays] = useState(0);
  const [rateIncreaseBps, setRateIncreaseBps] = useState(0);
  const [excludedFacilityIds, setExcludedFacilityIds] = useState<string[]>([]);

  const input: ForecastInput = useMemo(
    () => ({
      start: new Date(start),
      openingBalance,
      minThreshold,
      receivables: receivables.map((r) => ({ amount: r.amount, dueDate: new Date(r.dueDate) })),
      payables: payables.map((p) => ({ amount: p.amount, dueDate: new Date(p.dueDate) })),
      loanRows: loanRows.map((l) => ({
        facilityId: l.facilityId,
        dueDate: new Date(l.dueDate),
        principalAmount: l.principalAmount,
        interestAmount: l.interestAmount,
      })),
      recurringItems: recurringItems.map((i) => ({
        type: i.type,
        amount: i.amount,
        frequency: i.frequency,
        nextDueDate: new Date(i.nextDueDate),
      })),
      revolvingFacilities: revolvingFacilities.map((f) => ({
        facilityId: f.facilityId,
        usedAmount: f.usedAmount,
        interestRate: f.interestRate,
      })),
    }),
    [start, openingBalance, minThreshold, receivables, payables, loanRows, recurringItems, revolvingFacilities]
  );

  const stress: StressParams = useMemo(
    () => ({ revenueChangePct, collectionDelayDays, excludedFacilityIds, rateIncreaseBps }),
    [revenueChangePct, collectionDelayDays, excludedFacilityIds, rateIncreaseBps]
  );

  const baselineWeeks = useMemo(() => computeForecast(input, NO_STRESS), [input]);
  const stressedWeeks = useMemo(() => computeForecast(input, stress), [input, stress]);

  const isStressed =
    revenueChangePct !== 0 ||
    collectionDelayDays !== 0 ||
    rateIncreaseBps !== 0 ||
    excludedFacilityIds.length > 0;

  const toggleFacility = (id: string) => {
    setExcludedFacilityIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetStress = () => {
    setRevenueChangePct(0);
    setCollectionDelayDays(0);
    setRateIncreaseBps(0);
    setExcludedFacilityIds([]);
  };

  const firstNegative = stressedWeeks.find((w) => w.isNegative);
  const firstBelowThreshold = stressedWeeks.find((w) => w.isBelowThreshold);
  const minCumulative = Math.min(...stressedWeeks.map((w) => w.cumulative));
  const minWeek = stressedWeeks.find((w) => w.cumulative === minCumulative) ?? stressedWeeks[0];

  const chartPoints: ScenarioChartPoint[] = stressedWeeks.map((w, i) => ({
    label: formatDate(w.weekEnd),
    baseline: baselineWeeks[i].cumulative,
    stressed: w.cumulative,
    stressedIsNegative: w.isNegative,
    stressedIsBelowThreshold: w.isBelowThreshold,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardTitle>Parametri di stress</CardTitle>
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="flex items-center justify-between text-sm font-medium text-neutral-700 dark:text-neutral-300">
              <span>Variazione ricavi attesi</span>
              <span className="tabular-nums">
                {revenueChangePct > 0 ? "+" : ""}
                {revenueChangePct}%
              </span>
            </label>
            <input
              type="range"
              min={-100}
              max={50}
              step={1}
              value={revenueChangePct}
              onChange={(e) => setRevenueChangePct(Number(e.target.value))}
              className="mt-2 w-full"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Riduce o aumenta proporzionalmente gli incassi previsti dai crediti ancora aperti.
            </p>
          </div>

          <div>
            <label className="flex items-center justify-between text-sm font-medium text-neutral-700 dark:text-neutral-300">
              <span>Ritardo aggiuntivo incassi</span>
              <span className="tabular-nums">{collectionDelayDays} gg</span>
            </label>
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={collectionDelayDays}
              onChange={(e) => setCollectionDelayDays(Number(e.target.value))}
              className="mt-2 w-full"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Sposta in avanti le scadenze dei crediti aperti solo in questa simulazione, senza
              modificare i dati salvati.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Aumento tasso (punti base)
            </label>
            <input
              type="number"
              step={1}
              value={rateIncreaseBps}
              onChange={(e) => setRateIncreaseBps(Number(e.target.value))}
              className="mt-2 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Aumenta il tasso stimato sui fidi conto corrente/SBF in base all&apos;utilizzo
              corrente. Le rate mutuo/leasing restano invariate: usano importi fissi da piano di
              ammortamento, non ricalcolati dal tasso.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Escludi linee (mancato rinnovo)
            </label>
            <div className="mt-2 space-y-1">
              {facilities.length === 0 ? (
                <p className="text-xs text-neutral-500">Nessuna linea di credito censita.</p>
              ) : (
                facilities.map((f) => (
                  <label key={f.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={excludedFacilityIds.includes(f.id)}
                      onChange={() => toggleFacility(f.id)}
                    />
                    {f.label}
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        {isStressed && (
          <button
            type="button"
            onClick={resetStress}
            className="mt-4 text-sm text-neutral-500 hover:underline"
          >
            Azzera parametri
          </button>
        )}
      </Card>

      <Card>
        <CardTitle>Impatto dello scenario stressato</CardTitle>
        {!isStressed ? (
          <p className="mt-3 text-sm text-neutral-500">
            Imposta almeno un parametro di stress qui sopra per vedere l&apos;impatto sulla proiezione.
          </p>
        ) : (
          <div className="mt-3 space-y-2 text-sm">
            {minCumulative < 0 ? (
              <p className="text-red-600 dark:text-red-400">
                <span className="font-semibold">⚠ Il saldo progressivo scende sotto zero</span>{" "}
                a partire dalla settimana del {formatDate(firstNegative!.weekStart)}, con un
                deficit massimo di{" "}
                <span className="font-semibold">{formatCurrency(Math.abs(minCumulative))}</span>{" "}
                nella settimana del {formatDate(minWeek.weekStart)}.
              </p>
            ) : firstBelowThreshold ? (
              <p className="text-amber-600 dark:text-amber-400">
                <span className="font-semibold">⚠ Il saldo progressivo scende sotto la soglia minima</span>{" "}
                ({formatCurrency(minThreshold)}) a partire dalla settimana del{" "}
                {formatDate(firstBelowThreshold.weekStart)}, toccando un minimo di{" "}
                <span className="font-semibold">{formatCurrency(minCumulative)}</span> nella
                settimana del {formatDate(minWeek.weekStart)}.
              </p>
            ) : (
              <p className="text-emerald-600 dark:text-emerald-400">
                Il saldo progressivo resta sopra la soglia minima per tutte le 13 settimane anche
                in questo scenario (minimo {formatCurrency(minCumulative)}).
              </p>
            )}
            <p className="text-neutral-500">
              Saldo a 13 settimane: base {formatCurrency(baselineWeeks[baselineWeeks.length - 1].cumulative)} ·
              stressato {formatCurrency(stressedWeeks[stressedWeeks.length - 1].cumulative)} (differenza{" "}
              {formatCurrency(
                stressedWeeks[stressedWeeks.length - 1].cumulative -
                  baselineWeeks[baselineWeeks.length - 1].cumulative
              )}
              )
            </p>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Saldo progressivo: scenario base vs stressato</CardTitle>
        <div className="mt-4">
          <ScenarioChart points={chartPoints} minThreshold={minThreshold} />
        </div>
      </Card>

      <Card>
        <CardTitle>Dettaglio settimanale</CardTitle>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Settimana</th>
                <th className="pb-2 text-right font-medium">Saldo base</th>
                <th className="pb-2 text-right font-medium">Saldo stressato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {stressedWeeks.map((w, i) => (
                <tr
                  key={w.weekIndex}
                  className={
                    w.isNegative
                      ? "bg-red-50 dark:bg-red-950/40"
                      : w.isBelowThreshold
                        ? "bg-amber-50 dark:bg-amber-950/40"
                        : ""
                  }
                >
                  <td className="py-2 whitespace-nowrap">
                    {formatDate(w.weekStart)} – {formatDate(w.weekEnd)}
                  </td>
                  <td className="py-2 text-right tabular-nums text-neutral-500">
                    {formatCurrency(baselineWeeks[i].cumulative)}
                  </td>
                  <td
                    className={`py-2 text-right font-semibold tabular-nums ${
                      w.isNegative
                        ? "text-red-600 dark:text-red-400"
                        : w.isBelowThreshold
                          ? "text-amber-600 dark:text-amber-400"
                          : ""
                    }`}
                  >
                    {(w.isNegative || w.isBelowThreshold) && "⚠ "}
                    {formatCurrency(w.cumulative)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
