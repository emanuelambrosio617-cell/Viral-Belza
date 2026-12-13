import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SalonMap } from '../components/SalonMap';
import { useSalon } from '../context/SalonContext';
import { sanitizeExternalUrl } from '../lib/imageOptimizer';
import { submitContactMessage } from '../lib/salonApi';

export function ContactPage() {
  const { settings, notify } = useSalon();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const whatsappDigits = (settings.whatsapp || '').replace(/\D/g, '');
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Olá ${settings.brandName}, gostaria de falar com a equipa.`,
      )}`
    : null;

  const igHref = sanitizeExternalUrl(settings.instagramUrl);
  const fbHref = sanitizeExternalUrl(settings.facebookUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || subject.trim().length < 2 || message.trim().length < 5) {
      notify('error', 'Por favor preencha todos os campos obrigatórios corretamente.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      notify('success', 'Mensagem enviada com sucesso. Responderemos brevemente.');
    } catch {
      notify('error', 'Não foi possível enviar a mensagem. Tente novamente ou use o WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-14">
      <div className="max-w-2xl">
        <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
          Contactos &amp; Localização
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] mb-4">
          Visite o {settings.brandName}
        </h1>
        <p className="text-base text-[#6B5E57] leading-relaxed">
          Estamos disponíveis para esclarecer dúvidas sobre diagnósticos, disponibilidade de horários ou eventos especiais.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Direct Contacts */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E6DDD6] rounded-2xl p-7 space-y-6">
            <div className="flex items-start gap-3.5">
              <MapPin className="w-5 h-5 text-[#C27D84] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#1E1916] mb-1">Morada</h2>
                <p className="text-sm text-[#6B5E57] leading-relaxed">
                  {settings.address}
                  <br />
                  {settings.city}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E6DDD6]">
              <Phone className="w-5 h-5 text-[#C27D84] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#1E1916] mb-1">Telefone</h2>
                <p className="text-sm text-[#6B5E57] font-mono-tabular">{settings.phone}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E6DDD6]">
              <Mail className="w-5 h-5 text-[#C27D84] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#1E1916] mb-1">Email</h2>
                <p className="text-sm text-[#6B5E57]">{settings.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-5 border-t border-[#E6DDD6]">
              <Clock className="w-5 h-5 text-[#C27D84] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#1E1916] mb-1">
                  Horário de Funcionamento
                </h2>
                <p className="text-sm text-[#6B5E57] leading-relaxed">{settings.openingHours}</p>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E6DDD6] flex flex-wrap gap-3">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#E5B8BE]" />
                  Conversar no WhatsApp
                </a>
              )}
              {igHref && (
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg border border-[#E6DDD6] text-sm text-[#1E1916] hover:border-[#C27D84]"
                >
                  Instagram
                </a>
              )}
              {fbHref && (
                <a
                  href={fbHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-lg border border-[#E6DDD6] text-sm text-[#1E1916] hover:border-[#C27D84]"
                >
                  Facebook
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Validated Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-[#E6DDD6] rounded-2xl p-7 sm:p-9">
            <h2 className="font-display text-3xl font-medium text-[#1E1916] mb-2">
              Envie-nos uma mensagem
            </h2>
            <p className="text-sm text-[#6B5E57] mb-6">
              A sua mensagem é encaminhada diretamente para a receção do salão.
            </p>

            {sent ? (
              <div className="p-8 rounded-xl bg-[#FAF8F6] border border-[#E6DDD6] text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#2D6A4F] mx-auto" />
                <h3 className="font-display text-2xl text-[#1E1916]">Mensagem registada</h3>
                <p className="text-sm text-[#6B5E57]">
                  Obrigada pelo seu contacto. A nossa equipa responderá com a maior brevidade.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-4 py-2 rounded-lg border border-[#E6DDD6] text-xs font-medium text-[#1E1916] hover:bg-white cursor-pointer"
                >
                  Enviar nova mensagem
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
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
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                      Telemóvel
                    </label>
                    <input
                      type="tel"
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+351 9..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                      Assunto *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Ex: Dúvida sobre coloração / Noivas"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1916] mb-1.5">
                    Mensagem *
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E6DDD6] bg-[#FAF8F6] text-sm focus:bg-white focus:outline-none focus:border-[#C27D84]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-lg bg-[#C27D84] text-white text-sm font-medium hover:bg-[#A8646B] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? 'A enviar...' : 'Enviar Mensagem'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Google Map */}
      <div>
        <h2 className="font-display text-3xl font-medium text-[#1E1916] mb-5">
          Localização no Mapa
        </h2>
        <SalonMap
          brandName={settings.brandName}
          address={settings.address}
          city={settings.city}
          latitude={settings.latitude}
          longitude={settings.longitude}
          openingHours={settings.openingHours}
        />
      </div>
    </div>
  );
}
