import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { DEFAULT_BUSINESS_SETTINGS, INITIAL_CATEGORIES, INITIAL_EMPLOYEES, INITIAL_GALLERY, INITIAL_SERVICES, INITIAL_TESTIMONIALS } from '../data/defaults';
import { auth, logOut, signInWithGoogle, testConnection } from '../lib/firebase';
import { fetchPublicSalonData, syncUserProfileOnLogin } from '../lib/salonApi';
import type {
  BusinessSettings,
  Category,
  Employee,
  GalleryImage,
  Service,
  Testimonial,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface SalonContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  loginWithGoogle: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  settings: BusinessSettings;
  hasPersistedSettings: boolean;
  categories: Category[];
  services: Service[];
  employees: Employee[];
  gallery: GalleryImage[];
  testimonials: Testimonial[];
  catalogLoading: boolean;
  refreshPublicCatalog: () => Promise<void>;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

const SEO_BY_ROUTE: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Salão Virar de Beleza – Cabeleireiro, Estética & Bem-Estar',
    description:
      'Descubra o Salão Virar de Beleza: cabeleireiro, manicure, maquilhagem e estética num ambiente contemporâneo. Agende o seu atendimento online.',
  },
  '/sobre': {
    title: 'Sobre Nós | Salão Virar de Beleza',
    description:
      'Conheça a história, missão, valores e filosofia de atendimento personalizado do Salão Virar de Beleza.',
  },
  '/servicos': {
    title: 'Serviços e Preços | Salão Virar de Beleza',
    description:
      'Explore o nosso catálogo completo de cabeleireiro, tratamentos capilares, manicure, pedicure, maquilhagem e estética.',
  },
  '/equipa': {
    title: 'A Nossa Equipa | Salão Virar de Beleza',
    description:
      'Conheça os profissionais especializados em cabelo, unhas, maquilhagem e cuidados faciais do Salão Virar de Beleza.',
  },
  '/galeria': {
    title: 'Galeria de Trabalhos | Salão Virar de Beleza',
    description:
      'Veja fotografias de trabalhos realizados pelo Salão Virar de Beleza em cabeleireiro, unhas, maquilhagem e estética.',
  },
  '/contactos': {
    title: 'Contactos e Localização | Salão Virar de Beleza',
    description:
      'Morada, horário de funcionamento, mapa interativo, WhatsApp e formulário de contacto do Salão Virar de Beleza.',
  },
  '/agendar': {
    title: 'Agendar Atendimento | Salão Virar de Beleza',
    description:
      'Marque online o seu serviço de beleza escolhendo o profissional, data e horário disponíveis.',
  },
  '/minhas-marcacoes': {
    title: 'As Minhas Marcações | Salão Virar de Beleza',
    description: 'Consulte o estado e histórico dos seus agendamentos no Salão Virar de Beleza.',
  },
};

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [hasPersistedSettings, setHasPersistedSettings] = useState(false);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [gallery, setGallery] = useState<GalleryImage[]>(INITIAL_GALLERY);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(INITIAL_TESTIMONIALS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateMetaForPath = useCallback(
    (path: string, brandName: string) => {
      const normalized = path.startsWith('/admin') ? '/admin' : path;
      if (normalized === '/admin') {
        document.title = `Painel Administrativo | ${brandName}`;
        return;
      }
      const seo = SEO_BY_ROUTE[normalized] || SEO_BY_ROUTE['/'];
      document.title = seo.title.replace('Salão Virar de Beleza', brandName);
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl) {
        descEl.setAttribute('content', seo.description);
      }
    },
    [],
  );

  const navigate = useCallback(
    (path: string) => {
      if (path !== window.location.pathname) {
        window.history.pushState({}, '', path);
      }
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      updateMetaForPath(path, settings.brandName);
    },
    [settings.brandName, updateMetaForPath],
  );

  useEffect(() => {
    const handlePop = () => {
      const p = window.location.pathname || '/';
      setCurrentPath(p);
      updateMetaForPath(p, settings.brandName);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [settings.brandName, updateMetaForPath]);

  const refreshPublicCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await fetchPublicSalonData();
      setSettings(data.settings);
      setHasPersistedSettings(data.hasPersistedSettings);
      setCategories(data.categories);
      setServices(data.services);
      setEmployees(data.employees);
      setGallery(data.gallery);
      setTestimonials(data.testimonials);
      updateMetaForPath(window.location.pathname || '/', data.settings.brandName);
    } catch (error) {
      console.error('Erro ao carregar dados públicos:', error);
    } finally {
      setCatalogLoading(false);
    }
  }, [updateMetaForPath]);

  useEffect(() => {
    void testConnection();
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const profile = await syncUserProfileOnLogin(user);
          setUserProfile(profile);
        } catch (err) {
          console.error('Erro ao sincronizar perfil:', err);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const profile = await syncUserProfileOnLogin(auth.currentUser);
      setUserProfile(profile);
    } catch (err) {
      console.error('Erro ao atualizar perfil:', err);
    }
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const cred = await signInWithGoogle();
      const profile = await syncUserProfileOnLogin(cred.user);
      setUserProfile(profile);
      notify('success', `Sessão iniciada como ${profile.fullName}.`);
      return profile;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Não foi possível iniciar sessão.';
      if (!msg.includes('popup-closed-by-user')) {
        notify('error', 'Erro na autenticação. Verifique se os popups estão permitidos.');
      }
      return null;
    }
  }, [notify]);

  const logout = useCallback(async () => {
    await logOut();
    setUserProfile(null);
    notify('info', 'Sessão terminada com segurança.');
  }, [notify]);

  return (
    <SalonContext.Provider
      value={{
        currentPath,
        navigate,
        authReady,
        firebaseUser,
        userProfile,
        loginWithGoogle,
        logout,
        refreshUserProfile,
        settings,
        hasPersistedSettings,
        categories,
        services,
        employees,
        gallery,
        testimonials,
        catalogLoading,
        refreshPublicCatalog,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
}

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) throw new Error('useSalon must be used inside SalonProvider');
  return ctx;
}
