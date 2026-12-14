import { Card, CardTitle } from "@/components/ui/Card";
import { ForecastChart } from "@/components/cashflow/ForecastChart";
import { getThirteenWeekForecast } from "@/lib/cashflow-forecast";
import { formatCurrency, formatDate } from "@/lib/format";
import { requireActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

function weekLabel(start: Date, end: Date): string {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

function rowClass(isNegative: boolean, isBelowThreshold: boolean): string {
  if (isNegative) return "bg-red-50 dark:bg-red-950/40";
  if (isBelowThreshold) return "bg-amber-50 dark:bg-amber-950/40";
  return "";
}

function balanceClass(isNegative: boolean, isBelowThreshold: boolean): string {
  if (isNegative) return "text-red-600 dark:text-red-400";
  if (isBelowThreshold) return "text-amber-600 dark:text-amber-400";
  return "";
}

export default async function CashflowPage() {
  const companyId = await requireActiveCompanyId();
  const forecast = await getThirteenWeekForecast(companyId);

  const chartPoints = forecast.weeks.map((w) => ({
    label: formatDate(w.weekEnd),
    cumulative: w.cumulative,
    isNegative: w.isNegative,
    isBelowThreshold: w.isBelowThreshold,
  }));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Cash flow previsionale · 13 settimane</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Saldo di apertura {formatCurrency(forecast.openingBalance)} · soglia minima{" "}
          {formatCurrency(forecast.minThreshold)}
        </p>
      </div>

      <ForecastChart points={chartPoints} minThreshold={forecast.minThreshold} />

      <Card>
        <CardTitle>Dettaglio settimanale</CardTitle>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Settimana</th>
                <th className="pb-2 text-right font-medium">Entrate</th>
                <th className="pb-2 text-right font-medium">Uscite</th>
                <th className="pb-2 text-right font-medium">Netto</th>
                <th className="pb-2 text-right font-medium">Saldo progressivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {forecast.weeks.map((w) => (
                <tr key={w.weekIndex} className={rowClass(w.isNegative, w.isBelowThreshold)}>
                  <td className="py-2 whitespace-nowrap">{weekLabel(w.weekStart, w.weekEnd)}</td>
                  <td className="py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(w.inflow)}
                  </td>
                  <td className="py-2 text-right tabular-nums text-red-600 dark:text-red-400">
                    -{formatCurrency(w.outflow)}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {w.net >= 0 ? "+" : ""}
                    {formatCurrency(w.net)}
                  </td>
                  <td
                    className={`py-2 text-right font-semibold tabular-nums ${balanceClass(
                      w.isNegative,
                      w.isBelowThreshold
                    )}`}
                  >
                    {(w.isNegative || w.isBelowThreshold) && "⚠ "}
                    {formatCurrency(w.cumulative)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-neutral-500">
          ⚠ in rosso: saldo progressivo negativo. ⚠ in giallo: saldo sotto la soglia minima
          configurata ma ancora positivo. Le uscite includono una stima di interessi passivi su
          conto corrente e anticipo fatture, calcolata su utilizzo corrente × tasso.
        </p>
      </Card>
    </div>
  );
}
