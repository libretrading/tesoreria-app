import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { formatCurrency, formatDate, toNum } from "@/lib/format";
import { parseDateParam } from "@/lib/dates";
import { BUSINESS_LINE_LABELS, RECEIVABLE_STATUS_LABELS, SERVICE_TYPE_LABELS, serviceTypeOf } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import type { Prisma } from "@/app/generated/prisma/client";
import { deleteReceivable, markReceivableCollected } from "./actions";

export const dynamic = "force-dynamic";

const STATUS_BADGE_CLASS: Record<string, string> = {
  aperto: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  incassato: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  insoluto: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
};

type SearchParams = {
  status?: string;
  from?: string;
  to?: string;
  counterpartyId?: string;
  businessLine?: string;
  groupBy?: string;
};

type ReceivableWithCounterparty = Prisma.ReceivableGetPayload<{
  include: { counterparty: { select: { name: true } } };
}>;

function ReceivableTable({ rows }: { rows: ReceivableWithCounterparty[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-neutral-500">
          <th className="pb-2 font-medium">Cliente</th>
          <th className="pb-2 font-medium">Linea business</th>
          <th className="pb-2 text-right font-medium">Importo</th>
          <th className="pb-2 font-medium">Scadenza</th>
          <th className="pb-2 font-medium">Stato</th>
          <th className="pb-2 font-medium" />
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="py-2">{r.counterparty.name}</td>
            <td className="py-2 text-neutral-500">{BUSINESS_LINE_LABELS[r.businessLine] ?? r.businessLine}</td>
            <td className="py-2 text-right tabular-nums">{formatCurrency(toNum(r.amount))}</td>
            <td className="py-2 text-neutral-500">{formatDate(r.dueDate)}</td>
            <td className="py-2">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[r.status] ?? ""}`}
              >
                {RECEIVABLE_STATUS_LABELS[r.status] ?? r.status}
              </span>
            </td>
            <td className="py-2 text-right">
              <div className="flex justify-end gap-2">
                {r.status === "aperto" && (
                  <form
                    action={async () => {
                      "use server";
                      await markReceivableCollected(r.id);
                    }}
                  >
                    <button type="submit" className="text-xs font-medium text-emerald-600 hover:underline">
                      Segna incassato
                    </button>
                  </form>
                )}
                <Link
                  href={`/scadenzario/attivo/${r.id}`}
                  className="text-xs font-medium text-neutral-500 hover:underline"
                >
                  Modifica
                </Link>
                <DeleteButton
                  action={deleteReceivable.bind(null, r.id)}
                  confirmMessage={`Eliminare il credito verso ${r.counterparty.name} da ${formatCurrency(toNum(r.amount))}? L'operazione non è reversibile.`}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function ScadenzarioAttivoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const companyId = await requireActiveCompanyId();

  const where: Prisma.ReceivableWhereInput = { companyId };
  if (sp.status) where.status = sp.status;
  if (sp.businessLine) where.businessLine = sp.businessLine;
  if (sp.counterpartyId) where.counterpartyId = sp.counterpartyId;
  const from = parseDateParam(sp.from);
  const to = parseDateParam(sp.to);
  if (from || to) {
    where.dueDate = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  const [receivables, counterparties] = await Promise.all([
    prisma.receivable.findMany({
      where,
      include: { counterparty: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.counterparty.findMany({
      where: { companyId, type: "cliente" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const total = receivables.reduce((sum, r) => sum + toNum(r.amount), 0);

  const groupBy = sp.groupBy ?? "";
  const groupKeyOf = (businessLine: string) =>
    groupBy === "businessLine" ? businessLine : groupBy === "serviceType" ? serviceTypeOf(businessLine) : "";
  const groupLabelOf = (key: string) =>
    groupBy === "businessLine" ? (BUSINESS_LINE_LABELS[key] ?? key) : (SERVICE_TYPE_LABELS[key] ?? key);

  const groups = new Map<string, ReceivableWithCounterparty[]>();
  for (const r of receivables) {
    const key = groupKeyOf(r.businessLine);
    const bucket = groups.get(key);
    if (bucket) bucket.push(r);
    else groups.set(key, [r]);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Scadenzario attivo</h1>
        <Link
          href="/scadenzario/attivo/nuovo"
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          + Nuovo credito
        </Link>
      </div>

      <Card>
        <form className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" method="GET">
          <div>
            <label className="block text-xs font-medium text-neutral-500">Stato</label>
            <select
              name="status"
              defaultValue={sp.status ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">Tutti</option>
              {Object.entries(RECEIVABLE_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Cliente</label>
            <select
              name="counterpartyId"
              defaultValue={sp.counterpartyId ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">Tutti</option>
              {counterparties.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Linea business</label>
            <select
              name="businessLine"
              defaultValue={sp.businessLine ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">Tutte</option>
              {Object.entries(BUSINESS_LINE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Scadenza da</label>
            <input
              type="date"
              name="from"
              defaultValue={sp.from ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Scadenza a</label>
            <input
              type="date"
              name="to"
              defaultValue={sp.to ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Raggruppa per</label>
            <select
              name="groupBy"
              defaultValue={sp.groupBy ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">Nessuno</option>
              <option value="businessLine">Linea di business</option>
              <option value="serviceType">Tipo servizio</option>
            </select>
          </div>

          <div className="col-span-2 flex items-end gap-2 sm:col-span-3 lg:col-span-6">
            <button
              type="submit"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Applica filtri
            </button>
            <Link href="/scadenzario/attivo" className="text-sm text-neutral-500 hover:underline">
              Azzera
            </Link>
            <span className="ml-auto text-sm text-neutral-500">
              {receivables.length} risultati · Totale {formatCurrency(total)}
            </span>
          </div>
        </form>
      </Card>

      <Card>
        {receivables.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessun credito trovato con questi filtri.</p>
        ) : groupBy ? (
          <div className="space-y-6">
            {[...groups.entries()].map(([key, rows]) => (
              <div key={key}>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{groupLabelOf(key)}</h3>
                  <span className="text-sm text-neutral-500">
                    {formatCurrency(rows.reduce((sum, r) => sum + toNum(r.amount), 0))}
                  </span>
                </div>
                <ReceivableTable rows={rows} />
              </div>
            ))}
          </div>
        ) : (
          <ReceivableTable rows={receivables} />
        )}
      </Card>
    </div>
  );
}
