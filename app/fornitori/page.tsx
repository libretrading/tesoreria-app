import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { ConcentrationAlert } from "@/components/fornitori/ConcentrationAlert";
import { SupplierBarChart } from "@/components/fornitori/SupplierBarChart";
import { formatCurrency, formatPercent } from "@/lib/format";
import { getSupplierExposures } from "@/lib/suppliers-data";
import { getAppThresholds } from "@/lib/thresholds";
import { requireActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

function paymentDaysLabel(days: number | null): string {
  if (days === null) return "—";
  const rounded = Math.round(days);
  return `${rounded > 0 ? "+" : ""}${rounded} gg`;
}

export default async function FornitoriPage() {
  const companyId = await requireActiveCompanyId();
  const [{ suppliers, totalOpen }, thresholds] = await Promise.all([
    getSupplierExposures(companyId),
    getAppThresholds(companyId),
  ]);
  const threshold = thresholds.supplierConcentrationMax;

  const offenders = suppliers.filter((s) => s.pct > threshold.value);

  const chartData = suppliers
    .filter((s) => s.openTotal > 0)
    .slice(0, 10)
    .map((s) => ({ name: s.name, openTotal: s.openTotal, overThreshold: s.pct > threshold.value }));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <ConcentrationAlert offenders={offenders} threshold={threshold.value} isDefault={threshold.isDefault} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Fornitori</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Totale debiti fornitori aperti {formatCurrency(totalOpen)} · soglia di concentrazione{" "}
            {formatPercent(threshold.value)}
            {threshold.isDefault ? " (default)" : ""}
          </p>
        </div>
        <Link
          href="/controparti?type=fornitore"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Gestisci fornitori
        </Link>
      </div>

      <Card>
        <CardTitle>Primi 10 fornitori per esposizione</CardTitle>
        <div className="mt-4">
          <SupplierBarChart data={chartData} />
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          In rosso: fornitori oltre la soglia di concentrazione configurata.
        </p>
      </Card>

      <Card>
        <CardTitle>Tutti i fornitori</CardTitle>
        {suppliers.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">Nessun fornitore censito.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-500">
                  <th className="pb-2 font-medium">Fornitore</th>
                  <th className="pb-2 text-right font-medium">Debiti aperti</th>
                  <th className="pb-2 text-right font-medium">% sul totale</th>
                  <th className="pb-2 text-right font-medium">Giorni medi pagamento</th>
                  <th className="pb-2 text-right font-medium">Ricorrenti collegate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {suppliers.map((s) => (
                  <tr
                    key={s.id}
                    className={s.pct > threshold.value ? "bg-red-50 dark:bg-red-950/40" : ""}
                  >
                    <td className="py-2">{s.name}</td>
                    <td className="py-2 text-right tabular-nums">{formatCurrency(s.openTotal)}</td>
                    <td
                      className={`py-2 text-right tabular-nums font-medium ${
                        s.pct > threshold.value ? "text-red-600 dark:text-red-400" : ""
                      }`}
                    >
                      {formatPercent(s.pct)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-500">
                      {paymentDaysLabel(s.avgPaymentDays)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-400">
                      {s.recurringCount > 0
                        ? `${s.recurringCount} · ~${formatCurrency(Math.abs(s.recurringAnnualEstimate))}/anno`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-neutral-500">
          Giorni medi pagamento: media di (data pagamento − data scadenza) sui debiti già saldati.
          Negativo = pagato in anticipo, positivo = pagato dopo la scadenza pattuita. &quot;—&quot; se
          non ci sono ancora pagamenti registrati. Ricorrenti collegate: stima annua delle voci
          ricorrenti attive collegate a questo fornitore — puramente informativo, <strong>non</strong>{" "}
          incluso nel totale debiti aperti né nel calcolo di concentrazione.
        </p>
      </Card>
    </div>
  );
}
