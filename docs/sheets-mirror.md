# Google Sheets mirror — design note (not built yet)

A one-way copy of the appointment book into a Google Sheet the clinic already knows how to use.
The app writes; the sheet never writes back. No Google credentials, no OAuth client, and no API key
ever enter the build.

## How it works

1. The clinic creates a Google Sheet and deploys a small Apps Script attached to it as a **Web app**.
2. The script gets a URL of the shape `https://script.google.com/macros/s/<id>/exec`.
3. An admin pastes that URL in **الإعدادات → مزامنة Google Sheets** on the clinic's own device.
   The URL is stored in that device's local storage, exactly like the Turso settings — it is never
   committed to the repository and never shipped inside the web build.
4. The app POSTs the appointment rows as JSON to that URL. The script appends or updates the sheet.

Nothing flows the other way: editing the sheet does not change the app. That keeps one writer
(the app) and avoids the row-by-row overwrite problem the old system had.

## What the app sends

```json
{
  "clinic": "عيادات كاندلز",
  "generatedAt": "2026-12-28T02:40:00Z",
  "day": "2026-12-29",
  "rows": [
    {
      "bookingCode": "CC-84901",
      "date": "2026-12-29",
      "time": "12:00",
      "patientName": "سارة أحمد محمود",
      "patientPhone": "01000000011",
      "doctor": "د. رانيا أحمد",
      "service": "ليزر كربوني للوجه",
      "branch": "فرع المنصورة الرئيسي",
      "price": 400,
      "status": "COMPLETED"
    }
  ]
}
```

The payload carries no passwords and no hashes — the fields above are exactly what the secretary
already sees on the queue screen.

## The Apps Script the clinic pastes

```javascript
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("المواعيد")
    || SpreadsheetApp.getActiveSpreadsheet().insertSheet("المواعيد");
  const header = ["كود الحجز", "التاريخ", "الوقت", "المريضة", "الموبايل", "الطبيب", "الخدمة", "الفرع", "السعر", "الحالة"];
  if (sheet.getLastRow() === 0) sheet.appendRow(header);

  const codes = new Map();
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues()
      .forEach((row, i) => codes.set(row[0], i + 2));
  }

  body.rows.forEach((r) => {
    const values = [[r.bookingCode, r.date, r.time, r.patientName, r.patientPhone,
                     r.doctor, r.service, r.branch, r.price, r.status]];
    const row = codes.get(r.bookingCode);
    if (row) sheet.getRange(row, 1, 1, values[0].length).setValues(values);
    else sheet.appendRow(values[0]);
  });

  return ContentService.createTextOutput(JSON.stringify({ ok: true, written: body.rows.length }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## The clinic's steps (four)

1. Create a Google Sheet and name the tab **المواعيد**.
2. In the sheet: **Extensions → Apps Script**, paste the script above, save.
3. **Deploy → New deployment → Web app**; *Execute as* **Me**, *Who has access* **Anyone**; deploy and
   copy the URL.
4. In the app: **الإعدادات → مزامنة Google Sheets**, paste the URL, press **اختبار الاتصال**.

## Decisions still open

- Which rows go: the demo day only, or every appointment the device holds.
- Whether the app pushes on every status change (best effort, with a small failure line in settings)
  or only when the admin presses **تصدير الآن**.
- Whether a shared secret is added to the URL so a leaked link cannot be posted to by anyone; the
  script above accepts any POST, which is fine for a link the clinic keeps private but is worth
  tightening before it is used with real patient names.
