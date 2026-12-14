import { Card, CardTitle } from "@/components/ui/Card";
import { getAppThresholds } from "@/lib/thresholds";
import { requireActiveCompanyId } from "@/lib/company";
import { ThresholdsForm } from "./ThresholdsForm";

export const dynamic = "force-dynamic";

export default async function ImpostazioniPage() {
  const companyId = await requireActiveCompanyId();
  const thresholds = await getAppThresholds(companyId);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Impostazioni</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Soglie di alert usate in tutta l&apos;app. Le modifiche qui si riflettono
          immediatamente in home, in Banche &amp; finanziamenti e in Fornitori.
        </p>
      </div>

      <Card>
        <CardTitle>Soglie di alert</CardTitle>
        <div className="mt-4">
          <ThresholdsForm
            defaults={{
              liquidityMin: thresholds.liquidityMin.value,
              facilityUtilizationMax: thresholds.facilityUtilizationMax.value,
              receivableOverdueDays: thresholds.receivableOverdueDays.value,
              supplierConcentrationMax: thresholds.supplierConcentrationMax.value,
            }}
          />
        </div>
      </Card>
    </div>
  );
}
