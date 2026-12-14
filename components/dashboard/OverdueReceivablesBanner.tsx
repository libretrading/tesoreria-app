import { formatCurrency } from "@/lib/format";

export function OverdueReceivablesBanner({
  count,
  total,
  thresholdDays,
}: {
  count: number;
  total: number;
  thresholdDays: number;
}) {
  if (count === 0) return null;

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <span className="font-semibold">Crediti a rischio:</span>{" "}
      {count} credit{count === 1 ? "o" : "i"} aperto/i scadut{count === 1 ? "o" : "i"} da oltre{" "}
      {thresholdDays} giorni, per un totale di {formatCurrency(total)}.
    </div>
  );
}
