import React, { useState } from 'react';
import { ArrowRight, Calendar, MessageCircle, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useSalon } from '../context/SalonContext';
import { ASSET_IMAGES } from '../data/defaults';
import { formatCurrency } from '../types';

export function HomePage({ onBookService }: { onBookService: (serviceId?: string) => void }) {
  const { navigate, settings, services, employees, gallery, testimonials } = useSalon();
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string; category: string } | null>(null);

  const popularServices = services.filter((s) => s.available && s.popular).slice(0, 4);
  const displayServices = popularServices.length > 0 ? popularServices : services.filter((s) => s.available).slice(0, 4);
  const displayTeam = employees.filter((e) => e.status === 'active').slice(0, 3);
  const displayGallery = gallery.filter((g) => g.published).slice(0, 4);
  const displayTestimonials = testimonials.filter((t) => t.published).slice(0, 3);

  const whatsappDigits = (settings.whatsapp || '').replace(/\D/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Olá ${settings.brandName}, gostaria de agendar ou saber mais sobre os serviços.`,
      )}`
    : null;

  const pillars = [
    {
      num: '01.',
      title: 'Diagnóstico Personalizado',
      text: 'Cada atendimento começa com uma escuta atenta e análise técnica do seu cabelo, pele ou unhas.',
    },
    {
      num: '02.',
      title: 'Fórmulas e Produtos Selecionados',
      text: 'Trabalhamos com linhas profissionais de elevada pureza para resultados duradouros e saudáveis.',
    },
    {
      num: '03.',
      title: 'Higiene e Rigor Clínico',
      text: 'Esterilização certificada de instrumentos e estações preparadas individualmente para cada cliente.',
    },
    {
      num: '04.',
      title: 'Pontualidade e Serenidade',
      text: 'Agenda organizada ao minuto para que desfrute do seu momento sem pressas nem esperas.',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-4">
              {settings.city} · Estética &amp; Cabeleireiro
            </p>
            <h1 className="font-display text-[clamp(2.5rem,4.5vw,4rem)] leading-[1.08] font-medium text-[#1E1916] text-balance mb-6">
              Beleza autêntica com rigor, calma e atenção ao detalhe.
            </h1>
            <p className="text-base sm:text-lg text-[#6B5E57] leading-relaxed max-w-xl mb-8">
              {settings.description}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/servicos')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explorar Serviços
                <ArrowRight className="w-4 h-4" />
              </button>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#D8CDC4] bg-white text-[#1E1916] text-sm font-medium hover:border-[#C27D84] hover:text-[#A8646B] transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#C27D84]" />
                  Contactar pelo WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-[340px] sm:h-[420px] lg:h-full min-h-[420px] rounded-2xl overflow-hidden border border-[#E6DDD6] bg-[#F3EDE8]">
              <SafeImage
                src={ASSET_IMAGES.heroInterior}
                alt={`Interior luminoso do ${settings.brandName}`}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Popular Services */}
      <section className="bg-white border-y border-[#E6DDD6] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
                Menu de Assinatura
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1E1916]">
                Serviços mais procurados
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/servicos')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E1916] hover:text-[#A8646B] transition-colors self-start sm:self-auto cursor-pointer"
            >
              Ver catálogo completo
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayServices.map((srv) => (
              <article
                key={srv.id}
                className="group flex flex-col bg-[#FAF8F6] border border-[#E6DDD6] rounded-2xl overflow-hidden hover:border-[#C27D84]/60 transition-colors"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F3EDE8]">
                  <SafeImage
                    src={srv.photoUrl}
                    alt={srv.name}
                    fallbackTitle={srv.name}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#6B5E57] mb-2">
                    <span>{srv.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{srv.durationMinutes} min</span>
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[#1E1916] mb-2 leading-snug">
                    {srv.name}
                  </h3>
                  <p className="text-sm text-[#6B5E57] leading-relaxed line-clamp-2 mb-5 flex-1">
                    {srv.description}
                  </p>
                  <div className="pt-4 border-t border-[#E6DDD6] flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-base font-medium text-[#1E1916]">
                      {formatCurrency(srv.price, settings.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookService(srv.id)}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#E6DDD6] text-xs font-medium text-[#1E1916] hover:border-[#C27D84] hover:text-[#A8646B] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Agendar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
              Filosofia de Atendimento
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1E1916] text-balance mb-4">
              Porquê escolher o {settings.brandName}?
            </h2>
            <p className="text-sm sm:text-base text-[#6B5E57] leading-relaxed mb-6">
              {settings.aboutPhilosophy}
            </p>
            <button
              type="button"
              onClick={() => navigate('/sobre')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A8646B] hover:text-[#1E1916] transition-colors cursor-pointer"
            >
              Conhecer a nossa história
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {pillars.map((item) => (
              <div
                key={item.num}
                className="p-6 bg-white border border-[#E6DDD6] rounded-2xl"
              >
                <span className="font-mono-tabular text-xs text-[#A8646B] font-medium block mb-2">
                  {item.num}
                </span>
                <h3 className="text-base font-semibold text-[#1E1916] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#6B5E57] leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Summary */}
      <section className="bg-[#F3EDE8] border-y border-[#E6DDD6] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
                Especialistas
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1E1916]">
                A nossa equipa
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/equipa')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E1916] hover:text-[#A8646B] transition-colors self-start sm:self-auto cursor-pointer"
            >
              Conhecer todos os profissionais
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {displayTeam.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[3/4] overflow-hidden bg-[#FAF8F6]">
                  <SafeImage
                    src={member.photoUrl}
                    alt={member.fullName}
                    fallbackTitle={member.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-[#A8646B] font-medium mb-1">
                    {member.specialty}
                  </p>
                  <h3 className="font-display text-2xl font-medium text-[#1E1916] mb-2">
                    {member.fullName}
                  </h3>
                  <p className="text-sm text-[#6B5E57] leading-relaxed line-clamp-3">
                    {member.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
              Portefólio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1E1916]">
              Galeria de trabalhos
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/galeria')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E1916] hover:text-[#A8646B] transition-colors self-start sm:self-auto cursor-pointer"
          >
            Abrir galeria completa
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayGallery.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setLightboxImage({
                  url: item.imageUrl,
                  title: item.title,
                  category: item.category,
                })
              }
              className="group text-left rounded-2xl overflow-hidden border border-[#E6DDD6] bg-white focus-visible:outline-2 focus-visible:outline-[#C27D84] cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F3EDE8]">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#6B5E57] mb-0.5">{item.category}</p>
                <p className="text-sm font-medium text-[#1E1916] truncate">{item.title}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      {displayTestimonials.length > 0 && (
        <section className="bg-white border-y border-[#E6DDD6] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
                Experiências Reais
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1E1916]">
                Testemunhos de clientes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayTestimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="p-7 rounded-2xl bg-[#FAF8F6] border border-[#E6DDD6] flex flex-col justify-between"
                >
                  <p className="text-sm sm:text-base text-[#1E1916] leading-relaxed mb-6">
                    “{t.quote}”
                  </p>
                  <footer className="pt-4 border-t border-[#E6DDD6]">
                    <p className="text-sm font-semibold text-[#1E1916]">{t.clientName}</p>
                    <p className="text-xs text-[#6B5E57] mt-0.5">{t.serviceTaken}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Final Booking Call to Action */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="rounded-2xl bg-[#1E1916] text-white p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs tracking-widest uppercase text-[#E5B8BE] font-medium mb-3">
              Reserva Online
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-white text-balance mb-4">
              Pronta para reservar o seu próximo atendimento?
            </h2>
            <p className="text-sm sm:text-base text-[#CFC4BC] leading-relaxed">
              Consulte horários disponíveis em tempo real, escolha o profissional da sua preferência e receba confirmação com código de referência.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/agendar')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              Agendar Atendimento
            </button>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E6DDD6]">
              <div>
                <p className="text-xs text-[#6B5E57]">{lightboxImage.category}</p>
                <p className="text-sm font-semibold text-[#1E1916]">{lightboxImage.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Fechar imagem"
                className="p-2 rounded-lg hover:bg-[#FAF8F6] text-[#1E1916] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] bg-[#FAF8F6] flex items-center justify-center overflow-hidden">
              <SafeImage
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
