# Tesoreria

Applicazione web di tesoreria aziendale, **multi-azienda**: tiene separata la
contabilità di più aziende (scegli l'azienda attiva dal menu in alto, nessun login).

Cosa fa: saldi per banca, linee di credito e finanziamenti, scadenzario attivo/passivo,
voci ricorrenti (IVA, stipendi...), cash flow previsionale a 13 settimane, simulatore di
scenario, concentrazione fornitori, leva finanziaria (PFN/EBITDA), report PDF settimanale,
soglie di allerta configurabili per azienda.

Stack: Next.js 16 (App Router), React 19, Prisma 7 + SQLite, Tailwind 4, Zod, Recharts.
Il database è un singolo file locale (`dev.db`): nessun server da installare.

## Installazione su Windows 11

1. Installa Node.js LTS (20.9 o superiore) e Git. In PowerShell:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   ```

   Chiudi e riapri il terminale, poi controlla con `node -v`.

2. Scarica il progetto e installa le dipendenze:

   ```powershell
   git clone https://github.com/libretrading/tesoreria-app.git
   cd tesoreria-app
   npm install
   ```

   Se `npm install` fallisce su `better-sqlite3`, installa "Visual Studio Build Tools"
   con il carico di lavoro "Sviluppo desktop con C++" e riprova.

3. Crea il file `.env` e il database (vuoto):

   ```powershell
   Set-Content .env 'DATABASE_URL="file:./dev.db"'
   npx prisma migrate deploy
   npx prisma generate
   ```

4. Avvia:

   ```powershell
   npm run dev
   ```

   Apri http://localhost:3000: al primo accesso ti chiede di creare la tua azienda.
   Il database parte **vuoto**. Non eseguire `npm run db:seed` (inserisce dati demo).

Per l'uso quotidiano, più veloce: `npm run build` e poi `npm run start`.

## Avvio con un doppio clic (Windows)

Dopo l'installazione, per non usare il terminale ogni volta, crea il collegamento sul Desktop
(una volta sola, da PowerShell nella cartella del progetto):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\crea-collegamento-desktop.ps1
```

Da quel momento basta il doppio clic sull'icona **Tesoreria**: avvia il server, apre il browser
e alla prima esecuzione installa e compila da solo. La finestra nera nella barra delle
applicazioni è il server: se la chiudi, l'app si spegne.

Dopo aver modificato il codice (anche con Codex), l'app avviata così usa la versione compilata
in precedenza. Per applicare le modifiche, avvia con `avvia-tesoreria.bat ricompila`
oppure esegui `npm run build`.

**Backup:** tutti i dati sono nel file `dev.db` nella cartella del progetto. Copialo
periodicamente. Non va mai committato (è già in `.gitignore`).

## Personalizzare l'app

- **Linee di business** (usate negli incassi): `lib/labels.ts`, costante `BUSINESS_LINE_LABELS`.
- **Soglie e valori predefiniti degli alert**: `lib/thresholds.ts`.
- **Etichette, categorie ricorrenti, tipi di fido**: `lib/labels.ts`.
- **Struttura dei dati**: `prisma/schema.prisma`.
- **Idee non ancora implementate** (import CSV/Excel dal gestionale...): `NOTES.md`.

## Regole per chi modifica il codice (anche un assistente AI)

Queste regole valgono anche per Codex / Claude Code. `AGENTS.md` contiene le stesse indicazioni.

- Questa versione di Next.js ha differenze rispetto a quella "classica": prima di scrivere
  codice consulta le guide in `node_modules/next/dist/docs/`.
- Prima di dire "fatto" devono passare `npx tsc --noEmit` e `npm run lint`.
- Dopo ogni modifica a `prisma/schema.prisma`: `npx prisma migrate dev --name <nome>` e
  `npx prisma generate`.
- **Multi-azienda:** ogni tabella ha `companyId`. Ogni query e ogni mutazione deve filtrare
  per `companyId` (vedi `lib/company.ts`: `requireActiveCompanyId` nelle pagine,
  `getActiveCompanyId` nelle server action). Mai leggere o scrivere dati senza.
- Nei file `actions.ts` (`"use server"`) si esportano **solo funzioni async**, mai tipi.
  Il tipo `ActionResult` è in `lib/action-errors.ts`.
- Le server action validano con Zod (`lib/validation.ts`) e restituiscono `ActionResult`
  invece di lanciare eccezioni.
- Non committare `.env` né `dev.db`.
