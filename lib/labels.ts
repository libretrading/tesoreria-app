export const BUSINESS_LINE_LABELS: Record<string, string> = {
  noleggio_carrelli: "Noleggio carrelli",
  vendita_carrelli: "Vendita carrelli",
  assistenza_carrelli: "Assistenza carrelli",
  noleggio_pulizia: "Noleggio pulizia",
  vendita_pulizia: "Vendita pulizia",
  assistenza_pulizia: "Assistenza pulizia",
};

export const BUSINESS_LINES = Object.keys(BUSINESS_LINE_LABELS);

/** Categoria trasversale (noleggio / vendita / assistenza) ricavata dalla linea di business. */
export function serviceTypeOf(businessLine: string): string {
  return businessLine.split("_")[0] ?? businessLine;
}

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  noleggio: "Noleggio",
  vendita: "Vendita",
  assistenza: "Assistenza",
};

export const RECEIVABLE_STATUS_LABELS: Record<string, string> = {
  aperto: "Aperto",
  incassato: "Incassato",
  insoluto: "Insoluto",
};

export const PAYABLE_STATUS_LABELS: Record<string, string> = {
  aperto: "Aperto",
  pagato: "Pagato",
};

export const FACILITY_TYPE_LABELS: Record<string, string> = {
  conto_corrente: "Conto corrente",
  anticipo_fatture_sbf: "Anticipo fatture / SBF",
  mutuo: "Mutuo",
  leasing: "Leasing",
};

export const RECURRING_FREQUENCY_LABELS: Record<string, string> = {
  mensile: "Mensile",
  trimestrale: "Trimestrale",
  semestrale: "Semestrale",
  annuale: "Annuale",
};

export const RECURRING_TYPE_LABELS: Record<string, string> = {
  entrata: "Entrata",
  uscita: "Uscita",
};

export const RECURRING_CATEGORY_LABELS: Record<string, string> = {
  iva: "IVA",
  ires: "IRES",
  irap: "IRAP",
  dipendenti: "Dipendenti",
  altro: "Altro",
};

export const RECURRING_CATEGORIES = Object.keys(RECURRING_CATEGORY_LABELS);

/** Moltiplicatore per annualizzare un importo ricorrente in base alla frequenza. */
export const RECURRING_ANNUAL_MULTIPLIER: Record<string, number> = {
  mensile: 12,
  trimestrale: 4,
  semestrale: 2,
  annuale: 1,
};

export const COUNTERPARTY_TYPE_LABELS: Record<string, string> = {
  cliente: "Cliente",
  fornitore: "Fornitore",
};
