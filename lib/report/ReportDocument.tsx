import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCurrency, formatDate, formatPercent } from "@/lib/format";
import { FACILITY_TYPE_LABELS } from "@/lib/labels";
import type { WeeklyReportData } from "./report-data";

const COLORS = {
  ink: "#111827",
  muted: "#6b7280",
  border: "#e5e7eb",
  headerBorder: "#111827",
  alert: "#991b1b",
  ok: "#059669",
};

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: COLORS.ink },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.headerBorder,
    paddingBottom: 12,
  },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 9, color: COLORS.muted, marginTop: 4 },
  section: { marginBottom: 18 },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    color: COLORS.ink,
  },
  table: { width: "100%" },
  tableHeaderRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.headerBorder,
    paddingVertical: 4,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 4,
  },
  tableHeaderCell: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: "#374151" },
  tableCell: { fontSize: 9 },
  totalRow: {
    flexDirection: "row",
    paddingVertical: 6,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.headerBorder,
  },
  totalLabel: { fontFamily: "Helvetica-Bold", fontSize: 9.5 },
  emptyRow: { paddingVertical: 6 },
  emptyText: { fontSize: 9, color: COLORS.muted, fontStyle: "italic" },
  alertItem: { fontSize: 9, marginBottom: 5, color: COLORS.alert },
  noAlert: { fontSize: 9.5, color: COLORS.ok },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 8,
    color: COLORS.muted,
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
  twoCol: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  colTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 6, color: COLORS.ink },
});

type Column = { label: string; width: `${number}%`; align?: "left" | "right" };

function DataTable({
  columns,
  rows,
  totalLabel,
  totalValue,
  emptyLabel,
}: {
  columns: Column[];
  rows: string[][];
  totalLabel?: string;
  totalValue?: string;
  emptyLabel: string;
}) {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeaderRow}>
        {columns.map((c, i) => (
          <Text
            key={i}
            style={[styles.tableHeaderCell, { width: c.width, textAlign: c.align ?? "left" }]}
          >
            {c.label}
          </Text>
        ))}
      </View>
      {rows.length === 0 ? (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>{emptyLabel}</Text>
        </View>
      ) : (
        rows.map((row, i) => (
          <View key={i} style={styles.tableRow}>
            {row.map((cell, j) => (
              <Text
                key={j}
                style={[
                  styles.tableCell,
                  { width: columns[j]?.width, textAlign: columns[j]?.align ?? "left" },
                ]}
              >
                {cell}
              </Text>
            ))}
          </View>
        ))
      )}
      {totalLabel && (
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { width: columns[0]?.width }]}>{totalLabel}</Text>
          {columns.slice(1, -1).map((c, i) => (
            <Text key={i} style={{ width: c.width }} />
          ))}
          <Text
            style={[
              styles.totalLabel,
              { width: columns[columns.length - 1]?.width, textAlign: "right" },
            ]}
          >
            {totalValue}
          </Text>
        </View>
      )}
    </View>
  );
}

export function ReportDocument({ data }: { data: WeeklyReportData }) {
  const receivablesTotal = data.receivables.reduce((s, r) => s + r.amount, 0);
  const payablesTotal = data.payables.reduce((s, p) => s + p.amount, 0);

  return (
    <Document title="Report Tesoreria Settimanale">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Report Tesoreria Settimanale</Text>
          <Text style={styles.subtitle}>Generato il {formatDate(data.generatedAt)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Posizione di cassa consolidata</Text>
          <DataTable
            columns={[
              { label: "Banca", width: "40%" },
              { label: "Aggiornato al", width: "30%" },
              { label: "Saldo", width: "30%", align: "right" },
            ]}
            rows={data.banks.map((b) => [
              b.name,
              b.date ? formatDate(b.date) : "—",
              b.balance !== null ? formatCurrency(b.balance) : "—",
            ])}
            totalLabel="Totale liquidità"
            totalValue={formatCurrency(data.totalLiquidity)}
            emptyLabel="Nessuna banca censita."
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Scadenzario prossime {Math.round(data.scheduleHorizonDays / 7)} settimane
          </Text>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={styles.colTitle}>Crediti in scadenza</Text>
              <DataTable
                columns={[
                  { label: "Cliente", width: "55%" },
                  { label: "Scad.", width: "20%" },
                  { label: "Importo", width: "25%", align: "right" },
                ]}
                rows={data.receivables.map((r) => [
                  r.counterpartyName,
                  formatDate(r.dueDate),
                  formatCurrency(r.amount),
                ])}
                totalLabel="Totale"
                totalValue={formatCurrency(receivablesTotal)}
                emptyLabel="Nessun credito in scadenza."
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.colTitle}>Debiti in scadenza</Text>
              <DataTable
                columns={[
                  { label: "Fornitore", width: "55%" },
                  { label: "Scad.", width: "20%" },
                  { label: "Importo", width: "25%", align: "right" },
                ]}
                rows={data.payables.map((p) => [
                  p.counterpartyName,
                  formatDate(p.dueDate),
                  formatCurrency(p.amount),
                ])}
                totalLabel="Totale"
                totalValue={formatCurrency(payablesTotal)}
                emptyLabel="Nessun debito in scadenza."
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Utilizzo fidi per banca</Text>
          <DataTable
            columns={[
              { label: "Banca", width: "23%" },
              { label: "Tipo", width: "19%" },
              { label: "Plafond", width: "16%", align: "right" },
              { label: "Utilizzato", width: "16%", align: "right" },
              { label: "%", width: "8%", align: "right" },
              { label: "Disponibile", width: "18%", align: "right" },
            ]}
            rows={data.facilities.map((f) => [
              f.bankName,
              FACILITY_TYPE_LABELS[f.type] ?? f.type,
              formatCurrency(f.plafond),
              formatCurrency(f.usedAmount),
              formatPercent(f.pct),
              formatCurrency(f.plafond - f.usedAmount),
            ])}
            emptyLabel="Nessuna linea di credito censita."
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert attivi</Text>
          {data.alerts.length === 0 ? (
            <Text style={styles.noAlert}>Nessun alert attivo al momento della generazione.</Text>
          ) : (
            data.alerts.map((alert, i) => (
              <Text key={i} style={styles.alertItem}>
                • {alert}
              </Text>
            ))
          )}
        </View>

        <Text style={styles.footer} fixed>
          Report generato automaticamente da Tesoreria · {formatDate(data.generatedAt)} · documento
          a uso interno, non certificato
        </Text>
      </Page>
    </Document>
  );
}
