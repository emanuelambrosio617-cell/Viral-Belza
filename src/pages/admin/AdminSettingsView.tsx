import React, { useEffect, useState } from 'react';
import { Lock, Save, Upload } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { useSalon } from '../../context/SalonContext';
import { DEFAULT_FINANCIAL_SETTINGS } from '../../data/defaults';
import { optimizeImageFile } from '../../lib/imageOptimizer';
import {
  fetchFinancialSettings,
  saveBusinessSettings,
  saveFinancialSettings,
  updateOwnProfile,
} from '../../lib/salonApi';
import {
  type BusinessSettings,
  type FinancialSettings,
  ROLE_LABELS,
} from '../../types';

export function AdminSettingsView() {
  const { settings, userProfile, refreshPublicCatalog, notify } = useSalon();
  const [form, setForm] = useState<BusinessSettings>(settings);
  const [finForm, setFinForm] = useState<FinancialSettings>(DEFAULT_FINANCIAL_SETTINGS);
  const [tab, setTab] = useState<'general' | 'about' | 'bank'>('general');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    let active = true;
    void fetchFinancialSettings()
      .then((data) => {
        if (active) setFinForm(data);
      })
      .catch(() => {
        // Ignore if not loaded yet
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogoUpload = async (file: File) => {
    try {
      const optimized = await optimizeImageFile(file, 600);
      setForm((prev) => ({ ...prev, logoUrl: optimized }));
      notify('success', 'Logótipo otimizado com sucesso.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao processar logótipo.');
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setBusy(true);
    try {
      await saveBusinessSettings(userProfile, {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        cancellationHoursRule: Number(form.cancellationHoursRule),
      });
      await refreshPublicCatalog();
      notify('success', 'Configurações do website e salão guardadas.');
    } catch {
      notify('error', 'Erro ao guardar configurações.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFinancial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setBusy(true);
    try {
      await saveFinancialSettings(userProfile, finForm);
      notify('success', 'Dados bancários e fiscais guardados com segurança.');
    } catch {
      notify('error', 'Erro ao guardar dados bancários.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-[#1E1916]">Configurações &amp; Banco</h1>
        <p className="text-sm text-[#6B5E57]">
          Acesso exclusivo do Super Admin para identidade da marca, contactos, textos do website e dados bancários.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 bg-white border border-[#E6DDD6] p-2 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('general')}
          className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'general' ? 'bg-[#1E1916] text-white' : 'text-[#6B5E57] hover:text-[#1E1916]'
          }`}
        >
          Identidade, Contactos &amp; Mapa
        </button>
        <button
          type="button"
          onClick={() => setTab('about')}
          className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'about' ? 'bg-[#1E1916] text-white' : 'text-[#6B5E57] hover:text-[#1E1916]'
          }`}
        >
          Conteúdo “Sobre Nós”
        </button>
        <button
          type="button"
          onClick={() => setTab('bank')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
            tab === 'bank' ? 'bg-[#1E1916] text-white' : 'text-[#6B5E57] hover:text-[#1E1916]'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          Dados Bancários &amp; IBAN
        </button>
      </div>

      {tab === 'general' && (
        <form
          onSubmit={handleSaveBusiness}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-5 text-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nome do Salão *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Slogan / Tagline</label>
              <input
                type="text"
                maxLength={200}
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Descrição Institucional</label>
            <textarea
              rows={2}
              maxLength={1500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Carregar Logótipo (opcional)
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleLogoUpload(f);
                }}
              />
            </label>
            {form.logoUrl && (
              <SafeImage src={form.logoUrl} alt="Logótipo" className="h-10 w-auto rounded" />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Morada</label>
              <input
                type="text"
                maxLength={300}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Cidade / País</label>
              <input
                type="text"
                maxLength={120}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Latitude (Mapa)</label>
              <input
                type="number"
                step="0.000001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Longitude (Mapa)</label>
              <input
                type="number"
                step="0.000001"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Telefone</label>
              <input
                type="text"
                maxLength={40}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp (com indicativo)</label>
              <input
                type="text"
                maxLength={40}
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="+351910000000"
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email de Contacto</label>
              <input
                type="email"
                maxLength={160}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Instagram URL</label>
              <input
                type="url"
                maxLength={300}
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Facebook URL</label>
              <input
                type="url"
                maxLength={300}
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">TikTok URL</label>
              <input
                type="url"
                maxLength={300}
                value={form.tiktokUrl}
                onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Horário de Funcionamento</label>
              <input
                type="text"
                maxLength={500}
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Moeda (Ex.: EUR, AOA, BRL)</label>
              <input
                type="text"
                maxLength={10}
                required
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Aviso de Agendamento</label>
              <input
                type="text"
                maxLength={600}
                value={form.bookingNotice}
                onChange={(e) => setForm({ ...form, bookingNotice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Cancelamento (horas antes)</label>
              <input
                type="number"
                min={0}
                max={168}
                value={form.cancellationHoursRule}
                onChange={(e) =>
                  setForm({ ...form, cancellationHoursRule: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {busy ? 'A guardar...' : 'Guardar Configurações'}
            </button>
          </div>
        </form>
      )}

      {tab === 'about' && (
        <form
          onSubmit={handleSaveBusiness}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
        >
          <div>
            <label className="block text-xs font-medium mb-1">História do Salão</label>
            <textarea
              rows={4}
              maxLength={3000}
              value={form.aboutStory}
              onChange={(e) => setForm({ ...form, aboutStory: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Missão</label>
              <textarea
                rows={3}
                maxLength={1000}
                value={form.aboutMission}
                onChange={(e) => setForm({ ...form, aboutMission: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Visão</label>
              <textarea
                rows={3}
                maxLength={1000}
                value={form.aboutVision}
                onChange={(e) => setForm({ ...form, aboutVision: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Valores</label>
            <textarea
              rows={2}
              maxLength={1500}
              value={form.aboutValues}
              onChange={(e) => setForm({ ...form, aboutValues: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Filosofia de Atendimento</label>
            <textarea
              rows={2}
              maxLength={1500}
              value={form.aboutPhilosophy}
              onChange={(e) => setForm({ ...form, aboutPhilosophy: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Diferenciais da Marca (um por linha)
            </label>
            <textarea
              rows={4}
              maxLength={1500}
              value={form.aboutDifferentials}
              onChange={(e) => setForm({ ...form, aboutDifferentials: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#C27D84] text-white text-xs font-medium hover:bg-[#A8646B] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {busy ? 'A guardar...' : 'Guardar Página Sobre Nós'}
            </button>
          </div>
        </form>
      )}

      {tab === 'bank' && (
        <form
          onSubmit={handleSaveFinancial}
          className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm max-w-2xl"
        >
          <p className="text-xs text-[#6B5E57] leading-relaxed">
            Estes dados são protegidos pelas regras de segurança do Firestore e só podem ser visualizados ou alterados pelo Super Admin.
          </p>
          <div>
            <label className="block text-xs font-medium mb-1">IBAN</label>
            <input
              type="text"
              maxLength={64}
              value={finForm.iban}
              onChange={(e) => setFinForm({ ...finForm, iban: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Banco</label>
              <input
                type="text"
                maxLength={120}
                value={finForm.bankName}
                onChange={(e) => setFinForm({ ...finForm, bankName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Titular da Conta</label>
              <input
                type="text"
                maxLength={160}
                value={finForm.accountHolder}
                onChange={(e) => setFinForm({ ...finForm, accountHolder: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">SWIFT / BIC</label>
              <input
                type="text"
                maxLength={32}
                value={finForm.swiftBic}
                onChange={(e) => setFinForm({ ...finForm, swiftBic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">NIF / NIPC</label>
              <input
                type="text"
                maxLength={40}
                value={finForm.taxId}
                onChange={(e) => setFinForm({ ...finForm, taxId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6] font-mono-tabular"
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {busy ? 'A guardar...' : 'Guardar Dados Bancários'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function AdminProfileView() {
  const { userProfile, refreshUserProfile, notify } = useSalon();
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [username, setUsername] = useState(userProfile?.username || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [specialty, setSpecialty] = useState(userProfile?.specialty || '');
  const [photoUrl, setPhotoUrl] = useState(userProfile?.photoUrl || '');
  const [busy, setBusy] = useState(false);

  if (!userProfile) return null;

  const handlePhoto = async (file: File) => {
    try {
      const optimized = await optimizeImageFile(file, 600);
      setPhotoUrl(optimized);
      notify('success', 'Fotografia de perfil otimizada.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateOwnProfile(userProfile, {
        fullName: fullName.trim(),
        username: username.trim(),
        phone: phone.trim(),
        specialty: specialty.trim(),
        photoUrl,
      });
      await refreshUserProfile();
      notify('success', 'O seu perfil foi atualizado.');
    } catch {
      notify('error', 'Erro ao atualizar perfil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-3xl text-[#1E1916]">O Meu Perfil</h1>
        <p className="text-sm text-[#6B5E57]">
          Consulte o seu nível de acesso e atualize os seus dados pessoais.
        </p>
      </div>

      <div className="bg-white border border-[#E6DDD6] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <p className="text-[#6B5E57]">Conta Google associada</p>
          <p className="font-medium text-sm text-[#1E1916]">{userProfile.email}</p>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-[#6B5E57]">Função</p>
            <p className="font-semibold text-[#A8646B]">{ROLE_LABELS[userProfile.role]}</p>
          </div>
          <div>
            <p className="text-[#6B5E57]">Admissão</p>
            <p className="font-mono-tabular text-[#1E1916]">{userProfile.admittedAt}</p>
          </div>
          <div>
            <p className="text-[#6B5E57]">Estado</p>
            <p className="text-[#2D6A4F] font-medium">
              {userProfile.status === 'active' ? 'Ativo' : 'Suspenso'}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E6DDD6] rounded-2xl p-6 space-y-4 text-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Nome Completo *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Telemóvel</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Especialidade</label>
            <input
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E6DDD6]"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-xs font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Atualizar fotografia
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
          {photoUrl && (
            <SafeImage
              src={photoUrl}
              alt={fullName}
              className="w-10 h-10 rounded-full object-cover border border-[#E6DDD6]"
            />
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#1E1916] text-white text-xs font-medium cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {busy ? 'A guardar...' : 'Guardar Perfil'}
          </button>
        </div>
      </form>
    </div>
  );
}
