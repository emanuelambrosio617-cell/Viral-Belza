import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, LogIn } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { listMyAppointments, updateAppointmentStatus } from '../lib/salonApi';
import {
  type Appointment,
  APPOINTMENT_STATUS_LABELS,
  formatCurrency,
} from '../types';

export function MyAppointmentsPage() {
  const { firebaseUser, userProfile, loginWithGoogle, navigate, settings, notify } = useSalon();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);

  const loadMine = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const list = await listMyAppointments(firebaseUser.uid);
      setAppointments(list);
    } catch {
      notify('error', 'Erro ao carregar as suas marcações.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, notify]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  const canCustomerCancel = (apt: Appointment) => {
    if (!['pendente', 'confirmado'].includes(apt.status)) return false;
    const aptTime = new Date(`${apt.date}T${apt.startTime}:00`).getTime();
    const diffHours = (aptTime - Date.now()) / (1000 * 60 * 60);
    return diffHours >= settings.cancellationHoursRule;
  };

  const handleCancel = async (apt: Appointment) => {
    if (!userProfile) return;
    if (!canCustomerCancel(apt)) {
      notify(
        'error',
        `Cancelamentos online requerem pelo menos ${settings.cancellationHoursRule}h de antecedência. Contacte o salão por WhatsApp.`,
      );
      return;
    }
    try {
      await updateAppointmentStatus(apt, 'cancelado', userProfile);
      notify('success', `Agendamento ${apt.referenceCode} cancelado.`);
      await loadMine();
    } catch {
      notify('error', 'Não foi possível cancelar a marcação.');
    }
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <div className="bg-white border border-[#E6DDD6] rounded-2xl p-10 space-y-5">
          <Calendar className="w-10 h-10 text-[#C27D84] mx-auto" />
          <h1 className="font-display text-3xl text-[#1E1916]">
            As Minhas Marcações
          </h1>
          <p className="text-sm text-[#6B5E57] leading-relaxed">
            Inicie sessão com a sua conta Google para consultar o histórico dos seus agendamentos e gerir cancelamentos dentro do prazo configurado.
          </p>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27] cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
            Área de Cliente
          </p>
          <h1 className="font-display text-4xl font-medium text-[#1E1916]">
            As Minhas Marcações
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/agendar')}
          className="px-5 py-2.5 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] cursor-pointer self-start"
        >
          Novo Agendamento
        </button>
      </div>

      {loading ? (
        <div className="p-10 bg-white border border-[#E6DDD6] rounded-2xl text-sm text-[#6B5E57]">
          A carregar marcações...
        </div>
      ) : appointments.length === 0 ? (
        <div className="p-12 bg-white border border-[#E6DDD6] rounded-2xl text-center space-y-4">
          <p className="font-display text-2xl text-[#1E1916]">
            Ainda não tem marcações registadas nesta conta
          </p>
          <p className="text-sm text-[#6B5E57]">
            Escolha um serviço e reserve o seu próximo atendimento online.
          </p>
          <button
            type="button"
            onClick={() => navigate('/agendar')}
            className="px-5 py-2.5 rounded-lg bg-[#1E1916] text-white text-sm font-medium cursor-pointer"
          >
            Agendar agora
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="bg-white border border-[#E6DDD6] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5E57]">
                  <span className="font-mono-tabular font-semibold text-[#1E1916]">
                    {apt.referenceCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{APPOINTMENT_STATUS_LABELS[apt.status]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {apt.date} às {apt.startTime}
                  </span>
                </div>
                <h2 className="font-display text-2xl text-[#1E1916]">{apt.serviceName}</h2>
                <p className="text-sm text-[#6B5E57]">
                  Profissional: {apt.employeeName} ·{' '}
                  <span className="font-mono-tabular">
                    {formatCurrency(apt.servicePrice, settings.currency)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                {['pendente', 'confirmado'].includes(apt.status) && (
                  <button
                    type="button"
                    onClick={() => void handleCancel(apt)}
                    className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs font-medium text-[#9B2226] hover:bg-[#9B2226]/5 cursor-pointer"
                  >
                    Cancelar marcação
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
