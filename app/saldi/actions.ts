"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { syncOverdraftFacilityUsage } from "@/lib/overdraft-sync";
import { balanceSnapshotSchema, facilityUsageSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function createBalanceSnapshot(input: unknown): Promise<ActionResult> {
  const parsed = balanceSnapshotSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  const { bankId, date, balance, note } = parsed.data;

  try {
    const bank = await prisma.bank.findUnique({ where: { id: bankId, companyId }, select: { id: true } });
    if (!bank) return { success: false, error: "Banca non trovata." };

    await prisma.bankBalanceSnapshot.upsert({
      where: { bankId_date: { bankId, date } },
      create: { companyId, bankId, date, balance, note },
      update: { balance, note },
    });

    await syncOverdraftFacilityUsage(bankId);

    revalidatePath("/");
    revalidatePath("/saldi");
    revalidatePath("/banche");
    revalidatePath("/cashflow");
    revalidatePath("/scenario");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updateFacilityUsage(input: unknown): Promise<ActionResult> {
  const parsed = facilityUsageSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  const { facilityId, usedAmount } = parsed.data;

  try {
    await prisma.bankFacility.update({
      where: { id: facilityId, companyId },
      data: { usedAmount },
    });

    revalidatePath("/");
    revalidatePath("/saldi");
    revalidatePath("/banche");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
