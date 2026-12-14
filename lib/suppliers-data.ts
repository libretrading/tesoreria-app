import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";
import { RECURRING_ANNUAL_MULTIPLIER } from "@/lib/labels";

export type SupplierExposure = {
  id: string;
  name: string;
  openTotal: number;
  pct: number;
  avgPaymentDays: number | null;
  paidCount: number;
  /** solo informativo: NON incluso in openTotal/pct/totalOpen */
  recurringCount: number;
  recurringAnnualEstimate: number;
};

export async function getSupplierExposures(companyId: string): Promise<{
  suppliers: SupplierExposure[];
  totalOpen: number;
}> {
  const suppliers = await prisma.counterparty.findMany({
    where: { companyId, type: "fornitore" },
    include: { payables: true, recurringItems: { where: { active: true } } },
    orderBy: { name: "asc" },
  });

  const rows = suppliers.map((s) => {
    const openTotal = s.payables
      .filter((p) => p.status === "aperto")
      .reduce((sum, p) => sum + toNum(p.amount), 0);

    // giorni medi effettivi di pagamento: paidDate - dueDate (positivo = pagato dopo la scadenza)
    const paidWithDates = s.payables.filter((p) => p.status === "pagato" && p.paidDate);
    const avgPaymentDays =
      paidWithDates.length > 0
        ? paidWithDates.reduce(
            (sum, p) => sum + (p.paidDate!.getTime() - p.dueDate.getTime()) / 86_400_000,
            0
          ) / paidWithDates.length
        : null;

    const recurringAnnualEstimate = s.recurringItems.reduce((sum, r) => {
      const multiplier = RECURRING_ANNUAL_MULTIPLIER[r.frequency] ?? 1;
      const signed = (r.type === "entrata" ? 1 : -1) * toNum(r.amount) * multiplier;
      return sum + signed;
    }, 0);

    return {
      id: s.id,
      name: s.name,
      openTotal,
      pct: 0,
      avgPaymentDays,
      paidCount: paidWithDates.length,
      recurringCount: s.recurringItems.length,
      recurringAnnualEstimate,
    };
  });

  const totalOpen = rows.reduce((sum, r) => sum + r.openTotal, 0);

  const withPct = rows
    .map((r) => ({ ...r, pct: totalOpen > 0 ? (r.openTotal / totalOpen) * 100 : 0 }))
    .sort((a, b) => b.openTotal - a.openTotal);

  return { suppliers: withPct, totalOpen };
}
