"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { counterpartySchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


function revalidateCounterpartyPaths() {
  revalidatePath("/controparti");
  revalidatePath("/scadenzario/attivo");
  revalidatePath("/scadenzario/passivo");
  revalidatePath("/fornitori");
}

export async function createCounterparty(input: unknown): Promise<ActionResult> {
  const parsed = counterpartySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.counterparty.create({ data: { ...parsed.data, companyId } });

    revalidateCounterpartyPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateCounterparty(id: string, input: unknown): Promise<ActionResult> {
  const parsed = counterpartySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.counterparty.update({ where: { id, companyId }, data: parsed.data });

    revalidateCounterpartyPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deleteCounterparty(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    const [receivableCount, payableCount] = await Promise.all([
      prisma.receivable.count({ where: { counterpartyId: id, companyId } }),
      prisma.payable.count({ where: { counterpartyId: id, companyId } }),
    ]);

    if (receivableCount > 0 || payableCount > 0) {
      const parts: string[] = [];
      if (receivableCount > 0) parts.push(`${receivableCount} credito/i`);
      if (payableCount > 0) parts.push(`${payableCount} debito/i`);
      return {
        success: false,
        error: `Non è possibile eliminare: ha ancora ${parts.join(" e ")} registrati (anche storici). Elimina prima quelli, oppure lascia la controparte per conservare lo storico.`,
      };
    }

    await prisma.counterparty.delete({ where: { id, companyId } });

    revalidateCounterpartyPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
