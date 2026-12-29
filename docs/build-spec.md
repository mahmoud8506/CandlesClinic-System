# Candles Appointment — Build Spec (mock-up stage)

The approved design lives in the mock-up set (23 screens + 13 themes). No application code is
written until the client signs off on the screens.

## Product

- **App name:** Candles Appointment (launcher label, app title, splash, login, about/settings footer, README).
- **Clinic brand inside screens:** Candles Clinics, in English only — the Arabic transliteration is banned.
- **Repo:** mahmoud8506/CandlesClinic-System (public, `main`).
- **Scope:** appointments and booking only. Cosmetic/derma clinic — no OB/GYN department, services,
  doctors or sample data anywhere.
- **Language:** Arabic RTL, Cairo typeface.

## Architecture — one core, three surfaces (hard requirement)

Any change must land once and appear on the APK, the Windows exe and the web app.

- `core/` — data layer (Turso/libSQL client + local offline cache), models, repositories,
  services, pricing rules, permissions, validation. Single source of truth.
- `android-app/` — Kotlin 2.0+ / Compose Material 3 UI only, calling the shared core.
- `web-desktop-app/` — React 19 + TypeScript + Vite UI, shared by the web build and the Electron
  (Windows exe) build. Same components and the same shared core for both.
- No business rule, price, permission check or query is duplicated per surface. UI files hold
  layout and styling only.

## Data

- One schema (`schema.sql`) and one seed (`shared/seed.json` → `seed.sql`) used by every surface.
- Prices come from the seed only. No price literal in any screen, test or fixture.
- Offline fallback: local cache is the read source when Turso is unreachable, then syncs.

### Service catalogue (prices in EGP)

| Service | Department | Price | Duration |
|---|---|---|---|
| ليزر كربوني للنضارة | الجلدية والليزر | 400 | 45 |
| جلسة ليزر إزالة الشعر | الجلدية والليزر | 900 | 45 |
| تنظيف بشرة عميق | الجلدية والليزر | 600 | 45 |
| استشارة جلدية | الجلدية والليزر | 250 | 20 |
| استشارة حبوب وبشرة | الجلدية والليزر | 400 | 20 |
| استشارة تغذية أولى | التغذية العلاجية | 300 | 45 |
| متابعة تغذية | التغذية العلاجية | 200 | 20 |

Offers: باقة 6 جلسات ليزر 4,500 (was 5,400, 17%) · باقة 4 جلسات تنظيف بشرة 1,900 (was 2,400, 21%) ·
باقة تغذية 3 شهور 1,800 (was 2,200, 18%).

## Roles

- **مدير النظام (admin):** everything — departments, services, offers, doctors, staff, accounts,
  financial reports, revenue, profit and themes. Every money screen and every report is admin-only.
- **السكرتيرة (secretary):** the day queue for all doctors; records the service and its price per
  visit, confirms it and collects the money. She sees the price of the visit and the collection only —
  no accounts page, no profit, no reports, no revenue figures.
- **الطبيب (doctor):** sees **only his own appointments**, filtered by doctor id — never a
  colleague's appointment, queue entry or day count. He sees the patient name, the service, the time
  and the status, and **no money at all**: no service price, no revenue, no totals, no stock.
- Admin and secretary see all doctors.
- What a role cannot use is hidden, never shown as a disabled or "no permission" screen. No secretary
  or doctor surface carries a reports/accounts page at all.

## One demo day (mock-ups and seed)

Every surface tells the same story for the same day, because the day comes from one place.

- The demo day is **الثلاثاء 29 ديسمبر 2026** (`2026-12-29`) and lives in `shared/seed.json` →
  `appointments` (19 rows: 18 today + 1 future).
- Today: 18 appointments — 12 at فرع المنصورة (9 د. رانيا أحمد + 3 د. ياسمين فتحي) and 6 at فرع
  القاهرة الجديدة (د. منى فؤاد). Statuses: 4 completed, 3 waiting, 2 in progress, 9 confirmed.
- Doctor portal, secretary queue, admin dashboard and the web pages all read the same rows: same
  count, same times, same patients, same services and prices. A screen never invents its own agenda.
- Working days, hours, break and slot length come from `doctor_schedules`
  (د. رانيا أحمد: الأحد/الثلاثاء/الخميس/السبت، 12:00–20:00، راحة 16:00–17:00، 30 دقيقة).
- Booking codes in the mock-ups are the seed's real codes (`CC-84920` for مريم أحمد at 01:00 م).

## Departments and services

- Departments are data, not screens: name, icon, image, order, active flag.
- Admin can add, rename, reorder (order controls the home/landing/booking order), and deactivate a
  department without deleting its services or history.
- Every service belongs to exactly one department; a service can be moved between departments.
- Android home, web landing and the booking service picker render whatever active departments exist,
  in the admin's order, with their own image and services — no hard-coded list.

## Themes

Thirteen themes: الأساسي (كريمي وذهبي) + وردي غامق وذهبي، نعناعي هادي، موف، ذهبي على أسود،
أزرق ليلي، لافندر وفضي، تركواز وكريمي، بيج نود، روج غامق على كريمي، زيتي، رمادي ووردي، أبيض وأسود.
A theme changes the header, buttons, card surfaces/accents and department icons only; layout,
content, prices and services are identical. Dark themes switch text to a light ink for contrast.
Admin-only «الثيمات» page in settings: a scrollable two-column grid, the current theme marked.
The chosen theme is stored once in the core and applied on all three surfaces.

## Database rules (Turso)

- **A new database for this system.** Never point CandlesClinic-System at, migrate, or reuse an
  existing clinic database: another app's live bookings live there, and its schema has no
  `IF NOT EXISTS`, so the first run would die on "table already exists". Create a fresh database and
  apply `schema.sql` (which is written with `IF NOT EXISTS` throughout).
- **One writer.** A device holding the Turso token writes straight to the database with no server in
  between, so two devices editing the same day can overwrite each other row by row. Writes that
  change a day's agenda (book, move, cancel, status change) go through one path per clinic and are
  rejected with a stale-version error instead of silently overwriting. Last-write handling is
  explicit, never pretended to be conflict-free.
- **The token never ships in the web build.** The public web bundle holds no credentials; it talks to
  the demo seed or to a thin API. Only the desktop and the Android shell may hold a token, and only
  one of them at a time is the writer.

## Delivery

- GitHub Actions: `android-apk.yml` → `CandlesClinic-android.apk`; `desktop-exe.yml` on
  `windows-latest` → `CandlesClinic-Desktop-Setup.exe`.
- Seed and demo data are fictional; the repo is public.
