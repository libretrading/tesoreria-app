<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Progetto: Tesoreria (multi-azienda)

Leggi `README.md` (sezioni "Personalizzare l'app" e "Regole per chi modifica il codice").
In sintesi: ogni query Prisma filtra per `companyId`; i file `actions.ts` esportano solo
funzioni async (mai tipi); prima di concludere esegui `npx tsc --noEmit` e `npm run lint`;
dopo ogni modifica allo schema esegui `npx prisma migrate dev` e `npx prisma generate`;
non eseguire `npm run db:seed` né committare `.env` / `dev.db`.
