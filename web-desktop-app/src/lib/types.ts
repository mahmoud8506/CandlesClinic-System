// Shared entity model. Column names in schema.sql are the snake_case form of
// these fields; src/lib/remote.ts holds the mapping used for Turso.

export type AppointmentStatus =
  | 'CONFIRMED'
  | 'WAITING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type StaffRole = 'ADMIN' | 'DOCTOR' | 'SECRETARY';
export type BookingSource = 'APP' | 'WEB' | 'RECEPTION' | 'PHONE';

export interface Branch {
  id: string;
  nameAr: string;
  addressAr: string;
  phone: string;
  mapsUrl: string;
  workingHoursAr: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  nameAr: string;
  descriptionAr: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Service {
  id: string;
  departmentId: string;
  nameAr: string;
  descriptionAr: string;
  priceEgp: number;
  durationMinutes: number;
  prepInstructionsAr: string;
  isActive: boolean;
}

export interface Doctor {
  id: string;
  fullNameAr: string;
  titleAr: string;
  bioAr: string;
  experienceYears: number;
  rating: number;
  photoUrl: string;
  departmentId: string;
  branchId: string;
  isActive: boolean;
}

export interface DoctorService {
  doctorId: string;
  serviceId: string;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  branchId: string;
  /** comma separated ISO weekdays, 0 = Sunday … 6 = Saturday */
  workingDays: string;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
  isActive: boolean;
}

export interface Patient {
  id: string;
  fullNameAr: string;
  phone: string;
  passwordHash: string;
  age: number;
  preferredBranchId: string | null;
}

export interface FamilyMember {
  id: string;
  patientId: string;
  fullNameAr: string;
  relationAr: string;
  age: number;
}

export interface Staff {
  id: string;
  fullNameAr: string;
  role: StaffRole;
  phone: string;
  username: string;
  passwordHash: string;
  doctorId: string | null;
  branchId: string | null;
  isActive: boolean;
}

export interface Appointment {
  id: string;
  bookingCode: string;
  patientId: string | null;
  familyMemberId: string | null;
  patientNameAr: string;
  patientPhone: string;
  doctorId: string;
  serviceId: string;
  branchId: string;
  /** YYYY-MM-DD */
  appointmentDate: string;
  /** HH:MM 24h */
  slotTime: string;
  durationMinutes: number;
  status: AppointmentStatus;
  source: BookingSource;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  titleAr: string;
  /** The service the package sells. Null on older offers, which keep their old behaviour. */
  serviceId?: string | null;
  departmentId?: string | null;
  descriptionAr: string;
  priceEgp: number;
  originalPriceEgp: number;
  sessionsCount: number;
  validUntil: string;
  imageUrl: string;
  isActive: boolean;
}

export interface PurchasedPackage {
  id: string;
  patientId: string;
  offerId: string;
  sessionsTotal: number;
  sessionsUsed: number;
  purchasedAt: string;
  expiresAt: string;
  status: 'ACTIVE' | 'FINISHED' | 'EXPIRED';
}

export interface Review {
  id: string;
  doctorId: string;
  patientId: string | null;
  patientNameAr: string;
  rating: number;
  commentAr: string;
  isVerified: boolean;
  createdAt: string;
}

export interface BlogArticle {
  id: string;
  titleAr: string;
  summaryAr: string;
  bodyAr: string;
  coverUrl: string;
  publishedAt: string;
  isPublished: boolean;
}

export interface WhatsAppTemplate {
  id: string;
  nameAr: string;
  bodyAr: string;
}

export interface Database {
  branches: Branch[];
  departments: Department[];
  services: Service[];
  doctors: Doctor[];
  doctorServices: DoctorService[];
  doctorSchedules: DoctorSchedule[];
  patients: Patient[];
  familyMembers: FamilyMember[];
  staff: Staff[];
  appointments: Appointment[];
  offers: Offer[];
  purchasedPackages: PurchasedPackage[];
  reviews: Review[];
  articles: BlogArticle[];
  whatsappTemplates: WhatsAppTemplate[];
}

export type TableKey = keyof Database;

export interface NewBooking {
  patientId: string | null;
  familyMemberId: string | null;
  patientNameAr: string;
  patientPhone: string;
  doctorId: string;
  serviceId: string;
  branchId: string;
  appointmentDate: string;
  slotTime: string;
  durationMinutes: number;
  source: BookingSource;
  notes?: string;
}
