import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency, formatDate } from "@/lib/format";
import type { LeverageMetrics, LeverageStatus } from "@/lib/leverage";
import { FinancialSnapshotForm } from "@/app/banche/FinancialSnapshotForm";

const STATUS_STYLES: Record<LeverageStatus, { label: string; className: string }> = {
  ok: {
    label: "OK",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  warning: {
    label: "Attenzione",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  critical: {
    label: "Critico",
    className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
  unavailable: {
    label: "N/D",
    className: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
  },
};

function StatusBadge({ status }: { status: LeverageStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style.className}`}>
      {style.label}
    </span>
  );
}

function RatioCard({
  title,
  ratio,
  status,
  warning,
  critical,
}: {
  title: string;
  ratio: number | null;
  status: LeverageStatus;
  warning: number;
  critical: number;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <CardTitle>{title}</CardTitle>
        <StatusBadge status={status} />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        {ratio === null ? "N/D" : `${ratio.toFixed(2)}x`}
      </p>
      <p className="mt-1 text-xs text-neutral-500">
        Soglie: giallo &gt; {warning}x · rosso &gt; {critical}x
      </p>
    </Card>
  );
}

export function LeverageSection({ metrics }: { metrics: LeverageMetrics }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Leva finanziaria</h2>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card>
          <CardTitle>PFN (posizione finanziaria netta)</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrency(metrics.pfn)}</p>
          <p className="mt-1 text-xs text-neutral-500">
            Debito {formatCurrency(metrics.totalDebt)} − liquidità {formatCurrency(metrics.liquidity)}
          </p>
        </Card>

        <Card>
          <CardTitle>Patrimonio netto</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {metrics.equity === null ? "N/D" : formatCurrency(metrics.equity)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {metrics.financialSnapshotDate
              ? `Al ${formatDate(metrics.financialSnapshotDate)}`
              : "Nessun valore inserito"}
          </p>
        </Card>

        <Card>
          <CardTitle>EBITDA</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {metrics.ebitda === null ? "N/D" : formatCurrency(metrics.ebitda)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {metrics.financialSnapshotDate
              ? `Al ${formatDate(metrics.financialSnapshotDate)}`
              : "Nessun valore inserito"}
          </p>
        </Card>

        <RatioCard
          title="PFN / Patrimonio netto"
          ratio={metrics.pfnEquityRatio}
          status={metrics.pfnEquityStatus}
          warning={metrics.thresholds.pfnEquityWarning}
          critical={metrics.thresholds.pfnEquityCritical}
        />

        <RatioCard
          title="PFN / EBITDA"
          ratio={metrics.pfnEbitdaRatio}
          status={metrics.pfnEbitdaStatus}
          warning={metrics.thresholds.pfnEbitdaWarning}
          critical={metrics.thresholds.pfnEbitdaCritical}
        />
      </div>

      <Card>
        <CardTitle>Aggiorna patrimonio netto / EBITDA</CardTitle>
        <p className="mb-4 mt-1 text-xs text-neutral-500">
          Valori inseriti manualmente, tipicamente ogni trimestre dal bilancio
          o da una situazione contabile provvisoria.
        </p>
        <FinancialSnapshotForm
          defaultEquity={metrics.equity ?? 0}
          defaultEbitda={metrics.ebitda ?? 0}
        />
      </Card>
    </section>
  );
}
