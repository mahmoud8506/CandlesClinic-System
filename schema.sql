-- Schema v2 (adds offers.service_id and offers.department_id; additive only).
PRAGMA user_version = 2;

-- =====================================================================
-- Candles Clinics — shared Turso / libSQL (SQLite) schema
-- Used by both /android-app (Kotlin, Room mirrors these tables) and
-- /web-desktop-app (React + Electron, talks to libSQL over HTTP).
-- Apply with:  turso db shell <db-name> < schema.sql
-- =====================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- Clinic structure
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS branches (
  id              TEXT PRIMARY KEY,
  name_ar         TEXT NOT NULL,
  address_ar      TEXT NOT NULL,
  phone           TEXT NOT NULL,
  maps_url        TEXT NOT NULL DEFAULT '',
  working_hours_ar TEXT NOT NULL DEFAULT '',
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS departments (
  id              TEXT PRIMARY KEY,
  name_ar         TEXT NOT NULL,
  description_ar  TEXT NOT NULL DEFAULT '',
  icon            TEXT NOT NULL DEFAULT '',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id              TEXT PRIMARY KEY,
  department_id   TEXT NOT NULL REFERENCES departments(id),
  name_ar         TEXT NOT NULL,
  description_ar  TEXT NOT NULL DEFAULT '',
  price_egp       REAL NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  prep_instructions_ar TEXT NOT NULL DEFAULT '',
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS doctors (
  id              TEXT PRIMARY KEY,
  full_name_ar    TEXT NOT NULL,
  title_ar        TEXT NOT NULL DEFAULT '',
  bio_ar          TEXT NOT NULL DEFAULT '',
  experience_years INTEGER NOT NULL DEFAULT 0,
  rating          REAL NOT NULL DEFAULT 0,
  photo_url       TEXT NOT NULL DEFAULT '',
  department_id   TEXT NOT NULL REFERENCES departments(id),
  branch_id       TEXT NOT NULL REFERENCES branches(id),
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS doctor_services (
  doctor_id       TEXT NOT NULL REFERENCES doctors(id),
  service_id      TEXT NOT NULL REFERENCES services(id),
  PRIMARY KEY (doctor_id, service_id)
);

CREATE TABLE IF NOT EXISTS doctor_schedules (
  id              TEXT PRIMARY KEY,
  doctor_id       TEXT NOT NULL REFERENCES doctors(id),
  branch_id       TEXT NOT NULL REFERENCES branches(id),
  -- working_days is a comma separated list of ISO weekdays, 0 = Sunday … 6 = Saturday
  working_days    TEXT NOT NULL DEFAULT '0,1,2,3,4',
  start_time      TEXT NOT NULL DEFAULT '10:00',
  end_time        TEXT NOT NULL DEFAULT '18:00',
  break_start     TEXT NOT NULL DEFAULT '14:00',
  break_end       TEXT NOT NULL DEFAULT '15:00',
  slot_duration_minutes INTEGER NOT NULL DEFAULT 30,
  is_active       INTEGER NOT NULL DEFAULT 1,
  updated_at      TEXT NOT NULL
);

-- ---------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
  id              TEXT PRIMARY KEY,
  full_name_ar    TEXT NOT NULL,
  phone           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  age             INTEGER NOT NULL DEFAULT 0,
  preferred_branch_id TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS family_members (
  id              TEXT PRIMARY KEY,
  patient_id      TEXT NOT NULL REFERENCES patients(id),
  full_name_ar    TEXT NOT NULL,
  relation_ar     TEXT NOT NULL DEFAULT '',
  age             INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff (
  id              TEXT PRIMARY KEY,
  full_name_ar    TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('ADMIN','DOCTOR','SECRETARY')),
  phone           TEXT NOT NULL DEFAULT '',
  username        TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  doctor_id       TEXT REFERENCES doctors(id),
  branch_id       TEXT REFERENCES branches(id),
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

-- ---------------------------------------------------------------------
-- Booking
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
  id              TEXT PRIMARY KEY,
  booking_code    TEXT NOT NULL UNIQUE,          -- #CC-XXXX
  patient_id      TEXT REFERENCES patients(id),  -- NULL for a walk-in added by reception
  family_member_id TEXT REFERENCES family_members(id),
  patient_name_ar TEXT NOT NULL,                 -- snapshot, used for walk-ins and guests
  patient_phone   TEXT NOT NULL DEFAULT '',
  doctor_id       TEXT NOT NULL REFERENCES doctors(id),
  service_id      TEXT NOT NULL REFERENCES services(id),
  branch_id       TEXT NOT NULL REFERENCES branches(id),
  appointment_date TEXT NOT NULL,                -- YYYY-MM-DD
  slot_time       TEXT NOT NULL,                 -- HH:MM (24h)
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  status          TEXT NOT NULL DEFAULT 'CONFIRMED'
                    CHECK (status IN ('CONFIRMED','WAITING','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW')),
  source          TEXT NOT NULL DEFAULT 'APP'
                    CHECK (source IN ('APP','WEB','RECEPTION','PHONE')),
  notes           TEXT NOT NULL DEFAULT '',
  -- سعر الخدمة وقت الحجز: تعديل السعر بعد كده ما بيغيّرش فواتير ولا إيراد قديم.
  price_egp       INTEGER,
  -- جلسة اتخصمت من باقة عند إنهاء الزيارة (مرة واحدة للموعد).
  package_session_used INTEGER NOT NULL DEFAULT 0,
  -- الباقة اللي غطّت الزيارة وقيمة الجلسة اللي بتتحسب في الإيراد.
  package_id      TEXT REFERENCES purchased_packages(id),
  package_session_value INTEGER,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

-- الخدمة بتستهلك من المخزون: صف لكل صنف بتاخده الجلسة.
CREATE TABLE IF NOT EXISTS service_consumables (
  service_id      TEXT NOT NULL REFERENCES services(id),
  stock_item_id   TEXT NOT NULL,
  quantity        REAL NOT NULL DEFAULT 1,
  PRIMARY KEY (service_id, stock_item_id)
);

CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date
  ON appointments (doctor_id, appointment_date, slot_time);
CREATE INDEX IF NOT EXISTS idx_appointments_patient
  ON appointments (patient_id, appointment_date);

-- ---------------------------------------------------------------------
-- Offers, packages, content
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS offers (
  id              TEXT PRIMARY KEY,
  title_ar        TEXT NOT NULL,
  description_ar  TEXT NOT NULL DEFAULT '',
  price_egp       REAL NOT NULL DEFAULT 0,
  original_price_egp REAL NOT NULL DEFAULT 0,
  sessions_count  INTEGER NOT NULL DEFAULT 1,
  valid_until     TEXT NOT NULL DEFAULT '',
  image_url       TEXT NOT NULL DEFAULT '',
  is_active       INTEGER NOT NULL DEFAULT 1,
  -- Schema v2: an offer may name the service it sells. Nullable on purpose, so older
  -- rows keep working exactly as before; nothing is rewritten.
  service_id      TEXT,
  department_id   TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS purchased_packages (
  id              TEXT PRIMARY KEY,
  patient_id      TEXT NOT NULL REFERENCES patients(id),
  offer_id        TEXT NOT NULL REFERENCES offers(id),
  sessions_total  INTEGER NOT NULL DEFAULT 1,
  sessions_used   INTEGER NOT NULL DEFAULT 0,
  purchased_at    TEXT NOT NULL,
  expires_at      TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','FINISHED','EXPIRED'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id              TEXT PRIMARY KEY,
  doctor_id       TEXT NOT NULL REFERENCES doctors(id),
  patient_id      TEXT,
  patient_name_ar TEXT NOT NULL,
  rating          INTEGER NOT NULL DEFAULT 5,
  comment_ar      TEXT NOT NULL DEFAULT '',
  is_verified     INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_articles (
  id              TEXT PRIMARY KEY,
  title_ar        TEXT NOT NULL,
  summary_ar      TEXT NOT NULL DEFAULT '',
  body_ar         TEXT NOT NULL DEFAULT '',
  cover_url       TEXT NOT NULL DEFAULT '',
  published_at    TEXT NOT NULL,
  is_published    INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id              TEXT PRIMARY KEY,
  name_ar         TEXT NOT NULL,
  body_ar         TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE VIEW IF NOT EXISTS v_daily_queue AS
SELECT a.id, a.booking_code, a.appointment_date, a.slot_time, a.status,
       a.patient_name_ar, a.patient_phone,
       d.full_name_ar AS doctor_name_ar,
       s.name_ar      AS service_name_ar,
       b.name_ar      AS branch_name_ar, b.address_ar AS branch_address_ar
FROM appointments a
JOIN doctors d  ON d.id = a.doctor_id
JOIN services s ON s.id = a.service_id
JOIN branches b ON b.id = a.branch_id;
