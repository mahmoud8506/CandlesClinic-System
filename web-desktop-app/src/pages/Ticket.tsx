import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { useStore } from "../store";
import { toArabicDate, toArabicTime } from "../../../core/src";

export default function Ticket() {
  const { code } = useParams();
  const store = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const appointment = store.seed.appointments.find((a) => a.bookingCode === code);

  useEffect(() => {
    if (canvas.current && appointment) {
      QRCode.toCanvas(canvas.current, appointment.bookingCode, { width: 148, margin: 1, color: { dark: "#2C2C2C", light: "#FFFFFF" } });
    }
  }, [appointment]);

  if (!appointment) {
    return <div className="content"><div className="card">الحجز غير موجود.</div></div>;
  }

  return (
    <>
      <div className="topbar"><div><h1>تأكيد الحجز</h1><div className="sub">{store.rules.clinic.nameAr}</div></div></div>
      <div className="content">
        <div className="card" style={{ textAlign: "center" }}>
          <div className="badge green" style={{ marginBottom: 10 }}>تم الحجز بنجاح</div>
          <div className="tiny">رقم الحجز</div>
          <b className="mono" style={{ fontSize: 18, color: "var(--accent-deep)" }}>{appointment.bookingCode}</b>
          <div style={{ display: "grid", placeItems: "center", marginTop: 12 }}><canvas ref={canvas} /></div>
          <div className="tiny" style={{ marginTop: 8 }}>امسحي الكود في الاستقبال عند الوصول</div>
        </div>
        <div className="card">
          {[
            ["الطبيبة", store.doctorName(appointment.doctorId)],
            ["الخدمة", store.serviceName(appointment.serviceId)],
            ["التاريخ", toArabicDate(appointment.appointmentDate)],
            ["الوقت", toArabicTime(appointment.slotTime)],
            ["المبلغ (يُدفع في العيادة)", `${store.price(appointment.serviceId)} ج.م`],
          ].map(([k, v]) => (
            <div className="between" key={k} style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
              <span className="tiny">{k}</span><b style={{ fontSize: 12.5 }}>{v}</b>
            </div>
          ))}
        </div>
        <div className="row">
          <Link className="btn gold" to="/appointments">مواعيدي</Link>
          <Link className="btn" to="/">الرئيسية</Link>
        </div>
      </div>
    </>
  );
}
