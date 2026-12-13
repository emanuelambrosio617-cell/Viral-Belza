import React, { useMemo, useState } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { seedInitialSalonData } from '../../lib/salonApi';
import {
  type Appointment,
  formatCurrency,
  getPermissions,
  type Payment,
  type UserProfile,
} from '../../types';

interface AdminDashboardViewProps {
  appointments: Appointment[];
  payments: Payment[];
  customersCount: number;
  onRefreshAll: () => Promise<void>;
}

export function AdminDashboardView({
  appointments,
  payments,
  customersCount,
  onRefreshAll,
}: AdminDashboardViewProps) {
  const {
    userProfile,
    hasPersistedSettings,
    employees,
    settings,
    refreshPublicCatalog,
    notify,
  } = useSalon();
  const perms = getPermissions(userProfile);
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [seeding, setSeeding] = useState(false);

  const visibleAppointments = useMemo(() => {
    if (perms.isOperador && userProfile) {
      return appointments.filter((a) => a.employeeUserUid === userProfile.uid);
    }
    return appointments;
  }, [appointments, perms.isOperador, userProfile]);

  const metrics = useMemo(() => {
    const total = visibleAppointments.length;
    const pending = visibleAppointments.filter((a) => a.status === 'pendente').length;
    const completed = visibleAppointments.filter((a) => a.status === 'concluido').length;
    const activeStaff = employees.filter((e) => e.status === 'active').length;
    const confirmedRevenue = payments
      .filter((p) => p.status === 'confirmado')
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);

    return { total, pending, completed, activeStaff, confirmedRevenue };
  }, [visibleAppointments, employees, payments]);

  const topServices = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    for (const apt of visibleAppointments) {
      if (apt.status === 'cancelado') continue;
      if (!counts[apt.serviceName]) {
        counts[apt.serviceName] = { name: apt.serviceName, count: 0 };
      }
      counts[apt.serviceName].count += 1;
    }
    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [visibleAppointments]);

  const chartSeries = useMemo(() => {
    const today = new Date();
    const buckets: { label: string; count: number; revenue: number }[] = [];

    if (chartPeriod === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        const dayApts = visibleAppointments.filter((a) => a.date === key && a.status !== 'cancelado');
        const dayRev = payments
          .filter((p) => p.status === 'confirmado' && p.paidAt.startsWith(key))
          .reduce((acc, p) => acc + Number(p.amount || 0), 0);
        buckets.push({ label, count: dayApts.length, revenue: dayRev });
      }
    } else if (chartPeriod === 'weekly') {
      for (let w = 3; w >= 0; w--) {
        const end = new Date(today);
        end.setDate(today.getDate() - w * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        const startStr = start.toISOString().slice(0, 10);
        const endStr = end.toISOString().slice(0, 10);
        const label = `Sem ${4 - w}`;
        const weekApts = visibleAppointments.filter(
          (a) => a.date >= startStr && a.date <= endStr && a.status !== 'cancelado',
        );
        const weekRev = payments
          .filter((p) => p.status === 'confirmado' && p.paidAt >= startStr && p.paidAt <= `${endStr}T23:59`)
          .reduce((acc, p) => acc + Number(p.amount || 0), 0);
        buckets.push({ label, count: weekApts.length, revenue: weekRev });
      }
    } else {
      for (let m = 5; m >= 0; m--) {
        const d = new Date(today.getFullYear(), today.getMonth() - m, 1);
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('pt-PT', { month: 'short' });
        const monthApts = visibleAppointments.filter(
          (a) => a.date.startsWith(prefix) && a.status !== 'cancelado',
        );
        const monthRev = payments
          .filter((p) => p.status === 'confirmado' && p.paidAt.startsWith(prefix))
          .reduce((acc, p) => acc + Number(p.amount || 0), 0);
        buckets.push({ label, count: monthApts.length, revenue: monthRev });
      }
    }

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return { buckets, maxCount };
  }, [chartPeriod, visibleAppointments, payments]);

  const handleSeedInitialData = async () => {
    if (!userProfile) return;
    setSeeding(true);
    try {
      await seedInitialSalonData(userProfile as UserProfile);
      await refreshPublicCatalog();
      await onRefreshAll();
      notify('success', 'Catálogo, equipa e definições iniciais publicados na base de dados.');
    } catch {
      notify('error', 'Erro ao inicializar os dados na base de dados.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">Visão Geral</h1>
          <p className="text-sm text-[#6B5E57]">
            Indicadores reais em tempo real provenientes da base de dados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefreshAll()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-white text-xs font-medium text-[#1E1916] hover:bg-[#FAF8F6] cursor-pointer self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Atualizar Dados
        </button>
      </div>

      {!hasPersistedSettings && perms.isSuperAdmin && (
        <div className="p-6 rounded-2xl bg-[#1E1916] text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-[#E5B8BE] font-medium">
              Configuração Inicial Recomendada
            </p>
            <h2 className="font-display text-2xl">
              Publicar catálogo e definições iniciais na base de dados
            </h2>
            <p className="text-xs text-[#CFC4BC] max-w-2xl">
              Os dados iniciais mostrados no website ainda estão em modo de pré-visualização. Clique abaixo para os gravar no Firestore para que possam ser editados e receber agendamentos reais.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedInitialData()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'A publicar...' : 'Publicar Dados Iniciais'}
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
          <p className="text-xs text-[#6B5E57] mb-1">Total Agendamentos</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
            {metrics.total}
          </p>
        </div>
        <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
          <p className="text-xs text-[#6B5E57] mb-1">Pendentes</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#B45309]">
            {metrics.pending}
          </p>
        </div>
        <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
          <p className="text-xs text-[#6B5E57] mb-1">Concluídos</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2D6A4F]">
            {metrics.completed}
          </p>
        </div>
        {perms.canViewCustomers && (
          <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
            <p className="text-xs text-[#6B5E57] mb-1">Clientes Registados</p>
            <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
              {customersCount}
            </p>
          </div>
        )}
        <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
          <p className="text-xs text-[#6B5E57] mb-1">
            {perms.canViewFinancials ? 'Receita Registada' : 'Profissionais Ativos'}
          </p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
            {perms.canViewFinancials
              ? formatCurrency(metrics.confirmedRevenue, settings.currency)
              : metrics.activeStaff}
          </p>
        </div>
      </div>

      {/* Charts + Top Services */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E6DDD6] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-semibold text-[#1E1916]">
                Evolução de Atendimentos
              </h2>
              <p className="text-xs text-[#6B5E57]">
                Contagem real de marcações ativas por período
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[#FAF8F6] border border-[#E6DDD6] p-1 rounded-lg">
              {(
                [
                  { id: 'daily', label: 'Diário' },
                  { id: 'weekly', label: 'Semanal' },
                  { id: 'monthly', label: 'Mensal' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartPeriod(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    chartPeriod === tab.id
                      ? 'bg-white text-[#1E1916] shadow-xs'
                      : 'text-[#6B5E57] hover:text-[#1E1916]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 flex items-end gap-3 pt-4 border-b border-[#E6DDD6] pb-3">
            {chartSeries.buckets.map((bucket) => {
              const pct = Math.round((bucket.count / chartSeries.maxCount) * 100);
              return (
                <div
                  key={bucket.label}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                >
                  <span className="font-mono-tabular text-xs text-[#1E1916]">
                    {bucket.count}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-[#FAF8F6] rounded-t-md overflow-hidden">
                    <div
                      style={{ height: `${Math.max(pct, bucket.count > 0 ? 12 : 4)}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        bucket.count > 0 ? 'bg-[#C27D84]' : 'bg-[#E6DDD6]'
                      }`}
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#6B5E57]">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DDD6] rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#1E1916] mb-1">
            Serviços Mais Procurados
          </h2>
          <p className="text-xs text-[#6B5E57] mb-5">
            Com base nos agendamentos registados
          </p>
          {topServices.length === 0 ? (
            <p className="text-sm text-[#6B5E57] py-6">
              Ainda não existem agendamentos registados.
            </p>
          ) : (
            <ul className="space-y-3.5">
              {topServices.map((item, idx) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 pb-3 border-b border-[#E6DDD6] last:border-0 last:pb-0"
                >
                  <span className="text-sm text-[#1E1916] truncate">
                    <span className="font-mono-tabular text-xs text-[#A8646B] mr-2">
                      0{idx + 1}.
                    </span>
                    {item.name}
                  </span>
                  <span className="font-mono-tabular text-xs font-medium text-[#6B5E57] shrink-0">
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
