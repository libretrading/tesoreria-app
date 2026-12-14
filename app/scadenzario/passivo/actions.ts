"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getActiveCompanyId } from "@/lib/company";
import { todayUtc } from "@/lib/dates";
import { payableSchema } from "@/lib/validation";
import { actionErrorMessage, type ActionResult } from "@/lib/action-errors";


export async function createPayable(input: unknown): Promise<ActionResult> {
  const parsed = payableSchema.safeParse(input);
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

    await prisma.payable.create({ data: { ...parsed.data, companyId } });

    revalidatePath("/scadenzario/passivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function updatePayable(id: string, input: unknown): Promise<ActionResult> {
  const parsed = payableSchema.safeParse(input);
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

    await prisma.payable.update({ where: { id, companyId }, data: parsed.data });

    revalidatePath("/scadenzario/passivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function markPayablePaid(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.payable.update({
      where: { id, companyId },
      data: { status: "pagato", paidDate: todayUtc() },
    });

    revalidatePath("/scadenzario/passivo");
    revalidatePath("/cashflow");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}

export async function deletePayable(id: string): Promise<ActionResult> {
  const companyId = await getActiveCompanyId();
  if (!companyId) return { success: false, error: "Nessuna azienda attiva" };

  try {
    await prisma.payable.delete({ where: { id, companyId } });

    revalidatePath("/scadenzario/passivo");
    revalidatePath("/cashflow");
    revalidatePath("/scenario");
    revalidatePath("/");
    revalidatePath("/fornitori");
    return { success: true };
  } catch (err) {
    return { success: false, error: actionErrorMessage(err) };
  }
}
