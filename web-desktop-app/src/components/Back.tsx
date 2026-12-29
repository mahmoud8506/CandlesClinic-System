import { Link, useNavigate } from "react-router-dom";

/**
 * زر الرجوع الموحّد: مكانه طرف الشريط في اتجاه القراءة (يمين في العربية)،
 * نفس المقاس في كل صفحة، وسهمه يشير لليمين لأن الرجوع في العربية لليمين.
 * الصفحات الجذرية (التبويبات) مش بتحمله.
 */
export function Back({ to, label = "رجوع" }: { to?: string; label?: string }) {
  const navigate = useNavigate();
  const inner = <span aria-hidden style={{ fontSize: 16, lineHeight: 1 }}>→</span>;
  if (to) return <Link className="back-btn" to={to} aria-label={label} title={label}>{inner}</Link>;
  return <button type="button" className="back-btn" onClick={() => navigate(-1)} aria-label={label} title={label}>{inner}</button>;
}
