import React, { useMemo, useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { recordExpense, recordPayment } from '../../lib/salonApi';
import {
  type Appointment,
  APPOINTMENT_STATUS_LABELS,
  type Expense,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  formatCurrency,
  getPermissions,
  type Payment,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from '../../types';

interface AdminReportsViewProps {
  mode: 'operational' | 'financial';
  appointments: Appointment[];
  payments: Payment[];
  expenses: Expense[];
  onRefresh: () => Promise<void>;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminReportsView({
  mode,
  appointments,
  payments,
  expenses,
  onRefresh,
}: AdminReportsViewProps) {
  const { userProfile, settings, notify } = useSalon();
  const perms = getPermissions(userProfile);

  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [periodMode, setPeriodMode] = useState<'month' | 'year' | 'all'>('month');

  // Record standalone payment modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payCustomer, setPayCustomer] = useState('');
  const [payService, setPayService] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('multibanco');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState('');

  // Record expense modal
  const [showExpModal, setShowExpModal] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('produtos');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedYear = selectedMonth.slice(0, 4);

  const matchesPeriod = (dateStr: string) => {
    if (periodMode === 'all') return true;
    if (periodMode === 'year') return dateStr.startsWith(selectedYear);
    return dateStr.startsWith(selectedMonth);
  };

  // --- Operational Metrics ---
  const filteredAppointments = useMemo(
    () => appointments.filter((a) => matchesPeriod(a.date)),
    [appointments, periodMode, selectedMonth, selectedYear],
  );

  const opBreakdown = useMemo(() => {
    const byStatus: Record<string, number> = {
      pendente: 0,
      confirmado: 0,
      em_atendimento: 0,
      concluido: 0,
      cancelado: 0,
    };
    const byStaff: Record<string, { name: string; total: number; completed: number; value: number }> = {};
    let estimatedTotal = 0;

    for (const apt of filteredAppointments) {
      byStatus[apt.status] = (byStatus[apt.status] || 0) + 1;
      if (apt.status !== 'cancelado') {
        estimatedTotal += Number(apt.servicePrice || 0);
      }
      if (!byStaff[apt.employeeName]) {
        byStaff[apt.employeeName] = { name: apt.employeeName, total: 0, completed: 0, value: 0 };
      }
      if (apt.status !== 'cancelado') {
        byStaff[apt.employeeName].total += 1;
        byStaff[apt.employeeName].value += Number(apt.servicePrice || 0);
      }
      if (apt.status === 'concluido') {
        byStaff[apt.employeeName].completed += 1;
      }
    }

    return {
      byStatus,
      byStaff: Object.values(byStaff).sort((a, b) => b.total - a.total),
      estimatedTotal,
    };
  }, [filteredAppointments]);

  // --- Financial Metrics (Only if perms.canViewFinancials) ---
  const filteredPayments = useMemo(
    () => payments.filter((p) => matchesPeriod(p.paidAt)),
    [payments, periodMode, selectedMonth, selectedYear],
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((ex) => matchesPeriod(ex.date)),
    [expenses, periodMode, selectedMonth, selectedYear],
  );

  const financialTotals = useMemo(() => {
    const totalRevenue = filteredPayments
      .filter((p) => p.status === 'confirmado')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalExpenses = filteredExpenses.reduce((sum, ex) => sum + Number(ex.amount || 0), 0);
    return {
      totalRevenue,
      totalExpenses,
      netBalance: totalRevenue - totalExpenses,
    };
  }, [filteredPayments, filteredExpenses]);

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setBusy(true);
    try {
      await recordPayment(userProfile, {
        appointmentId: '',
        referenceCode: 'AVULSO',
        customerName: payCustomer.trim(),
        serviceName: payService.trim(),
        amount: Number(payAmount),
        method: payMethod,
        notes: payNotes.trim(),
        paidAt: payDate,
      });
      notify('success', 'Pagamento registado com sucesso.');
      setShowPayModal(false);
      setPayCustomer('');
      setPayService('');
      setPayAmount('');
      setPayNotes('');
      await onRefresh();
    } catch {
      notify('error', 'Erro ao registar pagamento.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setBusy(true);
    try {
      await recordExpense(userProfile, {
        description: expDesc.trim(),
        category: expCategory,
        amount: Number(expAmount),
        date: expDate,
        notes: expNotes.trim(),
      });
      notify('success', 'Despesa registada com sucesso.');
      setShowExpModal(false);
      setExpDesc('');
      setExpAmount('');
      setExpNotes('');
      await onRefresh();
    } catch {
      notify('error', 'Erro ao registar despesa.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportFinancialCsv = () => {
    const headers = ['Tipo', 'Data', 'Descrição / Serviço', 'Cliente / Categoria', 'Método', 'Valor'];
    const rows: (string | number)[][] = [
      ...filteredPayments.map((p) => [
        'Receita',
        p.paidAt,
        p.serviceName,
        p.customerName,
        PAYMENT_METHOD_LABELS[p.method],
        p.amount.toFixed(2),
      ]),
      ...filteredExpenses.map((e) => [
        'Despesa',
        e.date,
        e.description,
        EXPENSE_CATEGORY_LABELS[e.category],
        '—',
        `-${e.amount.toFixed(2)}`,
      ]),
    ];
    downloadCsv(`relatorio-financeiro-${periodMode === 'all' ? 'geral' : selectedMonth}.csv`, headers, rows);
    notify('success', 'Ficheiro CSV exportado.');
  };

  const handleExportOperationalCsv = () => {
    const headers = ['Referência', 'Data', 'Hora', 'Cliente', 'Serviço', 'Profissional', 'Estado', 'Valor Estimado'];
    const rows = filteredAppointments.map((a) => [
      a.referenceCode,
      a.date,
      a.startTime,
      a.customerName,
      a.serviceName,
      a.employeeName,
      APPOINTMENT_STATUS_LABELS[a.status],
      a.servicePrice.toFixed(2),
    ]);
    downloadCsv(`relatorio-operacional-${periodMode === 'all' ? 'geral' : selectedMonth}.csv`, headers, rows);
    notify('success', 'Relatório operacional exportado.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">
            {mode === 'financial' ? 'Módulo Financeiro' : 'Relatórios Operacionais'}
          </h1>
          <p className="text-sm text-[#6B5E57]">
            {mode === 'financial'
              ? 'Receitas confirmadas, despesas, balanço líquido e exportação contabilística.'
              : 'Desempenho operacional de marcações, estados e produtividade da equipa.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white border border-[#E6DDD6] p-1 rounded-lg">
            {(
              [
                { id: 'month', label: 'Mensal' },
                { id: 'year', label: 'Anual' },
                { id: 'all', label: 'Todo o histórico' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriodMode(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  periodMode === opt.id
                    ? 'bg-[#1E1916] text-white'
                    : 'text-[#6B5E57] hover:text-[#1E1916]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {periodMode !== 'all' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E6DDD6] bg-white text-xs font-mono-tabular"
            />
          )}
          <button
            type="button"
            onClick={mode === 'financial' ? handleExportFinancialCsv : handleExportOperationalCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-white text-xs font-medium text-[#1E1916] hover:bg-[#FAF8F6] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* OPERATIONAL MODE */}
      {mode === 'operational' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
              <p className="text-xs text-[#6B5E57] mb-1">Total Marcações</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
                {filteredAppointments.length}
              </p>
            </div>
            <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
              <p className="text-xs text-[#6B5E57] mb-1">Pendentes / Confirmados</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
                {opBreakdown.byStatus.pendente + opBreakdown.byStatus.confirmado}
              </p>
            </div>
            <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
              <p className="text-xs text-[#6B5E57] mb-1">Concluídos</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#2D6A4F]">
                {opBreakdown.byStatus.concluido}
              </p>
            </div>
            <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
              <p className="text-xs text-[#6B5E57] mb-1">Cancelados</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#9B2226]">
                {opBreakdown.byStatus.cancelado}
              </p>
            </div>
            <div className="p-5 bg-white border border-[#E6DDD6] rounded-xl">
              <p className="text-xs text-[#6B5E57] mb-1">Volume Estimado</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1E1916]">
                {formatCurrency(opBreakdown.estimatedTotal, settings.currency)}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6DDD6]">
              <h2 className="text-base font-semibold text-[#1E1916]">
                Produtividade por Profissional
              </h2>
            </div>
            {opBreakdown.byStaff.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#6B5E57]">
                Sem dados operacionais para o período selecionado.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                      <th className="py-3 px-6 font-semibold">Profissional</th>
                      <th className="py-3 px-6 font-semibold text-right">Agendamentos Ativos</th>
                      <th className="py-3 px-6 font-semibold text-right">Concluídos</th>
                      <th className="py-3 px-6 font-semibold text-right">Valor Estimado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DDD6]">
                    {opBreakdown.byStaff.map((row) => (
                      <tr key={row.name}>
                        <td className="py-3 px-6 font-medium text-[#1E1916]">{row.name}</td>
                        <td className="py-3 px-6 font-mono-tabular text-right">{row.total}</td>
                        <td className="py-3 px-6 font-mono-tabular text-right text-[#2D6A4F]">
                          {row.completed}
                        </td>
                        <td className="py-3 px-6 font-mono-tabular text-right">
                          {formatCurrency(row.value, settings.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* FINANCIAL MODE */}
      {mode === 'financial' && perms.canViewFinancials && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPayModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registar Receita / Pagamento
            </button>
            <button
              type="button"
              onClick={() => setShowExpModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1E1916] text-white text-xs font-medium hover:bg-[#332B27] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registar Despesa
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 bg-white border border-[#E6DDD6] rounded-2xl">
              <p className="text-xs text-[#6B5E57] mb-1">Receitas Confirmadas</p>
              <p className="font-mono-tabular text-3xl font-semibold text-[#2D6A4F]">
                {formatCurrency(financialTotals.totalRevenue, settings.currency)}
              </p>
            </div>
            <div className="p-6 bg-white border border-[#E6DDD6] rounded-2xl">
              <p className="text-xs text-[#6B5E57] mb-1">Despesas Registadas</p>
              <p className="font-mono-tabular text-3xl font-semibold text-[#9B2226]">
                {formatCurrency(financialTotals.totalExpenses, settings.currency)}
              </p>
            </div>
            <div className="p-6 bg-white border border-[#E6DDD6] rounded-2xl">
              <p className="text-xs text-[#6B5E57] mb-1">Saldo Líquido do Período</p>
              <p
                className={`font-mono-tabular text-3xl font-semibold ${
                  financialTotals.netBalance >= 0 ? 'text-[#1E1916]' : 'text-[#9B2226]'
                }`}
              >
                {formatCurrency(financialTotals.netBalance, settings.currency)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payments Table */}
            <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E6DDD6] flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1E1916]">
                  Pagamentos Recebidos ({filteredPayments.length})
                </h2>
              </div>
              {filteredPayments.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B5E57]">
                  Sem pagamentos registados neste período.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                        <th className="py-3 px-4 font-semibold">Data</th>
                        <th className="py-3 px-4 font-semibold">Cliente / Serviço</th>
                        <th className="py-3 px-4 font-semibold">Método</th>
                        <th className="py-3 px-4 font-semibold text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DDD6]">
                      {filteredPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 px-4 font-mono-tabular text-[#6B5E57]">
                            {p.paidAt.slice(0, 10)}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#1E1916]">{p.customerName}</p>
                            <p className="text-[11px] text-[#6B5E57]">
                              {p.serviceName} ({p.referenceCode || 'Avulso'})
                            </p>
                          </td>
                          <td className="py-3 px-4 text-[#6B5E57]">
                            {PAYMENT_METHOD_LABELS[p.method]}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-right font-medium text-[#2D6A4F]">
                            {formatCurrency(p.amount, settings.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Expenses Table */}
            <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E6DDD6] flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#1E1916]">
                  Despesas ({filteredExpenses.length})
                </h2>
              </div>
              {filteredExpenses.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B5E57]">
                  Sem despesas registadas neste período.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                        <th className="py-3 px-4 font-semibold">Data</th>
                        <th className="py-3 px-4 font-semibold">Descrição</th>
                        <th className="py-3 px-4 font-semibold">Categoria</th>
                        <th className="py-3 px-4 font-semibold text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DDD6]">
                      {filteredExpenses.map((ex) => (
                        <tr key={ex.id}>
                          <td className="py-3 px-4 font-mono-tabular text-[#6B5E57]">{ex.date}</td>
                          <td className="py-3 px-4 font-medium text-[#1E1916]">
                            {ex.description}
                          </td>
                          <td className="py-3 px-4 text-[#6B5E57]">
                            {EXPENSE_CATEGORY_LABELS[ex.category]}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-right font-medium text-[#9B2226]">
                            -{formatCurrency(ex.amount, settings.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Standalone Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <h2 className="font-display text-2xl text-[#1E1916]">Registar Pagamento Avulso</h2>
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePayment} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium mb-1">Nome do Cliente *</label>
                <input
                  type="text"
                  required
                  value={payCustomer}
                  onChange={(e) => setPayCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Serviço ou Produto *</label>
                <input
                  type="text"
                  required
                  value={payService}
                  onChange={(e) => setPayService(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Valor ({settings.currency}) *</label>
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
                  <label className="block text-xs font-medium mb-1">Data *</label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Método</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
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
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#C27D84] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? 'A registar...' : 'Guardar Pagamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {showExpModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <h2 className="font-display text-2xl text-[#1E1916]">Registar Despesa</h2>
              <button
                type="button"
                onClick={() => setShowExpModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateExpense} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium mb-1">Descrição *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Ex.: Reposição de colorações e champôs"
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Categoria *</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                >
                  {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Valor ({settings.currency}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Data *</label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Notas</label>
                <input
                  type="text"
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? 'A registar...' : 'Guardar Despesa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
