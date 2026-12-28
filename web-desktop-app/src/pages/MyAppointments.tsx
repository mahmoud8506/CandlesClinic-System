import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime } from "../../../core/src";

export default function MyAppointments() {
  const store = useStore();
  const mine = store.appointmentsFor();
  return (
    <>
      <div className="topbar"><div><h1>مواعيدي وحجوزاتي</h1><div className="sub">{mine.length} حجز</div></div>
        <div className="grow" /><Link className="btn gold" to="/book">حجز جديد</Link></div>
      <div className="content">
        <div className="card soft">
          <div className="between">
            <div>
              <div className="tiny">بياناتك</div>
              <b style={{ fontSize: 13 }}>{store.actor?.displayNameAr}</b>
              <div className="tiny mono" dir="ltr">{store.seed.patients.find((p) => p.id === store.actor?.id)?.phone ?? ""}</div>
            </div>
            <span className="badge gold">مريضة</span>
          </div>
        </div>
        {mine.length === 0 ? <div className="card">لا توجد حجوزات بعد — ابدأي من «حجز جديد».</div> : null}
        {mine.map((a) => (
          <div className="card" key={a.id}>
            <div className="between">
              <div>
                <b style={{ fontSize: 13 }}>{store.serviceName(a.serviceId)}</b>
                <div className="tiny" style={{ marginTop: 4 }}>{toArabicDate(a.appointmentDate)} · {toArabicTime(a.slotTime)} · {store.doctorName(a.doctorId)}</div>
              </div>
              <span className={`badge ${a.status === "CANCELLED" ? "grey" : a.status === "CONFIRMED" ? "green" : a.status === "COMPLETED" ? "grey" : "amber"}`}>{store.statusLabel(a.status)}</span>
            </div>
            <div className="between" style={{ marginTop: 10 }}>
              <span className="tiny mono">كود الحجز: <b dir="ltr">{a.bookingCode}</b></span>
              <div className="row">
                <Link className="btn sm" to={`/ticket/${a.bookingCode}`}>كارت الحجز</Link>
                {a.status !== "CANCELLED" && a.status !== "COMPLETED" ? (
                  <button className="btn sm" onClick={() => { store.setStatus(a.id, "CANCELLED"); store.notify("تم إلغاء الموعد"); }}>إلغاء</button>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
