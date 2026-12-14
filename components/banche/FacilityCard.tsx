import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { formatCurrency, formatDate, formatPercent } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { toAmortizationPoints, type FacilityWithSchedule } from "@/lib/facilities-data";
import { REVOLVING_FACILITY_TYPES } from "@/lib/interest";
import { utilizationBarColor } from "@/lib/thresholds";
import { deleteFacility } from "@/app/banche/actions";
import { AmortizationChart } from "./AmortizationChart";

const AMORTIZING_TYPES = ["mutuo", "leasing"];

export function FacilityCard({
  facility,
  criticalThreshold,
}: {
  facility: FacilityWithSchedule;
  criticalThreshold: number;
}) {
  const pctClamped = Math.min(100, Math.max(0, facility.pct));
  const isAmortizing = AMORTIZING_TYPES.includes(facility.type);
  const isRevolving = REVOLVING_FACILITY_TYPES.includes(facility.type);
  const nextInstallment = facility.scheduleRows.find((r) => !r.paid);

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <CardTitle>{facility.bankName}</CardTitle>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">{FACILITY_TYPE_LABELS[facility.type] ?? facility.type}</p>
            {facility.isAutoSynced && (
              <span
                className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                title="L'utilizzato si aggiorna automaticamente dal saldo del conto corrente quando è negativo"
              >
                sincronizzato dal saldo
              </span>
            )}
          </div>
        </div>
        {facility.interestRate !== null && (
          <span className="text-xs text-neutral-500">{facility.interestRate}% annuo</span>
        )}
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className={`h-full rounded-full ${utilizationBarColor(facility.pct, criticalThreshold)}`}
          style={{ width: `${pctClamped}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-xs text-neutral-500">Plafond</p>
          <p className="font-medium tabular-nums">{formatCurrency(facility.plafond)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Utilizzato ({formatPercent(facility.pct)})</p>
          <p className="font-medium tabular-nums">{formatCurrency(facility.usedAmount)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Disponibile</p>
          <p className="font-medium tabular-nums">{formatCurrency(facility.available)}</p>
        </div>
      </div>

      {isRevolving && facility.weeklyInterestEstimate > 0 && (
        <p className="mt-2 text-xs text-neutral-500">
          Interessi stimati:{" "}
          <span className="font-medium text-neutral-700 dark:text-neutral-300">
            ~{formatCurrency(facility.weeklyInterestEstimate)}/settimana
          </span>{" "}
          (~{formatCurrency(facility.annualInterestEstimate)}/anno su questo utilizzo)
        </p>
      )}

      <div className="mt-2 flex items-center justify-between">
        <p className="text-xs text-neutral-500">
          {facility.endDate ? `Scadenza ${formatDate(facility.endDate)}` : "Nessuna scadenza"}
        </p>
        <div className="flex items-center gap-3">
          <Link
            href={`/banche/linee/${facility.id}`}
            className="text-xs font-medium text-neutral-500 hover:underline"
          >
            Modifica
          </Link>
          <DeleteButton
            action={deleteFacility.bind(null, facility.id)}
            confirmMessage={
              facility.scheduleRows.length > 0
                ? `Eliminare questa linea di credito e le sue ${facility.scheduleRows.length} rate di ammortamento? L'operazione non è reversibile.`
                : "Eliminare questa linea di credito? L'operazione non è reversibile."
            }
          />
        </div>
      </div>

      {isAmortizing && facility.scheduleRows.length > 0 && (
        <div className="mt-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">
          {nextInstallment && (
            <div className="mb-3 rounded-md bg-indigo-50 px-3 py-2 text-sm dark:bg-indigo-950">
              <span className="font-medium">Prossima rata:</span>{" "}
              {formatDate(nextInstallment.dueDate)} ·{" "}
              {formatCurrency(nextInstallment.principalAmount + nextInstallment.interestAmount)}
              <span className="text-neutral-500">
                {" "}
                (capitale {formatCurrency(nextInstallment.principalAmount)} + interessi{" "}
                {formatCurrency(nextInstallment.interestAmount)})
              </span>
            </div>
          )}

          <AmortizationChart points={toAmortizationPoints(facility.scheduleRows)} />

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-neutral-500">
                  <th className="pb-1 font-medium">Scadenza rata</th>
                  <th className="pb-1 text-right font-medium">Capitale residuo</th>
                  <th className="pb-1 text-right font-medium">Quota capitale</th>
                  <th className="pb-1 text-right font-medium">Quota interessi</th>
                  <th className="pb-1 text-right font-medium">Pagata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {facility.scheduleRows.map((row) => (
                  <tr key={row.id} className={row.id === nextInstallment?.id ? "font-semibold" : ""}>
                    <td className="py-1">{formatDate(row.dueDate)}</td>
                    <td className="py-1 text-right tabular-nums">
                      {formatCurrency(row.outstandingPrincipal)}
                    </td>
                    <td className="py-1 text-right tabular-nums">{formatCurrency(row.principalAmount)}</td>
                    <td className="py-1 text-right tabular-nums">{formatCurrency(row.interestAmount)}</td>
                    <td className="py-1 text-right">{row.paid ? "✓" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}
