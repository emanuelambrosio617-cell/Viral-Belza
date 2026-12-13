import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { sanitizeExternalUrl } from '../lib/imageOptimizer';
import { hasStaffAccess } from '../types';

const NAV_ITEMS = [
  { label: 'Início', path: '/' },
  { label: 'Sobre Nós', path: '/sobre' },
  { label: 'Serviços', path: '/servicos' },
  { label: 'Equipa', path: '/equipa' },
  { label: 'Galeria', path: '/galeria' },
  { label: 'Contactos', path: '/contactos' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { currentPath, navigate, settings, userProfile } = useSalon();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const whatsappDigits = (settings.whatsapp || '').replace(/\D/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Olá ${settings.brandName}, gostaria de obter mais informações sobre os serviços.`,
      )}`
    : null;

  const igHref = sanitizeExternalUrl(settings.instagramUrl);
  const fbHref = sanitizeExternalUrl(settings.facebookUrl);
  const tiktokHref = sanitizeExternalUrl(settings.tiktokUrl);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F6] text-[#1E1916]">
      {/* Header enforcing 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF8F6]/95 backdrop-blur-md border-b border-[#E6DDD6]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1E1916] whitespace-nowrap shrink-0"
          >
            {settings.brandName}
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#6B5E57]" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    active
                      ? 'text-[#1E1916] border-[#C27D84]'
                      : 'border-transparent hover:text-[#1E1916] hover:border-[#E6DDD6]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('/agendar')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Agendar Atendimento
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              className="lg:hidden p-2.5 rounded-lg border border-[#E6DDD6] text-[#1E1916] hover:bg-[#F3EDE8] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E6DDD6] px-5 py-5 space-y-2">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active ? 'bg-[#F3EDE8] text-[#1E1916]' : 'text-[#6B5E57] hover:bg-[#FAF8F6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-3 border-t border-[#E6DDD6] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleNav('/agendar')}
                className="w-full px-4 py-3 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] transition-colors cursor-pointer"
              >
                Agendar Atendimento
              </button>
              <button
                type="button"
                onClick={() => handleNav('/minhas-marcacoes')}
                className="w-full px-4 py-2.5 rounded-lg border border-[#E6DDD6] text-sm font-medium text-[#1E1916] hover:bg-[#FAF8F6] transition-colors cursor-pointer"
              >
                As Minhas Marcações
              </button>
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className="w-full px-4 py-2 text-center text-xs text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
              >
                {hasStaffAccess(userProfile) ? 'Ir para Painel de Gestão' : 'Acesso da Equipa'}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Complete Footer */}
      <footer className="bg-[#1E1916] text-[#F3EDE8] border-t border-[#332B27]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-2xl font-semibold text-white mb-3">
              {settings.brandName}
            </p>
            <p className="text-sm text-[#CFC4BC] leading-relaxed mb-4">
              {settings.tagline}
            </p>
            <p className="text-xs text-[#A3968D]">{settings.openingHours}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Navegação</h3>
            <ul className="space-y-2.5 text-sm text-[#CFC4BC]">
              {NAV_ITEMS.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Atendimento</h3>
            <ul className="space-y-2.5 text-sm text-[#CFC4BC]">
              <li>
                <a
                  href="/agendar"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/agendar');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Agendar Atendimento
                </a>
              </li>
              <li>
                <a
                  href="/minhas-marcacoes"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/minhas-marcacoes');
                  }}
                  className="hover:text-white transition-colors"
                >
                  As Minhas Marcações
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/admin');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Painel Administrativo
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contactos & Redes</h3>
            <div className="space-y-2 text-sm text-[#CFC4BC]">
              <p>{settings.address}</p>
              <p>{settings.city}</p>
              <p className="font-mono-tabular text-xs pt-1">{settings.phone}</p>
              <p className="text-xs">{settings.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-[#E6DDD6]">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-white"
                >
                  WhatsApp
                </a>
              )}
              {igHref && (
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-white"
                >
                  Instagram
                </a>
              )}
              {fbHref && (
                <a
                  href={fbHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-white"
                >
                  Facebook
                </a>
              )}
              {tiktokHref && (
                <a
                  href={tiktokHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-white"
                >
                  TikTok
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-[#332B27] py-5 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A3968D]">
            <span>
              © {new Date().getFullYear()} {settings.brandName}. Todos os direitos reservados.
            </span>
            <span>Beleza · Estética · Bem-Estar</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
