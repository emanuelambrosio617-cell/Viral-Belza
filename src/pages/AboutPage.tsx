import React from 'react';
import { Calendar } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useSalon } from '../context/SalonContext';
import { ASSET_IMAGES } from '../data/defaults';

export function AboutPage() {
  const { settings, navigate } = useSalon();

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-3">
            Sobre Nós
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] text-balance mb-6">
            A identidade e os valores do {settings.brandName}
          </h1>
          <p className="text-base text-[#6B5E57] leading-relaxed whitespace-pre-line">
            {settings.aboutStory}
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="h-[340px] lg:h-full min-h-[360px] rounded-2xl overflow-hidden border border-[#E6DDD6] bg-[#F3EDE8]">
            <SafeImage
              src={ASSET_IMAGES.aboutLounge}
              alt={`Espaço de atendimento do ${settings.brandName}`}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Mission, Vision, Values */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-7 bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="text-xs font-mono-tabular text-[#A8646B] mb-2">01. Missão</p>
          <h2 className="font-display text-2xl font-medium text-[#1E1916] mb-3">
            O nosso propósito diário
          </h2>
          <p className="text-sm text-[#6B5E57] leading-relaxed">{settings.aboutMission}</p>
        </div>
        <div className="p-7 bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="text-xs font-mono-tabular text-[#A8646B] mb-2">02. Visão</p>
          <h2 className="font-display text-2xl font-medium text-[#1E1916] mb-3">
            Onde queremos chegar
          </h2>
          <p className="text-sm text-[#6B5E57] leading-relaxed">{settings.aboutVision}</p>
        </div>
        <div className="p-7 bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="text-xs font-mono-tabular text-[#A8646B] mb-2">03. Valores</p>
          <h2 className="font-display text-2xl font-medium text-[#1E1916] mb-3">
            Princípios que nos guiam
          </h2>
          <p className="text-sm text-[#6B5E57] leading-relaxed">{settings.aboutValues}</p>
        </div>
      </div>

      {/* Philosophy & Space */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
        <div className="lg:col-span-6 min-h-[300px] bg-[#F3EDE8]">
          <SafeImage
            src={ASSET_IMAGES.heroInterior}
            alt="Zona de cabeleireiro e espelhos"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div>
            <h2 className="font-display text-3xl font-medium text-[#1E1916] mb-3">
              Filosofia de Atendimento
            </h2>
            <p className="text-sm sm:text-base text-[#6B5E57] leading-relaxed">
              {settings.aboutPhilosophy}
            </p>
          </div>
          <div className="pt-5 border-t border-[#E6DDD6]">
            <h3 className="text-sm font-semibold text-[#1E1916] mb-2">
              Diferenciais da Marca
            </h3>
            <p className="text-sm text-[#6B5E57] leading-relaxed">
              {settings.aboutDifferentials}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => navigate('/agendar')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] transition-colors cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              Agendar a sua visita
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
