"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { todayUtc } from "@/lib/dates";
import { receivableSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function createReceivable(input: unknown): Promise<ActionResult> {
  const parsed = receivableSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    const counterparty = await prisma.counterparty.findUnique({
      where: { id: parsed.data.counterpartyId, companyId },
      select: { id: true },
    });
    if (!counterparty) return { success: false, error: "Controparte non trovata." };

    await prisma.receivable.create({ data: { ...parsed.data, companyId } });

    revalidatePath("/scadenzario/attivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateReceivable(id: string, input: unknown): Promise<ActionResult> {
  const parsed = receivableSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    const counterparty = await prisma.counterparty.findUnique({
      where: { id: parsed.data.counterpartyId, companyId },
      select: { id: true },
    });
    if (!counterparty) return { success: false, error: "Controparte non trovata." };

    await prisma.receivable.update({ where: { id, companyId }, data: parsed.data });

    revalidatePath("/scadenzario/attivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function markReceivableCollected(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.receivable.update({
      where: { id, companyId },
      data: { status: "incassato", collectedDate: todayUtc() },
    });

    revalidatePath("/scadenzario/attivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deleteReceivable(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.receivable.delete({ where: { id, companyId } });

    revalidatePath("/scadenzario/attivo");
    revalidatePath("/cashflow");
    revalidatePath("/scenario");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
