import { useStore } from "../store";

export default function AdminServices() {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <div className="topbar"><div><h1>الخدمات والأسعار</h1>
        <div className="sub">{store.seed.services.length} خدمة · السعر والمدة من بيانات العيادة</div></div></div>
      <div className="content">
        <div className="card">
          <table>
            <thead><tr><th>الخدمة</th><th>القسم</th><th>السعر</th><th>المدة</th><th>الحالة</th></tr></thead>
            <tbody>
              {store.seed.services.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.nameAr}</b></td>
                  <td>
                    <div className="field" style={{ padding: "6px 8px", display: "inline-flex" }}>
                      <select value={s.departmentId} onChange={(e) => { store.moveService(s.id, e.target.value); store.notify("تم نقل الخدمة للقسم الجديد"); }}>
                        {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
                      </select>
                    </div>
                  </td>
                  <td className="mono">{s.priceEgp} ج.م</td>
                  <td className="mono">{s.durationMinutes} دقيقة</td>
                  <td><span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّلة" : "متوقفة"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">الخدمة بتنتمي لقسم واحد بس، وتنقلها لأي قسم تاني من غير ما تتكرر.</p>
      </div>
    </>
  );
}
