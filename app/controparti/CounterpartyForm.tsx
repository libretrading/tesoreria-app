"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { COUNTERPARTY_TYPE_LABELS } from "@/lib/labels";
import { createCounterparty, updateCounterparty } from "./actions";

const formSchema = z.object({
  type: z.enum(["cliente", "fornitore"], { error: "Seleziona un tipo" }),
  name: z.string().min(1, "Inserisci un nome"),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type Counterparty = { id: string; type: string; name: string; note: string | null };

export function CounterpartyForm({ counterparty }: { counterparty?: Counterparty }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: (counterparty?.type as FormValues["type"]) ?? "cliente",
      name: counterparty?.name ?? "",
      note: counterparty?.note ?? "",
    },
  });

  const onSubmit = (values: FormValues) => {
    setError(null);
    startTransition(async () => {
      const result = counterparty
        ? await updateCounterparty(counterparty.id, values)
        : await createCounterparty(values);

      if (result.success) {
        router.push("/controparti");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Tipo
          </label>
          <select
            {...register("type")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(COUNTERPARTY_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Ragione sociale
          </label>
          <input
            type="text"
            {...register("name")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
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
          {isPending ? "Salvataggio..." : counterparty ? "Salva modifiche" : "Crea controparte"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
