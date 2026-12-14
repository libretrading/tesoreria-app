"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { syncOverdraftFacilityUsage } from "@/lib/overdraft-sync";
import { bankFacilitySchema, financialSnapshotSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function createFinancialSnapshot(input: unknown): Promise<ActionResult> {
  const parsed = financialSnapshotSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  const { date, equity, ebitda, note } = parsed.data;

  try {
    await prisma.financialSnapshot.upsert({
      where: { companyId_date: { companyId, date } },
      create: { companyId, date, equity, ebitda, note },
      update: { equity, ebitda, note },
    });

    revalidatePath("/banche");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

function revalidateFacilityPaths() {
  revalidatePath("/banche");
  revalidatePath("/saldi");
  revalidatePath("/");
  revalidatePath("/cashflow");
  revalidatePath("/scenario");
}

export async function createFacility(input: unknown): Promise<ActionResult> {
  const parsed = bankFacilitySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.bankFacility.create({ data: { ...parsed.data, companyId } });
    await syncOverdraftFacilityUsage(parsed.data.bankId);

    revalidateFacilityPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateFacility(id: string, input: unknown): Promise<ActionResult> {
  const parsed = bankFacilitySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    const existing = await prisma.bankFacility.findUnique({
      where: { id, companyId },
      select: { bankId: true },
    });
    if (!existing) return { success: false, error: "Linea di credito non trovata." };

    await prisma.bankFacility.update({ where: { id, companyId }, data: parsed.data });

    await syncOverdraftFacilityUsage(parsed.data.bankId);
    if (existing.bankId !== parsed.data.bankId) {
      await syncOverdraftFacilityUsage(existing.bankId);
    }

    revalidateFacilityPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deleteFacility(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    const existing = await prisma.bankFacility.findUnique({
      where: { id, companyId },
      select: { bankId: true },
    });
    if (!existing) return { success: false, error: "Linea di credito non trovata." };

    await prisma.bankFacility.delete({ where: { id, companyId } });
    await syncOverdraftFacilityUsage(existing.bankId);

    revalidateFacilityPaths();
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
