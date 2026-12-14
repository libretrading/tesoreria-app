import { prisma } from "@/lib/prisma";
import { toNum } from "@/lib/format";

/**
 * Sincronizza l'utilizzato del fido di conto corrente con l'ultimo saldo
 * noto della banca: se il saldo e' negativo, quello scoperto E' l'utilizzo
 * del fido. Si applica solo quando la banca ha esattamente una facility di
 * tipo conto_corrente — con piu' di una sarebbe ambiguo a quale imputare lo
 * scoperto, quindi in quel caso non si tocca nulla e resta manuale.
 */
export async function syncOverdraftFacilityUsage(bankId: string): Promise<void> {
  const [latestSnapshot, ccFacilities] = await Promise.all([
    prisma.bankBalanceSnapshot.findFirst({
      where: { bankId },
      orderBy: { date: "desc" },
    }),
    prisma.bankFacility.findMany({
      where: { bankId, type: "conto_corrente" },
    }),
  ]);

  if (ccFacilities.length !== 1 || !latestSnapshot) return;

  const balance = toNum(latestSnapshot.balance);
  const usedAmount = balance < 0 ? Math.abs(balance) : 0;
  const facility = ccFacilities[0];

  if (toNum(facility.usedAmount) === usedAmount) return;

  await prisma.bankFacility.update({
    where: { id: facility.id },
    data: { usedAmount },
  });
}
