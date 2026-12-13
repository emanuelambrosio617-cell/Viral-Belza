import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Calendar,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Scissors,
  Settings,
  ShieldAlert,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  listAllUsers,
  listAuditLogs,
  listContactMessages,
  listCustomers,
  listExpenses,
  listPayments,
  listStaffInvites,
  listStaffAppointments,
} from '../../lib/salonApi';
import {
  type Appointment,
  type AuditLog,
  type ContactMessage,
  type Customer,
  type Expense,
  getPermissions,
  hasStaffAccess,
  type Payment,
  ROLE_LABELS,
  type StaffInvite,
  type UserProfile,
} from '../../types';
import { AdminAppointmentsView } from './AdminAppointmentsView';
import {
  AdminCategoriesView,
  AdminGalleryView,
  AdminServicesView,
  AdminTestimonialsView,
} from './AdminCatalogView';
import { AdminDashboardView } from './AdminDashboardView';
import {
  AdminCustomersView,
  AdminEmployeesView,
  AdminMessagesView,
} from './AdminOperationsView';
import { AdminReportsView } from './AdminReportsView';
import { AdminProfileView, AdminSettingsView } from './AdminSettingsView';
import { AdminUsersView } from './AdminUsersView';

type AdminSection =
  | 'dashboard'
  | 'appointments'
  | 'services'
  | 'categories'
  | 'employees'
  | 'gallery'
  | 'testimonials'
  | 'customers'
  | 'messages'
  | 'users'
  | 'reports'
  | 'financial'
  | 'settings'
  | 'profile';

export function AdminLayout() {
  const {
    authReady,
    firebaseUser,
    userProfile,
    loginWithGoogle,
    logout,
    navigate,
    settings,
  } = useSalon();

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const perms = getPermissions(userProfile);

  const loadAuthorizedData = useCallback(async () => {
    if (!userProfile || !hasStaffAccess(userProfile)) return;
    setLoadingData(true);
    try {
      const p = getPermissions(userProfile);

      const tasks: Promise<void>[] = [
        listStaffAppointments(p.isOperador ? userProfile.uid : undefined)
          .then(setAppointments)
          .catch(() => setAppointments([])),
      ];

      if (p.canViewCustomers) {
        tasks.push(
          listCustomers()
            .then(setCustomers)
            .catch(() => setCustomers([])),
        );
      }

      if (p.isGestorOrAbove) {
        tasks.push(
          listAllUsers()
            .then(setUsers)
            .catch(() => setUsers([])),
        );
      }

      if (p.canManageUsers) {
        tasks.push(
          listStaffInvites()
            .then(setInvites)
            .catch(() => setInvites([])),
        );
      }

      if (p.canViewMessages) {
        tasks.push(
          listContactMessages()
            .then(setMessages)
            .catch(() => setMessages([])),
        );
      }

      if (p.canViewFinancials) {
        tasks.push(
          listPayments()
            .then(setPayments)
            .catch(() => setPayments([])),
        );
        tasks.push(
          listExpenses()
            .then(setExpenses)
            .catch(() => setExpenses([])),
        );
      }

      if (p.canViewAuditLogs) {
        tasks.push(
          listAuditLogs()
            .then(setAuditLogs)
            .catch(() => setAuditLogs([])),
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoadingData(false);
    }
  }, [userProfile]);

  useEffect(() => {
    void loadAuthorizedData();
  }, [loadAuthorizedData]);

  // Auth loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F6] flex items-center justify-center p-6">
        <p className="text-sm text-[#6B5E57]">A verificar sessão administrativa...</p>
      </div>
    );
  }

  // Not authenticated
  if (!firebaseUser || !userProfile) {
    return (
      <div className="min-h-screen bg-[#FAF8F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E6DDD6] rounded-2xl p-8 text-center space-y-5">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[#A8646B] font-medium">
              Área Reservada
            </p>
            <h1 className="font-display text-3xl text-[#1E1916]">{settings.brandName}</h1>
            <p className="text-sm text-[#6B5E57] leading-relaxed">
              Inicie sessão com a sua conta autorizada para aceder ao sistema de gestão do salão.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="w-full py-3 px-5 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27] transition-colors cursor-pointer"
          >
            Entrar com Google
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar ao website público
          </button>
        </div>
      </div>
    );
  }

  // Authenticated but suspended or regular customer
  if (!hasStaffAccess(userProfile)) {
    return (
      <div className="min-h-screen bg-[#FAF8F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E6DDD6] rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#F3EDE8] flex items-center justify-center mx-auto text-[#A8646B]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl text-[#1E1916]">Acesso Administrativo Restrito</h1>
            <p className="text-sm text-[#6B5E57] leading-relaxed">
              {userProfile.status === 'suspended'
                ? 'Esta conta encontra-se suspensa. Contacte a administração do salão.'
                : `A conta ${userProfile.email} tem perfil de Cliente e não possui permissões de equipa.`}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => navigate('/minhas-marcacoes')}
              className="w-full py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
            >
              Ver As Minhas Marcações
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full py-2.5 rounded-lg border border-[#E6DDD6] text-xs font-medium text-[#1E1916] hover:bg-[#FAF8F6] cursor-pointer"
            >
              Ir para o Website
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-2 text-xs text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
            >
              Terminar sessão ({userProfile.email})
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }[] = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard, visible: true },
    { id: 'appointments', label: 'Agendamentos', icon: Calendar, visible: true },
    { id: 'services', label: 'Serviços', icon: Scissors, visible: perms.canManageCatalog },
    { id: 'categories', label: 'Categorias', icon: FolderKanban, visible: perms.canManageCatalog },
    { id: 'employees', label: 'Equipa', icon: Briefcase, visible: perms.canManageEmployees },
    { id: 'gallery', label: 'Galeria', icon: ImageIcon, visible: perms.canManageContent },
    { id: 'testimonials', label: 'Testemunhos', icon: MessageSquareQuote, visible: perms.canManageContent },
    { id: 'customers', label: 'Clientes', icon: Users, visible: perms.canViewCustomers },
    { id: 'messages', label: 'Mensagens', icon: Mail, visible: perms.canViewMessages },
    { id: 'users', label: 'Utilizadores & RBAC', icon: UserCog, visible: perms.canManageUsers },
    { id: 'reports', label: 'Relatórios', icon: BarChart3, visible: perms.canViewOperationalReports },
    { id: 'financial', label: 'Financeiro', icon: Wallet, visible: perms.canViewFinancials },
    { id: 'settings', label: 'Configurações & Banco', icon: Settings, visible: perms.canEditGlobalSettings },
    { id: 'profile', label: 'O Meu Perfil', icon: UserCog, visible: true },
  ];

  const visibleNav = navItems.filter((item) => item.visible);

  const selectSection = (id: AdminSection) => {
    setSection(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#1E1916] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-[#E6DDD6] sticky top-0 h-screen">
        <div className="p-6 border-b border-[#E6DDD6]">
          <p className="font-display text-xl font-semibold text-[#1E1916] truncate">
            {settings.brandName}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-[#A8646B] mt-1 font-medium">
            Sistema de Gestão
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E1916] text-white'
                    : 'text-[#6B5E57] hover:bg-[#FAF8F6] hover:text-[#1E1916]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E6DDD6] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-[#1E1916] truncate">{userProfile.fullName}</p>
            <p className="text-[11px] text-[#A8646B]">{ROLE_LABELS[userProfile.role]}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E6DDD6] text-xs text-[#1E1916] hover:bg-[#FAF8F6] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ver Website
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-[#6B5E57] hover:text-red-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col z-10 border-r border-[#E6DDD6]">
            <div className="p-5 border-b border-[#E6DDD6] flex items-center justify-between">
              <span className="font-display text-xl text-[#1E1916]">{settings.brandName}</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-[#1E1916] text-white'
                        : 'text-[#6B5E57] hover:bg-[#FAF8F6]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E6DDD6] flex gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
              >
                Website
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="flex-1 py-2 rounded-lg border border-[#E6DDD6] text-xs text-red-700 cursor-pointer"
              >
                Sair
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar for mobile & subtle loading indicator */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E6DDD6] px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg border border-[#E6DDD6] cursor-pointer"
            aria-label="Abrir menu administrativo"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-display text-lg text-[#1E1916]">{settings.brandName}</span>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
          >
            Website
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {loadingData && appointments.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B5E57]">
              A carregar dados do painel administrativo...
            </div>
          ) : (
            <>
              {section === 'dashboard' && (
                <AdminDashboardView
                  appointments={appointments}
                  payments={payments}
                  customersCount={customers.length}
                  onRefreshAll={loadAuthorizedData}
                />
              )}
              {section === 'appointments' && (
                <AdminAppointmentsView
                  appointments={appointments}
                  onRefresh={loadAuthorizedData}
                />
              )}
              {section === 'services' && perms.canManageCatalog && <AdminServicesView />}
              {section === 'categories' && perms.canManageCatalog && <AdminCategoriesView />}
              {section === 'employees' && perms.canManageEmployees && (
                <AdminEmployeesView staffUsers={users.filter((u) => u.role !== 'cliente')} />
              )}
              {section === 'gallery' && perms.canManageContent && <AdminGalleryView />}
              {section === 'testimonials' && perms.canManageContent && <AdminTestimonialsView />}
              {section === 'customers' && perms.canViewCustomers && (
                <AdminCustomersView customers={customers} onRefresh={loadAuthorizedData} />
              )}
              {section === 'messages' && perms.canViewMessages && (
                <AdminMessagesView messages={messages} onRefresh={loadAuthorizedData} />
              )}
              {section === 'users' && perms.canManageUsers && (
                <AdminUsersView
                  users={users}
                  invites={invites}
                  auditLogs={auditLogs}
                  onRefresh={loadAuthorizedData}
                />
              )}
              {section === 'reports' && perms.canViewOperationalReports && (
                <AdminReportsView
                  mode="operational"
                  appointments={appointments}
                  payments={payments}
                  expenses={expenses}
                  onRefresh={loadAuthorizedData}
                />
              )}
              {section === 'financial' && perms.canViewFinancials && (
                <AdminReportsView
                  mode="financial"
                  appointments={appointments}
                  payments={payments}
                  expenses={expenses}
                  onRefresh={loadAuthorizedData}
                />
              )}
              {section === 'settings' && perms.canEditGlobalSettings && <AdminSettingsView />}
              {section === 'profile' && <AdminProfileView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
