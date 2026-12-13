import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Info, MessageCircle, UserCheck } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  createBookingWithSlotLock,
  fetchBookedSlotsForDate,
  hhmmToMinutes,
  minutesToHHMM,
} from '../lib/salonApi';
import {
  type Appointment,
  type BookingSlot,
  formatCurrency,
} from '../types';

export function BookingPage({
  preselectedServiceId,
  preselectedEmployeeId,
}: {
  preselectedServiceId?: string;
  preselectedEmployeeId?: string;
}) {
  const {
    services,
    employees,
    settings,
    hasPersistedSettings,
    userProfile,
    firebaseUser,
    loginWithGoogle,
    navigate,
    notify,
  } = useSalon();

  const availableServices = useMemo(
    () => services.filter((s) => s.available),
    [services],
  );

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    preselectedServiceId || '',
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    preselectedEmployeeId || '',
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [bookedSlots, setBookedSlots] = useState<BookingSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (preselectedServiceId) setSelectedServiceId(preselectedServiceId);
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedEmployeeId) setSelectedEmployeeId(preselectedEmployeeId);
  }, [preselectedEmployeeId]);

  useEffect(() => {
    if (userProfile) {
      if (!customerName) setCustomerName(userProfile.fullName);
      if (!customerEmail) setCustomerEmail(userProfile.email);
      if (!customerPhone && userProfile.phone) setCustomerPhone(userProfile.phone);
    }
  }, [userProfile, customerName, customerEmail, customerPhone]);

  const selectedService = useMemo(
    () => availableServices.find((s) => s.id === selectedServiceId) || null,
    [availableServices, selectedServiceId],
  );

  const eligibleEmployees = useMemo(() => {
    const active = employees.filter((e) => e.status === 'active' && e.available);
    if (!selectedService) return active;
    const matched = active.filter(
      (e) => !e.serviceIds || e.serviceIds.length === 0 || e.serviceIds.includes(selectedService.id),
    );
    return matched.length > 0 ? matched : active;
  }, [employees, selectedService]);

  const selectedEmployee = useMemo(
    () => eligibleEmployees.find((e) => e.id === selectedEmployeeId) || null,
    [eligibleEmployees, selectedEmployeeId],
  );

  useEffect(() => {
    if (selectedEmployeeId && !eligibleEmployees.some((e) => e.id === selectedEmployeeId)) {
      setSelectedEmployeeId('');
    }
  }, [eligibleEmployees, selectedEmployeeId]);

  useEffect(() => {
    if (!selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSelectedTime('');
    fetchBookedSlotsForDate(selectedDate)
      .then((slots) => {
        if (!cancelled) setBookedSlots(slots);
      })
      .catch(() => {
        if (!cancelled) setBookedSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const availableTimeSlots = useMemo(() => {
    if (!selectedService || !selectedEmployee || !selectedDate) return [];
    const dayOfWeek = new Date(`${selectedDate}T12:00:00`).getDay();
    if (selectedEmployee.workingDays && !selectedEmployee.workingDays.includes(dayOfWeek)) {
      return [];
    }

    const startMin = hhmmToMinutes(selectedEmployee.startHour || '09:30');
    const endMin = hhmmToMinutes(selectedEmployee.endHour || '19:30');
    const duration = selectedService.durationMinutes;

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const empOccupied = bookedSlots.filter(
      (s) => s.employeeId === selectedEmployee.id && s.active,
    );

    const times: string[] = [];
    for (let m = startMin; m + duration <= endMin; m += 30) {
      if (selectedDate === todayStr && m <= currentMinutes + 30) {
        continue;
      }
      const candidateEnd = m + duration;
      const overlaps = empOccupied.some(
        (slot) => slot.startMinutes < candidateEnd && slot.endMinutes > m,
      );
      if (!overlaps) {
        times.push(minutesToHHMM(m));
      }
    }
    return times;
  }, [selectedService, selectedEmployee, selectedDate, bookedSlots]);

  const minDate = new Date().toISOString().slice(0, 10);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedEmployee || !selectedDate || !selectedTime) {
      notify('error', 'Selecione o serviço, profissional, data e horário.');
      return;
    }
    if (customerName.trim().length < 2 || customerPhone.trim().length < 5) {
      notify('error', 'Introduza o seu nome completo e número de telefone.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBookingWithSlotLock({
        service: selectedService,
        employee: selectedEmployee,
        date: selectedDate,
        startTime: selectedTime,
        customerName,
        customerPhone,
        customerEmail,
        customerUid: firebaseUser?.uid || '',
        notes,
        initialStatus: 'pendente',
      });
      setConfirmedAppointment(created);
      notify('success', `Pedido registado! Referência: ${created.referenceCode}`);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Não foi possível concluir o agendamento.';
      notify('error', msg);
      // Reload slots in case of conflict
      fetchBookedSlotsForDate(selectedDate).then(setBookedSlots).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedAppointment) {
    const whatsappDigits = (settings.whatsapp || '').replace(/\D/g, '');
    const waText = `Olá ${settings.brandName}! Acabei de solicitar um agendamento com a referência ${confirmedAppointment.referenceCode} (${confirmedAppointment.serviceName} em ${confirmedAppointment.date} às ${confirmedAppointment.startTime}).`;
    const waHref = whatsappDigits
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waText)}`
      : null;

    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16">
        <div className="bg-white border border-[#E6DDD6] rounded-2xl p-8 sm:p-10 text-center space-y-6">
          <CheckCircle2 className="w-12 h-12 text-[#2D6A4F] mx-auto" />
          <div>
            <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-1">
              Agendamento Recebido
            </p>
            <h1 className="font-display text-4xl font-medium text-[#1E1916]">
              Obrigada, {confirmedAppointment.customerName}
            </h1>
          </div>

          <div className="p-5 rounded-xl bg-[#FAF8F6] border border-[#E6DDD6]">
            <p className="text-xs text-[#6B5E57] mb-1">Código de Referência</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
              {confirmedAppointment.referenceCode}
            </p>
          </div>

          <div className="text-left bg-[#FAF8F6] border border-[#E6DDD6] rounded-xl p-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#6B5E57]">Serviço</span>
              <span className="font-medium text-[#1E1916] text-right">
                {confirmedAppointment.serviceName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B5E57]">Profissional</span>
              <span className="font-medium text-[#1E1916] text-right">
                {confirmedAppointment.employeeName}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B5E57]">Data e Hora</span>
              <span className="font-mono-tabular font-medium text-[#1E1916]">
                {confirmedAppointment.date} · {confirmedAppointment.startTime} – {confirmedAppointment.endTime}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#6B5E57]">Valor estimado</span>
              <span className="font-mono-tabular font-medium text-[#1E1916]">
                {formatCurrency(confirmedAppointment.servicePrice, settings.currency)}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-2 border-t border-[#E6DDD6]">
              <span className="text-[#6B5E57]">Estado</span>
              <span className="font-medium text-[#A8646B]">Pendente de confirmação</span>
            </div>
          </div>

          <p className="text-xs text-[#6B5E57] leading-relaxed">
            {settings.bookingNotice} Cancelamentos ou alterações estão sujeitos a antecedência mínima de {settings.cancellationHoursRule} horas.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27]"
              >
                <MessageCircle className="w-4 h-4 text-[#E5B8BE]" />
                Enviar referência por WhatsApp
              </a>
            )}
            {firebaseUser && (
              <button
                type="button"
                onClick={() => navigate('/minhas-marcacoes')}
                className="px-5 py-2.5 rounded-lg border border-[#E6DDD6] text-sm font-medium text-[#1E1916] hover:bg-[#FAF8F6] cursor-pointer"
              >
                Ver As Minhas Marcações
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirmedAppointment(null);
                setSelectedTime('');
              }}
              className="px-5 py-2.5 rounded-lg border border-[#E6DDD6] text-sm font-medium text-[#6B5E57] hover:text-[#1E1916] cursor-pointer"
            >
              Nova marcação
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
            Agendamento Online
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] mb-3">
            Reserve o seu atendimento
          </h1>
          <p className="text-base text-[#6B5E57]">
            Escolha o serviço, o profissional e o horário disponível em tempo real.
          </p>
        </div>

        <div className="shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => navigate('/minhas-marcacoes')}
              className="px-4 py-2.5 rounded-lg border border-[#E6DDD6] bg-white text-xs font-medium text-[#1E1916] hover:border-[#C27D84] cursor-pointer"
            >
              Consultar As Minhas Marcações
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="px-4 py-2.5 rounded-lg border border-[#E6DDD6] bg-white text-xs font-medium text-[#1E1916] hover:border-[#C27D84] cursor-pointer"
            >
              Entrar com Google para guardar histórico
            </button>
          )}
        </div>
      </div>

      {!hasPersistedSettings && (
        <div className="mb-8 p-4 rounded-xl bg-[#F3EDE8] border border-[#D8CDC4] flex items-start gap-3 text-sm text-[#1E1916]">
          <Info className="w-5 h-5 text-[#A8646B] shrink-0 mt-0.5" />
          <p>
            Nota de configuração: o administrador ainda não publicou o catálogo oficial na base de dados. Entre no Painel Administrativo para inicializar os serviços reais antes de aceitar reservas.
          </p>
        </div>
      )}

      <form onSubmit={handleConfirmBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1: Service */}
          <section className="bg-white border border-[#E6DDD6] rounded-2xl p-6 sm:p-7">
            <h2 className="text-base font-semibold text-[#1E1916] mb-4">
              1. Escolher Serviço
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {availableServices.map((srv) => {
                const active = selectedServiceId === srv.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C27D84] bg-[#C27D84]/5'
                        : 'border-[#E6DDD6] hover:border-[#C27D84]/50'
                    }`}
                  >
                    <p className="text-xs text-[#6B5E57] mb-1">
                      {srv.categoryName} · <span className="tabular-nums">{srv.durationMinutes} min</span>
                    </p>
                    <p className="text-sm font-semibold text-[#1E1916] mb-1">{srv.name}</p>
                    <p className="font-mono-tabular text-sm font-medium text-[#A8646B]">
                      {formatCurrency(srv.price, settings.currency)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Professional */}
          <section className="bg-white border border-[#E6DDD6] rounded-2xl p-6 sm:p-7">
            <h2 className="text-base font-semibold text-[#1E1916] mb-4">
              2. Selecionar Profissional
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {eligibleEmployees.map((emp) => {
                const active = selectedEmployeeId === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C27D84] bg-[#C27D84]/5'
                        : 'border-[#E6DDD6] hover:border-[#C27D84]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <UserCheck className="w-4 h-4 text-[#C27D84]" />
                      <span className="text-sm font-semibold text-[#1E1916] truncate">
                        {emp.fullName}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B5E57] line-clamp-1">{emp.specialty}</p>
                    <p className="font-mono-tabular text-[11px] text-[#8E7F76] mt-1.5">
                      {emp.startHour} – {emp.endHour}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3 & 4: Date and Time */}
          <section className="bg-white border border-[#E6DDD6] rounded-2xl p-6 sm:p-7 space-y-5">
            <h2 className="text-base font-semibold text-[#1E1916]">
              3. Data e Horário Disponível
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6B5E57] mb-1.5">
                  Selecionar Data
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#6B5E57] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    min={minDate}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm font-mono-tabular focus:bg-white focus:outline-none focus:border-[#C27D84]"
                  />
                </div>
              </div>
              <div className="flex items-end">
                <p className="text-xs text-[#6B5E57] pb-2">
                  {selectedService
                    ? `Duração considerada: ${selectedService.durationMinutes} minutos.`
                    : 'Selecione primeiro um serviço para calcular os horários.'}
                </p>
              </div>
            </div>

            {selectedService && selectedEmployee ? (
              loadingSlots ? (
                <div className="py-6 text-sm text-[#6B5E57]">A verificar disponibilidade...</div>
              ) : availableTimeSlots.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#FAF8F6] border border-[#E6DDD6] text-sm text-[#6B5E57]">
                  Sem horários disponíveis para {selectedEmployee.fullName} nesta data. Experimente outra data ou outro profissional.
                </div>
              ) : (
                <div>
                  <p className="text-xs font-medium text-[#6B5E57] mb-2.5">
                    Horários disponíveis
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {availableTimeSlots.map((t) => {
                      const active = selectedTime === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTime(t)}
                          className={`py-2.5 px-3 rounded-lg border font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1E1916] text-white border-[#1E1916]'
                              : 'bg-[#FAF8F6] text-[#1E1916] border-[#E6DDD6] hover:border-[#C27D84]'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            ) : (
              <p className="text-xs text-[#8E7F76]">
                Escolha um serviço e um profissional para consultar os horários livres.
              </p>
            )}
          </section>

          {/* Step 5: Customer Details */}
          <section className="bg-white border border-[#E6DDD6] rounded-2xl p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-semibold text-[#1E1916]">
              4. Os Seus Dados de Contacto
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                  Telemóvel / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  minLength={5}
                  maxLength={40}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+351 9..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                  Email (opcional)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  maxLength={800}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferências, alergias ou notas"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-medium text-[#1E1916]">
              Resumo da Marcação
            </h2>

            <div className="space-y-3 text-sm border-y border-[#E6DDD6] py-4">
              <div className="flex justify-between gap-3">
                <span className="text-[#6B5E57]">Serviço</span>
                <span className="font-medium text-[#1E1916] text-right">
                  {selectedService?.name || 'Por escolher'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#6B5E57]">Profissional</span>
                <span className="font-medium text-[#1E1916] text-right">
                  {selectedEmployee?.fullName || 'Por escolher'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#6B5E57]">Data</span>
                <span className="font-mono-tabular font-medium text-[#1E1916]">
                  {selectedDate}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#6B5E57]">Horário</span>
                <span className="font-mono-tabular font-medium text-[#1E1916]">
                  {selectedTime || 'Por escolher'}
                </span>
              </div>
              {selectedService && (
                <div className="flex justify-between gap-3 pt-2 border-t border-[#E6DDD6]">
                  <span className="text-[#6B5E57] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Duração
                  </span>
                  <span className="font-mono-tabular text-[#1E1916]">
                    {selectedService.durationMinutes} min
                  </span>
                </div>
              )}
            </div>

            {selectedService && (
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#6B5E57]">Valor estimado</span>
                <span className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
                  {formatCurrency(selectedService.price, settings.currency)}
                </span>
              </div>
            )}

            <p className="text-xs text-[#6B5E57] leading-relaxed">
              {settings.bookingNotice}
            </p>

            <button
              type="submit"
              disabled={submitting || !selectedService || !selectedEmployee || !selectedTime}
              className="w-full py-3.5 px-5 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? 'A confirmar pedido...' : 'Confirmar Agendamento'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
