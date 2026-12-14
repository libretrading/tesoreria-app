"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  COUNTERPARTY_TYPE_LABELS,
  RECURRING_CATEGORY_LABELS,
  RECURRING_FREQUENCY_LABELS,
  RECURRING_TYPE_LABELS,
} from "@/lib/labels";
import { createRecurringItem, updateRecurringItem } from "./actions";

const formSchema = z.object({
  description: z.string().min(1, "Inserisci una descrizione"),
  type: z.enum(["entrata", "uscita"]),
  category: z.enum(["iva", "ires", "irap", "dipendenti", "altro"]),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  frequency: z.enum(["mensile", "trimestrale", "semestrale", "annuale"]),
  nextDueDate: z.string().min(1, "Seleziona una data"),
  counterpartyId: z.string().optional(),
  note: z.string().optional(),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type RecurringItem = {
  id: string;
  description: string;
  type: string;
  category: string;
  amount: number;
  frequency: string;
  nextDueDate: string;
  counterpartyId: string | null;
  note: string | null;
};

type CounterpartyOption = { id: string; name: string; type: string };

export function RecurringItemForm({
  item,
  counterparties,
}: {
  item?: RecurringItem;
  counterparties: CounterpartyOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: item?.description ?? "",
      type: (item?.type as FormOutput["type"]) ?? "uscita",
      category: (item?.category as FormOutput["category"]) ?? "altro",
      amount: item?.amount ?? 0,
      frequency: (item?.frequency as FormOutput["frequency"]) ?? "mensile",
      nextDueDate: item?.nextDueDate ?? new Date().toISOString().slice(0, 10),
      counterpartyId: item?.counterpartyId ?? "",
      note: item?.note ?? "",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setError(null);
    startTransition(async () => {
      const result = item
        ? await updateRecurringItem(item.id, values)
        : await createRecurringItem(values);

      if (result.success) {
        router.push("/ricorrenti");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Descrizione
          </label>
          <input
            type="text"
            {...register("description")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Tipo
          </label>
          <select
            {...register("type")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(RECURRING_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Categoria
          </label>
          <select
            {...register("category")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(RECURRING_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Importo (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("amount")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Frequenza
          </label>
          <select
            {...register("frequency")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(RECURRING_FREQUENCY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Prossima scadenza
          </label>
          <input
            type="date"
            {...register("nextDueDate")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.nextDueDate && (
            <p className="mt-1 text-xs text-red-600">{errors.nextDueDate.message}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Controparte collegata (opzionale)
          </label>
          <select
            {...register("counterpartyId")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="">Nessuna</option>
            {counterparties.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({COUNTERPARTY_TYPE_LABELS[c.type] ?? c.type})
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">
            Solo informativo: collega questa voce a un cliente/fornitore per ritrovarla nella sua
            scheda. Non entra nei calcoli di esposizione/concentrazione.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Nota (opzionale)
          </label>
          <input
            type="text"
            {...register("note")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {isPending ? "Salvataggio..." : item ? "Salva modifiche" : "Crea voce ricorrente"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
