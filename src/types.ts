export type UserRole = 'super_admin' | 'admin' | 'gestor' | 'operador' | 'cliente';
export type AccountStatus = 'active' | 'suspended';
export type CustomPermission = 'view_financials';

export type AppointmentStatus =
  | 'pendente'
  | 'confirmado'
  | 'em_atendimento'
  | 'concluido'
  | 'cancelado';

export type PaymentStatus = 'pendente' | 'pago';
export type PaymentMethod = 'numerario' | 'multibanco' | 'mbway' | 'transferencia' | 'cartao';
export type ExpenseCategory = 'produtos' | 'renda' | 'salarios' | 'marketing' | 'equipamento' | 'outros';
export type MessageStatus = 'nova' | 'lida' | 'respondida';

export interface BusinessSettings {
  brandName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string;
  email: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  openingHours: string;
  currency: string;
  bookingNotice: string;
  cancellationHoursRule: number;
  aboutStory: string;
  aboutMission: string;
  aboutVision: string;
  aboutValues: string;
  aboutPhilosophy: string;
  aboutDifferentials: string;
  updatedAt?: unknown;
}

export interface FinancialSettings {
  iban: string;
  bankName: string;
  accountHolder: string;
  swiftBic: string;
  taxId: string;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  username: string;
  phone: string;
  photoUrl: string;
  role: UserRole;
  customPermissions: CustomPermission[];
  specialty: string;
  status: AccountStatus;
  admittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffInvite {
  id: string;
  email: string;
  fullName: string;
  username: string;
  phone: string;
  photoUrl: string;
  role: Exclude<UserRole, 'cliente'>;
  customPermissions: CustomPermission[];
  specialty: string;
  status: AccountStatus;
  admittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Employee {
  id: string;
  userUid: string;
  fullName: string;
  specialty: string;
  bio: string;
  photoUrl: string;
  serviceIds: string[];
  available: boolean;
  status: 'active' | 'inactive';
  startHour: string;
  endHour: string;
  workingDays: number[]; // 0=Dom .. 6=Sáb
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  durationMinutes: number;
  photoUrl: string;
  available: boolean;
  popular: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  notes: string;
  userUid: string;
  totalVisits: number;
  lastVisitDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  durationMinutes: number;
  employeeId: string;
  employeeName: string;
  employeeUserUid: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  startMinutes: number;
  endMinutes: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerUid: string;
  notes: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingSlot {
  id: string;
  appointmentId: string;
  employeeId: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  active: boolean;
  createdAt?: unknown;
}

export interface Payment {
  id: string;
  appointmentId: string;
  referenceCode: string;
  customerName: string;
  serviceName: string;
  amount: number;
  method: PaymentMethod;
  status: 'confirmado' | 'estornado';
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  paidAt: string;
  createdAt?: unknown;
}

export interface Expense {
  id: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: unknown;
}

export interface GalleryImage {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  description: string;
  featured: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  clientName: string;
  serviceTaken: string;
  quote: string;
  rating: number;
  featured: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrador',
  gestor: 'Gestor',
  operador: 'Operador',
  cliente: 'Cliente',
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  em_atendimento: 'Em Atendimento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  numerario: 'Numerário',
  multibanco: 'Multibanco',
  mbway: 'MB Way',
  transferencia: 'Transferência Bancária',
  cartao: 'Cartão',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  produtos: 'Produtos e Consumíveis',
  renda: 'Instalações e Renda',
  salarios: 'Equipa e Comissões',
  marketing: 'Marketing e Imagem',
  equipamento: 'Equipamento',
  outros: 'Outros Custos',
};

export const SUPER_ADMIN_EMAIL = 'emanuelambrosio617@gmail.com';

export function formatCurrency(amount: number, currency = 'EUR'): string {
  try {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: currency || 'EUR',
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function hasStaffAccess(profile: UserProfile | null): boolean {
  if (!profile || profile.status !== 'active') return false;
  return ['super_admin', 'admin', 'gestor', 'operador'].includes(profile.role);
}

export function getPermissions(profile: UserProfile | null) {
  const role = profile?.status === 'active' ? profile.role : 'cliente';
  const custom = profile?.customPermissions ?? [];

  const isSuperAdmin = role === 'super_admin';
  const isAdmin = role === 'admin';
  const isGestor = role === 'gestor';
  const isOperador = role === 'operador';

  return {
    role,
    isSuperAdmin,
    isAdminOrAbove: isSuperAdmin || isAdmin,
    isGestorOrAbove: isSuperAdmin || isAdmin || isGestor,
    isOperador,
    isStaff: isSuperAdmin || isAdmin || isGestor || isOperador,
    canManageUsers: isSuperAdmin || isAdmin,
    canManageAdmins: isSuperAdmin,
    canManageEmployees: isSuperAdmin || isAdmin,
    canManageCatalog: isSuperAdmin || isAdmin,
    canManageContent: isSuperAdmin || isAdmin,
    canManageAppointments: isSuperAdmin || isAdmin || isGestor,
    canViewCustomers: isSuperAdmin || isAdmin || isGestor,
    canViewMessages: isSuperAdmin || isAdmin || isGestor,
    canViewFinancials: isSuperAdmin || custom.includes('view_financials'),
    canViewOperationalReports: isSuperAdmin || isAdmin || isGestor,
    canEditGlobalSettings: isSuperAdmin,
    canViewAuditLogs: isSuperAdmin,
  };
}
