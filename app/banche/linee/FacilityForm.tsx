"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import { createFacility, updateFacility } from "../actions";

const formSchema = z.object({
  bankId: z.string().min(1, "Seleziona una banca"),
  type: z.enum(["conto_corrente", "anticipo_fatture_sbf", "mutuo", "leasing"], {
    error: "Seleziona un tipo",
  }),
  plafond: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  interestRate: z.string().optional(),
  startDate: z.string().min(1, "Seleziona una data"),
  endDate: z.string().optional(),
  note: z.string().optional(),
});

type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

type Facility = {
  id: string;
  bankId: string;
  type: string;
  plafond: number;
  interestRate: number | null;
  startDate: string;
  endDate: string | null;
  note: string | null;
};

export function FacilityForm({
  banks,
  facility,
}: {
  banks: { id: string; name: string }[];
  facility?: Facility;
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
      bankId: facility?.bankId ?? banks[0]?.id ?? "",
      type: (facility?.type as FormOutput["type"]) ?? "conto_corrente",
      plafond: facility?.plafond ?? 0,
      interestRate: facility?.interestRate?.toString() ?? "",
      startDate: facility?.startDate ?? new Date().toISOString().slice(0, 10),
      endDate: facility?.endDate ?? "",
      note: facility?.note ?? "",
    },
  });

  const onSubmit = (values: FormOutput) => {
    setError(null);
    startTransition(async () => {
      const result = facility
        ? await updateFacility(facility.id, values)
        : await createFacility(values);

      if (result.success) {
        router.push("/banche");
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
            Banca
          </label>
          <select
            {...register("bankId")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {banks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          {errors.bankId && <p className="mt-1 text-xs text-red-600">{errors.bankId.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Tipo
          </label>
          <select
            {...register("type")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {Object.entries(FACILITY_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Plafond (€)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("plafond")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.plafond && <p className="mt-1 text-xs text-red-600">{errors.plafond.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Tasso annuo (%, opzionale)
          </label>
          <input
            type="number"
            step="0.01"
            {...register("interestRate")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Data inizio
          </label>
          <input
            type="date"
            {...register("startDate")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          {errors.startDate && (
            <p className="mt-1 text-xs text-red-600">{errors.startDate.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Data scadenza (opzionale)
          </label>
          <input
            type="date"
            {...register("endDate")}
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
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
          {isPending ? "Salvataggio..." : facility ? "Salva modifiche" : "Crea linea di credito"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </form>
  );
}
