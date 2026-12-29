import { useMemo, useState } from "react";
import { useStore } from "../store";
import { toArabicDate, toArabicNumber, toArabicDigits } from "../../../core/src";

/** تقارير الشهر: فلتر شهر، نسبة الإلغاء، متوسط الإيراد اليومي، وتصدير PDF وExcel. */
export default function AdminReports() {
  const store = useStore();
  const [month, setMonth] = useState(store.rules.demoDay.slice(0, 7));

  /** The six months the clinic has data for, newest first. */
  const months = useMemo(() => {
    const set = new Set(store.seed.appointments.map((a) => a.appointmentDate.slice(0, 7)));
    set.add(store.rules.demoDay.slice(0, 7));
    return [...set].sort().reverse().slice(0, 6);
  }, [store.seed.appointments, store.rules.demoDay]);

  const inMonth = useMemo(
    () => store.seed.appointments.filter((a) => a.appointmentDate.startsWith(month)),
    [store.seed.appointments, month],
  );
  const done = inMonth.filter((a) => a.status === "COMPLETED");
  const reviews = [...((store.seed.reviews ?? []) as Record<string, unknown>[])]
    .sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")));
  const cancelledRows = inMonth.filter((a) => a.status === "CANCELLED");
  const revenue = done.reduce((s, a) => s + store.appointmentRevenue(a), 0);
  const avgTicket = done.length ? Math.round(revenue / done.length) : 0;
  const cancelRate = inMonth.length ? Math.round((cancelledRows.length / inMonth.length) * 100) : 0;
  const activeDays = new Set(done.map((a) => a.appointmentDate)).size;
  const avgDaily = activeDays ? Math.round(revenue / activeDays) : 0;

  const byBranch = store.seed.branches.map((b) => {
    const rows = done.filter((a) => a.branchId === b.id);
    return { name: b.nameAr, count: rows.length, revenue: rows.reduce((s, a) => s + store.appointmentRevenue(a), 0) };
  });
  const byDoctor = store.seed.doctors.map((d) => {
    const rows = done.filter((a) => a.doctorId === d.id);
    return { name: d.fullNameAr, count: rows.length, revenue: rows.reduce((s, a) => s + store.appointmentRevenue(a), 0) };
  });
  const byService = store.seed.services
    .map((s) => {
      const rows = done.filter((a) => a.serviceId === s.id);
      return { name: s.nameAr, count: rows.length, revenue: rows.length * s.priceEgp };
    })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = Math.max(...byService.map((s) => s.revenue), 1);

  const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const monthName = (m: string) => `${MONTHS_AR[Number(m.slice(5, 7)) - 1]} ${toArabicDigits(m.slice(0, 4))}`;
  const monthLabel = monthName(month);

  /** Excel reads SpreadsheetML as a real workbook: no dependency, opens in Excel and Sheets. */
  const exportExcel = () => {
    const esc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const cell = (v: string | number, type = "String") => `<Cell><Data ss:Type="${type}">${esc(v)}</Data></Cell>`;
    const table = (title: string, head: string[], rows: (string | number)[][]) =>
      `<Table><Column ss:Width="160"/>${head.map(() => '<Column ss:Width="90"/>').join("")}` +
      `<Row>${head.map((h) => cell(h)).join("")}</Row>` +
      rows.map((r) => `<Row>${r.map((v) => cell(v, typeof v === "number" ? "Number" : "String")).join("")}</Row>`).join("") +
      `</Table><!-- ${esc(title)} -->`;
    const xml =
      `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n` +
      `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">` +
      `<Worksheet ss:Name="التقرير">` +
      table("ملخص", ["البند", "القيمة"], [
        ["الشهر", month],
        ["الإيراد", revenue],
        ["زيارات مكتملة", done.length],
        ["مواعيد ملغاة", cancelledRows.length],
        ["نسبة الإلغاء %", cancelRate],
        ["متوسط قيمة الزيارة", avgTicket],
        ["متوسط الإيراد اليومي", avgDaily],
      ]) +
      table("الفرع", ["الفرع", "زيارات", "الإيراد"], byBranch.map((b) => [b.name, b.count, b.revenue])) +
      table("الطبيب", ["الطبيب", "زيارات", "الإيراد"], byDoctor.map((d) => [d.name, d.count, d.revenue])) +
      table("الخدمة", ["الخدمة", "زيارات", "الإيراد"], byService.map((s) => [s.name, s.count, s.revenue])) +
      `</Worksheet></Workbook>`;
    const blob = new Blob(["\ufeff", xml], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `تقرير-${month}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** PDF goes through the system print sheet, which offers «حفظ كـPDF» on desktop and on Android. */
  const exportPdf = () => window.print();

  return (
    <>
      <div className="topbar">
        <div>
          <h1>التقارير</h1>
          <div className="sub">أرقام محسوبة من المواعيد — ليست مُدخلة يدويًا</div>
        </div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card no-print">
          <div className="card-head">
            <h2>الشهر</h2>
            <div className="grow" />
            <button className="btn sm" onClick={exportExcel}>تصدير Excel</button>
            <button className="btn sm gold" onClick={exportPdf}>تصدير PDF</button>
          </div>
          <div className="filters open" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {months.map((m) => (
              <button key={m} className={`chip${month === m ? " on" : ""}`} onClick={() => setMonth(m)}>
                {monthName(m)}
              </button>
            ))}
          </div>
        </div>

        <div className="print-title" style={{ display: "none" }}>
          <b>Candles Clinics — تقرير {monthLabel}</b>
        </div>

        <div className="grid g4">
          <div className="kpi"><div className="t">إيراد الشهر</div><div className="v">{toArabicNumber(revenue)} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">نسبة الإلغاء</div><div className="v">{toArabicDigits(cancelRate)}<small>٪</small></div></div>
          <div className="kpi"><div className="t">متوسط الإيراد اليومي</div><div className="v">{toArabicNumber(avgDaily)} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">متوسط قيمة الزيارة</div><div className="v">{toArabicNumber(avgTicket)} <small>ج.م</small></div></div>
        </div>
        <div className="grid g3">
          <div className="kpi"><div className="t">زيارات مكتملة</div><div className="v">{toArabicNumber(done.length)}</div></div>
          <div className="kpi"><div className="t">مواعيد ملغاة</div><div className="v">{toArabicNumber(cancelledRows.length)}</div></div>
          <div className="kpi"><div className="t">أيام فيها زيارات</div><div className="v">{toArabicNumber(activeDays)}</div></div>
        </div>

        <div className="grid g2">
          <div className="card">
            <b style={{ fontSize: 13 }}>الإيراد حسب الفرع</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الفرع</th><th>زيارات</th><th>الإيراد</th></tr></thead>
              <tbody>
                {byBranch.map((b) => (
                  <tr key={b.name}><td>{b.name}</td><td className="mono">{toArabicNumber(b.count)}</td><td className="mono">{toArabicNumber(b.revenue)} ج.م</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <b style={{ fontSize: 13 }}>الإيراد حسب الطبيب</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الطبيب</th><th>زيارات</th><th>الإيراد</th></tr></thead>
              <tbody>
                {byDoctor.map((d) => (
                  <tr key={d.name}><td>{d.name}</td><td className="mono">{toArabicNumber(d.count)}</td><td className="mono">{toArabicNumber(d.revenue)} ج.م</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>أعلى الخدمات إيرادًا</b>
          {byService.length === 0 ? (
            <div className="empty-state">
              <div className="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg></div>
              <b>لا زيارات مكتملة في هذا الشهر</b>
              <span>اختر شهرًا آخر من الأعلى، أو أكمل الزيارات من مواعيد اليوم.</span>
            </div>
          ) : (
            <div className="grid" style={{ marginTop: 10, gap: 8 }}>
              {byService.map((s) => (
                <div key={s.name}>
                  <div className="between" style={{ marginBottom: 4 }}>
                    <span className="tiny">{s.name} · {toArabicNumber(s.count)} زيارة</span>
                    <span className="tiny mono">{toArabicNumber(s.revenue)} ج.م</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: "var(--line, #eee)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.round((s.revenue / maxRevenue) * 100)}%`, background: "var(--accent-deep, #b08a3e)", borderRadius: 99 }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><h2>تقييمات الزيارات</h2><div className="grow" />
            <span className="badge gold">{toArabicNumber(reviews.length)} تقييم</span></div>
          {reviews.length === 0 ? <div className="empty-cell">لسه مفيش تقييمات.</div> : null}
          <div className="svc-list">
            {reviews.map((r) => (
              <div className="svc-row" key={String(r.id)}>
                <div className="svc-main">
                  <div className="svc-name">{String(r.patientNameAr ?? "")} · {store.doctorName(String(r.doctorId ?? ""))}</div>
                  <div className="svc-meta">
                    <span style={{ color: "var(--accent-deep)" }}>{"★".repeat(Number(r.rating ?? 0))}{"☆".repeat(Math.max(0, 5 - Number(r.rating ?? 0)))}</span>
                    {" · "}{String(r.commentAr ?? "")}
                  </div>
                </div>
                <span className="badge gold">{toArabicNumber(Number(r.rating ?? 0))} / ٥</span>
              </div>
            ))}
          </div>
          <p className="note">التقييمات دي بترسلها الزائرة بعد الزيارة من شاشة «مواعيدي». تظهر للمدير فقط.</p>
        </div>

        <p className="note no-print">التقارير تظهر لمدير النظام فقط. السكرتيرة ترى سعر الزيارة والتحصيل، والطبيب لا يرى أي مبالغ. نسبة الإلغاء = المواعيد الملغاة ÷ كل مواعيد الشهر.</p>
      </div>
    </>
  );
}
