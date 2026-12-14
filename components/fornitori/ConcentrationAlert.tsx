import { formatCurrency, formatPercent } from "@/lib/format";

export function ConcentrationAlert({
  offenders,
  threshold,
  isDefault,
}: {
  offenders: { name: string; pct: number; openTotal: number }[];
  threshold: number;
  isDefault: boolean;
}) {
  if (offenders.length === 0) return null;

  return (
    <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
      <span className="font-semibold">Rischio di concentrazione fornitori:</span>{" "}
      {offenders.map((o) => `${o.name} (${formatPercent(o.pct)}, ${formatCurrency(o.openTotal)})`).join(", ")}{" "}
      {offenders.length > 1 ? "superano" : "supera"} la soglia del {formatPercent(threshold)} del totale
      debiti fornitori aperti
      {isDefault ? " (valore di default, nessuna soglia configurata)" : ""}. Se questo fornitore
      stringesse i termini di pagamento, la posizione di cassa dell&apos;azienda ne risentirebbe
      rapidamente.
    </div>
  );
}
