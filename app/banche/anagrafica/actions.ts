"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { bankSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


function revalidateBankPaths() {
  revalidatePath("/banche");
  revalidatePath("/banche/anagrafica");
  revalidatePath("/saldi");
  revalidatePath("/");
  revalidatePath("/cashflow");
  revalidatePath("/scenario");
}

export async function createBank(input: unknown): Promise<ActionResult> {
  const parsed = bankSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.bank.create({ data: { ...parsed.data, companyId } });

    revalidateBankPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateBank(id: string, input: unknown): Promise<ActionResult> {
  const parsed = bankSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.bank.update({ where: { id, companyId }, data: parsed.data });

    revalidateBankPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deleteBank(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.bank.delete({ where: { id, companyId } });

    revalidateBankPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
