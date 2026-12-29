/** Domain types shared by every surface. Keep this file dependency-free. */

export type Role = "ADMIN" | "SECRETARY" | "DOCTOR" | "PATIENT";

export type AppointmentStatus =
  | "CONFIRMED"
  | "WAITING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  /** لم يحضر: اليوم عدّى والموعد ما اتنفذش. */
  | "NO_SHOW";

export type AppointmentSource = "APP" | "WEB" | "RECEPTION" | "PHONE";

export interface Branch {
  id: string;
  nameAr: string;
  addressAr: string;
  phone?: string;
  mapsUrl?: string;
  workingHoursAr?: string;
  isActive?: boolean;
}

export interface Department {
  id: string;
  nameAr: string;
  descriptionAr: string;
  icon: string;
  imageFile: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Service {
  id: string;
  nameAr: string;
  departmentId: string;
  priceEgp: number;
  durationMinutes: number;
  isActive: boolean;
  /** اللي الجلسة بتستهلكه من المخزون: صنف وكمية، وتتخصم عند إنهاء الزيارة. */
  consumes?: { stockItemId: string; quantity: number }[];
}

export interface Doctor {
  id: string;
  fullNameAr: string;
  titleAr: string;
  bioAr?: string;
  experienceYears?: number;
  rating?: number;
  photoUrl?: string;
  departmentId: string;
  branchId: string;
  isActive: boolean;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  branchId: string;
  /** 0 = Sunday … 6 = Saturday */
  /** Weekday numbers, either as a list or as the seed's "0,2,4,6" string. */
  workingDays: number[] | string;
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
  slotDurationMinutes: number;
  /**
   * Per-weekday windows, when a doctor's days differ. A weekday listed here uses its
   * own window and duration; the others keep the schedule's startTime/endTime above.
   */
  perDay?: Record<string, { startTime: string; endTime: string; breakStart?: string; breakEnd?: string; slotDurationMinutes?: number }>;
  isActive: boolean;
}

export interface Appointment {
  id: string;
  bookingCode: string;
  patientId?: string | null;
  patientNameAr: string;
  patientPhone: string;
  doctorId: string;
  serviceId: string;
  branchId: string;
  /** YYYY-MM-DD in the clinic timezone */
  appointmentDate: string;
  /** HH:MM, 24h */
  slotTime: string;
  durationMinutes: number;
  /** السعر وقت الحجز — تعديل سعر الخدمة بعد كده ما بيغيّرش فواتير قديمة. */
  priceEgp?: number;
  /** اتخصمت جلسة من باقة عند إنهاء الزيارة — عشان ما تتخصمش مرتين. */
  packageSessionUsed?: boolean;
  /** الباقة اللي غطّت الزيارة، وقيمة الجلسة اللي بتتحسب في الإيراد. */
  packageId?: string;
  packageSessionValue?: number;
  status: AppointmentStatus;
  source: AppointmentSource;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Offer {
  id: string;
  titleAr: string;
  /** Schema v2: the service this package sells. Null on older offers, which keep their old behaviour. */
  serviceId?: string | null;
  departmentId?: string | null;
  descriptionAr?: string;
  priceEgp: number;
  originalPriceEgp?: number;
  sessionsCount: number;
  validUntil?: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface Patient {
  id: string;
  fullNameAr: string;
  phone: string;
  age?: number;
  preferredBranchId?: string;
  /** Her own account: the mobile number is the username, this is the password hash. */
  passwordHash?: string;
}

export interface StaffMember {
  id: string;
  fullNameAr: string;
  role: Role;
  phone: string;
  username: string;
  passwordHash?: string;
  doctorId: string | null;
  branchId: string | null;
  isActive: boolean;
  /** This account's own capabilities; when absent the account follows its role. */
  permissions?: string[];
  /** Per-capability action rights for this account. */
  rights?: Record<string, CapabilityRights>;
  /** نسخة مقروءة يحفظها صاحب الحساب بنفسه — يطلبها في «حسابي»؛ قرار صاحبه، لا تُشال. */
  passwordPlain?: string;
}

export interface PurchasedPackage {
  id: string;
  patientId: string;
  offerId: string;
  sessionsTotal: number;
  sessionsUsed: number;
  purchasedAt: string;
  expiresAt: string;
  status: string;
}

/** The clinic's own WhatsApp wording, one row per case, with {PatientName} style placeholders. */
export interface WhatsAppTemplate {
  id: string;
  nameAr: string;
  bodyAr: string;
}

/** A consumable the clinic burns through: counted per item, per branch, with a minimum. */
export interface StockItem {
  id: string;
  nameAr: string;
  unitAr: string;
  quantity: number;
  minQuantity: number;
  branchId: string;
  noteAr?: string;
}

export interface Seed {
  branches: Branch[];
  departments: Department[];
  services: Service[];
  doctors: Doctor[];
  doctorSchedules: DoctorSchedule[];
  appointments: Appointment[];
  offers: Offer[];
  patients: Patient[];
  familyMembers?: unknown[];
  staff: StaffMember[];
  purchasedPackages: PurchasedPackage[];
  reviews?: unknown[];
  articles?: unknown[];
  whatsappTemplates?: WhatsAppTemplate[];
  doctorServices: { doctorId: string; serviceId: string }[];
  /** A full day does not refuse the patient; she waits here for a freed slot. */
  waitlist?: import("./waitlist").WaitlistEntry[];
  /** The clinic's consumables, with the low ones flagged on the dashboard. */
  stock?: StockItem[];
  /** Days closed or marked a holiday from the month view. */
  closedDays?: string[];
  holidays?: string[];
  /** أيام اتصفّى حسابها وآخر اليوم فأتخبى إيرادها — المدير بس اللي يشوفه بعد كده. */
  revenueHidden?: string[];
  /** صورة غلاف صفحة البداية اللي المدير بيحطها. */
  homeCover?: string;
  [key: string]: unknown;
}

/** The signed-in user, as the UI knows them. */
/** What an account may do inside one capability. */
export type ActionRight = "view" | "add" | "edit" | "delete" | "hide";
export type CapabilityRights = Partial<Record<ActionRight, boolean>>;

export interface Actor {
  id: string;
  role: Role;
  /** Set when the account has its own capabilities, edited per account by the manager. */
  permissions?: string[];
  /** Per-capability action rights: عرض / إضافة / تعديل / حذف / إخفاء. */
  rights?: Record<string, CapabilityRights>;
  /** set for DOCTOR — every doctor query is scoped to this id */
  doctorId?: string;
  branchId?: string;
  displayNameAr?: string;
}

/** A doctor-facing row: never carries a price or any money field. */
export interface DoctorAppointmentView {
  id: string;
  bookingCode: string;
  timeAr: string;
  slotTime: string;
  patientNameAr: string;
  serviceNameAr: string;
  status: AppointmentStatus;
  statusLabelAr: string;
}

/** A secretary-facing row: carries the visit price she collects, nothing else money-wise. */
export interface QueueAppointmentView extends DoctorAppointmentView {
  doctorNameAr: string;
  priceEgp: number;
}
