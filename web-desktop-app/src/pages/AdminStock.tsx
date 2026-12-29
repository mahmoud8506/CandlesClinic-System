import { useState } from "react";
import { useStore } from "../store";
import { toArabicNumber } from "../../../core/src";

/** المخزون: المستهلكات اللي العيادة بتستهلكها فعلاً، والناقص منها ظاهر أول. */
export default function AdminStock() {
  const store = useStore();
  const [restocking, setRestocking] = useState<string | null>(null);
  const [amount, setAmount] = useState("5");

  const low = store.lowStock;
  const ok = store.stock.filter((x) => x.quantity > x.minQuantity);

  const row = (item: typeof store.stock[number]) => {
    const isLow = item.quantity <= item.minQuantity;
    const branch = store.seed.branches.find((b) => b.id === item.branchId);
    return (
      <div className="svc-row" key={item.id}>
        <div className="svc-main">
          <div className="svc-name">{item.nameAr}</div>
          <div className="svc-meta">
            {toArabicNumber(item.quantity)} {item.unitAr} · الحد الأدنى {toArabicNumber(item.minQuantity)}
            {branch ? ` · ${branch.nameAr}` : ""}
          </div>
          {item.noteAr ? <div className="tiny" style={{ marginTop: 3 }}>{item.noteAr}</div> : null}
        </div>
        <span className={`badge ${isLow ? "amber" : "green"}`}>{isLow ? "ناقص" : "متوفر"}</span>
        <div className="row-actions">
          <button className="btn sm" disabled={!store.canAction("services.manage", "edit")} onClick={() => store.useStock(item.id, 1)}>استهلاك</button>
          <button className="btn sm ghost" disabled={!store.canAction("services.manage", "add")} onClick={() => { setRestocking(item.id); setAmount("5"); }}>توريد</button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="topbar">
        <div>
          <h1>المخزون</h1>
          <div className="sub">{toArabicNumber(store.stock.length)} صنف · {toArabicNumber(low.length)} ناقص</div>
        </div>
        <div className="grow" />
      </div>
      <div className="content">
        {restocking ? (
          <div className="card">
            <div className="card-head"><h2>توريد صنف</h2></div>
            <div className="field">
              <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="row-actions" style={{ marginTop: 10 }}>
              <button className="btn gold" disabled={!store.canAction("services.manage", "add")} onClick={() => {
                const n = Number(amount);
                if (n > 0) store.restock(restocking, n);
                setRestocking(null);
              }}>إضافة للمخزون</button>
              <button className="btn" onClick={() => setRestocking(null)}>إلغاء</button>
            </div>
          </div>
        ) : null}

        <div className="card">
          <div className="card-head"><h2>الناقص</h2><div className="grow" /><span className="badge amber">{toArabicNumber(low.length)}</span></div>
          {low.length === 0 ? (
            <div className="empty-state">
              <div className="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20 6 9 17l-5-5" /></svg></div>
              <b>لا يوجد صنف ناقص</b>
              <span>كل الأصناف فوق الحد الأدنى. الناقص يظهر هنا وفي لوحة الإدارة.</span>
            </div>
          ) : <div className="svc-list">{low.map(row)}</div>}
        </div>

        <div className="card">
          <div className="card-head"><h2>باقي الأصناف</h2></div>
          {ok.length === 0 ? <div className="empty-cell">لا توجد أصناف أخرى.</div> : <div className="svc-list">{ok.map(row)}</div>}
        </div>
        <p className="note">«استهلاك» ينقص وحدة من الصنف ويسجّلها في سجل التغييرات باسم الصنف والفرق. «توريد» يضيف الكمية. الحد الأدنى يحدده مدير النظام، وما ينزل تحته يظهر تنبيه في لوحة الإدارة.</p>
      </div>
    </>
  );
}
