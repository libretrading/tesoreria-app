"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { updateThresholds } from "./actions";

const formSchema = z.object({
  liquidityMin: z.coerce.number({ error: "Importo non valido" }).min(0, "Non può essere negativo"),
  facilityUtilizationMax: z.coerce.number({ error: "Valore non valido" }).min(1).max(100),
  receivableOverdueDays: z.coerce.number({ error: "Valore non valido" }).int().min(0),
  supplierConcentrationMax: z.coerce.number({ error: "Valore non valido" }).min(1).max(100),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

export function ThresholdsForm({ defaults }: { defaults: FormOutput }) {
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
    defaultValues: defaults,
  });

  const onSubmit = (values: FormOutput) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateThresholds(values);
      if (result.success) {
        setFeedback({ type: "success", message: "Soglie salvate." });
        router.refresh();
      } else {
        setFeedback({ type: "error", message: result.error });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Liquidità minima (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("liquidityMin")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Sotto questo valore la liquidità totale disponibile viene segnalata in home.
          </p>
          {errors.liquidityMin && (
            <p className="mt-1 text-xs text-red-600">{errors.liquidityMin.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Utilizzo massimo fidi/facility (%)
          </label>
          <input
            type="number"
            step="1"
            {...register("facilityUtilizationMax")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Soglia critica (rossa) sulle barre di utilizzo in home e in Banche &amp;
            finanziamenti. La soglia gialla viene mostrata 20 punti sotto.
          </p>
          {errors.facilityUtilizationMax && (
            <p className="mt-1 text-xs text-red-600">{errors.facilityUtilizationMax.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Giorni di ritardo per credito a rischio
          </label>
          <input
            type="number"
            step="1"
            {...register("receivableOverdueDays")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Un credito aperto scaduto da più di questi giorni viene segnalato in home.
          </p>
          {errors.receivableOverdueDays && (
            <p className="mt-1 text-xs text-red-600">{errors.receivableOverdueDays.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Concentrazione massima per fornitore (%)
          </label>
          <input
            type="number"
            step="1"
            {...register("supplierConcentrationMax")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <p className="mt-1 text-xs text-neutral-500">
            Quota massima di un singolo fornitore sul totale debiti aperti, oltre la quale
            scatta l&apos;alert di concentrazione nella pagina Fornitori.
          </p>
          {errors.supplierConcentrationMax && (
            <p className="mt-1 text-xs text-red-600">{errors.supplierConcentrationMax.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {isPending ? "Salvataggio..." : "Salva soglie"}
        </button>
        {feedback && (
          <p
            className={`text-sm ${feedback.type === "success" ? "text-emerald-600" : "text-red-600"}`}
          >
            {feedback.message}
          </p>
        )}
      </div>
    </form>
  );
}
