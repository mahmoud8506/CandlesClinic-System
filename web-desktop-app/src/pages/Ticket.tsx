import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { useStore } from "../store";
import { toArabicDate, toArabicTime } from "../../../core/src";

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
    return <div className="content"><div className="card">الحجز غير موجود.</div></div>;
  }

  const branch = store.seed.branches.find((b) => b.id === appointment.branchId);
  const rows: [string, string][] = [
    ["الطبيبة", store.doctorName(appointment.doctorId)],
    ["الخدمة", store.serviceName(appointment.serviceId)],
    ["الموعد", `${toArabicDate(appointment.appointmentDate)} · ${toArabicTime(appointment.slotTime)}`],
    ["الفرع", branch?.nameAr ?? ""],
  ];

  /** Draws the visit card itself (not just the QR) so «تنزيل الكارت» saves a real card. */
  const download = async () => {
    const W = 760, H = 1120;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (!g) return;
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

    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `Candles-${appointment.bookingCode}.png`;
    a.click();
  };

  const share = () => {
    const text = `زيارتي في ${store.rules.clinic.nameAr}\nرقم الحجز: ${appointment.bookingCode}\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <>
      <div className="topbar"><div><h1>زيارتك</h1><div className="sub">{store.rules.clinic.nameAr}</div></div></div>
      <div className="content">
        <div style={{ textAlign: "center" }}>
          <div className="ok-dot" aria-hidden>✓</div>
          <div className="b" style={{ fontSize: 15 }}>تم تأكيد حجزك</div>
          <div className="tiny">امسحي الكود في الاستقبال عند الوصول</div>
        </div>

        <div className="card" style={{ textAlign: "center" }}>
          <div className="qr-frame"><canvas ref={canvas} /></div>
          <div className="tiny">رقم الحجز</div>
          <b className="mono" style={{ fontSize: 15, letterSpacing: 1 }}>{appointment.bookingCode}</b>
          <div className="hr-line" />
          {rows.map(([k, v]) => (
            <div className="between" key={k} style={{ marginTop: 6 }}>
              <span className="tiny">{k}</span><b style={{ fontSize: 12.5 }}>{v}</b>
            </div>
          ))}
          <div className="tiny" style={{ marginTop: 10 }}>برجاء الحضور قبل الموعد بربع ساعة</div>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button className="btn half" onClick={download}>تنزيل الكارت</button>
          <button className="btn green half" onClick={share}>إرسال واتساب</button>
        </div>
        <Link className="btn ghost" style={{ width: "100%" }} to={store.actor ? "/appointments" : "/"}>رجوع</Link>
      </div>
    </>
  );
}
