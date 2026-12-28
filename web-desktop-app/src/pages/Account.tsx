import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";

/** إعدادات الحساب والملفات العائلية — the approved design: profile, family, two notification switches. */
export default function Account() {
  const store = useStore();
  const nav = useNavigate();
  const actor = store.actor!;
  const patientId = actor.role === "PATIENT" ? actor.id : "";
  type Fam = { id: string; patientId: string; fullNameAr: string; relationAr: string; age: number };
  const family = ((store.seed.familyMembers ?? []) as Fam[]).filter((f) => f.patientId === patientId);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("ابنة");
  const [age, setAge] = useState("");
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("cc-notify") ?? "{}") as Record<string, boolean>; } catch { return {}; }
  });
  const toggle = (k: string) => {
    const next = { ...prefs, [k]: !prefs[k] };
    setPrefs(next);
    localStorage.setItem("cc-notify", JSON.stringify(next));
  };

  const add = () => {
    if (!name.trim()) { store.notify("اكتبي اسم فرد العائلة"); return; }
    store.addFamilyMember({ patientId, fullNameAr: name.trim(), relationAr: relation, age: Number(age) || 0 });
    setName(""); setAge(""); setOpen(false);
    store.notify("تم إضافة فرد العائلة");
  };

  return (
    <>
      <div className="topbar"><div><h1>إعدادات الحساب والملفات العائلية</h1></div></div>
      <div className="content">
        <div className="card">
          <div className="row" style={{ gap: 10 }}>
            <span className="avatar">{(actor.displayNameAr).charAt(0)}</span>
            <div style={{ flex: 1 }}>
              <b style={{ fontSize: 13.5 }}>{actor.displayNameAr}</b>
              <div className="tiny" style={{ marginTop: 2 }}>رقم الهاتف: {(actor as { phone?: string }).phone ?? "—"}</div>
            </div>
          </div>
          <div className="tiny" style={{ marginTop: 8 }}>لتعديل بياناتك الشخصية أو كلمة المرور تواصلي مع استقبال العيادة.</div>
        </div>

        <div className="card" style={{ padding: "6px 14px" }}>
          <div className="b" style={{ fontSize: 13, padding: "8px 0" }}>أفراد العائلة التابعون (للحجز لهم)</div>
          {family.length === 0 ? <div className="empty-cell">لا يوجد أفراد عائلة مسجلون.</div> : null}
          {family.map((f) => (
            <div className="between" key={f.id} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
              <div className="row" style={{ gap: 8 }}>
                <span className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{f.fullNameAr.charAt(0)}</span>
                <div><div className="t b">{f.fullNameAr}</div><div className="tiny">{f.relationAr} · {f.age} سنة</div></div>
              </div>
              <button className="btn sm ghost" onClick={() => store.removeFamilyMember(f.id)}>حذف</button>
            </div>
          ))}
          {open ? (
            <div style={{ marginTop: 10 }}>
              <div className="field"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم فرد العائلة" /></div>
              <div className="row" style={{ gap: 8, marginTop: 8 }}>
                <select className="field" value={relation} onChange={(e) => setRelation(e.target.value)}>
                  {["ابنة", "ابن", "والدة", "والد", "زوج"].map((r) => <option key={r}>{r}</option>)}
                </select>
                <input className="field" value={age} onChange={(e) => setAge(e.target.value)} placeholder="السن" inputMode="numeric" />
              </div>
              <div className="row" style={{ gap: 8, marginTop: 8 }}>
                <button className="btn sm gold" onClick={add}>حفظ</button>
                <button className="btn sm ghost" onClick={() => setOpen(false)}>إلغاء</button>
              </div>
            </div>
          ) : (
            <button className="btn sm dashed" style={{ width: "100%", margin: "8px 0" }} onClick={() => setOpen(true)}>+ إضافة فرد عائلة جديد للحجز له</button>
          )}
        </div>

        <div className="card" style={{ padding: "6px 14px" }}>
          <div className="b" style={{ fontSize: 13, padding: "8px 0" }}>إعدادات الإشعارات</div>
          {[["wa", "تذكير بالمواعيد عبر الواتساب"], ["offers", "إشعارات العروض والباقات"]].map(([k, label]) => (
            <label className="toggle-row" key={k}>
              <span className="tiny">{label}</span>
              <input type="checkbox" checked={prefs[k] ?? true} onChange={() => toggle(k)} />
            </label>
          ))}
        </div>

        {/* The four-tab bar has no room for these two screens, so they are reached from here. */}
        <div className="card" style={{ padding: "6px 14px" }}>
          <Link className="svc-row" to="/packages">
            <div className="svc-main"><div className="svc-name">باقاتي النشطة</div><div className="svc-meta">جلساتك المتبقية في الباقات</div></div>
            <span className="chev" aria-hidden>‹</span>
          </Link>
          <Link className="svc-row" style={{ borderTop: "1px solid var(--line)" }} to="/support">
            <div className="svc-main"><div className="svc-name">الدعم والمساعدة</div><div className="svc-meta">أسئلة متكررة وموقع العيادة</div></div>
            <span className="chev" aria-hidden>‹</span>
          </Link>
        </div>

        <button className="btn pink" style={{ width: "100%" }} onClick={() => { store.logout(); nav("/"); }}>تسجيل الخروج</button>
      </div>
    </>
  );
}
