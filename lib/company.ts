import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const ACTIVE_COMPANY_COOKIE = "activeCompanyId";

export type CompanySummary = {
  id: string;
  name: string;
};

export async function getCompanies(): Promise<CompanySummary[]> {
  return prisma.company.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Azienda attiva per la sessione corrente. Legge il cookie impostato da
 * `setActiveCompany`; se assente o non più valido (azienda cancellata),
 * ripiega sulla prima azienda esistente. Ritorna null se non esiste
 * nessuna azienda (nessun onboarding ancora completato).
 */
export async function getActiveCompanyId(): Promise<string | null> {
  const cookieStore = await cookies();
  const cookieCompanyId = cookieStore.get(ACTIVE_COMPANY_COOKIE)?.value;

  if (cookieCompanyId) {
    const exists = await prisma.company.findUnique({
      where: { id: cookieCompanyId },
      select: { id: true },
    });
    if (exists) return exists.id;
  }

  const fallback = await prisma.company.findFirst({
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  return fallback?.id ?? null;
}

/** Come getActiveCompanyId, ma reindirizza all'onboarding se non esiste nessuna azienda. */
export async function requireActiveCompanyId(): Promise<string> {
  const companyId = await getActiveCompanyId();
  if (!companyId) redirect("/aziende/nuova");
  return companyId;
}
