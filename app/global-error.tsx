"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-full flex-col items-center gap-4 p-6 pt-24 text-center antialiased">
        <h1 className="text-xl font-semibold">Si è verificato un errore</h1>
        <p className="text-sm text-neutral-500">
          L&apos;applicazione non è riuscita a caricarsi. Puoi riprovare.
        </p>
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Riprova
        </button>
      </body>
    </html>
  );
}
