import { formatCurrency } from "@/lib/format";

export function AlertBanner({
  totalBalance,
  threshold,
  isDefault,
}: {
  totalBalance: number;
  threshold: number;
  isDefault: boolean;
}) {
  if (totalBalance >= threshold) return null;

  return (
    <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
      <span className="font-semibold">Liquidità sotto soglia:</span>{" "}
      il totale disponibile ({formatCurrency(totalBalance)}) è inferiore alla
      soglia minima di {formatCurrency(threshold)}
      {isDefault ? " (valore di default, nessuna soglia configurata)" : ""}.
    </div>
  );
}
