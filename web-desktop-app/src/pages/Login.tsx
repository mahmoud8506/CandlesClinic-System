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

        {store.mode === "demo" ? <p className="login-demo">
          للتجربة: <b className="mono" dir="ltr">admin</b> / <b className="mono" dir="ltr">Candles@2026</b>
          <br />
          سكرتيرة: <span className="mono" dir="ltr">secretary</span> · طبيب: <span className="mono" dir="ltr">doctor</span> — بنفس كلمة المرور.
          <br />
          <span className="tiny">ملاحظة التجربة دي بتتشال قبل التشغيل الحقيقي.</span>
        </p> : null}
      </form>
    </div>
  );
}
