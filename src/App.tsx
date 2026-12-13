import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { SalonProvider, useSalon } from './context/SalonContext';
import { AboutPage } from './pages/AboutPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { BookingPage } from './pages/BookingPage';
import { ContactPage } from './pages/ContactPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';
import { ServicesPage } from './pages/ServicesPage';
import { TeamPage } from './pages/TeamPage';

function ToastStack() {
  const { toasts, dismissToast } = useSalon();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#A8646B] shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto bg-white border border-[#E6DDD6] rounded-xl px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-xs text-[#1E1916]"
          >
            <div className="flex items-start gap-2.5">
              {icon}
              <p className="leading-relaxed">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-[#6B5E57] hover:text-[#1E1916] cursor-pointer shrink-0"
              aria-label="Fechar notificação"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function AppRouter() {
  const { currentPath, navigate } = useSalon();
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | undefined>();
  const [preselectedEmployeeId, setPreselectedEmployeeId] = useState<string | undefined>();

  const normalizedPath = currentPath.replace(/\/+$/, '') || '/';

  const handleBookService = (serviceId?: string) => {
    setPreselectedServiceId(serviceId);
    setPreselectedEmployeeId(undefined);
    navigate('/agendar');
  };

  const handleBookEmployee = (employeeId: string) => {
    setPreselectedEmployeeId(employeeId);
    setPreselectedServiceId(undefined);
    navigate('/agendar');
  };

  if (normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')) {
    return (
      <>
        <AdminLayout />
        <ToastStack />
      </>
    );
  }

  let pageContent: React.ReactNode;
  switch (normalizedPath) {
    case '/sobre':
      pageContent = <AboutPage />;
      break;
    case '/servicos':
      pageContent = <ServicesPage onBookService={handleBookService} />;
      break;
    case '/equipa':
      pageContent = <TeamPage onBookEmployee={handleBookEmployee} />;
      break;
    case '/galeria':
      pageContent = <GalleryPage />;
      break;
    case '/contactos':
      pageContent = <ContactPage />;
      break;
    case '/agendar':
      pageContent = (
        <BookingPage
          preselectedServiceId={preselectedServiceId}
          preselectedEmployeeId={preselectedEmployeeId}
        />
      );
      break;
    case '/minhas-marcacoes':
      pageContent = <MyAppointmentsPage />;
      break;
    default:
      pageContent = <HomePage onBookService={handleBookService} />;
      break;
  }

  return (
    <PublicLayout>
      {pageContent}
      <ToastStack />
    </PublicLayout>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <SalonProvider>
        <AppRouter />
      </SalonProvider>
    </ErrorBoundary>
  );
}
