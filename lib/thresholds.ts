import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";

/**
 * Punto unico di lettura/scrittura per le soglie di alert configurabili
 * dall'utente (pagina /impostazioni). Tutti gli alert dell'app (home,
 * banche, fornitori) devono leggere da qui, non avere default hard-coded
 * sparsi nei componenti.
 */

export type ThresholdKey =
  | "liquidityMin"
  | "facilityUtilizationMax"
  | "receivableOverdueDays"
  | "supplierConcentrationMax";

const THRESHOLD_TYPE: Record<ThresholdKey, string> = {
  liquidityMin: "liquidita_minima",
  facilityUtilizationMax: "utilizzo_fido_max",
  receivableOverdueDays: "giorni_ritardo_credito",
  supplierConcentrationMax: "concentrazione_fornitore_max",
};

const THRESHOLD_DEFAULT: Record<ThresholdKey, number> = {
  liquidityMin: 10000,
  facilityUtilizationMax: 90,
  receivableOverdueDays: 30,
  supplierConcentrationMax: 25,
};

export type ThresholdValue = { value: number; isDefault: boolean };

export type AppThresholds = Record<ThresholdKey, ThresholdValue>;

export async function getAppThresholds(companyId: string): Promise<AppThresholds> {
  const rows = await prisma.alertThreshold.findMany({
    where: { companyId, type: { in: Object.values(THRESHOLD_TYPE) }, bankId: null, active: true },
  });
  const byType = new Map(rows.map((r) => [r.type, toNum(r.value)]));

  const result = {} as AppThresholds;
  for (const key of Object.keys(THRESHOLD_TYPE) as ThresholdKey[]) {
    const stored = byType.get(THRESHOLD_TYPE[key]);
    result[key] = stored !== undefined ? { value: stored, isDefault: false } : { value: THRESHOLD_DEFAULT[key], isDefault: true };
  }
  return result;
}

export async function updateAppThreshold(companyId: string, key: ThresholdKey, value: number): Promise<void> {
  const type = THRESHOLD_TYPE[key];
  const existing = await prisma.alertThreshold.findFirst({ where: { companyId, type, bankId: null } });

  if (existing) {
    await prisma.alertThreshold.update({ where: { id: existing.id }, data: { value, active: true } });
  } else {
    await prisma.alertThreshold.create({ data: { companyId, type, value, active: true } });
  }
}

/** Colore barra di utilizzo: verde sotto la soglia di allerta, giallo fino alla soglia critica, rosso oltre. */
export function utilizationBarColor(pct: number, criticalThreshold: number): string {
  const warningThreshold = Math.max(0, criticalThreshold - 20);
  if (pct > criticalThreshold) return "bg-red-500";
  if (pct >= warningThreshold) return "bg-amber-500";
  return "bg-emerald-500";
}
