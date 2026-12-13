import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_FINANCIAL_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_EMPLOYEES,
  INITIAL_GALLERY,
  INITIAL_SERVICES,
  INITIAL_TESTIMONIALS,
} from '../data/defaults';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  type AccountStatus,
  type Appointment,
  type AppointmentStatus,
  type AuditLog,
  type BookingSlot,
  type BusinessSettings,
  type Category,
  type ContactMessage,
  type Customer,
  type CustomPermission,
  type Employee,
  type Expense,
  type FinancialSettings,
  type GalleryImage,
  type MessageStatus,
  type Payment,
  type PaymentMethod,
  type Service,
  type StaffInvite,
  SUPER_ADMIN_EMAIL,
  type Testimonial,
  type UserProfile,
  type UserRole,
} from '../types';

export function emailToInviteId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`;
}

export function generateReferenceCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `VB-${num}`;
}

export function minutesToHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((part) => Number(part));
  return (h || 0) * 60 + (m || 0);
}

function slotDocIdsForRange(employeeId: string, date: string, startMinutes: number, endMinutes: number): number[] {
  const blocks: number[] = [];
  for (let m = startMinutes; m < endMinutes; m += 15) {
    blocks.push(m);
  }
  return blocks;
}

export function buildSlotDocId(employeeId: string, date: string, minuteMark: number): string {
  const safeEmp = employeeId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safeEmp}_${date}_${String(minuteMark).padStart(4, '0')}`;
}

// --- Auth & User Sync ---
export async function syncUserProfileOnLogin(firebaseUser: User): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email || '').trim();
  const userRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (existingSnap.exists()) {
    return existingSnap.data() as UserProfile;
  }

  const isBootstrap = email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
  let role: UserRole = isBootstrap ? 'super_admin' : 'cliente';
  let customPermissions: CustomPermission[] = [];
  let status: AccountStatus = 'active';
  let fullName = firebaseUser.displayName || email.split('@')[0] || 'Utilizador';
  let username = email.split('@')[0] || uid.slice(0, 8);
  let phone = '';
  let specialty = '';
  let admittedAt = new Date().toISOString().slice(0, 10);

  if (!isBootstrap && email) {
    const inviteId = emailToInviteId(email);
    try {
      const inviteSnap = await getDoc(doc(db, 'staffInvites', inviteId));
      if (inviteSnap.exists()) {
        const invite = inviteSnap.data() as StaffInvite;
        role = invite.role;
        customPermissions = invite.customPermissions ?? [];
        status = invite.status;
        fullName = invite.fullName || fullName;
        username = invite.username || username;
        phone = invite.phone || '';
        specialty = invite.specialty || '';
        admittedAt = invite.admittedAt || admittedAt;
      }
    } catch {
      // Non-staff user without invite
    }
  }

  const profilePayload = {
    uid,
    email,
    fullName: fullName.slice(0, 120),
    username: username.slice(0, 60),
    phone: phone.slice(0, 40),
    photoUrl: (firebaseUser.photoURL || '').slice(0, 500000),
    role,
    customPermissions,
    specialty: specialty.slice(0, 120),
    status,
    admittedAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, profilePayload);
    const createdSnap = await getDoc(userRef);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

// --- Audit Logging ---
export async function writeAuditLog(
  actor: UserProfile,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  const id = generateId('aud');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorName: actor.fullName,
      actorRole: actor.role,
      action: action.slice(0, 100),
      targetType: targetType.slice(0, 80),
      targetId: targetId.slice(0, 128),
      details: details.slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

export async function listAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

// --- Public Data Fetch ---
export interface PublicSalonData {
  settings: BusinessSettings;
  hasPersistedSettings: boolean;
  categories: Category[];
  services: Service[];
  employees: Employee[];
  gallery: GalleryImage[];
  testimonials: Testimonial[];
}

export async function fetchPublicSalonData(): Promise<PublicSalonData> {
  try {
    const [settingsSnap, catSnap, srvSnap, empSnap, galSnap, testSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'business')),
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(40))),
      getDocs(query(collection(db, 'services'), limit(100))),
      getDocs(query(collection(db, 'employees'), limit(50))),
      getDocs(query(collection(db, 'gallery'), limit(80))),
      getDocs(query(collection(db, 'testimonials'), limit(40))),
    ]);

    const hasPersistedSettings = settingsSnap.exists();
    const settings = hasPersistedSettings
      ? (settingsSnap.data() as BusinessSettings)
      : DEFAULT_BUSINESS_SETTINGS;

    const categories = catSnap.empty
      ? INITIAL_CATEGORIES
      : catSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category);

    const services = srvSnap.empty
      ? INITIAL_SERVICES
      : srvSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Service);

    const employees = empSnap.empty
      ? INITIAL_EMPLOYEES
      : empSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Employee);

    const gallery = galSnap.empty
      ? INITIAL_GALLERY
      : galSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as GalleryImage);

    const testimonials = testSnap.empty
      ? INITIAL_TESTIMONIALS
      : testSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Testimonial);

    return {
      settings,
      hasPersistedSettings,
      categories,
      services,
      employees,
      gallery,
      testimonials,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'public_catalog');
  }
}

// --- Explicit Guarded Initial Seeding (Super Admin Action) ---
export async function seedInitialSalonData(actor: UserProfile): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'settings', 'business'), {
    ...DEFAULT_BUSINESS_SETTINGS,
    updatedAt: now,
  });

  batch.set(doc(db, 'settings', 'financial'), {
    ...DEFAULT_FINANCIAL_SETTINGS,
    updatedAt: now,
  });

  for (const cat of INITIAL_CATEGORIES) {
    const { id, ...rest } = cat;
    batch.set(doc(db, 'categories', id), { ...rest, createdAt: now, updatedAt: now });
  }
  for (const srv of INITIAL_SERVICES) {
    const { id, ...rest } = srv;
    batch.set(doc(db, 'services', id), { ...rest, createdAt: now, updatedAt: now });
  }
  for (const emp of INITIAL_EMPLOYEES) {
    const { id, ...rest } = emp;
    batch.set(doc(db, 'employees', id), { ...rest, createdAt: now, updatedAt: now });
  }
  for (const img of INITIAL_GALLERY) {
    const { id, ...rest } = img;
    batch.set(doc(db, 'gallery', id), { ...rest, createdAt: now, updatedAt: now });
  }
  for (const item of INITIAL_TESTIMONIALS) {
    const { id, ...rest } = item;
    batch.set(doc(db, 'testimonials', id), { ...rest, createdAt: now, updatedAt: now });
  }

  try {
    await batch.commit();
    await writeAuditLog(actor, 'SEED_INITIAL_DATA', 'settings', 'business', 'Publicou catálogo e configurações iniciais na base de dados.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_data');
  }
}

// --- Settings CRUD ---
export async function saveBusinessSettings(actor: UserProfile, data: BusinessSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'business'), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actor, 'UPDATE_BUSINESS_SETTINGS', 'settings', 'business', `Atualizou definições gerais de ${data.brandName}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/business');
  }
}

export async function fetchFinancialSettings(): Promise<FinancialSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'financial'));
    return snap.exists() ? (snap.data() as FinancialSettings) : DEFAULT_FINANCIAL_SETTINGS;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/financial');
  }
}

export async function saveFinancialSettings(actor: UserProfile, data: FinancialSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'financial'), {
      ...data,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actor, 'UPDATE_FINANCIAL_SETTINGS', 'settings', 'financial', 'Atualizou dados bancários e fiscais (IBAN protegido).');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/financial');
  }
}

// --- Availability & Atomic Bookings ---
export async function fetchBookedSlotsForDate(date: string): Promise<BookingSlot[]> {
  try {
    const q = query(
      collection(db, 'bookingSlots'),
      where('date', '==', date),
      where('active', '==', true),
      limit(300),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BookingSlot);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookingSlots');
  }
}

export interface CreateBookingInput {
  service: Service;
  employee: Employee;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerUid: string;
  notes: string;
  initialStatus?: AppointmentStatus;
}

export async function createBookingWithSlotLock(input: CreateBookingInput): Promise<Appointment> {
  const startMinutes = hhmmToMinutes(input.startTime);
  const endMinutes = startMinutes + input.service.durationMinutes;
  const endTime = minutesToHHMM(endMinutes);
  const appointmentId = generateId('apt');
  const referenceCode = generateReferenceCode();
  const blocks = slotDocIdsForRange(input.employee.id, input.date, startMinutes, endMinutes);

  // Ensure the service exists in Firestore before booking (or allow staff fallback check)
  try {
    const srvSnap = await getDoc(doc(db, 'services', input.service.id));
    if (!srvSnap.exists()) {
      throw new Error('O catálogo ainda não foi publicado na base de dados pelo administrador.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('catálogo')) throw err;
  }

  const appointmentData = {
    referenceCode,
    serviceId: input.service.id,
    serviceName: input.service.name.slice(0, 140),
    servicePrice: Number(input.service.price),
    durationMinutes: Number(input.service.durationMinutes),
    employeeId: input.employee.id,
    employeeName: input.employee.fullName.slice(0, 120),
    employeeUserUid: (input.employee.userUid || '').slice(0, 128),
    date: input.date,
    startTime: input.startTime,
    endTime,
    startMinutes,
    endMinutes,
    customerName: input.customerName.trim().slice(0, 120),
    customerPhone: input.customerPhone.trim().slice(0, 40),
    customerEmail: input.customerEmail.trim().slice(0, 160),
    customerUid: (input.customerUid || '').slice(0, 128),
    notes: (input.notes || '').trim().slice(0, 800),
    status: input.initialStatus ?? 'pendente',
    paymentStatus: 'pendente' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      for (const minuteMark of blocks) {
        const slotId = buildSlotDocId(input.employee.id, input.date, minuteMark);
        const slotRef = doc(db, 'bookingSlots', slotId);
        const existingSlot = await tx.get(slotRef);
        if (existingSlot.exists() && existingSlot.data()?.active === true) {
          throw new Error('SLOT_OCCUPIED');
        }
      }

      tx.set(doc(db, 'appointments', appointmentId), appointmentData);

      for (const minuteMark of blocks) {
        const slotId = buildSlotDocId(input.employee.id, input.date, minuteMark);
        tx.set(doc(db, 'bookingSlots', slotId), {
          appointmentId,
          employeeId: input.employee.id,
          date: input.date,
          startMinutes: minuteMark,
          endMinutes: Math.min(endMinutes, minuteMark + 15),
          active: true,
          createdAt: serverTimestamp(),
        });
      }
    });

    return {
      id: appointmentId,
      ...appointmentData,
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_OCCUPIED') {
      throw new Error('Este horário acabou de ser reservado por outro cliente. Por favor escolha outro horário.');
    }
    handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentId}`);
  }
}

export async function listMyAppointments(uid: string): Promise<Appointment[]> {
  try {
    const q = query(
      collection(db, 'appointments'),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Appointment)
      .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

export async function listStaffAppointments(employeeUserUid?: string): Promise<Appointment[]> {
  try {
    const q = employeeUserUid
      ? query(collection(db, 'appointments'), where('employeeUserUid', '==', employeeUserUid), limit(200))
      : query(collection(db, 'appointments'), orderBy('date', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Appointment)
      .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

async function releaseBookingSlotsForAppointment(apt: Appointment): Promise<void> {
  const blocks = slotDocIdsForRange(apt.employeeId, apt.date, apt.startMinutes, apt.endMinutes);
  const batch = writeBatch(db);
  for (const minuteMark of blocks) {
    const slotId = buildSlotDocId(apt.employeeId, apt.date, minuteMark);
    batch.delete(doc(db, 'bookingSlots', slotId));
  }
  await batch.commit();
}

export async function updateAppointmentStatus(
  apt: Appointment,
  newStatus: AppointmentStatus,
  actor: UserProfile,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'appointments', apt.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    if (newStatus === 'cancelado') {
      await releaseBookingSlotsForAppointment(apt);
    }
    if (actor.role !== 'cliente') {
      await writeAuditLog(
        actor,
        'UPDATE_APPOINTMENT_STATUS',
        'appointments',
        apt.id,
        `Alterou estado de ${apt.referenceCode} para ${newStatus}.`,
      );
      // Auto-sync customer when confirmed or completed by gestor/admin
      if (['super_admin', 'admin', 'gestor'].includes(actor.role) && (newStatus === 'confirmado' || newStatus === 'concluido')) {
        await syncCustomerFromAppointment(apt, newStatus === 'concluido');
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
  }
}

export async function rescheduleAppointment(
  apt: Appointment,
  newDate: string,
  newStartTime: string,
  newEmployee: Employee,
  actor: UserProfile,
): Promise<void> {
  const newStartMinutes = hhmmToMinutes(newStartTime);
  const newEndMinutes = newStartMinutes + apt.durationMinutes;
  const newEndTime = minutesToHHMM(newEndMinutes);

  const oldBlocks = slotDocIdsForRange(apt.employeeId, apt.date, apt.startMinutes, apt.endMinutes);
  const newBlocks = slotDocIdsForRange(newEmployee.id, newDate, newStartMinutes, newEndMinutes);

  try {
    await runTransaction(db, async (tx) => {
      const oldSlotRefs = oldBlocks.map((m) => doc(db, 'bookingSlots', buildSlotDocId(apt.employeeId, apt.date, m)));
      const newSlotRefs = newBlocks.map((m) => doc(db, 'bookingSlots', buildSlotDocId(newEmployee.id, newDate, m)));

      // Check new slots (ignoring ones that belong to this same appointment)
      for (const ref of newSlotRefs) {
        const snap = await tx.get(ref);
        if (snap.exists() && snap.data()?.active === true && snap.data()?.appointmentId !== apt.id) {
          throw new Error('SLOT_OCCUPIED');
        }
      }

      for (const ref of oldSlotRefs) {
        tx.delete(ref);
      }

      for (let i = 0; i < newBlocks.length; i++) {
        const m = newBlocks[i];
        tx.set(newSlotRefs[i], {
          appointmentId: apt.id,
          employeeId: newEmployee.id,
          date: newDate,
          startMinutes: m,
          endMinutes: Math.min(newEndMinutes, m + 15),
          active: true,
          createdAt: serverTimestamp(),
        });
      }

      tx.update(doc(db, 'appointments', apt.id), {
        date: newDate,
        startTime: newStartTime,
        endTime: newEndTime,
        startMinutes: newStartMinutes,
        endMinutes: newEndMinutes,
        employeeId: newEmployee.id,
        employeeName: newEmployee.fullName,
        employeeUserUid: newEmployee.userUid || '',
        updatedAt: serverTimestamp(),
      });
    });

    await writeAuditLog(
      actor,
      'RESCHEDULE_APPOINTMENT',
      'appointments',
      apt.id,
      `Reagendou ${apt.referenceCode} para ${newDate} às ${newStartTime} (${newEmployee.fullName}).`,
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'SLOT_OCCUPIED') {
      throw new Error('O novo horário selecionado já está ocupado.');
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
  }
}

// --- Customers ---
export async function syncCustomerFromAppointment(apt: Appointment, incrementVisit: boolean): Promise<void> {
  const safeKey = emailToInviteId(apt.customerPhone || apt.customerEmail || apt.customerName);
  const id = `cust_${safeKey.slice(0, 80)}`;
  const ref = doc(db, 'customers', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const curr = snap.data() as Customer;
      await updateDoc(ref, {
        fullName: apt.customerName,
        email: apt.customerEmail || curr.email,
        totalVisits: incrementVisit ? (curr.totalVisits || 0) + 1 : curr.totalVisits || 0,
        lastVisitDate: incrementVisit ? apt.date : curr.lastVisitDate || apt.date,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        fullName: apt.customerName,
        phone: apt.customerPhone,
        email: apt.customerEmail || '',
        notes: '',
        userUid: apt.customerUid || '',
        totalVisits: incrementVisit ? 1 : 0,
        lastVisitDate: apt.date,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Customer sync skipped:', err);
  }
}

export async function listCustomers(): Promise<Customer[]> {
  try {
    const snap = await getDocs(query(collection(db, 'customers'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Customer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customers');
  }
}

export async function saveCustomer(actor: UserProfile, customer: Omit<Customer, 'id'> & { id?: string }): Promise<void> {
  const id = customer.id || generateId('cust');
  try {
    const ref = doc(db, 'customers', id);
    const existing = customer.id ? await getDoc(ref) : null;
    if (existing?.exists()) {
      await updateDoc(ref, {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        notes: customer.notes,
        userUid: customer.userUid || '',
        totalVisits: customer.totalVisits,
        lastVisitDate: customer.lastVisitDate,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        notes: customer.notes,
        userUid: customer.userUid || '',
        totalVisits: customer.totalVisits || 0,
        lastVisitDate: customer.lastVisitDate || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_CUSTOMER', 'customers', id, `Guardou ficha de cliente ${customer.fullName}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${id}`);
  }
}

// --- Categories, Services, Employees, Gallery, Testimonials ---
export async function saveCategory(actor: UserProfile, cat: Omit<Category, 'id'> & { id?: string }): Promise<void> {
  const id = cat.id || generateId('cat');
  try {
    const ref = doc(db, 'categories', id);
    const snap = cat.id ? await getDoc(ref) : null;
    if (snap?.exists()) {
      await updateDoc(ref, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: Number(cat.sortOrder),
        active: cat.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: Number(cat.sortOrder),
        active: cat.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_CATEGORY', 'categories', id, `Guardou categoria ${cat.name}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function deleteCategory(actor: UserProfile, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
    await writeAuditLog(actor, 'DELETE_CATEGORY', 'categories', id, `Removeu categoria ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveService(actor: UserProfile, srv: Omit<Service, 'id'> & { id?: string }): Promise<void> {
  const id = srv.id || generateId('srv');
  try {
    const ref = doc(db, 'services', id);
    const snap = srv.id ? await getDoc(ref) : null;
    if (snap?.exists()) {
      await updateDoc(ref, {
        name: srv.name,
        description: srv.description,
        categoryId: srv.categoryId,
        categoryName: srv.categoryName,
        price: Number(srv.price),
        durationMinutes: Number(srv.durationMinutes),
        photoUrl: srv.photoUrl,
        available: srv.available,
        popular: srv.popular,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        name: srv.name,
        description: srv.description,
        categoryId: srv.categoryId,
        categoryName: srv.categoryName,
        price: Number(srv.price),
        durationMinutes: Number(srv.durationMinutes),
        photoUrl: srv.photoUrl,
        available: srv.available,
        popular: srv.popular,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_SERVICE', 'services', id, `Guardou serviço ${srv.name}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
  }
}

export async function deleteService(actor: UserProfile, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
    await writeAuditLog(actor, 'DELETE_SERVICE', 'services', id, `Removeu serviço ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function saveEmployee(actor: UserProfile, emp: Omit<Employee, 'id'> & { id?: string }): Promise<void> {
  const id = emp.id || generateId('emp');
  try {
    const ref = doc(db, 'employees', id);
    const snap = emp.id ? await getDoc(ref) : null;
    if (snap?.exists()) {
      await updateDoc(ref, {
        userUid: emp.userUid || '',
        fullName: emp.fullName,
        specialty: emp.specialty,
        bio: emp.bio,
        photoUrl: emp.photoUrl,
        serviceIds: emp.serviceIds.slice(0, 40),
        available: emp.available,
        status: emp.status,
        startHour: emp.startHour,
        endHour: emp.endHour,
        workingDays: emp.workingDays,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userUid: emp.userUid || '',
        fullName: emp.fullName,
        specialty: emp.specialty,
        bio: emp.bio,
        photoUrl: emp.photoUrl,
        serviceIds: emp.serviceIds.slice(0, 40),
        available: emp.available,
        status: emp.status,
        startHour: emp.startHour,
        endHour: emp.endHour,
        workingDays: emp.workingDays,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_EMPLOYEE', 'employees', id, `Guardou profissional ${emp.fullName}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `employees/${id}`);
  }
}

export async function deleteEmployee(actor: UserProfile, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'employees', id));
    await writeAuditLog(actor, 'DELETE_EMPLOYEE', 'employees', id, `Removeu profissional ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `employees/${id}`);
  }
}

export async function saveGalleryImage(actor: UserProfile, img: Omit<GalleryImage, 'id'> & { id?: string }): Promise<void> {
  const id = img.id || generateId('gal');
  try {
    const ref = doc(db, 'gallery', id);
    const snap = img.id ? await getDoc(ref) : null;
    if (snap?.exists()) {
      await updateDoc(ref, {
        title: img.title,
        category: img.category,
        imageUrl: img.imageUrl,
        description: img.description,
        featured: img.featured,
        published: img.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title: img.title,
        category: img.category,
        imageUrl: img.imageUrl,
        description: img.description,
        featured: img.featured,
        published: img.published,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_GALLERY', 'gallery', id, `Publicou/atualizou imagem ${img.title}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${id}`);
  }
}

export async function deleteGalleryImage(actor: UserProfile, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
    await writeAuditLog(actor, 'DELETE_GALLERY', 'gallery', id, `Removeu imagem da galeria ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function saveTestimonial(actor: UserProfile, item: Omit<Testimonial, 'id'> & { id?: string }): Promise<void> {
  const id = item.id || generateId('test');
  try {
    const ref = doc(db, 'testimonials', id);
    const snap = item.id ? await getDoc(ref) : null;
    if (snap?.exists()) {
      await updateDoc(ref, {
        clientName: item.clientName,
        serviceTaken: item.serviceTaken,
        quote: item.quote,
        rating: Number(item.rating),
        featured: item.featured,
        published: item.published,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        clientName: item.clientName,
        serviceTaken: item.serviceTaken,
        quote: item.quote,
        rating: Number(item.rating),
        featured: item.featured,
        published: item.published,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'SAVE_TESTIMONIAL', 'testimonials', id, `Guardou testemunho de ${item.clientName}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `testimonials/${id}`);
  }
}

export async function deleteTestimonial(actor: UserProfile, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
    await writeAuditLog(actor, 'DELETE_TESTIMONIAL', 'testimonials', id, `Removeu testemunho ${id}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

// --- Contact Messages ---
export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = generateId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 160),
      phone: payload.phone.trim().slice(0, 40),
      subject: payload.subject.trim().slice(0, 160),
      message: payload.message.trim().slice(0, 2000),
      status: 'nova',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function listContactMessages(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ContactMessage);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(actor: UserProfile, id: string, status: MessageStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actor, 'UPDATE_MESSAGE_STATUS', 'contactMessages', id, `Marcou mensagem como ${status}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

// --- Users & Staff Invites RBAC ---
export async function listAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function listStaffInvites(): Promise<StaffInvite[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staffInvites'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffInvite);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staffInvites');
  }
}

export async function upsertStaffInvite(
  actor: UserProfile,
  data: Omit<StaffInvite, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const inviteId = emailToInviteId(data.email);
  const ref = doc(db, 'staffInvites', inviteId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...data,
        email: data.email.trim().toLowerCase(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...data,
        email: data.email.trim().toLowerCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(actor, 'UPSERT_STAFF_INVITE', 'staffInvites', inviteId, `Provisionou colaborador ${data.email} com função ${data.role}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staffInvites/${inviteId}`);
  }
}

export async function updateUserAccountByAdmin(
  actor: UserProfile,
  targetUser: UserProfile,
  updates: {
    role: UserRole;
    status: AccountStatus;
    customPermissions: CustomPermission[];
    fullName: string;
    username: string;
    phone: string;
    specialty: string;
    admittedAt: string;
  },
): Promise<void> {
  if (targetUser.uid === actor.uid && updates.role !== targetUser.role) {
    throw new Error('Não é permitido alterar o seu próprio nível de permissões.');
  }
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    // Sync invite if exists
    const inviteId = emailToInviteId(targetUser.email);
    const inviteSnap = await getDoc(doc(db, 'staffInvites', inviteId));
    if (inviteSnap.exists() && updates.role !== 'cliente') {
      await updateDoc(doc(db, 'staffInvites', inviteId), {
        role: updates.role,
        status: updates.status,
        customPermissions: updates.customPermissions,
        fullName: updates.fullName,
        username: updates.username,
        phone: updates.phone,
        specialty: updates.specialty,
        admittedAt: updates.admittedAt,
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(
      actor,
      'UPDATE_USER_RBAC',
      'users',
      targetUser.uid,
      `Atualizou conta ${targetUser.email}: função=${updates.role}, estado=${updates.status}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}

export async function deleteUserBySuperAdmin(actor: UserProfile, targetUid: string, targetEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', targetUid));
    await writeAuditLog(actor, 'DELETE_USER', 'users', targetUid, `Eliminou utilizador ${targetEmail}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${targetUid}`);
  }
}

export async function updateOwnProfile(
  actor: UserProfile,
  updates: { fullName: string; username: string; phone: string; specialty: string; photoUrl: string },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', actor.uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${actor.uid}`);
  }
}

// --- Financials (Payments & Expenses) ---
export async function listPayments(): Promise<Payment[]> {
  try {
    const snap = await getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Payment);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function recordPayment(
  actor: UserProfile,
  payload: {
    appointmentId: string;
    referenceCode: string;
    customerName: string;
    serviceName: string;
    amount: number;
    method: PaymentMethod;
    notes: string;
    paidAt: string;
  },
): Promise<void> {
  const id = generateId('pay');
  try {
    await setDoc(doc(db, 'payments', id), {
      ...payload,
      amount: Number(payload.amount),
      status: 'confirmado',
      recordedByUid: actor.uid,
      recordedByName: actor.fullName,
      createdAt: serverTimestamp(),
    });
    if (payload.appointmentId) {
      await updateDoc(doc(db, 'appointments', payload.appointmentId), {
        paymentStatus: 'pago',
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(
      actor,
      'RECORD_PAYMENT',
      'payments',
      id,
      `Registou pagamento de ${payload.amount} (${payload.method}) ref ${payload.referenceCode || 'Avulso'}.`,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${id}`);
  }
}

export async function listExpenses(): Promise<Expense[]> {
  try {
    const snap = await getDocs(query(collection(db, 'expenses'), orderBy('createdAt', 'desc'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Expense);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'expenses');
  }
}

export async function recordExpense(
  actor: UserProfile,
  payload: Omit<Expense, 'id' | 'recordedByUid' | 'recordedByName' | 'createdAt'>,
): Promise<void> {
  const id = generateId('exp');
  try {
    await setDoc(doc(db, 'expenses', id), {
      ...payload,
      amount: Number(payload.amount),
      recordedByUid: actor.uid,
      recordedByName: actor.fullName,
      createdAt: serverTimestamp(),
    });
    await writeAuditLog(actor, 'RECORD_EXPENSE', 'expenses', id, `Registou despesa "${payload.description}" de ${payload.amount}.`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `expenses/${id}`);
  }
}
