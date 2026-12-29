/** Round doctor photo; the first letter of the name stands in when there is no photo. */
export function Avatar({ name, photo, size = 44, style }: { name: string; photo?: string; size?: number; style?: React.CSSProperties }) {
  const initial = name.replace(/^د\.\s*/, "").charAt(0);
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.38), ...style }}>
      {photo ? <img src={photo} alt="" /> : initial}
    </span>
  );
}

/** Reads a picked picture, squares it, and shrinks it so a photo costs a few kilobytes, not megabytes. */
export function fileToPhoto(file: File, side = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = side; canvas.height = side;
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("no canvas")); return; }
        const s = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, side, side);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** The two ways to give a doctor a photo: the gallery, or the camera. */
export function PhotoPicker({ photo, onChange }: { photo?: string; onChange: (photo: string) => void }) {
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    fileToPhoto(file).then(onChange).catch(() => onChange(photo ?? ""));
  };
  return (
    <div className="photo-picker">
      <Avatar name="" photo={photo} size={56} style={photo ? undefined : { display: "none" }} />
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <label className="btn sm">
          من المعرض
          <input type="file" accept="image/*" onChange={pick} hidden />
        </label>
        <label className="btn sm ghost">
          الكاميرا
          <input type="file" accept="image/*" capture="environment" onChange={pick} hidden />
        </label>
        {photo ? <button type="button" className="btn sm danger-outline" onClick={() => onChange("")}>إزالة الصورة</button> : null}
      </div>
    </div>
  );
}
