"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PAYABLE_STATUS_LABELS } from "@/lib/labels";
import { createPayable, updatePayable } from "./actions";

const formSchema = z.object({
  counterpartyId: z.string().min(1, "Seleziona un fornitore"),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  dueDate: z.string().min(1, "Seleziona una data"),
  status: z.enum(["aperto", "pagato"]),
  paidDate: z.string().optional(),
  note: z.string().optional(),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type Payable = {
  id: string;
  counterpartyId: string;
  amount: number;
  dueDate: string;
  status: string;
  paidDate: string | null;
  note: string | null;
};

export function PayableForm({
  counterparties,
  payable,
}: {
  counterparties: { id: string; name: string }[];
  payable?: Payable;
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
      counterpartyId: payable?.counterpartyId ?? counterparties[0]?.id ?? "",
      amount: payable?.amount ?? 0,
      dueDate: payable?.dueDate ?? new Date().toISOString().slice(0, 10),
      status: (payable?.status as FormOutput["status"]) ?? "aperto",
      paidDate: payable?.paidDate ?? "",
      note: payable?.note ?? "",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setError(null);
    startTransition(async () => {
      const result = payable
        ? await updatePayable(payable.id, values)
        : await createPayable(values);

      if (result.success) {
        router.push("/scadenzario/passivo");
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
            Fornitore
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

        {payable && (
          <>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Stato
              </label>
              <select
                {...register("status")}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              >
                {Object.entries(PAYABLE_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Data pagamento
              </label>
              <input
                type="date"
                {...register("paidDate")}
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
          {isPending ? "Salvataggio..." : payable ? "Salva modifiche" : "Crea debito"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
