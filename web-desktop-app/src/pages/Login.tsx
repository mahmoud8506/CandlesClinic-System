import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";

export default function Login() {
  const store = useStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = store.signIn(username, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "مش هينفع الدخول");
      return;
    }
    setError(null);
  };

  return (
    <div className="center">
      <Link className="lnk" to="/" style={{ position: "absolute", top: 18, insetInlineStart: 22, fontSize: 12 }}>‹ رجوع للموقع</Link>
      <form className="card login-card" onSubmit={submit}>
        <div className="login-brand">
          {/* One file: drop the clinic's real logo at web-desktop-app/public/logo.png. */}
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="Candles Clinics" />
          <h1>{store.rules.clinic.productName}</h1>
          <p>{store.rules.clinic.nameAr} · حجز المواعيد</p>
        </div>

        <div className="login-form">
          <label className="fld">
            <span className="fld-label">اسم المستخدم</span>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(null); }}
              dir="ltr"
              autoComplete="username"
              autoFocus
              placeholder="admin"
            />
          </label>

          <label className="fld">
            <span className="fld-label">كلمة المرور</span>
            <div className="pwd">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                dir="ltr"
                autoComplete="current-password"
                placeholder="••••••••"
              />
              <button type="button" className="pwd-toggle" onClick={() => setShow((s) => !s)}
                aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>
                {show ? "إخفاء" : "إظهار"}
              </button>
            </div>
          </label>

          {error ? <div className="login-error" role="alert">{error}</div> : null}

          <button className="btn gold login-submit" type="submit" disabled={busy || !username.trim() || !password}>
            دخول
          </button>
        </div>

        {store.mode === "demo" ? (
          <div className="login-demo">
            <div className="demo-title">بيانات الدخول للتجربة</div>
            <div className="demo-line">
              <span>المستخدم</span> <code dir="ltr">admin</code>
              <span className="demo-sep">·</span>
              <span>كلمة المرور</span> <code dir="ltr">Candles@2026</code>
            </div>
            <div className="demo-alt">
              سكرتيرة <code dir="ltr">secretary</code> · طبيب <code dir="ltr">doctor</code> — بنفس كلمة المرور
            </div>
            <button type="button" className="btn demo-fill" onClick={() => {
              setUsername("admin");
              setPassword("Candles@2026");
              setError(null);
              setShow(true);
            }}>دخول تجريبي — يملأ البيانات</button>
            <div className="tiny" style={{ marginTop: 8 }}>الحرف الكبير C والعلامة @ مطلوبين. الملاحظة دي بتتشال قبل التشغيل الحقيقي.</div>
          </div>
        ) : null}
      </form>
    </div>
  );
}
