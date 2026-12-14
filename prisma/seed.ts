import { addMonths, subDays } from "date-fns";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { todayUtc, toUtcDateOnly } from "../lib/dates";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

const today = todayUtc();

async function main() {
  // -------------------------------------------------------------------
  // Azienda demo (ogni riga sotto e' scoped a questa azienda)
  // -------------------------------------------------------------------

  const company = await prisma.company.create({
    data: { name: "Azienda demo", note: "Dati di esempio creati da prisma/seed.ts" },
  });
  const companyId = company.id;

  // -------------------------------------------------------------------
  // Banche + linee di credito
  // -------------------------------------------------------------------

  const intesa = await prisma.bank.create({
    data: { companyId, name: "Intesa Sanpaolo", note: "Banca principale, conto operativo" },
  });
  const unicredit = await prisma.bank.create({
    data: { companyId, name: "UniCredit", note: "SBF su fatture noleggio + mutuo flotta" },
  });
  const bper = await prisma.bank.create({
    data: { companyId, name: "BPER Banca", note: "Leasing macchine pulizia industriale" },
  });

  await prisma.bankFacility.create({
    data: {
      companyId,
      bankId: intesa.id,
      type: "conto_corrente",
      plafond: 50000,
      usedAmount: 12400,
      interestRate: 0,
      startDate: subDays(today, 900),
    },
  });

  await prisma.bankFacility.create({
    data: {
      companyId,
      bankId: unicredit.id,
      type: "anticipo_fatture_sbf",
      plafond: 150000,
      usedAmount: 138000,
      interestRate: 4.5,
      startDate: subDays(today, 600),
      endDate: addMonths(today, 6),
      note: "Fido SBF su fatture noleggio e assistenza",
    },
  });

  const mutuoUnicredit = await prisma.bankFacility.create({
    data: {
      companyId,
      bankId: unicredit.id,
      type: "mutuo",
      plafond: 200000,
      // capitale residuo corrente (allineato alla rata non pagata piu' recente
      // nel piano di ammortamento sotto); aggiornamento manuale per ora
      usedAmount: 162100,
      interestRate: 3.25,
      startDate: subDays(today, 365),
      endDate: addMonths(today, 55),
      note: "Mutuo acquisto flotta carrelli a noleggio",
    },
  });

  const leasingBper = await prisma.bankFacility.create({
    data: {
      companyId,
      bankId: bper.id,
      type: "leasing",
      plafond: 80000,
      usedAmount: 61200,
      interestRate: 3.9,
      startDate: subDays(today, 200),
      endDate: addMonths(today, 40),
      note: "Leasing lavasciuga industriali",
    },
  });

  // -------------------------------------------------------------------
  // Piano di ammortamento (mutuo + leasing)
  // -------------------------------------------------------------------

  await prisma.loanScheduleRow.createMany({
    data: [
      {
        companyId,
        bankFacilityId: mutuoUnicredit.id,
        dueDate: subDays(today, 30),
        outstandingPrincipal: 165000,
        principalAmount: 2900,
        interestAmount: 445,
        paid: true,
      },
      {
        companyId,
        bankFacilityId: mutuoUnicredit.id,
        dueDate: addMonths(today, 0),
        outstandingPrincipal: 162100,
        principalAmount: 2915,
        interestAmount: 430,
        paid: false,
      },
      {
        companyId,
        bankFacilityId: mutuoUnicredit.id,
        dueDate: addMonths(today, 1),
        outstandingPrincipal: 159185,
        principalAmount: 2930,
        interestAmount: 415,
        paid: false,
      },
      {
        companyId,
        bankFacilityId: leasingBper.id,
        dueDate: addMonths(today, 0),
        outstandingPrincipal: 61200,
        principalAmount: 1350,
        interestAmount: 199,
        paid: false,
      },
      {
        companyId,
        bankFacilityId: leasingBper.id,
        dueDate: addMonths(today, 1),
        outstandingPrincipal: 59850,
        principalAmount: 1358,
        interestAmount: 191,
        paid: false,
      },
    ],
  });

  // -------------------------------------------------------------------
  // Saldi storici banca
  // -------------------------------------------------------------------

  await prisma.bankBalanceSnapshot.createMany({
    data: [
      { companyId, bankId: intesa.id, date: toUtcDateOnly(subDays(today, 14)), balance: 34200.5 },
      { companyId, bankId: intesa.id, date: toUtcDateOnly(subDays(today, 7)), balance: 29850 },
      { companyId, bankId: intesa.id, date: today, balance: 31120.75 },
      { companyId, bankId: unicredit.id, date: toUtcDateOnly(subDays(today, 7)), balance: 8400 },
      { companyId, bankId: unicredit.id, date: today, balance: 12760.2 },
      { companyId, bankId: bper.id, date: today, balance: 5600 },
    ],
  });

  // -------------------------------------------------------------------
  // Anagrafica clienti / fornitori
  // -------------------------------------------------------------------

  const clienteLogistica = await prisma.counterparty.create({
    data: { companyId, type: "cliente", name: "Logistica Bianchi Srl" },
  });
  const clienteFacchini = await prisma.counterparty.create({
    data: { companyId, type: "cliente", name: "Facchini & Co. SpA" },
  });
  const fornitoreRicambi = await prisma.counterparty.create({
    data: {
      companyId,
      type: "fornitore",
      name: "Ricambi Industriali Rossi Srl",
      note: "Fornitore principale ricambi carrelli",
    },
  });
  const fornitoreCarburanti = await prisma.counterparty.create({
    data: { companyId, type: "fornitore", name: "Energas Distribuzione Spa" },
  });

  // -------------------------------------------------------------------
  // Scadenzario attivo
  // -------------------------------------------------------------------

  await prisma.receivable.createMany({
    data: [
      {
        companyId,
        counterpartyId: clienteLogistica.id,
        amount: 4200,
        dueDate: addMonths(today, 0),
        businessLine: "noleggio_carrelli",
        status: "aperto",
      },
      {
        companyId,
        counterpartyId: clienteLogistica.id,
        amount: 1350,
        dueDate: subDays(today, 45),
        businessLine: "assistenza_carrelli",
        status: "insoluto",
      },
      {
        companyId,
        counterpartyId: clienteFacchini.id,
        amount: 18500,
        dueDate: subDays(today, 10),
        businessLine: "vendita_carrelli",
        status: "incassato",
        collectedDate: subDays(today, 8),
      },
      {
        companyId,
        counterpartyId: clienteFacchini.id,
        amount: 2600,
        dueDate: addMonths(today, 1),
        businessLine: "noleggio_pulizia",
        status: "aperto",
      },
    ],
  });

  // -------------------------------------------------------------------
  // Scadenzario passivo
  // -------------------------------------------------------------------

  await prisma.payable.createMany({
    data: [
      {
        companyId,
        counterpartyId: fornitoreRicambi.id,
        amount: 7800,
        dueDate: addMonths(today, 0),
        status: "aperto",
      },
      {
        companyId,
        counterpartyId: fornitoreRicambi.id,
        amount: 3100,
        dueDate: subDays(today, 20),
        status: "pagato",
        paidDate: subDays(today, 21),
      },
      {
        companyId,
        counterpartyId: fornitoreCarburanti.id,
        amount: 1450,
        dueDate: addMonths(today, 0),
        status: "aperto",
      },
    ],
  });

  // -------------------------------------------------------------------
  // Voci ricorrenti
  // -------------------------------------------------------------------

  await prisma.recurringItem.createMany({
    data: [
      {
        companyId,
        description: "Stipendi personale officina",
        type: "uscita",
        category: "dipendenti",
        amount: 14500,
        frequency: "mensile",
        nextDueDate: addMonths(today, 0),
      },
      {
        companyId,
        description: "IVA trimestrale",
        type: "uscita",
        category: "iva",
        amount: 9200,
        frequency: "trimestrale",
        nextDueDate: addMonths(today, 1),
      },
      {
        companyId,
        description: "Canone assistenza gestionale",
        type: "uscita",
        category: "altro",
        amount: 380,
        frequency: "mensile",
        nextDueDate: addMonths(today, 0),
      },
    ],
  });

  // -------------------------------------------------------------------
  // Soglie di allerta
  // -------------------------------------------------------------------

  await prisma.alertThreshold.createMany({
    data: [
      { companyId, type: "liquidita_minima", value: 15000, note: "Somma saldi tutte le banche" },
      { companyId, type: "giorni_ritardo_credito", value: 30, note: "Oltre 30gg un credito aperto e' a rischio" },
      { companyId, type: "utilizzo_fido_max", value: 90, note: "Soglia critica utilizzo fidi/anticipo fatture" },
      { companyId, type: "pfn_ebitda_warning", value: 3, note: "Soglia gialla PFN/EBITDA" },
      { companyId, type: "pfn_ebitda_critical", value: 4, note: "Soglia rossa PFN/EBITDA" },
      { companyId, type: "pfn_equity_warning", value: 2, note: "Soglia gialla PFN/Patrimonio netto" },
      { companyId, type: "pfn_equity_critical", value: 3, note: "Soglia rossa PFN/Patrimonio netto" },
      {
        companyId,
        type: "concentrazione_fornitore_max",
        value: 25,
        note: "Rischio concentrazione: quota massima di un singolo fornitore sul totale debiti aperti",
      },
    ],
  });

  // -------------------------------------------------------------------
  // Dati finanziari (leva finanziaria)
  // -------------------------------------------------------------------

  await prisma.financialSnapshot.create({
    data: {
      companyId,
      date: today, // gia' normalizzato a mezzanotte UTC
      equity: 150000,
      ebitda: 95000,
      note: "Valori da bilancio provvisorio",
    },
  });

  console.log("Seed completato per l'azienda:", company.name);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
