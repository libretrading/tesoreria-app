"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type ActionResult = { success: true } | { success: false; error: string };

/** Bottone di eliminazione con conferma in-pagina a due passaggi (no dialog nativo). */
export function DeleteButton({
  action,
  confirmMessage,
  label = "Elimina",
  redirectTo,
}: {
  action: () => Promise<ActionResult>;
  confirmMessage: string;
  label?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        if (redirectTo) router.push(redirectTo);
        router.refresh();
        setConfirming(false);
      } else {
        setError(result.error);
      }
    });
  };

  if (confirming) {
    return (
      <div className="inline-flex flex-col items-end gap-1">
        <div className="inline-flex items-center gap-2 text-xs">
          <span className="text-neutral-600 dark:text-neutral-400">{confirmMessage}</span>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending}
            className="font-medium text-red-600 hover:underline disabled:opacity-50"
          >
            {isPending ? "Eliminazione..." : "Sì, elimina"}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={isPending}
            className="font-medium text-neutral-500 hover:underline"
          >
            Annulla
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-xs font-medium text-red-600 hover:underline"
    >
      {label}
    </button>
  );
}
