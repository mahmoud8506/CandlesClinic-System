import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";

/** الأرقام العربية الهندية اللي بتتكتب في الحقول تتحوّل لأرقام عادية قبل الحساب. */
function toNumber(value: string): number | undefined {
  const map: Record<string, string> = { "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9" };
  const plain = value.replace(/[٠-٩]/g, (d) => map[d] ?? d).replace(/\D/g, "");
  return plain ? Number(plain) : undefined;
}

export default function Register() {
  const store = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!terms) { setError("لازم الموافقة على الشروط"); return; }
    setBusy(true);
    const result = store.registerPatient({
      fullNameAr: name, phone, age: toNumber(age), password,
    });
    setBusy(false);
    if (!result.ok) { setError(result.error ?? "تعذر إنشاء الحساب"); return; }
    setError(null);
    // الحساب اتفتح والصفحة بقت للداخل؛ نوجّه للملف الطبي بعد ما الشجرة تتغيّر.
    window.setTimeout(() => { window.location.hash = "#/my-file"; }, 60);
  };

  return (
    <div className="center">
      <Link className="lnk" to="/" style={{ position: "absolute", top: 18, insetInlineStart: 22, fontSize: 12 }}>‹ رجوع للموقع</Link>
      <form className="card login-card" onSubmit={submit}>
        <div className="login-brand">
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="" />
          <h1>تسجيل</h1>
          <p>انضمي إلينا لتنظيم مواعيدك وملفك الطبي</p>
        </div>

        <div className="login-form">
          <label className="tiny">الاسم بالكامل</label>
          <div className="field"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم بالكامل" /></div>

          <label className="tiny">رقم الهاتف</label>
          <div className="field"><input dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" /></div>

          <label className="tiny">السن</label>
          <div className="field"><input inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="السن" /></div>

          <label className="tiny">كلمة المرور</label>
          <div className="field" style={{ display: "flex", gap: 8 }}>
            <input dir="ltr" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <button type="button" className="btn sm ghost" onClick={() => setShow((v) => !v)}>{show ? "إخفاء" : "إظهار"}</button>
          </div>

          <label className="tiny" style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 8 }}>
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            أوافق على الشروط وسياسة الخصوصية
          </label>

          {error ? <div className="login-error" role="alert">{error}</div> : null}

          <button className="btn gold login-submit" type="submit" disabled={busy || !name.trim() || !phone.trim() || !password}>
            إنشاء الحساب
          </button>

          <div className="tiny" style={{ marginTop: 10, textAlign: "center" }}>
            عندك حساب؟ <Link className="lnk" to="/login">الدخول</Link>
          </div>
        </div>
      </form>
    </div>
  );
}
