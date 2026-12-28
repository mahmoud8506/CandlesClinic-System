import { useState } from "react";
import { useStore } from "../store";

export default function AdminDepartments() {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  return (
    <>
      <div className="topbar"><div><h1>إدارة الأقسام والخدمات</h1>
        <div className="sub">{departments.length} أقسام · {store.seed.services.length} خدمات · الترتيب يظهر في الرئيسية والحجز</div></div></div>
      <div className="content">
        <div className="card">
          <table>
            <thead><tr><th>القسم</th><th>الترتيب</th><th>الخدمات</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {departments.map((d, i) => (
                <tr key={d.id}>
                  <td>
                    {editing === d.id ? (
                      <div className="row">
                        <div className="field" style={{ padding: "6px 8px" }}><input value={draft} onChange={(e) => setDraft(e.target.value)} /></div>
                        <button className="btn sm gold" onClick={() => { store.renameDepartment(d.id, draft); setEditing(null); store.notify("تم تعديل اسم القسم"); }}>حفظ</button>
                      </div>
                    ) : <b>{d.nameAr}</b>}
                    <div className="tiny">{d.descriptionAr}</div>
                  </td>
                  <td>
                    <div className="row">
                      <button className="btn sm" disabled={i === 0} onClick={() => store.moveDepartment(d.id, -1)}>▲</button>
                      <span className="mono">{i + 1}</span>
                      <button className="btn sm" disabled={i === departments.length - 1} onClick={() => store.moveDepartment(d.id, 1)}>▼</button>
                    </div>
                  </td>
                  <td>{store.seed.services.filter((s) => s.departmentId === d.id).length} خدمات</td>
                  <td><span className={`badge ${d.isActive ? "green" : "grey"}`}>{d.isActive ? "مفعّل" : "غير مفعّل"}</span></td>
                  <td>
                    <div className="row">
                      <button className="btn sm" onClick={() => { setEditing(d.id); setDraft(d.nameAr); }}>تعديل</button>
                      <button className="btn sm" onClick={() => { store.toggleDepartment(d.id); store.notify(d.isActive ? "تم تعطيل القسم" : "تم تفعيل القسم"); }}>
                        {d.isActive ? "تعطيل" : "تفعيل"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">تعطيل القسم بيخفيه من الرئيسية والموقع والحجز، ومن غير ما يمسح خدماته ولا تاريخه.</p>
      </div>
    </>
  );
}
