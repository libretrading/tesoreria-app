import { Card, CardTitle } from "@/components/ui/Card";
import { formatCurrency, formatDate } from "@/lib/format";
import type { BankBalanceCard } from "@/lib/dashboard-data";

export function BankBalanceCards({ banks }: { banks: BankBalanceCard[] }) {
  if (banks.length === 0) {
    return (
      <Card>
        <p className="text-sm text-neutral-500">Nessuna banca censita.</p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {banks.map((bank) => (
        <Card key={bank.id}>
          <CardTitle>{bank.name}</CardTitle>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {bank.balance !== null ? formatCurrency(bank.balance) : "—"}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {bank.date
              ? `Aggiornato al ${formatDate(bank.date)}`
              : "Nessun saldo registrato"}
          </p>
        </Card>
      ))}
    </div>
  );
}
