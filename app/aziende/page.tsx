import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { deleteCompany, setActiveCompany } from "./actions";

export const dynamic = "force-dynamic";

export default async function AziendePage() {
  const [companies, activeCompanyId] = await Promise.all([
    prisma.company.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { banks: true, counterparties: true, recurringItems: true } },
      },
    }),
    getActiveCompanyId(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Aziende</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Gestisci i profili azienda. Ogni azienda ha la propria contabilità separata
            (banche, controparti, scadenzario, soglie).
          </p>
        </div>
        <Link
          href="/aziende/nuova"
          className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          + Nuova azienda
        </Link>
      </div>

      <Card>
        {companies.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessuna azienda creata.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Nome</th>
                <th className="pb-2 font-medium">Nota</th>
                <th className="pb-2 text-right font-medium">Dati collegati</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {companies.map((company) => {
                const isActive = company.id === activeCompanyId;
                const parts: string[] = [];
                if (company._count.banks > 0) parts.push(`${company._count.banks} banche`);
                if (company._count.counterparties > 0)
                  parts.push(`${company._count.counterparties} controparti`);
                if (company._count.recurringItems > 0)
                  parts.push(`${company._count.recurringItems} voci ricorrenti`);
                const impactNote =
                  parts.length > 0
                    ? `Verranno eliminati anche tutti i dati collegati (${parts.join(", ")}, oltre a scadenzario, saldi e soglie). L'operazione non è reversibile.`
                    : "L'operazione non è reversibile.";

                return (
                  <tr key={company.id}>
                    <td className="py-2 font-medium">
                      {company.name}
                      {isActive && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                          Attiva
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-neutral-500">{company.note ?? "—"}</td>
                    <td className="py-2 text-right tabular-nums text-neutral-500">
                      {parts.length > 0 ? parts.join(", ") : "—"}
                    </td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-3">
                        {!isActive && (
                          <form action={setActiveCompany.bind(null, company.id)}>
                            <button
                              type="submit"
                              className="text-xs font-medium text-neutral-500 hover:underline"
                            >
                              Attiva
                            </button>
                          </form>
                        )}
                        <Link
                          href={`/aziende/${company.id}`}
                          className="text-xs font-medium text-neutral-500 hover:underline"
                        >
                          Modifica
                        </Link>
                        <DeleteButton
                          action={deleteCompany.bind(null, company.id)}
                          confirmMessage={`Eliminare "${company.name}"? ${impactNote}`}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
