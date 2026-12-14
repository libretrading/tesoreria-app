import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency, formatPercent } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { utilizationBarColor } from "@/lib/thresholds";
import type { FacilityUtilization } from "@/lib/dashboard-data";

export function FacilityUtilizationCard({
  data,
  criticalThreshold,
}: {
  data: FacilityUtilization;
  criticalThreshold: number;
}) {
  const pctClamped = Math.min(100, Math.max(0, data.pct));

  return (
    <Card>
      <CardTitle>Utilizzo fidi e anticipo fatture</CardTitle>

      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className={`h-full rounded-full ${utilizationBarColor(data.pct, criticalThreshold)}`}
          style={{ width: `${pctClamped}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-xs text-neutral-500">Plafond totale</p>
          <p className="font-medium tabular-nums">{formatCurrency(data.totalPlafond)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Utilizzato ({formatPercent(data.pct)})</p>
          <p className="font-medium tabular-nums">{formatCurrency(data.totalUsed)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Disponibile</p>
          <p className="font-medium tabular-nums">{formatCurrency(data.available)}</p>
        </div>
      </div>

      {data.totalWeeklyInterest > 0 && (
        <p className="mt-3 text-xs text-neutral-500">
          Interessi stimati su questo utilizzo: ~{formatCurrency(data.totalWeeklyInterest)}/settimana
          (~{formatCurrency(data.totalWeeklyInterest * 52)}/anno)
        </p>
      )}

      {data.facilities.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800">
          {data.facilities.map((f) => (
            <li key={f.id} className="flex justify-between">
              <span>
                {f.bankName} · {FACILITY_TYPE_LABELS[f.type] ?? f.type}
              </span>
              <span className="tabular-nums">
                {formatCurrency(f.usedAmount)} / {formatCurrency(f.plafond)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
