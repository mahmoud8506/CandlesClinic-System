import type { Role } from "../../core/src";

export const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "home" },
    { to: "/appointments", label: "مواعيدي", icon: "check" },
    { to: "/packages", label: "باقاتي", icon: "gift" },
    { to: "/doctors", label: "الأطباء", icon: "stethoscope" },
    { to: "/account", label: "الملف الطبي", icon: "user" },
    { to: "/support", label: "الدعم والمساعدة", icon: "list" },
  ],
  DOCTOR: [{ to: "/doctor", label: "بوابة اليوم", icon: "stethoscope" }],
  SECRETARY: [{ to: "/queue", label: "طابور اليوم", icon: "list" }],
  ADMIN: [
    { to: "/admin", label: "لوحة الإدارة", icon: "grid" },
    { to: "/admin/departments", label: "الأقسام والخدمات", icon: "folder" },
    { to: "/admin/doctors", label: "الأطباء والموظفون", icon: "stethoscope" },
    { to: "/admin/offers", label: "العروض والباقات", icon: "gift" },
    { to: "/admin/appointments", label: "المواعيد", icon: "calendar" },
    { to: "/admin/patients", label: "المرضى", icon: "user" },
    { to: "/admin/reports", label: "التقارير", icon: "chart" },
    { to: "/admin/settings", label: "الإعدادات", icon: "gear" },
  ],
};
