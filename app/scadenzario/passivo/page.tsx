import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { formatCurrency, formatDate, toNum } from "@/lib/format";
import { parseDateParam } from "@/lib/dates";
import { PAYABLE_STATUS_LABELS } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireActiveCompanyId } from "@/lib/company";
import type { Prisma } from "@/app/generated/prisma/client";
import { deletePayable, markPayablePaid } from "./actions";

export const dynamic = "force-dynamic";

const STATUS_BADGE_CLASS: Record<string, string> = {
  aperto: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  pagato: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

type SearchParams = {
  status?: string;
  from?: string;
  to?: string;
  counterpartyId?: string;
};

export default async function ScadenzarioPassivoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const companyId = await requireActiveCompanyId();

  const where: Prisma.PayableWhereInput = { companyId };
  if (sp.status) where.status = sp.status;
  if (sp.counterpartyId) where.counterpartyId = sp.counterpartyId;
  const from = parseDateParam(sp.from);
  const to = parseDateParam(sp.to);
  if (from || to) {
    where.dueDate = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  const [payables, counterparties] = await Promise.all([
    prisma.payable.findMany({
      where,
      include: { counterparty: { select: { name: true } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.counterparty.findMany({
      where: { companyId, type: "fornitore" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const total = payables.reduce((sum, p) => sum + toNum(p.amount), 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Scadenzario passivo</h1>
        <Link
          href="/scadenzario/passivo/nuovo"
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          + Nuovo debito
        </Link>
      </div>

      <Card>
        <form className="grid grid-cols-2 gap-3 sm:grid-cols-4" method="GET">
          <div>
            <label className="block text-xs font-medium text-neutral-500">Stato</label>
            <select
              name="status"
              defaultValue={sp.status ?? ""}
              className="mt-1 w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">Tutti</option>
              {Object.entries(PAYABLE_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500">Fornitore</label>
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

          <div className="col-span-2 flex items-end gap-2 sm:col-span-4">
            <button
              type="submit"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Applica filtri
            </button>
            <Link href="/scadenzario/passivo" className="text-sm text-neutral-500 hover:underline">
              Azzera
            </Link>
            <span className="ml-auto text-sm text-neutral-500">
              {payables.length} risultati · Totale {formatCurrency(total)}
            </span>
          </div>
        </form>
      </Card>

      <Card>
        {payables.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessun debito trovato con questi filtri.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Fornitore</th>
                <th className="pb-2 text-right font-medium">Importo</th>
                <th className="pb-2 font-medium">Scadenza</th>
                <th className="pb-2 font-medium">Stato</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {payables.map((p) => (
                <tr key={p.id}>
                  <td className="py-2">{p.counterparty.name}</td>
                  <td className="py-2 text-right tabular-nums">{formatCurrency(toNum(p.amount))}</td>
                  <td className="py-2 text-neutral-500">{formatDate(p.dueDate)}</td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[p.status] ?? ""}`}
                    >
                      {PAYABLE_STATUS_LABELS[p.status] ?? p.status}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-2">
                      {p.status === "aperto" && (
                        <form
                          action={async () => {
                            "use server";
                            await markPayablePaid(p.id);
                          }}
                        >
                          <button
                            type="submit"
                            className="text-xs font-medium text-emerald-600 hover:underline"
                          >
                            Segna pagato
                          </button>
                        </form>
                      )}
                      <Link
                        href={`/scadenzario/passivo/${p.id}`}
                        className="text-xs font-medium text-neutral-500 hover:underline"
                      >
                        Modifica
                      </Link>
                      <DeleteButton
                        action={deletePayable.bind(null, p.id)}
                        confirmMessage={`Eliminare il debito verso ${p.counterparty.name} da ${formatCurrency(toNum(p.amount))}? L'operazione non è reversibile.`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
