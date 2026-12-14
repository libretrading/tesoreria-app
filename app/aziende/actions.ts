"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ACTIVE_COMPANY_COOKIE } from "@/lib/company";
import type { ActionResult } from "@/lib/action-errors";

const companySchema = z.object({
  name: z.string().min(1, "Inserisci un nome"),
  note: z.string().optional(),
});

function revalidateCompanyPaths() {
  revalidatePath("/", "layout");
}

export async function createCompany(input: unknown): Promise<ActionResult> {
  const parsed = companySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  try {
    const company = await prisma.company.create({ data: parsed.data });
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_COMPANY_COOKIE, company.id, { path: "/", sameSite: "lax" });
    revalidateCompanyPaths();
    return { success: true };
  } catch {
    return { success: false, error: "Impossibile creare l'azienda. Riprova." };
  }
}

export async function updateCompany(id: string, input: unknown): Promise<ActionResult> {
  const parsed = companySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Dati non validi" };
  }

  try {
    await prisma.company.update({ where: { id }, data: parsed.data });
    revalidateCompanyPaths();
    return { success: true };
  } catch {
    return { success: false, error: "Impossibile salvare le modifiche. Riprova." };
  }
}

export async function deleteCompany(id: string): Promise<ActionResult> {
  try {
    await prisma.company.delete({ where: { id } });

    const cookieStore = await cookies();
    if (cookieStore.get(ACTIVE_COMPANY_COOKIE)?.value === id) {
      cookieStore.delete(ACTIVE_COMPANY_COOKIE);
    }

    revalidateCompanyPaths();
    return { success: true };
  } catch {
    return { success: false, error: "Impossibile eliminare l'azienda. Riprova." };
  }
}

export async function setActiveCompany(companyId: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
  if (!company) return;

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_COMPANY_COOKIE, company.id, { path: "/", sameSite: "lax" });
  revalidateCompanyPaths();
  redirect("/");
}
