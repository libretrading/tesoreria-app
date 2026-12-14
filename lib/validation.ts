import { z } from "zod";
import { toUtcDateOnly } from "@/lib/dates";
import { BUSINESS_LINES, RECURRING_CATEGORIES } from "@/lib/labels";

/** Data opzionale da <input type="date">: stringa vuota -> null. */
const optionalDateInput = z
  .string()
  .optional()
  .transform((v) => (v ? toUtcDateOnly(new Date(v)) : null))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), "Data non valida");

/** Numero opzionale da <input type="number">: stringa vuota -> null. */
const optionalNumberInput = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? Number(v) : null))
  .refine((v) => v === null || Number.isFinite(v), "Valore non valido");

export const balanceSnapshotSchema = z.object({
  bankId: z.string().min(1, "Seleziona una banca"),
  // normalizzato a mezzanotte UTC: il vincolo di unicità e' su (bankId, date)
  // per giorno di calendario, non per timestamp esatto
  date: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  balance: z.coerce.number({ error: "Importo non valido" }).finite(),
  note: z.string().optional(),
});

export type BalanceSnapshotInput = z.input<typeof balanceSnapshotSchema>;

export const facilityUsageSchema = z.object({
  facilityId: z.string().min(1, "Seleziona una linea di credito"),
  usedAmount: z.coerce.number({ error: "Importo non valido" }).min(0, "Non può essere negativo"),
});

export type FacilityUsageInput = z.input<typeof facilityUsageSchema>;

export const receivableSchema = z.object({
  counterpartyId: z.string().min(1, "Seleziona una controparte"),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  dueDate: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  businessLine: z
    .string()
    .min(1, "Seleziona una linea di business")
    .refine((v) => BUSINESS_LINES.includes(v), "Linea di business non valida"),
  status: z.enum(["aperto", "incassato", "insoluto"]).default("aperto"),
  collectedDate: optionalDateInput,
  note: z.string().optional(),
});

export type ReceivableInput = z.input<typeof receivableSchema>;

export const payableSchema = z.object({
  counterpartyId: z.string().min(1, "Seleziona una controparte"),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  dueDate: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  status: z.enum(["aperto", "pagato"]).default("aperto"),
  paidDate: optionalDateInput,
  note: z.string().optional(),
});

export type PayableInput = z.input<typeof payableSchema>;

export const recurringItemSchema = z.object({
  description: z.string().min(1, "Inserisci una descrizione"),
  type: z.enum(["entrata", "uscita"], { error: "Seleziona un tipo" }),
  category: z
    .string()
    .min(1, "Seleziona una categoria")
    .refine((v) => RECURRING_CATEGORIES.includes(v), "Categoria non valida"),
  amount: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  frequency: z.enum(["mensile", "trimestrale", "semestrale", "annuale"], {
    error: "Seleziona una frequenza",
  }),
  nextDueDate: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  /// collegamento opzionale a cliente/fornitore, solo informativo
  counterpartyId: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? v : null)),
  note: z.string().optional(),
});

export type RecurringItemInput = z.input<typeof recurringItemSchema>;

export const financialSnapshotSchema = z.object({
  // normalizzato a mezzanotte UTC: vincolo di unicita' su date per giorno di calendario
  date: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  equity: z.coerce.number({ error: "Importo non valido" }).finite(),
  ebitda: z.coerce.number({ error: "Importo non valido" }).finite(),
  note: z.string().optional(),
});

export type FinancialSnapshotInput = z.input<typeof financialSnapshotSchema>;

export const appThresholdsSchema = z.object({
  liquidityMin: z.coerce.number({ error: "Importo non valido" }).min(0, "Non può essere negativo"),
  facilityUtilizationMax: z.coerce
    .number({ error: "Valore non valido" })
    .min(1, "Deve essere tra 1 e 100")
    .max(100, "Deve essere tra 1 e 100"),
  receivableOverdueDays: z.coerce
    .number({ error: "Valore non valido" })
    .int("Deve essere un numero intero di giorni")
    .min(0, "Non può essere negativo"),
  supplierConcentrationMax: z.coerce
    .number({ error: "Valore non valido" })
    .min(1, "Deve essere tra 1 e 100")
    .max(100, "Deve essere tra 1 e 100"),
});

export type AppThresholdsInput = z.input<typeof appThresholdsSchema>;

export const bankSchema = z.object({
  name: z.string().min(1, "Inserisci un nome"),
  note: z.string().optional(),
});

export type BankInput = z.input<typeof bankSchema>;

export const bankFacilitySchema = z.object({
  bankId: z.string().min(1, "Seleziona una banca"),
  type: z.enum(["conto_corrente", "anticipo_fatture_sbf", "mutuo", "leasing"], {
    error: "Seleziona un tipo",
  }),
  plafond: z.coerce.number({ error: "Importo non valido" }).positive("Deve essere maggiore di zero"),
  interestRate: optionalNumberInput,
  startDate: z.coerce.date({ error: "Data non valida" }).transform(toUtcDateOnly),
  endDate: optionalDateInput,
  note: z.string().optional(),
});

export type BankFacilityInput = z.input<typeof bankFacilitySchema>;

export const counterpartySchema = z.object({
  type: z.enum(["cliente", "fornitore"], { error: "Seleziona un tipo" }),
  name: z.string().min(1, "Inserisci un nome"),
  note: z.string().optional(),
});

export type CounterpartyInput = z.input<typeof counterpartySchema>;
