# Note per estensioni future

Appunti di progettazione per funzionalità non ancora implementate, così
quando saranno da costruire sarà un'estensione dello schema/pattern
esistente e non una riscrittura.

## Import CSV/Excel da gestionale (Receivable e Payable)

**Mapping colonne → schema** (i nomi colonna del gestionale andranno
adattati al file reale quando lo vedremo, questo è indicativo):

| Colonna gestionale (esempio) | Campo schema                          | Note |
| ----------------------------- | -------------------------------------- | ---- |
| Ragione sociale                | `Counterparty.name`                    | risolvere per nome (case-insensitive) o creare se non esiste |
| Tipo (cliente/fornitore)       | `Counterparty.type`                    | solo se la controparte va creata |
| Importo                        | `Receivable.amount` / `Payable.amount` | |
| Data scadenza                  | `dueDate`                              | normalizzare con `toUtcDateOnly` (vedi `lib/dates.ts`) — stessa convenzione usata ovunque nell'app |
| Linea di business               | `Receivable.businessLine`              | solo Receivable; serve una tabella di mapping dai codici/etichette del gestionale ai 6 valori in `lib/labels.ts` (`BUSINESS_LINE_LABELS`) |
| Note / causale                 | `note`                                 | |

**Deduplica / re-import idempotente**: oggi `Receivable`/`Payable` non
hanno un riferimento esterno stabile, quindi importare due volte lo stesso
export creerebbe righe duplicate. Prima di costruire l'import conviene
aggiungere un campo opzionale `externalRef String? @unique` (o
`@@unique([externalRef])` scoperto per tipo) a entrambi i modelli, popolato
dal numero documento/fattura del gestionale. L'import poi fa un
upsert-per-externalRef invece di un insert cieco.

**Validazione**: riusare `receivableSchema` / `payableSchema` già definiti
in `lib/validation.ts`, riga per riga — è la stessa validazione dei form
manuali, così i dati importati rispettano le stesse regole.

## Import estratti conto bancari (BankBalanceSnapshot)

Il formato varia per banca. Due casi possibili in ingresso:
1. Il file contiene già un saldo di chiusura per data → mapping diretto.
2. Il file contiene un elenco movimenti → il saldo di chiusura giornaliero
   va derivato prendendo l'ultimo movimento di ciascun giorno (o il primo
   del giorno successivo meno il suo importo).

**Mapping colonne → schema**:

| Colonna estratto conto | Campo schema | Note |
| ------------------------ | ------------- | ---- |
| Data                    | `BankBalanceSnapshot.date` | normalizzare con `toUtcDateOnly` — **fondamentale**: il vincolo di unicità è su `(bankId, date)` a livello di giorno di calendario, un import che scrive un timestamp con ora diversa da mezzanotte UTC creerebbe righe duplicate invece di sovrascrivere (bug già capitato una volta nel form manuale, vedi commit di fix in `lib/validation.ts`) |
| Saldo contabile/disponibile | `balance` | chiarire con l'utente quale dei due usare, oggi il campo è unico |

**Identificazione banca**: il formato è specifico per singola banca, quindi
il flusso di import più semplice è "un file = una banca", scelta
dall'utente in un select prima di caricare il file. Un'estensione futura
potrebbe riconoscere automaticamente la banca dall'IBAN in intestazione,
il che richiederebbe aggiungere un campo `iban` a `Bank`.

**Deduplica**: qui non serve un campo aggiuntivo — il vincolo unique
`(bankId, date)` già esistente rende l'import naturalmente idempotente via
upsert (stesso pattern già usato in `createBalanceSnapshot`,
`app/saldi/actions.ts`).

## Pattern di implementazione suggerito (per entrambi)

- Libreria di parsing: `papaparse` per CSV, `xlsx` o `exceljs` per Excel
  (leggere, nessun binario nativo, già lato client possibile).
- Flusso: pagina di upload → parsing lato client → tabella di
  anteprima/mapping colonne (permettere all'utente di correggere il
  mapping se l'header non combacia) → conferma → invio righe come JSON a
  una Server Action.
- La Server Action **rivalida ogni riga** con gli schema Zod esistenti
  (mai fidarsi solo del parsing lato client), scrive in una singola
  transazione Prisma, e ritorna un report riga-per-riga (importate /
  scartate con motivo) da mostrare all'utente.
- Il componente di anteprima/mapping può essere generico e riutilizzato
  per tutti e tre i tipi di import (righe = i dati parsati, colonne =
  campi dello schema target).
