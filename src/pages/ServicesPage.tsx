import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useSalon } from '../context/SalonContext';
import { formatCurrency } from '../types';

export function ServicesPage({ onBookService }: { onBookService: (serviceId: string) => void }) {
  const { categories, services, settings } = useSalon();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories],
  );

  const filteredServices = useMemo(() => {
    return services.filter((srv) => {
      const matchesCat = selectedCategoryId === 'all' || srv.categoryId === selectedCategoryId;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        srv.name.toLowerCase().includes(q) ||
        srv.description.toLowerCase().includes(q) ||
        srv.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [services, selectedCategoryId, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-10">
        <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
          Catálogo de Serviços
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] mb-4">
          Cuidados pensados ao detalhe
        </h1>
        <p className="text-base text-[#6B5E57] leading-relaxed">
          Explore todas as categorias de serviços disponíveis no {settings.brandName}, com transparência nos valores e duração estimada.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10 pb-6 border-b border-[#E6DDD6]">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#F3EDE8] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'bg-white text-[#1E1916] shadow-xs'
                : 'text-[#6B5E57] hover:text-[#1E1916]'
            }`}
          >
            Todos
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategoryId === cat.id
                  ? 'bg-white text-[#1E1916] shadow-xs'
                  : 'text-[#6B5E57] hover:text-[#1E1916]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#6B5E57] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Procurar serviço..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E6DDD6] text-sm text-[#1E1916] placeholder:text-[#9A8E86] focus:outline-none focus:border-[#C27D84]"
          />
        </div>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="font-display text-2xl text-[#1E1916] mb-2">
            Nenhum serviço encontrado
          </p>
          <p className="text-sm text-[#6B5E57]">
            Experimente selecionar outra categoria ou limpar o termo de pesquisa.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredServices.map((srv) => (
            <article
              key={srv.id}
              className="flex flex-col bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden"
            >
              <div className="aspect-[4/3] bg-[#F3EDE8] overflow-hidden">
                <SafeImage
                  src={srv.photoUrl}
                  alt={srv.name}
                  fallbackTitle={srv.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-[#6B5E57] mb-2">
                  <span>{srv.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{srv.durationMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span className={srv.available ? 'text-[#2D6A4F]' : 'text-[#9B2226]'}>
                    {srv.available ? 'Disponível' : 'Indisponível'}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-medium text-[#1E1916] mb-2">
                  {srv.name}
                </h2>
                <p className="text-sm text-[#6B5E57] leading-relaxed mb-6 flex-1">
                  {srv.description}
                </p>
                <div className="pt-4 border-t border-[#E6DDD6] flex items-center justify-between gap-4">
                  <span className="font-mono-tabular text-lg font-medium text-[#1E1916]">
                    {formatCurrency(srv.price, settings.currency)}
                  </span>
                  <button
                    type="button"
                    disabled={!srv.available}
                    onClick={() => onBookService(srv.id)}
                    className="px-4 py-2 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {srv.available ? 'Agendar Serviço' : 'Temporariamente indisponível'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
