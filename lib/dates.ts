/**
 * Normalizza a mezzanotte UTC del giorno di calendario, indipendentemente
 * dal timezone del server. Usato per tutte le date "di calendario" (saldi,
 * scadenze) che non hanno un orario significativo — se si usasse
 * date-fns `startOfDay` (timezone locale) i valori prodotti da un input
 * "YYYY-MM-DD" (parsato come UTC da `z.coerce.date()`) e quelli prodotti
 * da `new Date()` sul server non coinciderebbero mai in un fuso diverso da UTC.
 */
export function toUtcDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function todayUtc(): Date {
  return toUtcDateOnly(new Date());
}

/**
 * Converte una data da query-string (es. filtro "?from=...") in un Date
 * valido, o undefined se assente/non parsabile — cosi' un valore malformato
 * viene ignorato silenziosamente invece di propagare `Invalid Date` a un
 * filtro Prisma e far crashare la pagina.
 */
export function parseDateParam(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return toUtcDateOnly(date);
}
