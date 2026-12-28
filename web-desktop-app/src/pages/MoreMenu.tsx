import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { NavIcon } from "../components/Icon";
import { NAV } from "../nav";

/**
 * «المزيد» — the phone's tab bar carries four screens; this page opens the rest
 * of the same role's menu. The list is the role's own navigation, so nothing is
 * duplicated and nothing is left out.
 */
export default function MoreMenu() {
  const store = useStore();
  const nav2 = useNavigate();
  const role = store.actor!.role;
  const nav = NAV[role];
  const rest = nav.slice(4);
  const shown = rest.length ? rest : nav;

  return (
    <>
      <div className="topbar"><div><h1>المزيد</h1>
        <div className="sub">بقية شاشات {role === "ADMIN" ? "الإدارة" : "الدور"}</div></div></div>
      <div className="content">
        <div className="card">
          <div className="card-head"><h2>شاشات أخرى</h2></div>
          <div className="svc-list">
            {shown.map((item) => (
              <Link className="svc-row" key={item.to} to={item.to}>
                <NavIcon name={item.icon} />
                <div className="svc-main"><div className="svc-name">{item.label}</div></div>
                <span className="chev" aria-hidden>‹</span>
              </Link>
            ))}
          </div>
        </div>
        <button className="btn pink" style={{ width: "100%" }} onClick={() => { store.logout(); nav2("/"); }}>تسجيل الخروج</button>
      </div>
    </>
  );
}
