# Candles Appointment — عيادات كاندلز

Appointment and booking system for **عيادات كاندلز / Candles Clinics** — a cosmetic dermatology
clinic. One codebase, three surfaces: Android app, Windows desktop app and web app.

نظام حجز ومواعيد لعيادات كاندلز — عيادة جلدية وتجميل. كود واحد وثلاث واجهات: تطبيق أندرويد،
تطبيق ويندوز، وموقع ويب.

---

## What this is / إيه ده

- **Appointment-only scope.** Departments, services, doctors, working hours, booking, the day queue,
  patient records and the doctor portal. No billing module, no inventory.
- **Cosmetic dermatology only.** No OB/GYN department, service or sample record anywhere.
- **Arabic RTL**, Cairo typeface, the Candles cream/gold identity plus 13 selectable themes.
- **Fictional demo data.** Every name, phone number and booking in `shared/seed.json` is made up.
  No real patient data ever goes into this repository or into the web build.

## Architecture — one core, three surfaces

```
shared/          schema.sql · seed.json · rules.json · conformance fixtures   ← single source of truth
core/            TypeScript core: models, seed loader, slot engine, pricing,
                 permissions, role-scoped views, Turso client + offline cache
web-desktop-app/ React 19 + TypeScript + Vite UI, shared by the web build and the Electron build
android-app/     Capacitor shell that wraps the same UI for Android
```

Every rule lives in `core/` (or in `shared/`) exactly once:

| Rule | Where |
| --- | --- |
| Prices and durations | `shared/seed.json` → `core/pricing.ts` |
| Working days, hours, break, slot length | `shared/seed.json` → `core/slots.ts` |
| Who may see what | `shared/rules.json` → `core/permissions.ts` |
| Doctor sees his own appointments only | `core/permissions.ts#visibleAppointments` |
| Doctor rows carry no money | `core/views.ts#toDoctorView` (the type has no price field) |
| Accounts and financial reports are admin-only | `shared/rules.json` → `canSeeAccounts` / `canSeeReports` |
| Themes | `shared/rules.json` → `core/theme` tokens |

A change lands once and appears on the APK, the exe and the web app. No business rule, price or
permission check is duplicated per surface.

**Trade-off (stated plainly):** the Android app is a Capacitor shell around the same React UI, not a
native Kotlin/Compose app, because a Kotlin core cannot share code with React and the requirement is
one codebase for all three surfaces. The cost is a slightly larger APK and native-feel gaps; the gain
is that a fix lands in one commit for all three artifacts. The slot engine, permissions and pricing
are still covered by one test suite plus shared conformance fixtures.

## Roles

| Role | Sees | Never sees |
| --- | --- | --- |
| مدير النظام (admin) | everything, including accounts, revenue and reports | — |
| السكرتيرة (secretary) | the day queue for all doctors, the visit price and the collection | accounts, profit, reports |
| الطبيب (doctor) | his own appointments only — patient, service, time, status | any money, any colleague's appointment |
| المريضة (patient) | her own bookings, the price she pays | other patients |

What a role cannot use is **hidden**, never shown as a disabled or "no permission" screen.

## Demo day

The whole product tells one story for **الثلاثاء 29 ديسمبر 2026**: 18 appointments, 12 of them at
فرع المنصورة and 6 at فرع القاهرة الجديدة. The seed is the only place that story is written.

## Run it

```bash
cd core && npm install && npm test        # slot engine, permissions, pricing, brand
cd web-desktop-app && npm install && npm run dev
```

## Status

All stages are in this repository: the shared core with its conformance tests, the web app with every
screen for the four roles, the Electron desktop shell and the Capacitor Android shell. See
`docs/build-spec.md` for the approved spec and `docs/architecture.md` for the surface-by-surface plan.

Data lives on the device until Turso credentials are configured: every edit is written to local
storage and survives a restart, and the sidebar says plainly that the cloud is not connected.

## Builds

- **Web:** https://mahmoud8506.github.io/CandlesClinic-System/
- **Windows:** https://github.com/mahmoud8506/CandlesClinic-System/releases/download/build-1/CandlesClinic-Desktop-Setup.exe
- **Android:** https://github.com/mahmoud8506/CandlesClinic-System/releases/download/build-1/CandlesClinic-App-debug.apk

One build per batch, at the end of the batch — never an intermediate artifact. All three come from
the same commit through `.github/workflows/build.yml`: `npm run build` once, then Electron, Capacitor
and the Pages deploy wrap that one bundle. The APK is a debug build and the installer is unsigned,
so Windows shows a SmartScreen prompt on first run.

## Staff passwords are stored readable — deliberately

The owner asked (Dec 29) that a doctor can open «حسابي» and see the account's own password, so
`StaffMember.passwordPlain` keeps a readable copy beside the hash. Do not "fix" this by dropping the
plain copy or by hashing it again: it is the owner's decision, and the screen exists to show it.
The readable copy is only ever shown on that account's own page; the hash stays what sign-in checks,
so a wrong plain copy can never let anyone in. Accounts whose password was set before this change
carry no readable copy and show "لسه متعيّنتش" until the manager sets a new one.
