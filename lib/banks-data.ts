import { prisma } from "@/lib/prisma";

export type BankWithCounts = {
  id: string;
  name: string;
  note: string | null;
  facilityCount: number;
  snapshotCount: number;
};

export async function getBanksWithCounts(companyId: string): Promise<BankWithCounts[]> {
  const banks = await prisma.bank.findMany({
    where: { companyId },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { facilities: true, balanceSnapshots: true } },
    },
  });

  return banks.map((b) => ({
    id: b.id,
    name: b.name,
    note: b.note,
    facilityCount: b._count.facilities,
    snapshotCount: b._count.balanceSnapshots,
  }));
}
