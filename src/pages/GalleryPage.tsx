import React, { useMemo, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useSalon } from '../context/SalonContext';
import type { GalleryImage } from '../types';

export function GalleryPage() {
  const { gallery } = useSalon();
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [selectedItem, setSelectedItem] = useState<GalleryImage | null>(null);

  const publishedImages = useMemo(
    () => gallery.filter((g) => g.published),
    [gallery],
  );

  const categories = useMemo(() => {
    const set = new Set(publishedImages.map((g) => g.category));
    return ['Todas', ...Array.from(set)];
  }, [publishedImages]);

  const filtered = useMemo(() => {
    const list =
      selectedCategory === 'Todas'
        ? publishedImages
        : publishedImages.filter((g) => g.category === selectedCategory);
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [publishedImages, selectedCategory]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-10">
        <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
          Portefólio Visual
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] mb-4">
          Trabalhos realizados &amp; espaço
        </h1>
        <p className="text-base text-[#6B5E57] leading-relaxed">
          Uma seleção de resultados reais em coloração, corte, manicure, maquilhagem e o ambiente do nosso salão.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 bg-[#F3EDE8] p-1 rounded-xl w-fit mb-10">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white text-[#1E1916] shadow-xs'
                : 'text-[#6B5E57] hover:text-[#1E1916]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="font-display text-2xl text-[#1E1916]">
            Nenhuma fotografia disponível nesta categoria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedItem(item)}
              className="group text-left bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden hover:border-[#C27D84]/60 transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] bg-[#F3EDE8] overflow-hidden relative">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <span className="absolute bottom-3 right-3 p-2 rounded-lg bg-white/90 text-[#1E1916] opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-xs text-[#6B5E57] mb-1">
                  <span>{item.category}</span>
                  {item.featured && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#A8646B] font-medium">Destaque</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-xl font-medium text-[#1E1916] mb-1">
                  {item.title}
                </h2>
                {item.description && (
                  <p className="text-xs text-[#6B5E57] line-clamp-2">{item.description}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="max-w-4xl w-full bg-white rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DDD6]">
              <div>
                <p className="text-xs text-[#A8646B] font-medium">{selectedItem.category}</p>
                <h3 className="font-display text-2xl text-[#1E1916]">{selectedItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Fechar visualização ampliada"
                className="p-2 rounded-lg hover:bg-[#FAF8F6] text-[#1E1916] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#FAF8F6] flex items-center justify-center max-h-[72vh] overflow-hidden">
              <SafeImage
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                className="max-h-[72vh] w-auto object-contain"
              />
            </div>
            {selectedItem.description && (
              <div className="px-6 py-4 border-t border-[#E6DDD6] text-sm text-[#6B5E57]">
                {selectedItem.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
