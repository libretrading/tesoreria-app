"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { recurringItemSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function createRecurringItem(input: unknown): Promise<ActionResult> {
  const parsed = recurringItemSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.recurringItem.create({ data: { ...parsed.data, companyId } });

    revalidatePath("/ricorrenti");
    revalidatePath("/cashflow");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateRecurringItem(id: string, input: unknown): Promise<ActionResult> {
  const parsed = recurringItemSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.recurringItem.update({ where: { id, companyId }, data: parsed.data });

    revalidatePath("/ricorrenti");
    revalidatePath("/cashflow");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function toggleRecurringItemActive(id: string, active: boolean): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.recurringItem.update({ where: { id, companyId }, data: { active: !active } });

    revalidatePath("/ricorrenti");
    revalidatePath("/cashflow");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deleteRecurringItem(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.recurringItem.delete({ where: { id, companyId } });

    revalidatePath("/ricorrenti");
    revalidatePath("/cashflow");
    revalidatePath("/scenario");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
