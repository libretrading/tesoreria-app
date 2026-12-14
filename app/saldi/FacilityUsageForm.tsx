"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { formatCurrency } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { updateFacilityUsage } from "./actions";

const formSchema = z.object({
  facilityId: z.string().min(1, "Seleziona una linea di credito"),
  usedAmount: z.coerce.number({ error: "Importo non valido" }).min(0, "Non può essere negativo"),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type Facility = {
  id: string;
  bankName: string;
  type: string;
  plafond: number;
  usedAmount: number;
};

export function FacilityUsageForm({ facilities }: { facilities: Facility[] }) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<
    { type: "success" | "error"; message: string } | null
  >(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      facilityId: facilities[0]?.id ?? "",
      usedAmount: facilities[0]?.usedAmount ?? 0,
    },
  });

  const handleFacilityChange = (facilityId: string) => {
    const facility = facilities.find((f) => f.id === facilityId);
    if (facility) setValue("usedAmount", facility.usedAmount);
  };

  const onSubmit = (values: FormOutput) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateFacilityUsage(values);
      setFeedback(
        result.success
          ? { type: "success", message: "Utilizzo aggiornato." }
          : { type: "error", message: result.error }
      );
    });
  };

  if (facilities.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        Nessuna linea di conto corrente / anticipo fatture censita.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Linea di credito
          </label>
          <select
            {...register("facilityId", {
              onChange: (e) => handleFacilityChange(e.target.value),
            })}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.bankName} · {FACILITY_TYPE_LABELS[f.type] ?? f.type} (plafond{" "}
                {formatCurrency(f.plafond)})
              </option>
            ))}
          </select>
          {errors.facilityId && (
            <p className="mt-1 text-xs text-red-600">{errors.facilityId.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Importo utilizzato (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("usedAmount")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.usedAmount && (
            <p className="mt-1 text-xs text-red-600">{errors.usedAmount.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {isPending ? "Salvataggio..." : "Aggiorna utilizzo"}
        </button>
        {feedback && (
          <p
            className={`text-sm ${
              feedback.type === "success" ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {feedback.message}
          </p>
        )}
      </div>
    </form>
  );
}
