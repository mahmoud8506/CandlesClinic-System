import type { Role } from "../../core/src";

export const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  // The patient bar is his sheet's four tabs, home first: الرئيسية / الأطباء / حجوزاتي / الملف الشخصي.
  // باقاتي and الدعم live inside the profile screen, so the bar stays at four.
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "home" },
    { to: "/doctors", label: "الأطباء", icon: "stethoscope" },
    { to: "/appointments", label: "حجوزاتي", icon: "calendar" },
    { to: "/account", label: "الملف الشخصي", icon: "user" },
  ],
  // بوابة الطبيب صفحتان: مواعيده، وجدوله. الاسمين اللي اختارهم المستخدم.
  DOCTOR: [
    { to: "/doctor", label: "مواعيدي", icon: "calendar" },
    { to: "/doctor/schedule", label: "جدول المواعيد", icon: "clock" },
  ],
  SECRETARY: [
    { to: "/queue", label: "طابور اليوم", icon: "list" },
    { to: "/waitlist", label: "قائمة الانتظار", icon: "clock" },
    { to: "/reminders", label: "تذكيرات الغد", icon: "gift" },
  ],
  ADMIN: [
    { to: "/admin", label: "لوحة الإدارة", icon: "grid" },
    { to: "/admin/departments", label: "الأقسام والخدمات", icon: "folder" },
    { to: "/admin/doctors", label: "الأطباء والموظفون", icon: "stethoscope" },
    { to: "/admin/offers", label: "العروض والباقات", icon: "gift" },
    { to: "/admin/appointments", label: "المواعيد", icon: "calendar" },
    { to: "/waitlist", label: "قائمة الانتظار", icon: "clock" },
    { to: "/reminders", label: "تذكيرات الغد", icon: "gift" },
    { to: "/admin/patients", label: "المرضى", icon: "user" },
    { to: "/admin/reports", label: "التقارير", icon: "chart" },
    { to: "/admin/stock", label: "المخزون", icon: "box" },
    { to: "/admin/log", label: "سجل التغييرات", icon: "list" },
    { to: "/admin/settings", label: "الإعدادات", icon: "gear" },
  ],
};
