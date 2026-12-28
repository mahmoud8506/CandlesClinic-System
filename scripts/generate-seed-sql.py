#!/usr/bin/env python3
"""Generate seed.sql from shared/seed.json.

shared/seed.json is the single source of truth for the demo data. Both apps
bundle a copy of it, and this script keeps the Turso seeder in sync.

    python3 scripts/generate-seed-sql.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = json.loads((ROOT / "shared" / "seed.json").read_text(encoding="utf-8"))

TABLES = [
    ("branches", "branches"),
    ("departments", "departments"),
    ("services", "services"),
    ("doctors", "doctors"),
    ("doctorServices", "doctor_services"),
    ("doctorSchedules", "doctor_schedules"),
    ("patients", "patients"),
    ("familyMembers", "family_members"),
    ("appointments", "appointments"),
    ("staff", "staff"),
    ("offers", "offers"),
    ("purchasedPackages", "purchased_packages"),
    ("reviews", "reviews"),
    ("articles", "blog_articles"),
    ("whatsappTemplates", "whatsapp_templates"),
]

NOW = "'2026-01-01T08:00:00Z'"

# columns that exist on the table but are not present in the JSON payload
EXTRA_DEFAULTS = {
    "branches": {"created_at": NOW, "updated_at": NOW},
    "departments": {"created_at": NOW, "updated_at": NOW},
    "services": {"created_at": NOW, "updated_at": NOW},
    "doctors": {"created_at": NOW, "updated_at": NOW},
    "doctor_schedules": {"updated_at": NOW},
    "patients": {"created_at": NOW, "updated_at": NOW},
    "family_members": {"created_at": NOW},
    "staff": {"created_at": NOW, "updated_at": NOW},
    "offers": {"created_at": NOW, "updated_at": NOW},
    "reviews": {"created_at": None},          # supplied by the row itself
    "blog_articles": {},
    "whatsapp_templates": {"updated_at": NOW},
}


def snake(name: str) -> str:
    out = []
    for ch in name:
        if ch.isupper():
            out.append("_")
            out.append(ch.lower())
        else:
            out.append(ch)
    return "".join(out)


def literal(value):
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


lines = [
    "-- =====================================================================",
    "-- Candles Clinics — demo seed data (all names, phones and bookings are",
    "-- fictional test data; no real patient or clinic records).",
    "-- GENERATED FILE: edit shared/seed.json then run",
    "--   python3 scripts/generate-seed-sql.py",
    "-- Apply after schema.sql:  turso db shell <db-name> < seed.sql",
    "-- =====================================================================",
    "",
]

for key, table in TABLES:
    rows = SEED[key]
    if not rows:
        continue
    defaults = EXTRA_DEFAULTS.get(table, {})
    lines.append(f"-- {table}")
    for row in rows:
        cols, vals = [], []
        for field, value in row.items():
            cols.append(snake(field))
            vals.append(literal(value))
        for col, value in defaults.items():
            if value is None or col in cols:
                continue
            cols.append(col)
            vals.append(value)
        lines.append(
            f"INSERT OR REPLACE INTO {table} ({', '.join(cols)}) VALUES ({', '.join(vals)});"
        )
    lines.append("")

(ROOT / "seed.sql").write_text("\n".join(lines), encoding="utf-8")
print("wrote seed.sql", len(lines), "lines")
