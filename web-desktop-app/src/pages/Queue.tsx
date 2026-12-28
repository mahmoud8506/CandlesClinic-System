import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";

export default function Queue() {
  const store = useStore();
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
        <div><h1>طابور اليوم</h1><div className="sub">{toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · فرع المنصورة · {day.length} موعداً</div></div>
      </div>
      <div className="content">
        <div className="grid g3">
          <div className="kpi"><div className="t">إجمالي اليوم</div><div className="v">{day.length}</div></div>
          <div className="kpi"><div className="t">في الانتظار</div><div className="v" style={{ color: "var(--warn)" }}>{counts.waiting}</div></div>
          <div className="kpi"><div className="t">تم الكشف</div><div className="v" style={{ color: "var(--ok)" }}>{counts.done}</div></div>
        </div>

        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>الطابور</b><span className="tiny">{counts.inProgress} في الكشف الآن</span></div>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الوقت</th><th>المريضة</th><th>الخدمة والسعر</th><th>الطبيبة</th><th>الحالة</th><th>إجراء</th></tr></thead>
            <tbody>
              {day.map((a) => (
                <tr key={a.id}>
                  <td><b className="mono">{toArabicTime(a.slotTime)}</b><div className="tiny mono">#{a.bookingCode.replace("CC-", "")}</div></td>
                  <td>{a.patientNameAr}</td>
                  <td>
                    <b style={{ fontSize: 12 }}>{store.serviceName(a.serviceId)}</b>
                    <div style={{ marginTop: 3 }}><span className="badge gold">{store.price(a.serviceId)} ج.م</span></div>
                  </td>
                  <td>{store.doctorName(a.doctorId)}</td>
                  <td><span className={`badge ${a.status === "IN_PROGRESS" ? "sky" : a.status === "WAITING" ? "amber" : a.status === "COMPLETED" ? "grey" : "green"}`}>{store.statusLabel(a.status)}</span></td>
                  <td>
                    {a.status === "CONFIRMED" ? <button className="btn sm" onClick={() => store.setStatus(a.id, "WAITING")}>تسجيل الوصول</button> : null}
                    {a.status === "WAITING" ? <button className="btn sm gold" onClick={() => store.setStatus(a.id, "IN_PROGRESS")}>دخلت الكشف</button> : null}
                    {a.status === "IN_PROGRESS" ? <button className="btn sm" onClick={() => store.setStatus(a.id, "COMPLETED")}>تحصيل وإنهاء</button> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">السكرتيرة بتشوف سعر الزيارة والتحصيل بس — مفيش تقارير ولا حسابات ولا أرباح في شاشتها.</p>
      </div>
    </>
  );
}
