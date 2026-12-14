import Link from "next/link";
import { FacilityCard } from "@/components/banche/FacilityCard";
import { LeverageSection } from "@/components/banche/LeverageSection";
import { getAllFacilitiesWithSchedule } from "@/lib/facilities-data";
import { getLeverageMetrics } from "@/lib/leverage";
import { getAppThresholds } from "@/lib/thresholds";
import { requireActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

export default async function BanchePage() {
  const companyId = await requireActiveCompanyId();
  const [facilities, metrics, thresholds] = await Promise.all([
    getAllFacilitiesWithSchedule(companyId),
    getLeverageMetrics(companyId),
    getAppThresholds(companyId),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Banche &amp; finanziamenti</h1>
        <Link
          href="/banche/anagrafica"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Gestisci banche
        </Link>
      </div>

      <LeverageSection metrics={metrics} />

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Linee di credito e finanziamenti</h2>
          <Link
            href="/banche/linee/nuova"
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            + Nuova linea di credito
          </Link>
        </div>
        {facilities.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessuna linea di credito censita.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {facilities.map((facility) => (
              <FacilityCard
                key={facility.id}
                facility={facility}
                criticalThreshold={thresholds.facilityUtilizationMax.value}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
