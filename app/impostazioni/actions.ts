"use server";

import { revalidatePath } from "next/cache";
import { getActiveCompanyId } from "@/lib/company";
import { updateAppThreshold, type ThresholdKey } from "@/lib/thresholds";
import { appThresholdsSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function updateThresholds(input: unknown): Promise<ActionResult> {
  const parsed = appThresholdsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await Promise.all(
      (Object.entries(parsed.data) as [ThresholdKey, number][]).map(([key, value]) =>
        updateAppThreshold(companyId, key, value)
      )
    );

    revalidatePath("/");
    revalidatePath("/banche");
    revalidatePath("/fornitori");
    revalidatePath("/cashflow");
    revalidatePath("/scenario");
    revalidatePath("/impostazioni");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
