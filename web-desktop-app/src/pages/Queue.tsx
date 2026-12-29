import { useState } from "react";
import { useStore } from "../store";
import { Fab } from "../components/Fab";
import { AppointmentDialog } from "../components/AdminDialogs";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";

export default function Queue() {
  const store = useStore();
  const [adding, setAdding] = useState(false);
  const branch = store.actor?.branchId;
  const day = store.appointmentsFor({ date: store.rules.demoDay, branchId: branch });
  const counts = {
    waiting: day.filter((a) => a.status === "WAITING").length,
    inProgress: day.filter((a) => a.status === "IN_PROGRESS").length,
    done: day.filter((a) => a.status === "COMPLETED").length,
  };

  return (
    <>
      <div className="topbar">
        <div><h1>مواعيد اليوم</h1><div className="sub">{toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · فرع المنصورة · {day.length} موعداً</div></div>
      </div>
      <div className="content">
        <div className="grid g3">
          <div className="kpi"><div className="t">إجمالي اليوم</div><div className="v">{day.length}</div></div>
          <div className="kpi"><div className="t">في الانتظار</div><div className="v" style={{ color: "var(--warn)" }}>{counts.waiting}</div></div>
          <div className="kpi"><div className="t">تم الكشف</div><div className="v" style={{ color: "var(--ok)" }}>{counts.done}</div></div>
        </div>

        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>قائمة اليوم</b><span className="tiny">{counts.inProgress} في الكشف الآن</span></div>
          <div className="svc-list" style={{ marginTop: 8 }}>
            {day.length === 0 ? <div className="empty-cell">لا توجد مواعيد في هذا اليوم.</div> : null}
            {day.map((a) => (
              <div className="svc-row" key={a.id}>
                <div className="svc-main">
                  <div className="svc-name">{toArabicTime(a.slotTime)} · {a.patientNameAr}</div>
                  <div className="svc-meta">{store.serviceName(a.serviceId)} · {store.appointmentPrice(a)} ج.م · {store.doctorName(a.doctorId)} · #{a.bookingCode.replace("CC-", "")}</div>
                </div>
                <span className={`badge ${a.status === "IN_PROGRESS" ? "sky" : a.status === "WAITING" ? "amber" : a.status === "COMPLETED" ? "grey" : a.status === "NO_SHOW" ? "grey" : "green"}`}>{store.statusLabel(a.status)}</span>
                <div className="row-actions">
                  {a.status === "CONFIRMED" ? <button className="btn sm" onClick={() => store.setStatus(a.id, "WAITING")}>تسجيل الوصول</button> : null}
                  {a.status === "CONFIRMED" || a.status === "WAITING" ? <button className="btn sm gold" onClick={() => store.setStatus(a.id, "IN_PROGRESS")}>بدء الكشف</button> : null}
                  {a.status === "IN_PROGRESS" ? <button className="btn sm" onClick={() => store.setStatus(a.id, "COMPLETED")}>تحصيل وإنهاء</button> : null}
                  {a.status === "CONFIRMED" || a.status === "WAITING" ? <button className="btn sm ghost" onClick={() => store.setStatus(a.id, "NO_SHOW")}>لم يحضر</button> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* الاستقبال بيحجز من هنا: نفس نافذة الحجز بتاعة شاشة المواعيد. */}
      {store.canAction("appointments.manage", "add") ? (
        <>
          <Fab label="موعد جديد" onClick={() => setAdding(true)} />
          <AppointmentDialog open={adding} appointment={null} onClose={() => setAdding(false)} />
        </>
      ) : null}
    </>
  );
}
