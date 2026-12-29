import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";
import { BranchDialog } from "../components/AdminDialogs";
import { roleCapabilities, toArabicDigits, rightsOf, defaultRights } from "../../../core/src";
import type { ActionRight, Role } from "../../../core/src";

const CAPABILITY_AR: Record<string, string> = {
  "appointments.viewAll": "كل المواعيد",
  "appointments.viewOwn": "مواعيده فقط",
  "appointments.manage": "إدارة المواعيد",
  "appointments.editOwn": "تعديل مواعيده وإلغاؤها",
  "appointments.book": "الحجز",
  "appointments.cancelOwn": "إلغاء موعده",
  "waitlist.manage": "قائمة الانتظار",
  "patients.view": "بيانات الحسابات",
  "departments.manage": "الأقسام",
  "services.manage": "الخدمات والأسعار",
  "doctors.manage": "الأطباء والموظفون",
  "themes.manage": "الثيمات",
  "settings.manage": "الإعدادات",
  "money.view": "سعر الزيارة",
  "money.collect": "التحصيل",
  "money.reports": "التقارير المالية",
  "accounts.view": "الحسابات",
};
const ACTIONS_AR: { key: ActionRight; label: string }[] = [
  { key: "view", label: "عرض" },
  { key: "add", label: "إضافة" },
  { key: "edit", label: "تعديل" },
  { key: "delete", label: "حذف" },
  { key: "hide", label: "إخفاء" },
];
const ROLE_AR: Record<string, string> = { ADMIN: "مدير النظام", SECRETARY: "سكرتيرة", DOCTOR: "طبيب", PATIENT: "حساب شخصي" };
/* قوالب جاهزة: تختار القالب فيمتلئ الحساب بصلاحيات الدور، وبعدها تعدّل عليه. */
const TEMPLATES: { key: Role; label: string }[] = [
  { key: "SECRETARY", label: "سكرتيرة استقبال" },
  { key: "DOCTOR", label: "طبيبة" },
  { key: "ADMIN", label: "مدير" },
];

export default function AdminSettings() {
  const [permFor, setPermFor] = useState<string | null>(null);
  const [copyFor, setCopyFor] = useState<string | null>(null);
  const store = useStore();
  const navigate = useNavigate();
  const [cleanOpen, setCleanOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [backedUp, setBackedUp] = useState(false);
  const [clinic, setClinic] = useState(store.settings);
  const [fees, setFees] = useState({ newVisit: store.settings.consultNew, followUp: store.settings.consultFollowUp, online: store.settings.consultOnline });
  const [branchOpen, setBranchOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<(typeof store.seed.branches)[number] | null>(null);
  const [deletingBranch, setDeletingBranch] = useState<(typeof store.seed.branches)[number] | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);

  useEffect(() => {
    setClinic(store.settings);
    setFees({ newVisit: store.settings.consultNew, followUp: store.settings.consultFollowUp, online: store.settings.consultOnline });
  }, [store.settings]);

  const downloadBackup = () => {
    const data = store.exportBackup();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candles-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackedUp(true);
    store.notify("تم تنزيل النسخة الاحتياطية");
  };
  const roles = Object.keys(store.rules.permissions) as (keyof typeof store.rules.permissions)[];

  return (
    <>
      <div className="topbar">
        <div><h1>الإعدادات</h1><div className="sub">بيانات العيادة والفروع والصلاحيات</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card">
          <div className="card-head"><h2>ما يظهر في شاشة الحجز</h2><div className="grow" />
            <span className="tiny">الاتنين مقفولين افتراضيًا · السعر والمدة ظاهرين للموظفين دايمًا</span>
          </div>
          <div className="between" style={{ padding: "9px 0" }}>
            <div><b style={{ fontSize: 12.5 }}>إظهار السعر في الحجز</b>
              <div className="tiny">لما يتقفل، شاشة الحجز تعرض اسم الخدمة والقسم والأطباء فقط.</div></div>
            <button className={`chip${store.settings.showPriceToPatient ? " on" : ""}`}
              onClick={() => store.updateSettings({ showPriceToPatient: !store.settings.showPriceToPatient })}>
              {store.settings.showPriceToPatient ? "مفتوح" : "مقفول"}
            </button>
          </div>
          <div className="between" style={{ padding: "9px 0", borderTop: "1px solid var(--line)" }}>
            <div><b style={{ fontSize: 12.5 }}>إظهار المدة في الحجز</b>
              <div className="tiny">لما يتقفل، مدة الجلسة مش بتظهر في شاشات الحجز.</div></div>
            <button className={`chip${store.settings.showDurationToPatient ? " on" : ""}`}
              onClick={() => store.updateSettings({ showDurationToPatient: !store.settings.showDurationToPatient })}>
              {store.settings.showDurationToPatient ? "مفتوح" : "مقفول"}
            </button>
          </div>
        </div>
        <div className="grid g2">
          <div className="card">
            <div className="card-head"><h2>بيانات العيادة</h2><div className="grow" />
              <button className="btn sm gold" onClick={() => store.updateSettings({
                nameAr: clinic.nameAr, nameEn: clinic.nameEn, productName: clinic.productName,
                timezone: clinic.timezone, currency: clinic.currency,
              })}>حفظ</button>
            </div>
            <Field label="الاسم بالعربي"><input value={clinic.nameAr} onChange={(e) => setClinic({ ...clinic, nameAr: e.target.value })} /></Field>
            <Field label="الاسم بالإنجليزي"><input dir="ltr" value={clinic.nameEn} onChange={(e) => setClinic({ ...clinic, nameEn: e.target.value })} /></Field>
            <Field label="اسم التطبيق"><input value={clinic.productName} onChange={(e) => setClinic({ ...clinic, productName: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="المنطقة الزمنية"><input dir="ltr" value={clinic.timezone} onChange={(e) => setClinic({ ...clinic, timezone: e.target.value })} placeholder="Africa/Cairo" /></Field>
              <Field label="العملة"><input dir="ltr" value={clinic.currency} onChange={(e) => setClinic({ ...clinic, currency: e.target.value })} placeholder="EGP" /></Field>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h2>أسعار الكشف</h2><div className="grow" />
              <button className="btn sm gold" onClick={() => store.updateSettings({
                consultNew: Number(fees.newVisit), consultFollowUp: Number(fees.followUp), consultOnline: Number(fees.online),
              })}>حفظ</button>
            </div>
            <div className="form-grid">
              <Field label="زيارة أولى (ج.م)"><input type="number" min={0} value={fees.newVisit} onChange={(e) => setFees({ ...fees, newVisit: Number(e.target.value) })} /></Field>
              <Field label="إعادة كشف (ج.م)"><input type="number" min={0} value={fees.followUp} onChange={(e) => setFees({ ...fees, followUp: Number(e.target.value) })} /></Field>
            </div>
            <Field label="استشارة أونلاين (ج.م)"><input type="number" min={0} value={fees.online} onChange={(e) => setFees({ ...fees, online: Number(e.target.value) })} /></Field>
            <Link className="btn sm" style={{ marginTop: 8 }} to="/admin/themes">إعدادات الثيمات — {store.rules.themes.length} ثيم</Link>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>الفروع</h2><div className="grow" />
            <button className="btn sm gold" onClick={() => { setEditingBranch(null); setBranchOpen(true); }}>+ إضافة فرع</button>
          </div>
          <div className="svc-list">
            {store.seed.branches.length === 0 ? (
              <div className="empty-cell">لا توجد فروع بعد.</div>
            ) : null}
            {store.seed.branches.map((b) => (
              <div className="svc-row" key={b.id}>
                <div className="svc-main">
                  <div className="svc-name">{b.nameAr}</div>
                  <div className="svc-meta">{b.addressAr} · {b.phone} · {b.workingHoursAr}</div>
                </div>
                <span className={`badge ${b.isActive ? "green" : "grey"}`}>{b.isActive ? "مفعّل" : "متوقف"}</span>
                <div className="row-actions">
                  <button className="btn sm" onClick={() => { setEditingBranch(b); setBranchOpen(true); }}>تعديل</button>
                  <button className="btn sm" onClick={() => { store.updateBranch(b.id, { isActive: !b.isActive }); store.notify(b.isActive ? "تم تعطيل الفرع" : "تم تفعيل الفرع"); }}>
                    {b.isActive ? "تعطيل" : "تفعيل"}
                  </button>
                  <button className="btn sm danger-outline" onClick={() => setDeletingBranch(b)}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>صلاحيات الحسابات</h2></div>
          <div className="svc-list">
            {store.seed.staff.map((st) => {
              const baseCaps = st.permissions ?? roleCapabilities(st.role);
              const caps = baseCaps.filter((cap) => {
                const r = st.rights?.[cap];
                return r ? Boolean(r.view || r.add || r.edit || r.delete) : true;
              });
              const own = Boolean(st.permissions || st.rights);
              return (
                <div className="svc-row appt-card" key={st.id}>
                  <div className="appt-head">
                    <span className="appt-time">{ROLE_AR[st.role] ?? st.role}</span>
                    <div className="svc-main">
                      <div className="svc-name">{st.fullNameAr}</div>
                      <div className="svc-meta">{toArabicDigits(caps.length)} صلاحية · {own ? "مخصصة للحساب" : "حسب الدور"}</div>
                    </div>
                    <span className={`badge ${st.isActive ? "green" : "grey"}`}>{st.isActive ? "مفعّل" : "موقوف"}</span>
                  </div>
                  <div className="appt-foot">
                    <div className="row-actions">
                      <button className="btn sm" onClick={() => setPermFor(st.id)}>تعديل الصلاحيات</button>
                      <button className="btn sm" onClick={() => setCopyFor(st.id)}>نسخ الصلاحيات</button>
                      <button className="btn sm" onClick={() => store.setStaffActive(st.id, !st.isActive)}>
                        {st.isActive ? "تعطيل الحساب" : "تفعيل الحساب"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="note">المدير يعدّل صلاحيات أي حساب لوحده، سكرتيرة كانت أو طبيبًا. الحساب الجديد يبدأ بصلاحيات دوره، وأول تعديل يخليه مستقلًا عنها. تعطيل الحساب يمنع الدخول ويسيب بياناته في مكانها.</p>
        </div>

        <div className="card">
          <div className="card-head"><h2>آخر تغييرات الصلاحيات</h2></div>
          <div className="svc-list">
            {store.audit.filter((a) => a.entity === "الصلاحيات" || (a.entity === "موظف" && (a.note ?? "").includes("الحساب"))).slice(0, 5).map((a) => (
              <div className="svc-row" key={a.id}>
                <div className="svc-main">
                  <div className="svc-name" style={{ fontSize: 12.5 }}>{a.entityName}</div>
                  <div className="svc-meta">
                    {toArabicDigits(new Date(a.at).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }))}
                    {" · "}{a.actor}{a.note ? ` · ${a.note}` : ""}
                  </div>
                </div>
              </div>
            ))}
            {store.audit.filter((a) => a.entity === "الصلاحيات").length === 0 ? (
              <div className="empty"><b>لا تغييرات بعد</b><span>أول تعديل على صلاحيات أي حساب يظهر هنا باسم اللي عمله ووقته.</span></div>
            ) : null}
          </div>
          <p className="note">آخر خمس تغييرات، مين عملها وامتى — التفاصيل الكاملة في سجل التغييرات.</p>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>صلاحيات الأدوار</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الصلاحية</th>{roles.map((r) => <th key={r}>{ROLE_AR[r] ?? r}</th>)}</tr></thead>
            <tbody>
              {Object.keys(CAPABILITY_AR).map((cap) => (
                <tr key={cap}>
                  <td>{CAPABILITY_AR[cap]}</td>
                  {roles.map((r) => (
                    <td key={r} className="mono">{store.rules.permissions[r].includes(cap) ? "✓" : "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">الصلاحيات دي سياسة العيادة ومكتوبة في ملف القواعد المشترك — عرض بس، مش بتتغير من الشاشة دي.</p>
        </div>

        <div className="card" style={{ borderColor: "#EFC9C4", background: "#FFFCFB" }}>
          <div className="between">
            <div>
              <b style={{ fontSize: 13 }}>بدء قاعدة بيانات جديدة</b>
              <div className="tiny" style={{ marginTop: 4 }}>
                بيمسح بيانات العرض كلها ويسيب حسابك انت بس — للأقسام والخدمات اللي هتدخلها بنفسك.
              </div>
            </div>
            <button className="btn danger-outline" onClick={() => { setTyped(""); setBackedUp(false); setCleanOpen(true); }}>بدء قاعدة بيانات جديدة</button>
          </div>
        </div>

        <p className="note">الصلاحيات دي هي اللي بتحدد الشاشات اللي كل دور بيشوفها — الشاشة اللي مش مسموحة مش بتظهر أصلاً، مش بتطلع برسالة رفض.</p>
      </div>

      {permFor ? (() => {
        const st = store.seed.staff.find((x) => x.id === permFor);
        if (!st) return null;
        const caps = st.permissions ?? roleCapabilities(st.role);
        return (
          <Modal open title={`صلاحيات ${st.fullNameAr}`} sub={`${ROLE_AR[st.role] ?? st.role} · ${st.username}`} onClose={() => setPermFor(null)}
            footer={<><button className="btn" onClick={() => { store.setStaffPermissions(st.id, roleCapabilities(st.role)); setPermFor(null); }}>رجوع لصلاحيات الدور</button>
              <button className="btn gold" onClick={() => setPermFor(null)}>تم</button></>}>
            <div className="svc-list">
              <div className="svc-row appt-card" style={{ background: "#FDF9FA" }}>
                <div className="appt-head">
                  <div className="svc-main">
                    <div className="svc-name" style={{ fontSize: 12.5 }}>قالب جاهز</div>
                    <div className="svc-meta">تختار القالب فيمتلئ الحساب، وبعدها تعدّل أي صلاحية براحتك</div>
                  </div>
                </div>
                <div className="appt-foot" style={{ flexWrap: "wrap", gap: 6 }}>
                  {TEMPLATES.map((t) => (
                    <button key={t.key} className="chip" style={{ padding: "6px 10px", fontSize: 11 }}
                      onClick={() => store.setStaffPermissions(st.id, roleCapabilities(t.key))}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div className="svc-row appt-card">
                <div className="appt-head">
                  <div className="svc-main">
                    <div className="svc-name" style={{ fontSize: 12.5 }}>نسخ صلاحيات حساب</div>
                    <div className="svc-meta">تاخد صلاحيات حساب تاني بالكامل: القدرات والإجراءات</div>
                  </div>
                </div>
                <div className="appt-foot">
                  <select defaultValue="" style={{ width: "100%", padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", background: "#fff", fontFamily: "inherit", fontSize: 12.5, color: "var(--ink)" }}
                    onChange={(e) => { if (e.target.value) { store.copyStaffPermissions(e.target.value, st.id); e.currentTarget.value = ""; } }}>
                    <option value="">اختر حساب…</option>
                    {store.seed.staff.filter((x) => x.id !== st.id).map((x) => (
                      <option key={x.id} value={x.id}>{x.fullNameAr} · {ROLE_AR[x.role] ?? x.role}</option>
                    ))}
                  </select>
                </div>
              </div>
              {Object.keys(CAPABILITY_AR).map((cap) => {
                const r = st.rights?.[cap] ?? defaultRights(caps.includes(cap));
                return (
                  <div className="svc-row appt-card" key={cap}>
                    <div className="appt-head">
                      <div className="svc-main">
                        <div className="svc-name" style={{ fontSize: 12.5 }}>{CAPABILITY_AR[cap]}</div>
                        <div className="svc-meta">
                          {ACTIONS_AR.filter((a) => r[a.key]).map((a) => a.label).join(" · ") || "موقوفة"}
                        </div>
                      </div>
                      <span className={`badge ${r.view || r.add || r.edit || r.delete ? "green" : "grey"}`}>
                        {r.view || r.add || r.edit || r.delete ? "ممنوحة" : "موقوفة"}
                      </span>
                    </div>
                    <div className="appt-foot" style={{ flexWrap: "wrap", gap: 6 }}>
                      <button className="chip" style={{ padding: "6px 10px", fontSize: 11 }}
                        onClick={() => store.setStaffRights(st.id, cap, { view: true, add: true, edit: true, delete: true, hide: false })}>تفعيل الكل</button>
                      <button className="chip" style={{ padding: "6px 10px", fontSize: 11 }}
                        onClick={() => store.setStaffRights(st.id, cap, { view: false, add: false, edit: false, delete: false, hide: false })}>إيقاف الكل</button>
                      {ACTIONS_AR.map((a) => (
                        <button key={a.key} className={`chip${r[a.key] ? " on" : ""}`} style={{ padding: "6px 10px", fontSize: 11 }}
                          onClick={() => store.setStaffRight(st.id, cap, a.key, !r[a.key])}>{a.label}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Modal>
        );
      })() : null}

      {copyFor ? (() => {
        const to = store.seed.staff.find((x) => x.id === copyFor);
        if (!to) return null;
        return (
          <Modal open title={`نسخ صلاحيات إلى ${to.fullNameAr}`} sub="اختر الحساب اللي تاخد منه" onClose={() => setCopyFor(null)}
            footer={<button className="btn" onClick={() => setCopyFor(null)}>إلغاء</button>}>
            <div className="svc-list">
              {store.seed.staff.filter((x) => x.id !== copyFor).map((x) => (
                <div className="svc-row appt-card" key={x.id}>
                  <div className="appt-head">
                    <span className="appt-time">{ROLE_AR[x.role] ?? x.role}</span>
                    <div className="svc-main">
                      <div className="svc-name">{x.fullNameAr}</div>
                      <div className="svc-meta">{toArabicDigits((x.permissions ?? roleCapabilities(x.role)).length)} صلاحية</div>
                    </div>
                  </div>
                  <div className="appt-foot">
                    <div className="row-actions">
                      <button className="btn sm gold" onClick={() => { store.copyStaffPermissions(x.id, copyFor); setCopyFor(null); }}>انسخ منه</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Modal>
        );
      })() : null}

      <BranchDialog open={branchOpen} branch={editingBranch} onClose={() => setBranchOpen(false)} />

      <Confirm open={!!deletingBranch} title="حذف الفرع" danger confirmLabel="احذف الفرع"
        message={deletingBranch ? <>سيتم حذف فرع <b>{deletingBranch.nameAr}</b>. لو عليه أطباء أو حسابات أو مواعيد الحذف سيتوقف.</> : null}
        onConfirm={() => {
          if (!deletingBranch) return;
          const res = store.deleteBranch(deletingBranch.id);
          if (!res.ok) setBlocked(res.reason ?? "لا يمكن الحذف");
        }}
        onClose={() => setDeletingBranch(null)} />

      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>

      <Modal open={cleanOpen} title="بدء قاعدة بيانات جديدة" sub="خطوة نهائية — مش بترجع بالتراجع" onClose={() => setCleanOpen(false)}
        footer={<><button className="btn" onClick={() => setCleanOpen(false)}>إلغاء</button>
          <button className="btn danger" disabled={!backedUp || typed.trim() !== "حذف البيانات"} onClick={() => {
            store.startCleanDatabase();
            setCleanOpen(false);
            navigate("/admin/departments");
          }}>امسح البيانات وابدأ</button></>}>
        <div className="confirm-body">
          <p style={{ margin: 0 }}>هيتم مسح:</p>
          <ul style={{ margin: "6px 0 0", paddingInlineStart: 18 }}>
            <li>{store.seed.appointments.length} موعد</li>
            <li>{store.seed.patients.length} حساب</li>
            <li>{store.seed.doctors.length} طبيب · {store.seed.staff.length - 1} حساب موظف</li>
            <li>{store.seed.departments.length} قسم · {store.seed.services.length} خدمة</li>
            <li>{store.seed.offers.length} باقة · {store.seed.purchasedPackages.length} باقة متباعة</li>
          </ul>
          <p style={{ margin: "10px 0 0" }}>اللي هيفضل: <b>حسابك انت</b> بس، وقاعدة فاضية تبدأ منها.</p>
        </div>
        <button className="btn" onClick={downloadBackup} disabled={backedUp}>
          {backedUp ? "✓ تم تنزيل النسخة الاحتياطية" : "١. نزّل نسخة احتياطية أولاً"}
        </button>
        <Field label='٢. اكتب "حذف البيانات" للتأكيد'>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="حذف البيانات" />
        </Field>
      </Modal>
    </>
  );
}
