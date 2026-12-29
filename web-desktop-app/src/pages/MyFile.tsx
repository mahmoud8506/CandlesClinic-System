import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso, toArabicNumber, toArabicDigits } from "../../../core/src";
import { waLink } from "../lib/format";

/**
 * ملفي الطبي: المواعيد القادمة (بتتسجل من السكرتيرة أو الطبيبة بعد الجلسة،
 * فمفيش حجز من هنا) والزيارات السابقة وتعليمات قبل الجلسة — ومفيش تنزيل روشتة.
 */
export default function MyFile() {
  const store = useStore();
  const me = store.seed.patients.find((p) => p.id === store.actor?.id);
  const mine = store.appointmentsFor();
  const today = todayIso();

  const upcoming = mine
    .filter((a) => a.status !== "CANCELLED" && a.status !== "COMPLETED" && a.status !== "NO_SHOW" && a.appointmentDate >= today)
    .sort((a, b) => (a.appointmentDate + a.slotTime).localeCompare(b.appointmentDate + b.slotTime));
  const past = mine
    .filter((a) => a.status === "COMPLETED" || a.status === "NO_SHOW" || (a.appointmentDate < today && a.status !== "CANCELLED"))
    .sort((a, b) => (b.appointmentDate + b.slotTime).localeCompare(a.appointmentDate + a.slotTime));

  const instructions = ((store.seed as unknown as {
    preSessionInstructions?: { id: string; serviceIds?: string[]; bodyAr: string }[];
  }).preSessionInstructions ?? []);

  const nextServiceIds = upcoming.slice(0, 1).map((a) => a.serviceId);
  const shown = instructions.filter((i) => !i.serviceIds?.length || i.serviceIds.some((id) => nextServiceIds.includes(id)));

  const doctorName = (id: string) => store.seed.doctors.find((d) => d.id === id)?.fullNameAr ?? "";
  const branchName = (id: string) => store.seed.branches.find((b) => b.id === id)?.nameAr ?? "";
  const serviceName = (id: string) => store.seed.services.find((s) => s.id === id)?.nameAr ?? "";
  const clinicPhone = store.seed.branches[0]?.phone ?? "";

  return (
    <>
      <div className="topbar home-top">
        <div>
          <h1>ملفي الطبي</h1>
          <div className="sub">مواعيدك وزياراتك وتعليمات الجلسة</div>
        </div>
        <div className="grow" />
        <Link className="btn" to="/appointments">حجوزاتي</Link>
      </div>
      <div className="content">

      <div className="card" style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div className="ava" style={{ width: 46, height: 46 }}>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" style={{ objectFit: "contain", background: "#FBF1DC" }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ fontSize: 14 }}>{me?.fullNameAr ?? store.actor?.displayNameAr}</b>
          <div className="pill">{me?.age ? `السن ${toArabicNumber(me.age)} سنة` : "السن غير مسجّل"}</div>
          <div className="pill">رقم الملف: {me?.id ?? ""}</div>
        </div>
      </div>

      <div className="sec-title">المواعيد القادمة</div>
      {upcoming.length === 0 ? (
        <div className="card"><div className="tiny">مفيش موعد قادم مسجّل. الحجز من شاشة الحجز أو من الاستقبال.</div></div>
      ) : upcoming.slice(0, 3).map((a) => (
        <div className="card" key={a.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 13 }}>{serviceName(a.serviceId)} — {doctorName(a.doctorId)}</b>
              <div className="pill">{toArabicDigits(toArabicDate(a.appointmentDate))} · {toArabicTime(a.slotTime)}</div>
              <div className="pill">{branchName(a.branchId)}</div>
            </div>
            <span className="tag">{a.status === "CONFIRMED" ? "مؤكد" : "محجوز"}</span>
          </div>
          <a className="btn sm green" style={{ marginTop: 8 }}
            href={waLink(clinicPhone, `استفسار عن موعد ${toArabicDate(a.appointmentDate)} ${toArabicTime(a.slotTime)} — كود ${a.bookingCode}`)}
            target="_blank" rel="noreferrer">تواصل مع العيادة</a>
        </div>
      ))}

      <div className="sec-title">الزيارات السابقة</div>
      {past.length === 0 ? (
        <div className="card"><div className="tiny">مفيش زيارات سابقة.</div></div>
      ) : (
        <div className="card" style={{ padding: "4px 14px" }}>
          {past.slice(0, 6).map((a) => (
            <div className="rowline" key={a.id}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 12.5 }}>{serviceName(a.serviceId)} — {doctorName(a.doctorId)}</b>
                <div className="pill">{toArabicDigits(toArabicDate(a.appointmentDate))}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ background: "#FDF6E7", borderColor: "#EBD9AE" }}>
        <div className="sec-title" style={{ margin: 0 }}>تعليمات قبل الجلسة</div>
        {shown.length === 0 ? <div className="tiny">مفيش تعليمات مسجّلة للجلسة القادمة.</div> : shown.map((i) => (
          <div className="tiny" key={i.id} style={{ lineHeight: 1.9, marginTop: 6 }}>{i.bodyAr}</div>
        ))}
      </div>
      </div>
    </>
  );
}
