import type { Role } from "../../core/src";

export const NAV: Record<Role, { to: string; label: string; icon: string; cap?: string }[]> = {
  // The patient bar is his sheet's four tabs, home first: الرئيسية / الأطباء / حجوزاتي / الملف الشخصي.
  // باقاتي and الدعم live inside the profile screen, so the bar stays at four.
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "home" },
    { to: "/my-file", label: "ملفي الطبي", icon: "user" },
    { to: "/doctors", label: "الأطباء", icon: "stethoscope" },
    { to: "/appointments", label: "حجوزاتي", icon: "calendar" },
    { to: "/account", label: "الملف الشخصي", icon: "user" },
  ],
  // بوابة الطبيب صفحتان: مواعيده، وجدوله. الاسمين اللي اختارهم المستخدم.
  DOCTOR: [
    { to: "/doctor", label: "مواعيدي", icon: "calendar" },
    { to: "/doctor/schedule", label: "جدول المواعيد", icon: "clock" },
    { to: "/doctor/account", label: "حسابي", icon: "user" },
  ],
  SECRETARY: [
    { to: "/queue", cap: "appointments.viewAll", label: "مواعيد اليوم", icon: "list" },
    { to: "/upcoming", cap: "appointments.viewAll", label: "المواعيد القادمة", icon: "calendar" },
    { to: "/revenue", cap: "money.view", label: "إيراد اليوم", icon: "chart" },
    { to: "/waitlist", cap: "waitlist.manage", label: "قائمة الانتظار", icon: "clock" },
    { to: "/reminders", cap: "appointments.viewAll", label: "تذكيرات الغد", icon: "gift" },
  ],
  ADMIN: [
    { to: "/admin", label: "لوحة الإدارة", icon: "grid" },
    { to: "/admin/departments", cap: "departments.manage", label: "الأقسام والخدمات", icon: "folder" },
    { to: "/admin/doctors", cap: "doctors.manage", label: "الأطباء والموظفون", icon: "stethoscope" },
    { to: "/admin/offers", cap: "services.manage", label: "العروض والباقات", icon: "gift" },
    { to: "/admin/publish-offer", cap: "services.manage", label: "نشر عرض", icon: "offer" },
    { to: "/admin/home-images", cap: "services.manage", label: "صور صفحة البداية", icon: "eye" },
    { to: "/admin/appointments", cap: "appointments.viewAll", label: "المواعيد", icon: "calendar" },
    { to: "/waitlist", cap: "waitlist.manage", label: "قائمة الانتظار", icon: "clock" },
    { to: "/reminders", cap: "appointments.viewAll", label: "تذكيرات الغد", icon: "gift" },
    { to: "/admin/patients", cap: "patients.view", label: "الحسابات", icon: "user" },
    { to: "/admin/reports", cap: "money.reports", label: "التقارير", icon: "chart" },
    { to: "/admin/stock", cap: "services.manage", label: "المخزون", icon: "box" },
    { to: "/admin/log", cap: "settings.manage", label: "سجل التغييرات", icon: "list" },
    { to: "/admin/settings", cap: "settings.manage", label: "الإعدادات", icon: "gear" },
  ],
};
