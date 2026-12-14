import { Prisma } from "@/app/generated/prisma/client";

export type ActionResult = { success: true } | { success: false; error: string };

/**
 * Messaggio utente per un errore imprevisto in una Server Action. Le
 * Server Action non hanno error.tsx a protezione: senza questo, un
 * P2025 (riga già cancellata altrove) o un vincolo di unicità
 * uscirebbero come eccezione non gestita fino a schiantare la pagina.
 */
export function actionErrorMessage(err: unknown, fallback = "Si è verificato un errore. Riprova."): string {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      return "Elemento non trovato: potrebbe essere già stato eliminato o modificato altrove.";
    }
    if (err.code === "P2002") {
      return "Esiste già un elemento con questi stessi valori.";
    }
    if (err.code === "P2003" || err.code === "P2014") {
      return "Impossibile completare l'operazione: l'elemento è collegato ad altri dati.";
    }
  }
  return fallback;
}
