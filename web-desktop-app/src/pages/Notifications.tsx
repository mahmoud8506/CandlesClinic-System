import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicTime } from "../../../core/src";

/** تنبيهاتي: حالة كل حجز من حجوزات العميلة نفسها — تأكيد، تعديل، إلغاء، زيارة تمت. */
export default function Notifications() {
  const store = useStore();
  useEffect(() => { store.markNoticesRead(); }, []);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>تنبيهاتي</h1>
          <div className="sub">كل تغيير على حجوزاتك يظهر هنا</div>
        </div>
      </div>
      <div className="content">
        <div className="card">
          {store.notices.length === 0 ? <div className="empty-cell">لا توجد تنبيهات بعد.</div> : (
            <div className="svc-list">
              {store.notices.map((n) => {
                const a = store.seed.appointments.find((x) => x.id === n.appointmentId);
                return (
                  <div className="svc-row" key={n.id}>
                    <div className="svc-main">
                      <div className="svc-name">{n.titleAr}</div>
                      <div className="svc-meta">{n.bodyAr}</div>
                      <div className="tiny" style={{ marginTop: 4 }}>
                        {a ? `كود الحجز ${a.bookingCode}` : ""}
                      </div>
                    </div>
                    <div className="row-actions">
                      <a className="btn sm" href={`https://wa.me/${(a?.patientPhone ?? "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        store.whatsappMessage("tpl-confirm", {
                          PatientName: a?.patientNameAr ?? "",
                          DoctorName: a ? store.doctorName(a.doctorId) : "",
                          Date: a?.appointmentDate ?? "",
                          Time: a ? toArabicTime(a.slotTime) : "",
                          BranchAddress: store.seed.branches.find((b) => b.id === a?.branchId)?.addressAr ?? "",
                        }))}`} target="_blank" rel="noreferrer">واتساب</a>
                      <Link className="btn sm ghost" to={`/ticket/${a?.bookingCode ?? ""}`}>كارت الحجز</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <p className="note">
          التنبيهات تظهر داخل التطبيق. لا يُرسل إشعار تلقائي إلى الهاتف؛ زر واتساب يفتح الرسالة جاهزة لإرسالها بنفسك.
        </p>
      </div>
    </>
  );
}
