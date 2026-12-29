import { PlatformGlyph } from "../components/Icon";
import { useState } from "react";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso, summariseDay, summariseRange, weekDates, monthDates, MARK_LABEL_AR, toArabicDigits, averageLabelAr, toArabicNumber } from "../../../core/src";
import { Confirm } from "../components/Modal";
import { AppointmentDialog } from "../components/AdminDialogs";
import { Fab } from "../components/Fab";

export default function AdminAppointments() {
  const store = useStore();
  const [branch, setBranch] = useState<string>("all");
  const [cancelFor, setCancelFor] = useState<{ id: string; label: string } | null>(null);
  const [deleteFor, setDeleteFor] = useState<{ id: string; label: string } | null>(null);
  const [status, setStatus] = useState<string>("all");
  const [adding, setAdding] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string } | null>(null);
  // الأسبوع والشهر: اليوم المختار، ومواعيده تتحط تحته.
  const [selectedDate, setSelectedDate] = useState<string>(store.rules.demoDay);
  const all = store.seed.appointments;
  const todayCount = all.filter((a) => a.appointmentDate === store.rules.demoDay).length;
  const list = all
    .filter((a) => branch === "all" || a.branchId === branch)
    .filter((a) => status === "all" || a.status === status)
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate) || a.slotTime.localeCompare(b.slotTime));
  const statuses = Array.from(new Set(all.map((a) => a.status)));
  const selectedList = all
    .filter((a) => a.appointmentDate === selectedDate)
    .filter((a) => branch === "all" || a.branchId === branch)
    .filter((a) => status === "all" || a.status === status)
    .sort((a, b) => a.slotTime.localeCompare(b.slotTime));
  const revenue = list.filter((a) => a.status === "COMPLETED").reduce((s, a) => s + store.price(a.serviceId), 0);

  const renderList = (items: typeof list, empty: string) => (
    <div className="svc-list">
      {items.length === 0 ? <div className="empty-cell">{empty}</div> : null}
      {items.map((a) => (
        <div className="svc-row appt-card" key={a.id}>
          <div className="appt-head">
            <span className="appt-time">{toArabicTime(a.slotTime)}</span>
            <div className="svc-main">
              <div className="svc-name">{a.patientNameAr}</div>
              <div className="svc-meta">{store.serviceName(a.serviceId)} · {store.doctorName(a.doctorId)}</div>
            </div>
            <span className={`badge ${a.status === "COMPLETED" ? "green" : a.status === "CANCELLED" ? "grey" : "sky"}`}>{store.statusLabel(a.status)}</span>
          </div>
          <div className="appt-foot">
            <span className="tiny mono" dir="ltr">{a.bookingCode}</span>
            <span className="tiny">{toArabicNumber(store.price(a.serviceId))} ج.م</span>
            <span className="tiny">{store.seed.branches.find((b) => b.id === a.branchId)?.nameAr}</span>
            <div className="row-actions">
            <button className="icon-btn" onClick={() => setEditing({ id: a.id })} aria-label="تعديل الموعد" title="تعديل الموعد">
              <PlatformGlyph name="edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16v4zM14 6l4 4" /></svg></PlatformGlyph>
            </button>
            <button className="icon-btn" disabled={a.status === "CANCELLED"} onClick={() => setCancelFor({ id: a.id, label: `${a.bookingCode} — ${a.patientNameAr}` })} aria-label="إلغاء الموعد" title="إلغاء الموعد">
              <PlatformGlyph name="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M9 9l6 6M15 9l-6 6" /></svg></PlatformGlyph>
            </button>
            <button className="icon-btn danger" onClick={() => setDeleteFor({ id: a.id, label: `${a.bookingCode} — ${a.patientNameAr}` })} aria-label="حذف الموعد" title="حذف الموعد">
              <PlatformGlyph name="trash"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10 11v6M14 11v6" /></svg></PlatformGlyph>
            </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="topbar">
        <div><h1>المواعيد</h1>
          <div className="sub">{toArabicDate(todayIso())} · {todayCount} موعداً في بيانات {toArabicDate(store.rules.demoDay)} · {all.length} في النظام كله</div></div>
        <div className="grow" />
        <button className={`icon-btn${filtersOpen ? " on" : ""}`} onClick={() => setFiltersOpen((v) => !v)}
          aria-label="الفلاتر" title="الفلاتر">
          <PlatformGlyph name="filter">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
          </PlatformGlyph>
        </button>

        
      </div>
      <div className="content">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          {(["day", "week", "month"] as const).map((m) => (
            <button key={m} className={`chip${store.viewMode === m ? " on" : ""}`} onClick={() => store.setViewMode(m)}>
              {m === "day" ? "يوم" : m === "week" ? "أسبوع" : "شهر"}
            </button>
          ))}
        </div>
        <div className={`card soft between filters${filtersOpen ? " open" : ""}`}>
          <div className="row" style={{ gap: 8 }}>
            <span className="tiny">الفرع</span>
            <button className={`chip${branch === "all" ? " on" : ""}`} onClick={() => setBranch("all")}>كل الفروع</button>
            {store.seed.branches.map((b) => (
              <button key={b.id} className={`chip${branch === b.id ? " on" : ""}`} onClick={() => setBranch(b.id)}>{b.nameAr}</button>
            ))}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="tiny">الحالة</span>
            <button className={`chip${status === "all" ? " on" : ""}`} onClick={() => setStatus("all")}>الكل</button>
            {statuses.map((s) => (
              <button key={s} className={`chip${status === s ? " on" : ""}`} onClick={() => setStatus(s)}>{store.statusLabel(s)}</button>
            ))}
          </div>
        </div>

        {store.viewMode === "week" ? <WeekPanel appointments={all} today={store.rules.demoDay} selected={selectedDate} onPick={setSelectedDate} closedDays={store.seed.closedDays} holidays={store.seed.holidays} /> : null}
        {store.viewMode === "month" ? <MonthPanel appointments={all} today={store.rules.demoDay} selected={selectedDate} onPick={setSelectedDate} closedDays={store.seed.closedDays} holidays={store.seed.holidays} onToggleClosed={store.toggleClosedDay} onToggleHoliday={store.toggleHoliday} /> : null}
        <div className="grid g3" style={{ display: store.viewMode === "day" ? undefined : "none" }}>
          <div className="kpi"><div className="t">عدد المواعيد المعروضة</div><div className="v">{toArabicNumber(list.length)}</div></div>
          <div className="kpi"><div className="t">مكتملة</div><div className="v">{toArabicNumber(list.filter((a) => a.status === "COMPLETED").length)}</div></div>
          <div className="kpi"><div className="t">إيراد الزيارات المكتملة</div><div className="v">{toArabicNumber(revenue)} <small>ج.م</small></div></div>
        </div>

        <div className="card" style={{ display: store.viewMode === "day" ? undefined : "none" }}>
          {renderList(list, "لا توجد مواعيد بهذا الفلتر.")}
        </div>
        {store.viewMode === "day" ? null : (
          <div className="card">
            <div className="between">
              <div><div className="tiny">مواعيد اليوم المختار</div><b style={{ fontSize: 15 }}>{toArabicDate(selectedDate)}</b></div>
              <span className="tiny">{selectedList.length} موعد</span>
            </div>
            <div style={{ marginTop: 8 }}>{renderList(selectedList, "لا توجد مواعيد في هذا اليوم.")}</div>
          </div>
        )}
      </div>

      <Fab label="موعد جديد" onClick={() => setAdding(true)} />
      <AppointmentDialog open={adding} appointment={null} onClose={() => setAdding(false)} />
      <AppointmentDialog open={!!editing} appointment={editing ? all.find((x) => x.id === editing.id) ?? null : null} onClose={() => setEditing(null)} />

      <Confirm open={!!cancelFor} title="إلغاء الموعد" confirmLabel="ألغِ الموعد"
        message={cancelFor ? <>سيتم إلغاء الموعد <b>{cancelFor.label}</b>. الموعد هيفضل في السجل بحالة «ملغي» والوقت هيفضل محسوب عليه.</> : null}
        onConfirm={() => { if (cancelFor) store.setStatus(cancelFor.id, "CANCELLED"); }}
        onClose={() => setCancelFor(null)} />

      <Confirm open={!!deleteFor} title="حذف الموعد" danger confirmLabel="احذف الموعد"
        message={deleteFor ? <>سيتم حذف الموعد <b>{deleteFor.label}</b> نهائياً من الجدول، والوقت هيفضى للحجز. الإجراء بيتسجل في سجل التغييرات.</> : null}
        onConfirm={() => { if (deleteFor) store.deleteAppointment(deleteFor.id); }}
        onClose={() => setDeleteFor(null)} />
    </>
  );
}

/** The week: one row per day, every count from the same data as the day view. */
function WeekPanel({ appointments, today, selected, onPick, closedDays, holidays }: {
  appointments: Parameters<typeof summariseDay>[0]; today: string; selected: string;
  onPick: (date: string) => void; closedDays?: string[]; holidays?: string[];
}) {
  const dates = weekDates(today);
  const summary = summariseRange(appointments, dates, today, { closedDays, holidays });
  return (
    <div className="card">
      <div className="between">
        <div><div className="tiny">مواعيد الأسبوع</div><b style={{ fontSize: 18 }}>{toArabicDigits(summary.total)}</b></div>
        <div className="tiny">متوسط {averageLabelAr(summary.averagePerDay)} في اليوم</div>
      </div>
      <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
        {summary.days.map((d) => (
          <button key={d.date} onClick={() => onPick(d.date)} className="card flat" style={{ padding: "7px 10px", opacity: d.isPast ? 0.5 : 1,
            borderColor: d.isToday || d.date === selected ? "var(--accent)" : undefined,
            background: d.date === selected ? "#FBF1F5" : undefined,
            display: "flex", alignItems: "center",
            justifyContent: "space-between", gap: 6, flexWrap: "nowrap", overflow: "hidden", width: "100%", textAlign: "right", cursor: "pointer" }}>
            <b style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{toArabicDate(d.date)}</b>
            <span style={{ display: "flex", alignItems: "center", gap: 5, flex: "0 0 auto" }}>
              {d.marks.map((m) => (
                <span key={m} style={{ fontSize: 9.5, color: "var(--accent-deep)", background: "#FAF2F4",
                  border: "1px solid var(--line)", borderRadius: 99, padding: "1px 6px", whiteSpace: "nowrap" }}>{MARK_LABEL_AR[m]}</span>
              ))}
              <b style={{ fontSize: 11.5, whiteSpace: "nowrap", color: d.total ? undefined : "var(--muted)" }}>
                {d.total ? toArabicDigits(d.total) : "—"}
              </b>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The month: a cell per day, today pinned, past days faded, long press closes a day or marks it a holiday. */
function MonthPanel({ appointments, today, selected, onPick, closedDays, holidays, onToggleClosed, onToggleHoliday }: {
  appointments: Parameters<typeof summariseDay>[0]; today: string; selected: string;
  onPick: (date: string) => void; closedDays?: string[]; holidays?: string[];
  onToggleClosed: (date: string) => void; onToggleHoliday: (date: string) => void;
}) {
  const { grid, dates } = monthDates(today);
  const summary = summariseRange(appointments, dates, today, { closedDays, holidays });
  const byDate = new Map(summary.days.map((d) => [d.date, d]));
  return (
    <div className="card">
      <div className="between">
        <div><div className="tiny">مواعيد الشهر</div><b style={{ fontSize: 18 }}>{toArabicDigits(summary.total)}</b></div>
        <div className="tiny">متوسط {averageLabelAr(summary.averagePerDay)} في اليوم</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginTop: 10 }}>
        {["س", "ح", "ن", "ث", "ر", "خ", "ج"].map((d) => <div key={d} className="tiny" style={{ textAlign: "center", fontWeight: 700 }}>{d}</div>)}
        {grid.map((date, i) => {
          if (!date) return <div key={`e${i}`} />;
          const d = byDate.get(date)!;
          return (
            <button key={date} className="card flat"
              style={{ padding: "5px 3px", display: "flex", flexDirection: "column", alignItems: "center", gap: 1,
                minHeight: 46, opacity: d.isPast ? 0.5 : 1, borderRadius: 11,
                background: d.isToday ? "var(--accent)" : date === selected ? "#FBF1F5" : undefined,
                color: d.isToday ? "#fff" : undefined,
                borderColor: d.isToday || date === selected ? "var(--accent)" : undefined }}
              onClick={() => onPick(date)}
              onContextMenu={(e) => { e.preventDefault(); onToggleClosed(date); }}
              onPointerDown={(e) => {
                const timer = window.setTimeout(() => { onToggleClosed(date); }, 500);
                const clear = () => { window.clearTimeout(timer); window.removeEventListener("pointerup", clear); };
                window.addEventListener("pointerup", clear);
                e.currentTarget.addEventListener("pointerleave", clear, { once: true });
              }}
              title={`${toArabicDate(date)} — اضغط تختار اليوم · ضغط طويل: ${MARK_LABEL_AR.CLOSED}`}>
              <b style={{ fontSize: 12.5 }}>{toArabicDigits(Number(date.slice(-2)))}</b>
              <span style={{ fontSize: 9, color: d.isToday ? "rgba(255,255,255,.9)" : "var(--muted)" }}>
                {d.total ? toArabicDigits(d.total) : "—"}
              </span>
              {d.marks.length ? <span style={{ width: 5, height: 5, borderRadius: "50%", background: d.isToday ? "#fff" : "var(--accent)" }} /> : null}
            </button>
          );
        })}
      </div>
      <div className="row wrap" style={{ gap: 8, marginTop: 10, alignItems: "center" }}>
        <span className="tiny">اليوم المختار: <b>{toArabicDate(selected)}</b></span>
        <button className="chip" onClick={() => onToggleClosed(selected)}>
          {(closedDays ?? []).includes(selected) ? "إلغاء الغلق" : "غلق اليوم"}
        </button>
        <button className="chip" onClick={() => onToggleHoliday(selected)}>
          {(holidays ?? []).includes(selected) ? "إلغاء الإجازة" : "إجازة"}
        </button>
      </div>
      <div className="tiny" style={{ marginTop: 8 }}>
        اضغط على أي يوم تختاره وتشوف مواعيده تحت. الضغط الطويل أو الزر الأيمن يعلّم اليوم مغلقاً.
      </div>
    </div>
  );
}
