"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { BUSINESS_LINES, BUSINESS_LINE_LABELS, RECEIVABLE_STATUS_LABELS } from "@/lib/labels";
import { createReceivable, updateReceivable } from "./actions";

const formSchema = z.object({
  counterpartyId: z.string().min(1, "Seleziona un cliente"),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  dueDate: z.string().min(1, "Seleziona una data"),
  businessLine: z
    .string()
    .min(1, "Seleziona una linea di business")
    .refine((v) => BUSINESS_LINES.includes(v), "Linea di business non valida"),
  status: z.enum(["aperto", "incassato", "insoluto"]),
  collectedDate: z.string().optional(),
  note: z.string().optional(),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type Receivable = {
  id: string;
  counterpartyId: string;
  amount: number;
  dueDate: string;
  businessLine: string;
  status: string;
  collectedDate: string | null;
  note: string | null;
};

export function ReceivableForm({
  counterparties,
  receivable,
}: {
  counterparties: { id: string; name: string }[];
  receivable?: Receivable;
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
      counterpartyId: receivable?.counterpartyId ?? counterparties[0]?.id ?? "",
      amount: receivable?.amount ?? 0,
      dueDate: receivable?.dueDate ?? new Date().toISOString().slice(0, 10),
      businessLine: receivable?.businessLine ?? Object.keys(BUSINESS_LINE_LABELS)[0],
      status: (receivable?.status as FormOutput["status"]) ?? "aperto",
      collectedDate: receivable?.collectedDate ?? "",
      note: receivable?.note ?? "",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setError(null);
    startTransition(async () => {
      const result = receivable
        ? await updateReceivable(receivable.id, values)
        : await createReceivable(values);

      if (result.success) {
        router.push("/scadenzario/attivo");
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
            Cliente
          </label>
          <select
            {...register("counterpartyId")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {counterparties.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.counterpartyId && (
            <p className="mt-1 text-xs text-red-600">{errors.counterpartyId.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Linea di business
          </label>
          <select
            {...register("businessLine")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(BUSINESS_LINE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {errors.businessLine && (
            <p className="mt-1 text-xs text-red-600">{errors.businessLine.message}</p>
          )}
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
            Data scadenza
          </label>
          <input
            type="date"
            {...register("dueDate")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.dueDate && <p className="mt-1 text-xs text-red-600">{errors.dueDate.message}</p>}
        </div>

        {receivable && (
          <>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Stato
              </label>
              <select
                {...register("status")}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              >
                {Object.entries(RECEIVABLE_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Data incasso
              </label>
              <input
                type="date"
                {...register("collectedDate")}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              />
            </div>
          </>
        )}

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
          {isPending ? "Salvataggio..." : receivable ? "Salva modifiche" : "Crea credito"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
