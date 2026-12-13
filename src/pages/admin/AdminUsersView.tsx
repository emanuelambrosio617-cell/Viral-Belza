import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  deleteUserBySuperAdmin,
  updateUserAccountByAdmin,
  upsertStaffInvite,
} from '../../lib/salonApi';
import {
  type AccountStatus,
  type AuditLog,
  type CustomPermission,
  getPermissions,
  ROLE_LABELS,
  type StaffInvite,
  type UserProfile,
  type UserRole,
} from '../../types';

interface AdminUsersViewProps {
  users: UserProfile[];
  invites: StaffInvite[];
  auditLogs: AuditLog[];
  onRefresh: () => Promise<void>;
}

export function AdminUsersView({
  users,
  invites,
  auditLogs,
  onRefresh,
}: AdminUsersViewProps) {
  const { userProfile, notify } = useSalon();
  const perms = getPermissions(userProfile);

  const [activeTab, setActiveTab] = useState<'users' | 'invites' | 'audit'>('users');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  // Invite form modal/card state
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [invEmail, setInvEmail] = useState('');
  const [invFullName, setInvFullName] = useState('');
  const [invUsername, setInvUsername] = useState('');
  const [invPhone, setInvPhone] = useState('');
  const [invSpecialty, setInvSpecialty] = useState('');
  const [invRole, setInvRole] = useState<Exclude<UserRole, 'cliente'>>('operador');
  const [invStatus, setInvStatus] = useState<AccountStatus>('active');
  const [invAdmittedAt, setInvAdmittedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [invViewFinancials, setInvViewFinancials] = useState(false);

  // Edit existing user modal state
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('operador');
  const [editStatus, setEditStatus] = useState<AccountStatus>('active');
  const [editFullName, setEditFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const [editAdmittedAt, setEditAdmittedAt] = useState('');
  const [editViewFinancials, setEditViewFinancials] = useState(false);

  // Confirm delete state
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserProfile | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        ROLE_LABELS[u.role].toLowerCase().includes(q),
    );
  }, [users, search]);

  const filteredInvites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invites.filter(
      (i) =>
        !q ||
        i.fullName.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        ROLE_LABELS[i.role].toLowerCase().includes(q),
    );
  }, [invites, search]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter(
      (l) =>
        !q ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q),
    );
  }, [auditLogs, search]);

  const canManageTargetUser = (target: UserProfile): boolean => {
    if (!userProfile) return false;
    if (target.uid === userProfile.uid) return false;
    if (perms.isSuperAdmin) return true;
    if (perms.canManageUsers) {
      return ['gestor', 'operador', 'cliente'].includes(target.role);
    }
    return false;
  };

  const openEditUser = (u: UserProfile) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditStatus(u.status);
    setEditFullName(u.fullName);
    setEditUsername(u.username);
    setEditPhone(u.phone);
    setEditSpecialty(u.specialty);
    setEditAdmittedAt(u.admittedAt || new Date().toISOString().slice(0, 10));
    setEditViewFinancials((u.customPermissions || []).includes('view_financials'));
  };

  const handleSaveInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    const allowedRole =
      !perms.isSuperAdmin && (invRole === 'super_admin' || invRole === 'admin')
        ? 'operador'
        : invRole;
    const customPermissions: CustomPermission[] =
      perms.isSuperAdmin && invViewFinancials ? ['view_financials'] : [];

    setBusy(true);
    try {
      await upsertStaffInvite(userProfile, {
        email: invEmail.trim().toLowerCase(),
        fullName: invFullName.trim(),
        username: (invUsername || invEmail.split('@')[0] || 'colaborador').trim(),
        phone: invPhone.trim(),
        photoUrl: '',
        role: allowedRole,
        customPermissions,
        specialty: invSpecialty.trim(),
        status: invStatus,
        admittedAt: invAdmittedAt,
      });
      notify('success', `Convite de acesso provisionado para ${invEmail.trim().toLowerCase()}.`);
      setShowInviteForm(false);
      setInvEmail('');
      setInvFullName('');
      setInvUsername('');
      setInvPhone('');
      setInvSpecialty('');
      setInvRole('operador');
      setInvViewFinancials(false);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao guardar colaborador.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !editingUser) return;

    const customPermissions: CustomPermission[] = perms.isSuperAdmin
      ? editViewFinancials
        ? ['view_financials']
        : []
      : editingUser.customPermissions || [];

    setBusy(true);
    try {
      await updateUserAccountByAdmin(userProfile, editingUser, {
        role: editRole,
        status: editStatus,
        customPermissions,
        fullName: editFullName.trim(),
        username: editUsername.trim(),
        phone: editPhone.trim(),
        specialty: editSpecialty.trim(),
        admittedAt: editAdmittedAt,
      });
      notify('success', `Conta de ${editFullName} atualizada.`);
      setEditingUser(null);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao atualizar utilizador.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userProfile || !confirmDeleteUser || !perms.isSuperAdmin) return;
    setBusy(true);
    try {
      await deleteUserBySuperAdmin(userProfile, confirmDeleteUser.uid, confirmDeleteUser.email);
      notify('success', `Utilizador ${confirmDeleteUser.email} eliminado.`);
      setConfirmDeleteUser(null);
      await onRefresh();
    } catch {
      notify('error', 'Erro ao eliminar utilizador.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#1E1916]">
            Utilizadores &amp; Permissões
          </h1>
          <p className="text-sm text-[#6B5E57]">
            Controlo de acessos RBAC, aprovisionamento de colaboradores e registo de auditoria.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowInviteForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer self-start whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          Provisionar Colaborador
        </button>
      </div>

      {/* Provision Collaborator Form */}
      {showInviteForm && (
        <form
          onSubmit={handleSaveInvite}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
            <div>
              <h2 className="font-display text-2xl text-[#1E1916]">
                Provisionar Acesso de Colaborador
              </h2>
              <p className="text-xs text-[#6B5E57]">
                Quando este email iniciar sessão com Google, receberá automaticamente a função e permissões atribuídas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInviteForm(false)}
              className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Email Google *</label>
              <input
                type="email"
                required
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="colaborador@gmail.com"
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Nome Completo *</label>
              <input
                type="text"
                required
                minLength={2}
                value={invFullName}
                onChange={(e) => setInvFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Função / Perfil *</label>
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as Exclude<UserRole, 'cliente'>)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              >
                <option value="operador">Operador (agenda atribuída)</option>
                <option value="gestor">Gestor (agendamentos, clientes, mensagens)</option>
                {perms.isSuperAdmin && (
                  <>
                    <option value="admin">Administrador (operação, equipa e catálogo)</option>
                    <option value="super_admin">Super Admin (acesso total)</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Username</label>
              <input
                type="text"
                value={invUsername}
                onChange={(e) => setInvUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Telemóvel</label>
              <input
                type="tel"
                value={invPhone}
                onChange={(e) => setInvPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Especialidade</label>
              <input
                type="text"
                value={invSpecialty}
                onChange={(e) => setInvSpecialty(e.target.value)}
                placeholder="Ex.: Cabeleireiro / Esteticista"
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Data de Admissão</label>
              <input
                type="date"
                value={invAdmittedAt}
                onChange={(e) => setInvAdmittedAt(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Estado</label>
              <select
                value={invStatus}
                onChange={(e) => setInvStatus(e.target.value as AccountStatus)}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              >
                <option value="active">Ativo</option>
                <option value="suspended">Suspenso</option>
              </select>
            </div>
            {perms.isSuperAdmin && (
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#1E1916]">
                  <input
                    type="checkbox"
                    checked={invViewFinancials}
                    onChange={(e) => setInvViewFinancials(e.target.checked)}
                  />
                  Conceder acesso financeiro (view_financials)
                </label>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowInviteForm(false)}
              className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              {busy ? 'A guardar...' : 'Guardar Pré-Registo'}
            </button>
          </div>
        </form>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#E6DDD6] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              activeTab === 'users'
                ? 'bg-[#1E1916] text-white'
                : 'bg-[#FAF8F6] text-[#6B5E57] hover:text-[#1E1916]'
            }`}
          >
            Contas Ativas ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invites')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              activeTab === 'invites'
                ? 'bg-[#1E1916] text-white'
                : 'bg-[#FAF8F6] text-[#6B5E57] hover:text-[#1E1916]'
            }`}
          >
            Convites &amp; Pré-Registos ({invites.length})
          </button>
          {perms.canViewAuditLogs && (
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#1E1916] text-white'
                  : 'bg-[#FAF8F6] text-[#6B5E57] hover:text-[#1E1916]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Registos de Auditoria ({auditLogs.length})
            </button>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6B5E57] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs"
          />
        </div>
      </div>

      {/* Tab 1: Active Users */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
          {filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B5E57]">
              Nenhum utilizador encontrado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                    <th className="py-3 px-4 font-semibold">Utilizador</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Função</th>
                    <th className="py-3 px-4 font-semibold">Permissões Extra</th>
                    <th className="py-3 px-4 font-semibold">Estado</th>
                    <th className="py-3 px-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DDD6]">
                  {filteredUsers.map((u) => {
                    const editable = canManageTargetUser(u);
                    return (
                      <tr key={u.uid} className="hover:bg-[#FAF8F6]/70">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#1E1916]">{u.fullName}</p>
                          <p className="text-[11px] text-[#6B5E57]">
                            @{u.username} {u.specialty ? `· ${u.specialty}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[#6B5E57]">{u.email}</td>
                        <td className="py-3 px-4 font-medium text-[#1E1916]">
                          {ROLE_LABELS[u.role]}
                        </td>
                        <td className="py-3 px-4 text-[#6B5E57]">
                          {u.role === 'super_admin'
                            ? 'Acesso Total'
                            : (u.customPermissions || []).includes('view_financials')
                              ? 'Módulo Financeiro'
                              : 'Padrão da função'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={
                              u.status === 'active' ? 'text-[#2D6A4F] font-medium' : 'text-[#9B2226] font-medium'
                            }
                          >
                            {u.status === 'active' ? 'Ativo' : 'Suspenso'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {editable ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditUser(u)}
                                className="p-1.5 rounded border border-[#E6DDD6] hover:border-[#C27D84] cursor-pointer"
                                title="Editar permissões"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {perms.isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUser(u)}
                                  className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                                  title="Eliminar conta"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-[11px] text-[#6B5E57]">
                              {u.uid === userProfile?.uid ? 'A sua conta' : 'Protegido'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Staff Invites */}
      {activeTab === 'invites' && (
        <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
          {filteredInvites.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B5E57]">
              Ainda não existem convites ou pré-registos de colaboradores.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                    <th className="py-3 px-4 font-semibold">Nome</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Função</th>
                    <th className="py-3 px-4 font-semibold">Admissão</th>
                    <th className="py-3 px-4 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DDD6]">
                  {filteredInvites.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#FAF8F6]/70">
                      <td className="py-3 px-4 font-medium text-[#1E1916]">
                        {inv.fullName}
                        {inv.specialty && (
                          <span className="block text-[11px] text-[#6B5E57] font-normal">
                            {inv.specialty}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#6B5E57]">{inv.email}</td>
                      <td className="py-3 px-4 font-medium text-[#1E1916]">
                        {ROLE_LABELS[inv.role]}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-[#6B5E57]">
                        {inv.admittedAt}
                      </td>
                      <td className="py-3 px-4">
                        <span className={inv.status === 'active' ? 'text-[#2D6A4F]' : 'text-[#9B2226]'}>
                          {inv.status === 'active' ? 'Ativo' : 'Suspenso'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Audit Logs (Super Admin Only) */}
      {activeTab === 'audit' && perms.canViewAuditLogs && (
        <div className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden">
          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B5E57]">
              Sem registos de auditoria disponíveis.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F6] border-b border-[#E6DDD6] text-[#6B5E57]">
                    <th className="py-3 px-4 font-semibold">Autor</th>
                    <th className="py-3 px-4 font-semibold">Perfil</th>
                    <th className="py-3 px-4 font-semibold">Ação</th>
                    <th className="py-3 px-4 font-semibold">Alvo</th>
                    <th className="py-3 px-4 font-semibold">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DDD6]">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAF8F6]/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#1E1916]">{log.actorName}</p>
                        <p className="text-[11px] text-[#6B5E57]">{log.actorEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-[#6B5E57]">{log.actorRole}</td>
                      <td className="py-3 px-4 font-mono-tabular text-[11px] font-medium text-[#1E1916]">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-[11px] text-[#6B5E57]">
                        {log.targetType}
                      </td>
                      <td className="py-3 px-4 text-[#1E1916]">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DDD6]">
              <div>
                <h2 className="font-display text-2xl text-[#1E1916]">Editar Utilizador</h2>
                <p className="text-xs text-[#6B5E57]">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveUserEdit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Username</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Função RBAC</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  >
                    <option value="cliente">Cliente</option>
                    <option value="operador">Operador</option>
                    <option value="gestor">Gestor</option>
                    {perms.isSuperAdmin && (
                      <>
                        <option value="admin">Administrador</option>
                        <option value="super_admin">Super Admin</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Estado da Conta</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  >
                    <option value="active">Ativo</option>
                    <option value="suspended">Suspenso</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Telemóvel</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Admissão</label>
                  <input
                    type="date"
                    value={editAdmittedAt}
                    onChange={(e) => setEditAdmittedAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Especialidade</label>
                <input
                  type="text"
                  value={editSpecialty}
                  onChange={(e) => setEditSpecialty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
                />
              </div>

              {perms.isSuperAdmin && editRole !== 'super_admin' && editRole !== 'cliente' && (
                <label className="flex items-center gap-2 p-3 rounded-lg bg-[#FAF8F6] border border-[#E6DDD6] text-xs">
                  <input
                    type="checkbox"
                    checked={editViewFinancials}
                    onChange={(e) => setEditViewFinancials(e.target.checked)}
                  />
                  Conceder acesso ao Módulo Financeiro (view_financials)
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
                >
                  {busy ? 'A guardar...' : 'Guardar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-white rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#1E1916]">Eliminar Utilizador</h2>
            <p className="text-xs text-[#6B5E57] leading-relaxed">
              Tem a certeza que deseja eliminar permanentemente a conta de{' '}
              <strong className="text-[#1E1916]">{confirmDeleteUser.fullName}</strong> (
              {confirmDeleteUser.email})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteUser(null)}
                className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteUser()}
                className="px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-medium cursor-pointer"
              >
                {busy ? 'A eliminar...' : 'Confirmar Eliminação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
