import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 p-6 pt-24 text-center">
      <h1 className="text-xl font-semibold">Pagina non trovata</h1>
      <p className="text-sm text-neutral-500">
        L&apos;elemento cercato non esiste o è stato eliminato.
      </p>
      <Link
        href="/"
        className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
      >
        Torna alla dashboard
      </Link>
    </div>
  );
}
