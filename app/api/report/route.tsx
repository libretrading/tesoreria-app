import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { ReportDocument } from "@/lib/report/ReportDocument";
import { getWeeklyReportData } from "@/lib/report/report-data";
import { getActiveCompanyId } from "@/lib/company";

export const dynamic = "force-dynamic";

export async function GET() {
  const companyId = await getActiveCompanyId();
  if (!companyId) {
    return NextResponse.json({ error: "Nessuna azienda attiva" }, { status: 400 });
  }

  let data;
  try {
    data = await getWeeklyReportData(companyId);
  } catch (err) {
    console.error("Errore lettura dati report", err);
    return NextResponse.json({ error: "Impossibile generare il report" }, { status: 500 });
  }

  const document = <ReportDocument data={data} />;

  try {
    const buffer = await renderToBuffer(document);
    const filename = `report-tesoreria-${data.generatedAt.toISOString().slice(0, 10)}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("Errore generazione PDF report", err);
    return NextResponse.json({ error: "Impossibile generare il report" }, { status: 500 });
  }
}
