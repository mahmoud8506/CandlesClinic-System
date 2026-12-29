import { useMemo, useState } from "react";
import { useStore } from "../store";
import { toArabicDigits, toArabicNumber } from "../../../core/src";

const ACTION_AR: Record<string, string> = {
  ADD: "إضافة", EDIT: "تعديل", DELETE: "حذف", ARCHIVE: "أرشفة", CANCEL: "إلغاء", STATUS: "تغيير حالة",
};

/** سجل التغييرات: كل إضافة وتعديل وحذف وإلغاء، بمن فعلها ومتى. */
export default function AdminLog() {
  const store = useStore();
  const [filter, setFilter] = useState<string>("ALL");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim();
    return store.audit.filter((a) =>
      (filter === "ALL" || a.action === filter) &&
      (!term || `${a.entity} ${a.entityName} ${a.actor} ${a.note ?? ""}`.includes(term)));
  }, [store.audit, filter, q]);

  const counts = useMemo(() => {
    const m: Record<string, number> = { ALL: store.audit.length };
    for (const a of store.audit) m[a.action] = (m[a.action] ?? 0) + 1;
    return m;
  }, [store.audit]);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>سجل التغييرات</h1>
          <div className="sub">{toArabicNumber(store.audit.length)} حركة مسجّلة</div>
        </div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card">
          <div className="filters open" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["ALL", "ADD", "EDIT", "CANCEL", "STATUS", "DELETE", "ARCHIVE"].map((k) => (
              <button key={k} className={`chip${filter === k ? " on" : ""}`} onClick={() => setFilter(k)}>
                {k === "ALL" ? "الكل" : ACTION_AR[k]} {toArabicDigits(counts[k] ?? 0)}
              </button>
            ))}
          </div>
          <div className="field" style={{ marginTop: 10 }}>
            <input placeholder="ابحث بالاسم أو الكود أو من فعلها" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        <div className="card">
          {rows.length === 0 ? (
            <div className="empty-state">
              <div className="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 6h16M4 12h10M4 18h7" /></svg></div>
              <b>لا حركات مسجّلة</b>
              <span>كل إضافة أو تعديل أو إلغاء في النظام يظهر هنا لحظة حدوثه.</span>
            </div>
          ) : (
            <div className="svc-list">
              {rows.map((a) => (
                <div className="svc-row" key={a.id}>
                  <div className="svc-main">
                    <div className="svc-name">{a.entity}: {a.entityName}</div>
                    <div className="svc-meta">
                      {toArabicDigits(new Date(a.at).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }))}
                      {" · "}{a.actor}
                      {a.note ? ` · ${a.note}` : ""}
                    </div>
                  </div>
                  <span className={`badge ${a.action === "ADD" ? "green" : a.action === "CANCEL" || a.action === "DELETE" ? "grey" : "sky"}`}>
                    {ACTION_AR[a.action] ?? a.action}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <p className="note">السجل يحفظ آخر ٣٠٠ حركة على هذا الجهاز. الإلغاء يُسجَّل باسم العميلة وكود الحجز ومن ألغى ومن أي حالة إلى أي حالة.</p>
      </div>
    </>
  );
}
