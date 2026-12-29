import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicNumber } from "../../../core/src";
import { NavIcon } from "../components/Icon";
import { Back } from "../components/Back";

/** زيارتك — the approved design: confirmed mark, QR card, visit rows, download and WhatsApp. */
export default function Ticket() {
  const { code } = useParams();
  const store = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const appointment = store.seed.appointments.find((a) => a.bookingCode === code);

  useEffect(() => {
    if (canvas.current && appointment) {
      QRCode.toCanvas(canvas.current, appointment.bookingCode, { width: 148, margin: 1, color: { dark: "#2C2C2C", light: "#FFFFFF" } });
    }
  }, [appointment]);

  if (!appointment) {
    return (
      <>
        <div className="topbar" style={{ background: "#FBF7EF", borderBottom: "1px solid #EFE6D4" }}>
          <Back to="/" /><div><h1 style={{ color: "#3A2E1C" }}>تأكيد الحجز</h1></div>
        </div>
        <div className="content" style={{ background: "#FBF7EF" }}>
          <div className="card">الحجز غير موجود. <Link className="lnk" to="/book">احجزي موعد جديد</Link></div>
        </div>
      </>
    );
  }

  const branch = store.seed.branches.find((b) => b.id === appointment.branchId);
  const rows: [string, string][] = [
    ["الطبيبة", store.doctorName(appointment.doctorId)],
    ["الخدمة", store.serviceName(appointment.serviceId)],
    ["الموعد", `${toArabicDate(appointment.appointmentDate)} · ${toArabicTime(appointment.slotTime)}`],
    ["الفرع", branch?.nameAr ?? ""],
  ];

  /** Draws the visit card itself (not just the QR) so «تنزيل الكارت» saves a real card. */
  const buildCard = async (): Promise<string | null> => {
    const W = 760, H = 1120;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (!g) return null;
    g.direction = "rtl";
    g.textAlign = "center";
    g.fillStyle = "#FBF7EF"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#C9A227"; g.fillRect(0, 0, W, 140);
    g.fillStyle = "#FFFDF9";
    g.font = "bold 40px Tahoma"; g.fillText(store.rules.clinic.nameAr, W / 2, 66);
    g.font = "24px Tahoma"; g.fillText(store.rules.clinic.nameEn, W / 2, 108);

    g.fillStyle = "#3C7A38"; g.font = "bold 34px Tahoma";
    g.fillText("تم تأكيد حجزك", W / 2, 214);
    g.fillStyle = "#8A8275"; g.font = "22px Tahoma";
    g.fillText("امسحي الكود في الاستقبال عند الوصول", W / 2, 254);

    const qr = await QRCode.toDataURL(appointment.bookingCode, { width: 420, margin: 1, color: { dark: "#2C2C2C", light: "#FFFFFF" } });
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = qr; });
    g.drawImage(img, W / 2 - 210, 292, 420, 420);

    g.fillStyle = "#8A8275"; g.font = "22px Tahoma";
    g.fillText("رقم الحجز", W / 2, 770);
    g.fillStyle = "#2A2A2A"; g.font = "bold 38px Tahoma";
    g.fillText(appointment.bookingCode, W / 2, 818);

    g.strokeStyle = "#EDE3D2"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(80, 856); g.lineTo(W - 80, 856); g.stroke();

    g.font = "24px Tahoma";
    rows.forEach(([k, v], i) => {
      const y = 906 + i * 46;
      g.textAlign = "right"; g.fillStyle = "#8A8275"; g.fillText(k, W - 90, y);
      g.textAlign = "left"; g.fillStyle = "#2A2A2A"; g.fillText(v, 90, y);
    });
    g.textAlign = "center"; g.fillStyle = "#8A8275"; g.font = "21px Tahoma";
    g.fillText("برجاء الحضور قبل الموعد بربع ساعة", W / 2, 1080);

    return c.toDataURL("image/png");
  };

  const download = async () => {
    const url = await buildCard();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `Candles-${appointment.bookingCode}.png`;
    a.click();
  };

  /* PDF بيطلع من ورقة الطباعة نفسها: صورة الكارت على مقاس A5، وبعدها «حفظ كـ PDF». */
  const downloadPdf = async () => {
    const url = await buildCard();
    if (!url) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><html dir="rtl"><head><title>Candles-${appointment.bookingCode}</title>
      <style>@page{size:A5;margin:8mm} body{margin:0;display:grid;place-items:center;background:#fff}
      img{width:100%;max-height:190mm;object-fit:contain}</style></head>
      <body onload="window.print()"><img src="${url}" alt=""></body></html>`);
    w.document.close();
  };

  const share = () => {
    const text = `زيارتي في ${store.rules.clinic.nameAr}\nرقم الحجز: ${appointment.bookingCode}\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <div style={{ background: "#FBF7EF", minHeight: "100%" }}>
      <div className="topbar" style={{ background: "#FBF7EF", borderBottom: "1px solid #EFE6D4" }}>
        <div><h1 style={{ color: "#3A2E1C" }}>تأكيد الحجز</h1></div>
        <div className="grow" />
        <Back to="/" />
      </div>
      <div className="content" style={{ background: "#FBF7EF" }}>
        <div className="card" style={{ background: "#EAF5E9", border: "1px solid #CFE6CC", textAlign: "center" }}>
          <div style={{ display: "inline-grid", placeItems: "center", width: 30, height: 30, borderRadius: 99, background: "#3C7A38", color: "#fff", fontSize: 16 }}>✓</div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#2F6B2C", marginTop: 6 }}>تم الحجز بنجاح</div>
          <div className="tiny" style={{ color: "#4B7A48", marginTop: 3 }}>رقم الحجز: <span className="mono" dir="ltr">{appointment.bookingCode}</span></div>
        </div>

        <div className="card" style={{ background: "#fff", border: "1px solid #EFE6D4", textAlign: "center" }}>
          <div style={{ display: "inline-grid", placeItems: "center", padding: 10, background: "#FBF7EF", borderRadius: 14 }}>
            <canvas ref={canvas} />
          </div>
          <div className="tiny" style={{ marginTop: 8, color: "#8A8275" }}>امسحي الكود في الاستقبال عند الوصول</div>
        </div>

        <div className="card" style={{ background: "#fff", border: "1px solid #EFE6D4" }}>
          <div className="row" style={{ gap: 10, alignItems: "center" }}>
            <div style={{ width: 40, height: 40, borderRadius: 99, background: "#FBF1DC", display: "grid", placeItems: "center", color: "#A8853F" }}>
              <NavIcon name="stethoscope" />
            </div>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 13, color: "#3A2E1C" }}>{store.doctorName(appointment.doctorId)}</b>
              <div className="tiny" style={{ color: "#8A8275" }}>{store.seed.doctors.find((d) => d.id === appointment.doctorId)?.titleAr ?? ""}</div>
            </div>
          </div>
          <div className="hr-line" style={{ margin: "10px 0", borderColor: "#EFE6D4" }} />
          {rows.map(([k, v]) => (
            <div className="between" key={k} style={{ marginTop: 6 }}>
              <span className="tiny" style={{ color: "#8A8275" }}>{k}</span>
              <b style={{ fontSize: 12.5, color: "#3A2E1C" }}>{v}</b>
            </div>
          ))}
          <div className="between" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #EFE6D4" }}>
            <span className="tiny" style={{ color: "#8A8275" }}>المبلغ</span>
            <b style={{ fontSize: 14, color: "#A8853F" }}>{toArabicNumber(store.appointmentPrice(appointment))} ج.م <span className="tiny" style={{ color: "#8A8275", fontWeight: 600 }}>الدفع في العيادة</span></b>
          </div>
        </div>

        <button className="btn gold" style={{ width: "100%", padding: "13px", background: "#C9A227", borderColor: "#C9A227", fontWeight: 800 }} onClick={share}>
          إضافة للتقويم وتذكير واتساب
        </button>
        <button className="btn" style={{ width: "100%", background: "#fff", borderColor: "#EFE6D4", color: "#3A2E1C" }} onClick={downloadPdf}>
          تنزيل كارت الزيارة PDF
        </button>
        <button className="btn" style={{ width: "100%", background: "#fff", borderColor: "#EFE6D4", color: "#3A2E1C" }} onClick={download}>
          تنزيل الكارت صورة
        </button>
        <Link className="btn" style={{ width: "100%", background: "#fff", borderColor: "#EFE6D4", color: "#3A2E1C" }} to="/">
          الرجوع للرئيسية
        </Link>
      </div>
    </div>
  );
}
