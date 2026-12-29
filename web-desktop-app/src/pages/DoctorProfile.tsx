import { Avatar } from "../components/Avatar";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { toArabicTime, WEEKDAYS_AR } from "../../../core/src";
import { Back } from "../components/Back";

/** ملف الطبيب — the approved design: centred profile, stat strip, working days, services, reviews. */
export default function DoctorProfile() {
  const store = useStore();
  const { id = "" } = useParams();
  const doctor = store.seed.doctors.find((d) => d.id === id);
  if (!doctor) {
    return (
      <>
        <div className="topbar"><Back to="/doctors" /><div><h1>ملف الطبيب</h1></div></div>
        <div className="content"><div className="card">الطبيب غير موجود. <Link className="lnk" to="/doctors">كل الأطباء</Link></div></div>
      </>
    );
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
      <div className="topbar"><Back to="/doctors" /><div><h1>ملف الطبيب</h1></div></div>
      <div className="content">
        <div style={{ textAlign: "center", padding: "4px 0 2px" }}>
          <Avatar name={doctor.fullNameAr} photo={doctor.photoUrl} size={58} style={{ margin: "0 auto 8px" }} />
          <b style={{ fontSize: 14 }}>{doctor.fullNameAr}</b>
          <div className="tiny">{doctor.titleAr}</div>
        </div>

        <div className="stat-strip" style={{ marginTop: 0 }}>
          <div className="stat-cell"><div className="tiny">خبرة</div><b>{doctor.experienceYears} سنة</b></div>
          <div className="stat-cell"><div className="tiny">التقييم</div><b className="gold-text">★ {(doctor.rating ?? 0).toFixed(1)}</b></div>
          <div className="stat-cell"><div className="tiny">الفرع</div><b style={{ fontSize: 12 }}>{branch.replace("فرع ", "")}</b></div>
        </div>

        <div className="chipbox tiny">
          🗓 أيام العمل: {days || "حسب الجدول"}{schedule ? ` — من ${toArabicTime(schedule.startTime)} إلى ${toArabicTime(schedule.endTime)}` : ""}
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
                  <div className="svc-name">★ {r.rating} <span className="muted" style={{ fontWeight: 400 }}>«{r.commentAr}» — {r.patientNameAr}</span></div>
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
