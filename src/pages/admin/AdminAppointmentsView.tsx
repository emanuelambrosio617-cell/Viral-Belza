import React, { useMemo, useState } from 'react';
import { CalendarClock, Plus, Search, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  createBookingWithSlotLock,
  recordPayment,
  rescheduleAppointment,
  updateAppointmentStatus,
} from '../../lib/salonApi';
import {
  type Appointment,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
  formatCurrency,
  getPermissions,
  type PaymentMethod,
  PAYMENT_METHOD_LABELS,
} from '../../types';

interface AdminAppointmentsViewProps {
  appointments: Appointment[];
  onRefresh: () => Promise<void>;
}

const STATUS_BADGE: Record<AppointmentStatus, string> = {
  pendente: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmado: 'bg-sky-50 text-sky-800 border-sky-200',
  em_atendimento: 'bg-purple-50 text-purple-800 border-purple-200',
  concluido: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelado: 'bg-stone-100 text-stone-600 border-stone-200',
};

export function AdminAppointmentsView({ appointments, onRefresh }: AdminAppointmentsViewProps) {
  const { userProfile, services, employees, settings, notify } = useSalon();
  const perms = getPermissions(userProfile);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [showNewModal, setShowNewModal] = useState(false);
  const [newServiceId, setNewServiceId] = useState('');
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newTime, setNewTime] = useState('10:00');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [resDate, setResDate] = useState('');
  const [resTime, setResTime] = useState('');
  const [resEmployeeId, setResEmployeeId] = useState('');

  const [paymentTarget, setPaymentTarget] = useState<Appointment | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('multibanco');
  const [payNotes, setPayNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      if (perms.isOperador && userProfile && a.employeeUserUid !== userProfile.uid) {
        return false;
      }
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchQuery =
        !q ||
        a.referenceCode.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        a.customerPhone.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q) ||
        a.employeeName.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [appointments, perms.isOperador, userProfile, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleStatusChange = async (apt: Appointment, nextStatus: AppointmentStatus) => {
    if (!userProfile) return;
    if (
      nextStatus === 'cancelado' &&
      !window.confirm(`Confirmar cancelamento da marcação ${apt.referenceCode}?`)
    ) {
      return;
    }
    setBusy(true);
    try {
      await updateAppointmentStatus(apt, nextStatus, userProfile);
      notify('success', `Marcação ${apt.referenceCode} atualizada para ${APPOINTMENT_STATUS_LABELS[nextStatus]}.`);
      await onRefresh();
    } catch {
      notify('error', 'Não foi possível atualizar o estado.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const srv = services.find((s) => s.id === newServiceId);
    const emp = employees.find((em) => em.id === newEmployeeId);
    if (!srv || !emp) {
      notify('error', 'Selecione um serviço e um profissional.');
      return;
    }
    setBusy(true);
    try {
      await createBookingWithSlotLock({
        service: srv,
        employee: emp,
        date: newDate,
        startTime: newTime,
        customerName: newCustomerName,
        customerPhone: newCustomerPhone,
        customerEmail: newCustomerEmail,
        customerUid: '',
        notes: newNotes,
        initialStatus: 'confirmado',
      });
      notify('success', 'Agendamento criado e confirmado.');
      setShowNewModal(false);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewCustomerEmail('');
      setNewNotes('');
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao criar agendamento.');
    } finally {
      setBusy(false);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !userProfile) return;
    const emp = employees.find((em) => em.id === resEmployeeId);
    if (!emp) return;
    setBusy(true);
    try {
      await rescheduleAppointment(rescheduleTarget, resDate, resTime, emp, userProfile);
      notify('success', `Marcação ${rescheduleTarget.referenceCode} reagendada.`);
      setRescheduleTarget(null);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao reagendar.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget || !userProfile) return;
    setBusy(true);
    try {
      await recordPayment(userProfile, {
        appointmentId: paymentTarget.id,
        referenceCode: paymentTarget.referenceCode,
        customerName: paymentTarget.customerName,
        serviceName: paymentTarget.serviceName,
        amount: Number(payAmount),
        method: payMethod,
        notes: payNotes,
        paidAt: new Date().toISOString().slice(0, 16),
      });
      notify('success', `Pagamento registado para ${paymentTarget.referenceCode}.`);
      setPaymentTarget(null);
      await onRefresh();
    } catch {
      notify('error', 'Erro ao registar pagamento.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Agendamentos</h1>
          <p className="text-sm text-[#6B5E57]">
            {perms.isOperador
              ? 'Consulte e atualize o estado dos atendimentos atribuídos a si.'
              : 'Confirme pedidos, reagende horários e acompanhe os atendimentos.'}
          </p>
        </div>
        {perms.canManageAppointments && (
          <button
            type="button"
            onClick={() => {
              setNewServiceId(services[0]?.id || '');
              setNewEmployeeId(employees[0]?.id || '');
              setShowNewModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer self-start whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo Agendamento
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#E6DDD6] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'pendente', label: 'Pendentes' },
              { id: 'confirmado', label: 'Confirmados' },
              { id: 'em_atendimento', label: 'Em atendimento' },
              { id: 'concluido', label: 'Concluídos' },
              { id: 'cancelado', label: 'Cancelados' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#1E1916] text-white'
                  : 'bg-[#FAF8F6] text-[#6B5E57] hover:text-[#1E1916]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6B5E57] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Ref., cliente, serviço..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs focus:bg-white focus:outline-none focus:border-[#C27D84]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#6B5E57]">
            Nenhum agendamento encontrado com os critérios selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                  <th className="py-3 px-4 font-semibold">Ref.</th>
                  <th className="py-3 px-4 font-semibold">Data / Hora</th>
                  <th className="py-3 px-4 font-semibold">Cliente</th>
                  <th className="py-3 px-4 font-semibold">Serviço</th>
                  <th className="py-3 px-4 font-semibold">Profissional</th>
                  <th className="py-3 px-4 font-semibold text-right">Valor</th>
                  <th className="py-3 px-4 font-semibold">Estado</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DDD6]">
                {paginated.map((apt) => (
                  <tr key={apt.id} className="hover:bg-[#FAF8F6]/70">
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-[#1E1916]">
                      {apt.referenceCode}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular whitespace-nowrap">
                      {apt.date} · {apt.startTime}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#1E1916]">{apt.customerName}</p>
                      <p className="text-[11px] text-[#6B5E57] font-mono-tabular">
                        {apt.customerPhone}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#1E1916]">{apt.serviceName}</td>
                    <td className="py-3 px-4 text-[#6B5E57]">{apt.employeeName}</td>
                    <td className="py-3 px-4 font-mono-tabular text-right">
                      {formatCurrency(apt.servicePrice, settings.currency)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${STATUS_BADGE[apt.status]}`}
                      >
                        {APPOINTMENT_STATUS_LABELS[apt.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      {apt.status === 'pendente' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusChange(apt, 'confirmado')}
                          className="px-2.5 py-1 rounded border border-[#E6DDD6] bg-white hover:border-[#C27D84] text-[#1E1916] cursor-pointer"
                        >
                          Confirmar
                        </button>
                      )}
                      {apt.status === 'confirmado' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusChange(apt, 'em_atendimento')}
                          className="px-2.5 py-1 rounded border border-[#E6DDD6] bg-white hover:border-[#C27D84] text-[#1E1916] cursor-pointer"
                        >
                          Iniciar
                        </button>
                      )}
                      {apt.status === 'em_atendimento' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusChange(apt, 'concluido')}
                          className="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-900 cursor-pointer"
                        >
                          Concluir
                        </button>
                      )}
                      {perms.canManageAppointments &&
                        ['pendente', 'confirmado'].includes(apt.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTarget(apt);
                                setResDate(apt.date);
                                setResTime(apt.startTime);
                                setResEmployeeId(apt.employeeId);
                              }}
                              className="px-2.5 py-1 rounded border border-[#E6DDD6] bg-white text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
                            >
                              Alterar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleStatusChange(apt, 'cancelado')}
                              className="px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      {perms.canViewFinancials &&
                        apt.status !== 'cancelado' &&
                        apt.paymentStatus !== 'pago' && (
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentTarget(apt);
                              setPayAmount(String(apt.servicePrice));
                              setPayMethod('multibanco');
                              setPayNotes('');
                            }}
                            className="px-2.5 py-1 rounded bg-[#1E1916] text-white cursor-pointer"
                          >
                            Pagar
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-[#E6DDD6] flex items-center justify-between text-xs text-[#6B5E57]">
            <span>
              Página {page} de {totalPages} ({filtered.length} registos)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded border border-[#E6DDD6] disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded border border-[#E6DDD6] disabled:opacity-40 cursor-pointer"
              >
                Seguinte
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New Appointment Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <h2 className="font-display text-2xl text-[#1E1916]">Novo Agendamento</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAppointment} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium mb-1">Serviço</label>
                <select
                  value={newServiceId}
                  onChange={(e) => setNewServiceId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.durationMinutes} min · {formatCurrency(s.price, settings.currency)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Profissional</label>
                <select
                  value={newEmployeeId}
                  onChange={(e) => setNewEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {employees.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Data</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Hora</label>
                  <input
                    type="time"
                    required
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Nome do Cliente *</label>
                  <input
                    type="text"
                    required
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Telemóvel *</label>
                  <input
                    type="tel"
                    required
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email (opcional)</label>
                <input
                  type="email"
                  value={newCustomerEmail}
                  onChange={(e) => setNewCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? 'A guardar...' : 'Criar Agendamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <h2 className="font-display text-2xl text-[#1E1916] flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-[#C27D84]" />
                Alterar Horário
              </h2>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleReschedule} className="space-y-3 text-sm">
              <p className="text-xs text-[#6B5E57]">
                Ref: {rescheduleTarget.referenceCode} · {rescheduleTarget.customerName}
              </p>
              <div>
                <label className="block text-xs font-medium mb-1">Profissional</label>
                <select
                  value={resEmployeeId}
                  onChange={(e) => setResEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {employees.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Nova Data</label>
                  <input
                    type="date"
                    required
                    value={resDate}
                    onChange={(e) => setResDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Nova Hora</label>
                  <input
                    type="time"
                    required
                    value={resTime}
                    onChange={(e) => setResTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? 'A guardar...' : 'Confirmar Alteração'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <h2 className="font-display text-2xl text-[#1E1916]">Registar Pagamento</h2>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-3 text-sm">
              <p className="text-xs text-[#6B5E57]">
                {paymentTarget.referenceCode} · {paymentTarget.customerName} · {paymentTarget.serviceName}
              </p>
              <div>
                <label className="block text-xs font-medium mb-1">Montante ({settings.currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Método de Pagamento</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Notas</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentTarget(null)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
                >
                  Confirmar Pagamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
