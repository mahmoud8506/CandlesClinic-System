import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, todayIso } from "../../../core/src";
import { NavIcon } from "../components/Icon";

/** The admin home, laid out like the approved android mock-up: a pair of KPI cards,
 *  the active campaign, then the system sections as rows with a chevron. */
export default function AdminDashboard() {
  const store = useStore();
  if (!store.can("accounts.view")) {
    return <div className="content"><div className="card">هذه الشاشة لمدير النظام فقط.</div></div>;
  }
  const today = store.seed.appointments.filter((a) => a.appointmentDate === store.rules.demoDay);
  const completed = store.seed.appointments.filter((a) => a.status === "COMPLETED");
  const revenue = completed.reduce((sum, a) => sum + store.price(a.serviceId), 0);
  const departments = store.seed.departments;
  const activeDepartments = departments.filter((d) => d.isActive).length;
  const waiting = today.filter((a) => a.status === "WAITING").length;
  const campaign = store.seed.offers.find((o) => o.isActive);

  const sections = [
    { to: "/admin/departments", icon: "folder", title: "إدارة الأقسام والخدمات", sub: `${departments.length} أقسام · ${store.seed.services.length} خدمة` },
    { to: "/admin/doctors", icon: "stethoscope", title: "إدارة الأطباء والموظفين", sub: `${store.seed.doctors.length} أطباء · ${store.seed.staff.length - 1} حساب موظف` },
    { to: "/admin/appointments", icon: "calendar", title: "إدارة المواعيد والجدول", sub: `مواعيد اليوم ${today.length}` },
    { to: "/admin/reports", icon: "chart", title: "التقارير والإحصائيات", sub: "إيرادات · حضور · أفضل خدمة" },
    { to: "/admin/settings", icon: "gear", title: "إعدادات النظام", sub: `${store.seed.branches.length} فروع · ${store.rules.themes.length} ثيم` },
  ];

  const perService = store.seed.services
    .map((s) => ({ name: s.nameAr, count: store.seed.appointments.filter((a) => a.serviceId === s.id).length, price: s.priceEgp }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <>
      <div className="topbar">
        <div><h1>لوحة الإدارة المتكاملة</h1><div className="sub">{toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · كل الفروع</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="kpi-pair">
          <div className="kpi">
            <div className="t">إيراد الزيارات المكتملة</div>
            <div className="v">{revenue.toLocaleString("en-US")} <small>ج.م</small></div>
            <div className="tiny" style={{ marginTop: 4 }}>{completed.length} زيارة مكتملة</div>
          </div>
          <div className="kpi">
            <div className="t">حجوزات اليوم</div>
            <div className="v">{today.length}</div>
            <div className="tiny" style={{ marginTop: 4 }}>{waiting} في الانتظار</div>
          </div>
        </div>
        <div className="kpi-pair">
          <div className="kpi">
            <div className="t">الأقسام المفعّلة</div>
            <div className="v">{activeDepartments} <small>من {departments.length}</small></div>
          </div>
          <div className="kpi">
            <div className="t">الأطباء</div>
            <div className="v">{store.seed.doctors.length}</div>
          </div>
        </div>

        {campaign ? (
          <div className="card soft between">
            <div>
              <div className="tiny">الحملة الحالية</div>
              <b style={{ fontSize: 15 }}>{campaign.titleAr}</b>
              <div className="tiny" style={{ marginTop: 4 }}>{campaign.sessionsCount} جلسات · {campaign.priceEgp.toLocaleString("en-US")} ج.م</div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className="badge green">نشطة</span>
              <Link className="btn sm" to="/admin/offers">العروض والباقات</Link>
            </div>
          </div>
        ) : null}

        <div className="card">
          <div className="card-head"><h2>إدارة النظام</h2><div className="grow" />
            <Link className="lnk tiny" to="/admin/settings">كل الإعدادات</Link>
          </div>
          <div className="svc-list">
            {sections.map((s) => (
              <Link className="svc-row" key={s.to} to={s.to}>
                <NavIcon name={s.icon} />
                <div className="svc-main">
                  <div className="svc-name">{s.title}</div>
                  <div className="svc-meta">{s.sub}</div>
                </div>
                <span className="chev" aria-hidden>‹</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="kpi-pair">
          <div className="card">
            <div className="card-head"><h2>أفضل الخدمات</h2></div>
            <div className="svc-list">
              {perService.length === 0 ? <div className="empty-cell">لا توجد خدمات بعد.</div> : null}
              {perService.map((s) => (
                <div className="svc-row" key={s.name}>
                  <div className="svc-main">
                    <div className="svc-name">{s.name}</div>
                    <div className="svc-meta">{s.count} حجز · {s.price} ج.م</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h2>آخر التغييرات</h2></div>
            <div className="svc-list">
              {store.audit.length === 0 ? <div className="empty-cell">لا توجد تغييرات بعد.</div> : null}
              {store.audit.slice(0, 6).map((a) => (
                <div className="svc-row" key={a.id}>
                  <div className="svc-main">
                    <div className="svc-name">{a.entity}: {a.entityName}</div>
                    <div className="svc-meta">{new Date(a.at).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })} · {a.actor}</div>
                  </div>
                  <span className={`badge ${a.action === "ADD" ? "green" : a.action === "DELETE" ? "grey" : "sky"}`}>
                    {a.action === "ADD" ? "إضافة" : a.action === "DELETE" ? "حذف" : a.action === "ARCHIVE" ? "أرشفة" : a.action === "CANCEL" ? "إلغاء" : "تعديل"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
