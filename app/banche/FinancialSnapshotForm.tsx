"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createFinancialSnapshot } from "./actions";

const formSchema = z.object({
  date: z.string().min(1, "Seleziona una data"),
  equity: z.coerce.number({ error: "Importo non valido" }).finite(),
  ebitda: z.coerce.number({ error: "Importo non valido" }).finite(),
  note: z.string().optional(),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

export function FinancialSnapshotForm({
  defaultEquity,
  defaultEbitda,
}: {
  defaultEquity: number;
  defaultEbitda: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<
    { type: "success" | "error"; message: string } | null
  >(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      equity: defaultEquity,
      ebitda: defaultEbitda,
      note: "",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await createFinancialSnapshot(values);
      if (result.success) {
        setFeedback({ type: "success", message: "Valori salvati." });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: result.error });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Data di riferimento
          </label>
          <input
            type="date"
            {...register("date")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Patrimonio netto (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("equity")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.equity && <p className="mt-1 text-xs text-red-600">{errors.equity.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            EBITDA (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("ebitda")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.ebitda && <p className="mt-1 text-xs text-red-600">{errors.ebitda.message}</p>}
        </div>

        <div>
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
          {isPending ? "Salvataggio..." : "Salva valori periodo"}
        </button>
        {feedback && (
          <p
            className={`text-sm ${feedback.type === "success" ? "text-emerald-600" : "text-red-600"}`}
          >
            {feedback.message}
          </p>
        )}
      </div>
      <p className="text-xs text-neutral-500">
        Se esiste già una rilevazione per la data selezionata, verrà sovrascritta.
      </p>
    </form>
  );
}
