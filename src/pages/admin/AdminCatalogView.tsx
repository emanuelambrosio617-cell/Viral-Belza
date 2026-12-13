import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useSalon } from '../../context/SalonContext';
import { optimizeImageFile } from '../../lib/imageOptimizer';
import {
  deleteCategory,
  deleteGalleryImage,
  deleteService,
  deleteTestimonial,
  saveCategory,
  saveGalleryImage,
  saveService,
  saveTestimonial,
} from '../../lib/salonApi';
import {
  type Category,
  formatCurrency,
  type GalleryImage,
  type Service,
  type Testimonial,
} from '../../types';

export function AdminServicesView() {
  const { services, categories, settings, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleImageUpload = async (file: File) => {
    try {
      const optimized = await optimizeImageFile(file);
      setEditing((prev) => (prev ? { ...prev, photoUrl: optimized } : prev));
      notify('success', 'Imagem otimizada automaticamente.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing) return;
    const cat = categories.find((c) => c.id === editing.categoryId) || categories[0];
    setBusy(true);
    try {
      await saveService(userProfile, {
        id: editing.id,
        name: (editing.name || '').trim(),
        description: (editing.description || '').trim(),
        categoryId: cat?.id || 'cat_cabeleireiro',
        categoryName: cat?.name || 'Cabeleireiro',
        price: Number(editing.price || 0),
        durationMinutes: Number(editing.durationMinutes || 30),
        photoUrl: editing.photoUrl || '',
        available: editing.available ?? true,
        popular: editing.popular ?? false,
      });
      await refreshPublicCatalog();
      setEditing(null);
      notify('success', 'Serviço guardado.');
    } catch {
      notify('error', 'Erro ao guardar serviço.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (srv: Service) => {
    if (!userProfile) return;
    if (!window.confirm(`Eliminar o serviço "${srv.name}"?`)) return;
    try {
      await deleteService(userProfile, srv.id);
      await refreshPublicCatalog();
      notify('success', 'Serviço eliminado.');
    } catch {
      notify('error', 'Erro ao eliminar serviço.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Serviços</h1>
          <p className="text-sm text-[#6B5E57]">Gerir catálogo, preços, duração e disponibilidade.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              description: '',
              categoryId: categories[0]?.id || '',
              price: 35,
              durationMinutes: 60,
              photoUrl: '',
              available: true,
              popular: false,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Serviço
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <h2 className="font-display text-2xl text-[#1E1916]">
            {editing.id ? 'Editar Serviço' : 'Adicionar Serviço'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nome *</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Categoria *</label>
              <select
                value={editing.categoryId || ''}
                onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Preço ({settings.currency}) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={editing.price ?? 0}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Duração (minutos) *</label>
              <input
                type="number"
                min="5"
                max="600"
                required
                value={editing.durationMinutes ?? 60}
                onChange={(e) =>
                  setEditing({ ...editing, durationMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Descrição</label>
            <textarea
              rows={2}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Carregar fotografia (otimização automática)
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImageUpload(f);
                }}
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.available ?? true}
                onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
              />
              Disponível para reserva
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.popular ?? false}
                onChange={(e) => setEditing({ ...editing, popular: e.target.checked })}
              />
              Destacar na página inicial
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              {busy ? 'A guardar...' : 'Guardar Serviço'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                <th className="py-3 px-4 font-semibold">Serviço</th>
                <th className="py-3 px-4 font-semibold">Categoria</th>
                <th className="py-3 px-4 font-semibold">Duração</th>
                <th className="py-3 px-4 font-semibold text-right">Preço</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DDD6]">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-[#FAF8F6]/70">
                  <td className="py-3 px-4 font-medium text-[#1E1916]">{srv.name}</td>
                  <td className="py-3 px-4 text-[#6B5E57]">{srv.categoryName}</td>
                  <td className="py-3 px-4 font-mono-tabular">{srv.durationMinutes} min</td>
                  <td className="py-3 px-4 font-mono-tabular text-right">
                    {formatCurrency(srv.price, settings.currency)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={srv.available ? 'text-[#2D6A4F]' : 'text-[#9B2226]'}>
                      {srv.available ? 'Disponível' : 'Indisponível'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditing(srv)}
                      className="p-1.5 rounded border border-[#E6DDD6] hover:border-[#C27D84] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(srv)}
                      className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesView() {
  const { categories, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing) return;
    const name = (editing.name || '').trim();
    const slug = (editing.slug || name)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setBusy(true);
    try {
      await saveCategory(userProfile, {
        id: editing.id,
        name,
        slug: slug || 'categoria',
        description: (editing.description || '').trim(),
        sortOrder: Number(editing.sortOrder || 1),
        active: editing.active ?? true,
      });
      await refreshPublicCatalog();
      setEditing(null);
      notify('success', 'Categoria guardada.');
    } catch {
      notify('error', 'Erro ao guardar categoria.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Categorias</h1>
          <p className="text-sm text-[#6B5E57]">Organização do catálogo de serviços.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({ name: '', description: '', sortOrder: categories.length + 1, active: true })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova Categoria
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Nome *</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Ordem</label>
              <input
                type="number"
                value={editing.sortOrder ?? 1}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Descrição</label>
            <input
              type="text"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={editing.active ?? true}
              onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
            />
            Categoria ativa
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="p-5 bg-white border border-[#E6DDD6] rounded-xl flex items-start justify-between gap-4"
          >
            <div>
              <p className="text-xs text-[#6B5E57]">
                Ordem #{cat.sortOrder} · {cat.active ? 'Ativa' : 'Inativa'}
              </p>
              <h2 className="font-display text-xl text-[#1E1916] mt-0.5">{cat.name}</h2>
              <p className="text-xs text-[#6B5E57] mt-1">{cat.description}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(cat)}
                className="p-1.5 rounded border border-[#E6DDD6] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (userProfile && window.confirm(`Eliminar categoria "${cat.name}"?`)) {
                    void deleteCategory(userProfile, cat.id).then(refreshPublicCatalog);
                  }
                }}
                className="p-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminGalleryView() {
  const { gallery, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [editing, setEditing] = useState<Partial<GalleryImage> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (file: File) => {
    try {
      const optimized = await optimizeImageFile(file);
      setEditing((prev) => (prev ? { ...prev, imageUrl: optimized } : prev));
      notify('success', 'Fotografia otimizada e pronta para publicar.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao otimizar imagem.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing || !editing.imageUrl) {
      notify('error', 'Carregue uma fotografia antes de guardar.');
      return;
    }
    setBusy(true);
    try {
      await saveGalleryImage(userProfile, {
        id: editing.id,
        title: (editing.title || '').trim(),
        category: (editing.category || 'Cabeleireiro').trim(),
        imageUrl: editing.imageUrl,
        description: (editing.description || '').trim(),
        featured: editing.featured ?? false,
        published: editing.published ?? true,
      });
      await refreshPublicCatalog();
      setEditing(null);
      notify('success', 'Publicação na galeria guardada.');
    } catch {
      notify('error', 'Erro ao guardar imagem na galeria.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Galeria</h1>
          <p className="text-sm text-[#6B5E57]">
            Upload com otimização automática de imagem, categorias e destaques.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              category: 'Cabeleireiro',
              imageUrl: '',
              description: '',
              featured: false,
              published: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova Fotografia
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Título *</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Categoria *</label>
              <input
                type="text"
                required
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                placeholder="Cabeleireiro, Unhas e Manicure, Maquilhagem, Espaço..."
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Descrição</label>
            <input
              type="text"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Selecionar ficheiro de imagem
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload(f);
                }}
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.featured ?? false}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Destacar trabalho
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.published ?? true}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              Publicado
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              Guardar na Galeria
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {gallery.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-[#F3EDE8]">
              <SafeImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#6B5E57]">
                  {item.category} · {item.published ? 'Publicado' : 'Oculto'}
                  {item.featured ? ' · Destaque' : ''}
                </p>
                <p className="text-sm font-medium text-[#1E1916]">{item.title}</p>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(item)}
                  className="p-1.5 rounded border border-[#E6DDD6] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (userProfile && window.confirm(`Remover "${item.title}" da galeria?`)) {
                      void deleteGalleryImage(userProfile, item.id).then(refreshPublicCatalog);
                    }
                  }}
                  className="p-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminTestimonialsView() {
  const { testimonials, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [editing, setEditing] = useState<Partial<Testimonial> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing) return;
    try {
      await saveTestimonial(userProfile, {
        id: editing.id,
        clientName: (editing.clientName || '').trim(),
        serviceTaken: (editing.serviceTaken || '').trim(),
        quote: (editing.quote || '').trim(),
        rating: Number(editing.rating || 5),
        featured: editing.featured ?? true,
        published: editing.published ?? true,
      });
      await refreshPublicCatalog();
      setEditing(null);
      notify('success', 'Testemunho guardado.');
    } catch {
      notify('error', 'Erro ao guardar testemunho.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Testemunhos</h1>
          <p className="text-sm text-[#6B5E57]">Gerir opiniões de clientes exibidas no website.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              clientName: '',
              serviceTaken: '',
              quote: '',
              rating: 5,
              featured: true,
              published: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Testemunho
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nome do Cliente *</label>
              <input
                type="text"
                required
                value={editing.clientName || ''}
                onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Serviço Realizado *</label>
              <input
                type="text"
                required
                value={editing.serviceTaken || ''}
                onChange={(e) => setEditing({ ...editing, serviceTaken: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Testemunho *</label>
            <textarea
              rows={3}
              required
              value={editing.quote || ''}
              onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={editing.published ?? true}
              onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
            />
            Publicado no website
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {testimonials.map((t) => (
          <div key={t.id} className="p-5 bg-white border border-[#E6DDD6] rounded-xl space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1E1916]">{t.clientName}</p>
                <p className="text-xs text-[#6B5E57]">
                  {t.serviceTaken} · {t.published ? 'Publicado' : 'Oculto'}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(t)}
                  className="p-1.5 rounded border border-[#E6DDD6] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (userProfile && window.confirm(`Eliminar testemunho de ${t.clientName}?`)) {
                      void deleteTestimonial(userProfile, t.id).then(refreshPublicCatalog);
                    }
                  }}
                  className="p-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[#6B5E57] leading-relaxed">“{t.quote}”</p>
          </div>
        ))}
      </div>
    </div>
  );
}
