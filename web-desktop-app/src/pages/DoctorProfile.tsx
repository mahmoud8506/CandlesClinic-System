import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { toArabicTime, WEEKDAYS_AR } from "../../../core/src";

/** ملف الطبيب — the approved sheet: photo, stats, working days, services, reviews. */
export default function DoctorProfile() {
  const store = useStore();
  const { id = "" } = useParams();
  const doctor = store.seed.doctors.find((d) => d.id === id);
  if (!doctor) {
    return <div className="content"><div className="card">الطبيب غير موجود. <Link className="lnk" to="/doctors">كل الأطباء</Link></div></div>;
  }
  const schedule = store.seed.doctorSchedules.find((s) => s.doctorId === doctor.id && s.isActive);
  const services = store.seed.doctorServices
    .filter((x) => x.doctorId === doctor.id)
    .map((x) => store.seed.services.find((s) => s.id === x.serviceId))
    .filter((s): s is NonNullable<typeof s> => !!s && s.isActive);
  const reviews = (store.seed.reviews ?? []).filter((r) => (r as { doctorId?: string }).doctorId === doctor.id) as { id: string; patientNameAr: string; rating: number; commentAr: string }[];
  const branch = store.seed.branches.find((b) => b.id === doctor.branchId)?.nameAr ?? "";
  const wd = schedule?.workingDays as unknown;
  const days = (Array.isArray(wd) ? wd.map((n) => WEEKDAYS_AR[Number(n)]) : String(wd ?? "").split(",").filter(Boolean).map((d) => WEEKDAYS_AR[Number(d)])).join(" · ");

  return (
    <>
      <div className="topbar"><div><Link className="lnk tiny" to="/doctors">‹ كل الأطباء</Link><h1>{doctor.fullNameAr}</h1></div></div>
      <div className="content">
        <div className="card">
          <div className="row" style={{ gap: 12 }}>
            <span className="avatar" style={{ width: 56, height: 56, fontSize: 20 }}>{(doctor.fullNameAr.replace("د. ", "")).charAt(0)}</span>
            <div>
              <b style={{ fontSize: 14 }}>{doctor.fullNameAr}</b>
              <div className="tiny" style={{ marginTop: 2 }}>{doctor.titleAr}</div>
            </div>
          </div>
          <div className="row" style={{ gap: 0, marginTop: 12, justifyContent: "space-between", textAlign: "center" }}>
            <div style={{ flex: 1 }}><div className="tiny">خبرة</div><b>{doctor.experienceYears} سنة</b></div>
            <div style={{ flex: 1 }}><div className="tiny">التقييم</div><b className="gold-text">★ {(doctor.rating ?? 0).toFixed(1)}</b></div>
            <div style={{ flex: 1 }}><div className="tiny">الفرع</div><b style={{ fontSize: 12 }}>{branch}</b></div>
          </div>
          <div className="tiny" style={{ marginTop: 10 }}>🗓 أيام العمل: {days || "حسب الجدول"} {schedule ? `· من ${toArabicTime(schedule.startTime)} إلى ${toArabicTime(schedule.endTime)}` : ""}</div>
        </div>

        <div className="card">
          <div className="card-head"><h2>الخدمات المقدمة</h2></div>
          <div className="svc-list">
            {services.length === 0 ? <div className="empty-cell">لا توجد خدمات مسجلة لهذا الطبيب.</div> : null}
            {services.map((s) => (
              <Link className="svc-row" key={s.id} to={`/service/${s.id}`}>
                <div className="svc-main">
                  <div className="svc-name">{s.nameAr}</div>
                  <div className="svc-meta">{s.durationMinutes} دقيقة</div>
                </div>
                <b style={{ fontSize: 12.5 }}>{s.priceEgp} ج.م</b>
                <span className="chev" aria-hidden>‹</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>تقييمات المريضات</h2></div>
          <div className="svc-list">
            {reviews.length === 0 ? <div className="empty-cell">لا توجد تقييمات بعد.</div> : null}
            {reviews.map((r) => (
              <div className="svc-row" key={r.id}>
                <div className="svc-main">
                  <div className="svc-name">{r.patientNameAr} <span className="gold-text">★ {r.rating}</span></div>
                  <div className="svc-meta">{r.commentAr}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Link className="btn gold" style={{ width: "100%" }} to={`/book?doctor=${doctor.id}`}>اختاري الخدمة واحجزي موعد</Link>
      </div>
    </>
  );
}
