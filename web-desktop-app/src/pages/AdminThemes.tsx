import { useStore } from "../store";
import { themeList } from "../theme";

export default function AdminThemes() {
  const store = useStore();
  const themes = themeList(store.rules);

  return (
    <>
      <div className="topbar"><div><h1>الثيمات</h1>
        <div className="sub">الثيم الحالي: {themes.find((t) => t.id === store.theme)?.nameAr} · {themes.length} ثيم</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام فقط</span></div>
      <div className="content">
        <div className="grid g4">
          {themes.map((t) => (
            <button key={t.id} className={`theme-card${t.id === store.theme ? " current" : ""}`} onClick={() => store.setTheme(t.id)} style={{ textAlign: "right" }}>
              <div className="theme-preview" style={{ background: t.tokens.bg }}>
                <i style={{ background: t.tokens.surface, height: 16 }} />
                <i style={{ background: t.tokens.accent, width: "62%" }} />
                <i style={{ background: t.tokens.surface2 }} />
              </div>
              <div className="between" style={{ marginTop: 8 }}>
                <b style={{ fontSize: 11.5 }}>{t.nameAr}</b>
                {t.id === store.theme ? <span className="badge gold" style={{ padding: "1px 7px" }}>✓</span> : <span className="tiny">{t.dark ? "غامق" : "فاتح"}</span>}
              </div>
            </button>
          ))}
        </div>
        <p className="note">الثيم بيغيّر الألوان بس — نفس الشاشات ونفس الأسعار والخدمات. الاختيار بيتحفظ ويتطبق على الويب والـexe والـAPK لأنهم نفس الكود.</p>
      </div>
    </>
  );
}
