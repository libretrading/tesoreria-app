/** Fidi/linee revolving il cui utilizzo genera un costo di interesse stimabile dal tasso. */
export const REVOLVING_FACILITY_TYPES = ["conto_corrente", "anticipo_fatture_sbf"];

/**
 * Stima degli interessi settimanali su una linea revolving: utilizzato x
 * tasso annuo, distribuito su 52 settimane. E' una stima (assume utilizzo
 * costante nel periodo), non un calcolo esatto da estratto conto.
 */
export function estimateWeeklyInterest(usedAmount: number, interestRatePct: number | null): number {
  if (!interestRatePct || usedAmount <= 0) return 0;
  return (usedAmount * interestRatePct) / 100 / 52;
}
