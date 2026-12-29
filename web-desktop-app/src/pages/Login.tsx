import { PlatformGlyph } from "../components/Icon";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { waLink } from "../lib/format";
import { Modal } from "../components/Modal";

export default function Login() {
  const store = useStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  // The owner asked to see what he types. Visible by default, with a way to hide it again.
  const [show, setShow] = useState(true);
  const [remember, setRemember] = useState(true);
  const [forgot, setForgot] = useState(false);
  const [forgotPhone, setForgotPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const forgotNumber = String((store.seed.settings as { whatsapp?: string } | undefined)?.whatsapp
    ?? (store.seed.branches ?? [])[0]?.phone ?? "");
  const forgotBody = ((store.seed.whatsappTemplates ?? []).find((w) => w.id === "tpl-forgot")?.bodyAr ?? "")
    .split("{ClinicName}").join(store.rules.clinic.productName)
    .split("{Mobile}").join(forgotPhone.trim());
  const forgotHref = waLink(forgotNumber, forgotBody);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = store.signIn(username, password, remember);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "تعذر الدخول");
      return;
    }
    setError(null);
  };

  return (
    <div className="center">
      <Link className="lnk" to="/" style={{ position: "absolute", top: 18, insetInlineStart: 22, fontSize: 12 }}>‹ رجوع للموقع</Link>
      <form className="card login-card" onSubmit={submit}>
        <div className="login-brand">
          {/* The owner's own logo file, cropped to the lockup: web-desktop-app/public/logo.png */}
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="" />
          <h1>{store.rules.clinic.productName}</h1>
          <p>حجز المواعيد</p>
        </div>

        <div className="login-form">
          <label className="fld">
            <span className="fld-label">البريد الإلكتروني أو رقم الموبايل</span>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(null); }}
              dir="ltr"
              autoComplete="username"
              autoFocus
              placeholder="admin أو 01000000001"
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
                title={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>
                <PlatformGlyph name={show ? "eye-off" : "eye"} size={18}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1.9 12S5.5 5.6 12 5.6 22.1 12 22.1 12 18.5 18.4 12 18.4 1.9 12 1.9 12Z" />
                    <circle cx="12" cy="12" r="3.1" />
                    {show ? null : <path d="M3.6 20.4 20.4 3.6" />}
                  </svg>
                </PlatformGlyph>
              </button>
            </div>
          </label>

          <div className="between" style={{ marginTop: 2 }}>
            <span className="tiny">الدخول مباشر بكلمة المرور — مفيش كود تحقق</span>
          </div>

          <div className="between" style={{ marginTop: 8 }}>
            <label className="tiny" style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              تذكرني على هذا الجهاز
            </label>
            <button type="button" className="tiny" style={{ background: "none", border: 0, color: "var(--accent-deep)", fontWeight: 700, cursor: "pointer" }}
              onClick={() => setForgot(true)}>نسيت كلمة المرور؟</button>
          </div>

          {error ? <div className="login-error" role="alert">{error}</div> : null}

          <button className="btn gold login-submit" type="submit" disabled={busy || !username.trim() || !password}>
            دخول
          </button>
        </div>

        <div className="login-or"><span>أو</span></div>
        <Link className="btn login-guest" to="/book">الحجز كزائرة بدون حساب</Link>
        <div className="tiny" style={{ marginTop: 10, textAlign: "center" }}>
          لسه معندكيش حساب؟ <Link className="lnk" to="/register">تسجيل حساب جديد</Link>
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
            <div className="demo-alt">
              حساب شخصي: رقم الموبايل <code dir="ltr">01000000001</code> بنفس كلمة المرور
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

        <div className="login-reset">
          <button type="button" className="lnk-reset" onClick={() => {
            const sure = window.confirm("هنمسح بيانات المتصفح على الجهاز ده ونرجع لبيانات النسخة الأصلية. تكمل؟");
            if (sure) store.clearBrowserData();
          }}>مسح بيانات المتصفح وإعادة التهيئة</button>
        </div>
      </form>

      <Modal open={forgot} title="نسيت كلمة المرور؟" sub="تعيين كلمة مرور جديدة برقم الموبايل" onClose={() => setForgot(false)}
        footer={<>
          <button type="button" className="btn" onClick={() => setForgot(false)}>إلغاء</button>
          <a className="btn gold" style={{ opacity: forgotPhone.trim().length < 10 ? 0.5 : 1,
              pointerEvents: forgotPhone.trim().length < 10 ? "none" : "auto" }}
            href={forgotHref}
            target="_blank" rel="noreferrer">إرسال الطلب على واتساب</a>
        </>}>
        <p className="tiny" style={{ lineHeight: 1.9, marginBottom: 10 }}>
          اكتبي رقم الموبايل المسجّل في الحساب، وهنبعتلك على واتساب العيادة رابط تعيين كلمة مرور جديدة.
        </p>
        <div className="field"><input dir="ltr" inputMode="tel" placeholder="01xxxxxxxxx" value={forgotPhone}
          onChange={(e) => setForgotPhone(e.target.value)} /></div>
      </Modal>
    </div>
  );
}
