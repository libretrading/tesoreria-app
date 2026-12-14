import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/format";
import type { CashflowSummary } from "@/lib/dashboard-data";

function NetAmount({ net }: { net: number }) {
  const color = net >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
  const sign = net > 0 ? "+" : "";
  return (
    <p className={`text-2xl font-semibold tabular-nums ${color}`}>
      {sign}
      {formatCurrency(net)}
    </p>
  );
}

function Block({
  label,
  data,
  className = "",
}: {
  label: string;
  data: CashflowSummary;
  className?: string;
}) {
  return (
    <div className={`flex-1 ${className}`}>
      <p className="text-xs text-neutral-500">{label}</p>
      <NetAmount net={data.net} />
      <dl className="mt-3 space-y-1 text-xs text-neutral-500">
        <div className="flex justify-between">
          <dt>Incassi attesi (crediti)</dt>
          <dd className="tabular-nums text-neutral-700 dark:text-neutral-300">
            +{formatCurrency(data.inflow)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt>Pagamenti attesi (debiti)</dt>
          <dd className="tabular-nums text-neutral-700 dark:text-neutral-300">
            -{formatCurrency(data.outflow)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt>Rate mutuo/leasing in scadenza</dt>
          <dd className="tabular-nums text-neutral-700 dark:text-neutral-300">
            -{formatCurrency(data.loanInstallments)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function CashflowSummaryCard({
  next7,
  next30,
}: {
  next7: CashflowSummary;
  next30: CashflowSummary;
}) {
  return (
    <Card>
      <CardTitle>Flusso di cassa atteso</CardTitle>
      <div className="mt-3 flex flex-col gap-6 sm:flex-row sm:divide-x sm:divide-neutral-100 dark:sm:divide-neutral-800">
        <Block label="Prossimi 7 giorni" data={next7} />
        <Block label="Prossimi 30 giorni" data={next30} className="sm:pl-6" />
      </div>
    </Card>
  );
}
