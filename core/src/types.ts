/** Domain types shared by every surface. Keep this file dependency-free. */

export type Role = "ADMIN" | "SECRETARY" | "DOCTOR" | "PATIENT";

export type AppointmentStatus =
  | "CONFIRMED"
  | "WAITING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type AppointmentSource = "APP" | "WEB" | "RECEPTION" | "PHONE";

export interface Branch {
  id: string;
  nameAr: string;
  addressAr: string;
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
}

export interface Doctor {
  id: string;
  fullNameAr: string;
  titleAr: string;
  departmentId: string;
  branchId: string;
  isActive: boolean;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  branchId: string;
  /** 0 = Sunday … 6 = Saturday */
  workingDays: number[];
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
  slotDurationMinutes: number;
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
  status: AppointmentStatus;
  source: AppointmentSource;
  notes: string;
}

export interface Offer {
  id: string;
  titleAr: string;
  priceEgp: number;
  originalPriceEgp?: number;
  sessions: number;
}

export interface Seed {
  branches: Branch[];
  departments: Department[];
  services: Service[];
  doctors: Doctor[];
  doctorSchedules: DoctorSchedule[];
  appointments: Appointment[];
  offers: Offer[];
  [key: string]: unknown;
}

/** The signed-in user, as the UI knows them. */
export interface Actor {
  id: string;
  role: Role;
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
