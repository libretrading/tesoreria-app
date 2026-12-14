import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/Card";
import { CounterpartyForm } from "../CounterpartyForm";

export default function NuovaContropartePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Nuova controparte</h1>
        <Link
          href="/controparti"
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          ← Torna alle controparti
        </Link>
      </div>

      <Card>
        <CardTitle>Dati controparte</CardTitle>
        <div className="mt-4">
          <CounterpartyForm />
        </div>
      </Card>
    </div>
  );
}
