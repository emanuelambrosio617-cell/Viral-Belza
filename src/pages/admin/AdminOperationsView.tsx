import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { optimizeImageFile } from '../../lib/imageOptimizer';
import {
  deleteEmployee,
  saveCustomer,
  saveEmployee,
  updateContactMessageStatus,
} from '../../lib/salonApi';
import type {
  ContactMessage,
  Customer,
  Employee,
  MessageStatus,
  UserProfile,
} from '../../types';

export function AdminCustomersView({
  customers,
  onRefresh,
}: {
  customers: Customer[];
  onRefresh: () => Promise<void>;
}) {
  const { userProfile, notify } = useSalon();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Customer> | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing) return;
    try {
      await saveCustomer(userProfile, {
        id: editing.id,
        fullName: (editing.fullName || '').trim(),
        phone: (editing.phone || '').trim(),
        email: (editing.email || '').trim(),
        notes: (editing.notes || '').trim(),
        userUid: editing.userUid || '',
        totalVisits: Number(editing.totalVisits || 0),
        lastVisitDate: editing.lastVisitDate || '',
      });
      await onRefresh();
      setEditing(null);
      notify('success', 'Ficha de cliente guardada.');
    } catch {
      notify('error', 'Erro ao guardar cliente.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Clientes</h1>
          <p className="text-sm text-[#6B5E57]">Base de dados protegida de clientes e histórico de visitas.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ fullName: '', phone: '', email: '', notes: '', totalVisits: 0 })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Novo Cliente
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nome completo *</label>
              <input
                type="text"
                required
                value={editing.fullName || ''}
                onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Telemóvel *</label>
              <input
                type="tel"
                required
                value={editing.phone || ''}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email</label>
              <input
                type="email"
                value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notas técnicas / preferências</label>
            <input
              type="text"
              value={editing.notes || ''}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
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
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#E6DDD6]">
          <div className="relative max-w-xs">
            <Search className="w-4 h-4 text-[#6B5E57] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar cliente..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs"
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B5E57]">
            Ainda não existem clientes registados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                  <th className="py-3 px-4 font-semibold">Nome</th>
                  <th className="py-3 px-4 font-semibold">Contacto</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold text-right">Visitas</th>
                  <th className="py-3 px-4 font-semibold">Última Visita</th>
                  <th className="py-3 px-4 font-semibold text-right">Editar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD6]">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F6]/70">
                    <td className="py-3 px-4 font-medium text-[#1E1916]">{c.fullName}</td>
                    <td className="py-3 px-4 font-mono-tabular">{c.phone}</td>
                    <td className="py-3 px-4 text-[#6B5E57]">{c.email || '—'}</td>
                    <td className="py-3 px-4 font-mono-tabular text-right">{c.totalVisits}</td>
                    <td className="py-3 px-4 font-mono-tabular text-[#6B5E57]">
                      {c.lastVisitDate || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing(c)}
                        className="p-1.5 rounded border border-[#E6DDD6] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminEmployeesView({ staffUsers }: { staffUsers: UserProfile[] }) {
  const { employees, services, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [editing, setEditing] = useState<Partial<Employee> | null>(null);
  const [busy, setBusy] = useState(false);

  const handlePhoto = async (file: File) => {
    try {
      const optimized = await optimizeImageFile(file, 900);
      setEditing((prev) => (prev ? { ...prev, photoUrl: optimized } : prev));
      notify('success', 'Fotografia otimizada.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editing) return;
    setBusy(true);
    try {
      await saveEmployee(userProfile, {
        id: editing.id,
        userUid: editing.userUid || '',
        fullName: (editing.fullName || '').trim(),
        specialty: (editing.specialty || '').trim(),
        bio: (editing.bio || '').trim(),
        photoUrl: editing.photoUrl || '',
        serviceIds: editing.serviceIds || [],
        available: editing.available ?? true,
        status: editing.status || 'active',
        startHour: editing.startHour || '09:30',
        endHour: editing.endHour || '19:30',
        workingDays: editing.workingDays || [2, 3, 4, 5, 6],
      });
      await refreshPublicCatalog();
      setEditing(null);
      notify('success', 'Perfil profissional guardado.');
    } catch {
      notify('error', 'Erro ao guardar profissional.');
    } finally {
      setBusy(false);
    }
  };

  const toggleService = (serviceId: string) => {
    if (!editing) return;
    const current = editing.serviceIds || [];
    const next = current.includes(serviceId)
      ? current.filter((id) => id !== serviceId)
      : [...current, serviceId];
    setEditing({ ...editing, serviceIds: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Funcionários &amp; Equipa</h1>
          <p className="text-sm text-[#6B5E57]">
            Perfis públicos, horários de trabalho e serviços associados para agendamento.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              userUid: '',
              fullName: '',
              specialty: '',
              bio: '',
              photoUrl: '',
              serviceIds: [],
              available: true,
              status: 'active',
              startHour: '09:30',
              endHour: '19:30',
              workingDays: [2, 3, 4, 5, 6],
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Novo Profissional
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nome profissional *</label>
              <input
                type="text"
                required
                value={editing.fullName || ''}
                onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Especialidade *</label>
              <input
                type="text"
                required
                value={editing.specialty || ''}
                onChange={(e) => setEditing({ ...editing, specialty: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Associar Conta de Utilizador</label>
              <select
                value={editing.userUid || ''}
                onChange={(e) => setEditing({ ...editing, userUid: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              >
                <option value="">Sem conta vinculada</option>
                {staffUsers.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Biografia</label>
            <textarea
              rows={2}
              value={editing.bio || ''}
              onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Hora Início</label>
              <input
                type="time"
                value={editing.startHour || '09:30'}
                onChange={(e) => setEditing({ ...editing, startHour: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Hora Fim</label>
              <input
                type="time"
                value={editing.endHour || '19:30'}
                onChange={(e) => setEditing({ ...editing, endHour: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={editing.available ?? true}
                  onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                />
                Disponível para reservas
              </label>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Foto
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handlePhoto(f);
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium mb-2">Serviços executados:</p>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => {
                const checked = (editing.serviceIds || []).includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleService(s.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      checked
                        ? 'bg-[#1E1916] text-white border-[#1E1916]'
                        : 'bg-[#FAF8F6] text-[#6B5E57] border-[#E6DDD6]'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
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
              Guardar Profissional
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {employees.map((emp) => (
          <div key={emp.id} className="bg-white border border-[#E6DDD6] rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#A8646B] font-medium">{emp.specialty}</p>
                <h2 className="font-display text-xl text-[#1E1916]">{emp.fullName}</h2>
                <p className="font-mono-tabular text-[11px] text-[#6B5E57] mt-0.5">
                  {emp.startHour} – {emp.endHour} · {emp.available ? 'Disponível' : 'Indisponível'}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(emp)}
                  className="p-1.5 rounded border border-[#E6DDD6] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (userProfile && window.confirm(`Remover "${emp.fullName}" da equipa?`)) {
                      void deleteEmployee(userProfile, emp.id).then(refreshPublicCatalog);
                    }
                  }}
                  className="p-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[#6B5E57] line-clamp-2">{emp.bio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMessagesView({
  messages,
  onRefresh,
}: {
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
}) {
  const { userProfile, notify } = useSalon();

  const handleStatus = async (msg: ContactMessage, status: MessageStatus) => {
    if (!userProfile) return;
    try {
      await updateContactMessageStatus(userProfile, msg.id, status);
      await onRefresh();
      notify('success', 'Estado da mensagem atualizado.');
    } catch {
      notify('error', 'Erro ao atualizar estado da mensagem.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-[#1E1916]">Mensagens Recebidas</h1>
        <p className="text-sm text-[#6B5E57]">
          Pedidos enviados através do formulário de contactos do website.
        </p>
      </div>

      {messages.length === 0 ? (
        <div className="p-12 bg-white border border-[#E6DDD6] rounded-2xl text-center text-sm text-[#6B5E57]">
          Ainda não existem mensagens recebidas.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-[#E6DDD6] rounded-2xl p-6 flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5E57]">
                  <span className="font-semibold text-[#1E1916]">{m.name}</span>
                  <span>·</span>
                  <span>{m.email}</span>
                  {m.phone && (
                    <>
                      <span>·</span>
                      <span className="font-mono-tabular">{m.phone}</span>
                    </>
                  )}
                  <span>·</span>
                  <span className="uppercase text-[11px] font-medium text-[#A8646B]">
                    {m.status}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[#1E1916]">{m.subject}</h2>
                <p className="text-sm text-[#6B5E57] leading-relaxed">{m.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {m.status === 'nova' && (
                  <button
                    type="button"
                    onClick={() => void handleStatus(m, 'lida')}
                    className="px-3 py-1.5 rounded-lg border border-[#E6DDD6] text-xs hover:bg-[#FAF8F6] cursor-pointer"
                  >
                    Marcar lida
                  </button>
                )}
                {m.status !== 'respondida' && (
                  <button
                    type="button"
                    onClick={() => void handleStatus(m, 'respondida')}
                    className="px-3 py-1.5 rounded-lg bg-[#1E1916] text-white text-xs cursor-pointer"
                  >
                    Marcar respondida
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
