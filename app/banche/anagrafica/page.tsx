import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteButton } from "@/components/ui/DeleteButton";
import { getBanksWithCounts } from "@/lib/banks-data";
import { requireActiveCompanyId } from "@/lib/company";
import { deleteBank } from "./actions";

export const dynamic = "force-dynamic";

export default async function AnagraficaBanchePage() {
  const companyId = await requireActiveCompanyId();
  const banks = await getBanksWithCounts(companyId);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Banche</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Anagrafica delle banche censite. Eliminare una banca rimuove anche le sue linee di
            credito e i saldi storici collegati.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/banche"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            ← Banche &amp; finanziamenti
          </Link>
          <Link
            href="/banche/anagrafica/nuova"
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            + Nuova banca
          </Link>
        </div>
      </div>

      <Card>
        {banks.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessuna banca censita.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="pb-2 font-medium">Nome</th>
                <th className="pb-2 font-medium">Nota</th>
                <th className="pb-2 text-right font-medium">Linee di credito</th>
                <th className="pb-2 text-right font-medium">Saldi storici</th>
                <th className="pb-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {banks.map((bank) => {
                const parts: string[] = [];
                if (bank.facilityCount > 0) parts.push(`${bank.facilityCount} linee di credito`);
                if (bank.snapshotCount > 0) parts.push(`${bank.snapshotCount} saldi storici`);
                const impactNote =
                  parts.length > 0
                    ? `Verranno eliminati anche ${parts.join(" e ")}. L'operazione non è reversibile.`
                    : "L'operazione non è reversibile.";

                return (
                  <tr key={bank.id}>
                    <td className="py-2">{bank.name}</td>
                    <td className="py-2 text-neutral-500">{bank.note ?? "—"}</td>
                    <td className="py-2 text-right tabular-nums">{bank.facilityCount}</td>
                    <td className="py-2 text-right tabular-nums">{bank.snapshotCount}</td>
                    <td className="py-2 text-right">
                      <div className="flex justify-end gap-3">
                        <Link
                          href={`/banche/anagrafica/${bank.id}`}
                          className="text-xs font-medium text-neutral-500 hover:underline"
                        >
                          Modifica
                        </Link>
                        <DeleteButton
                          action={deleteBank.bind(null, bank.id)}
                          confirmMessage={`Eliminare "${bank.name}"? ${impactNote}`}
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
