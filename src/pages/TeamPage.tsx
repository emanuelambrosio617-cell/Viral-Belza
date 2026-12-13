import React from 'react';
import { Calendar } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useSalon } from '../context/SalonContext';

export function TeamPage({ onBookEmployee }: { onBookEmployee: (employeeId: string) => void }) {
  const { employees, services, settings } = useSalon();
  const activeEmployees = employees.filter((e) => e.status === 'active');

  const getServiceNames = (serviceIds: string[]) => {
    return serviceIds
      .map((id) => services.find((s) => s.id === id)?.name)
      .filter(Boolean) as string[];
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
      <div className="max-w-2xl mb-12">
        <p className="text-xs tracking-widest uppercase text-[#A8646B] font-medium mb-2">
          Equipa Especializada
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#1E1916] mb-4">
          Os profissionais do {settings.brandName}
        </h1>
        <p className="text-base text-[#6B5E57] leading-relaxed">
          Uma equipa multidisciplinar dedicada à técnica, formação contínua e cuidado individualizado.
        </p>
      </div>

      {activeEmployees.length === 0 ? (
        <div className="p-12 text-center bg-white border border-[#E6DDD6] rounded-2xl">
          <p className="font-display text-2xl text-[#1E1916]">
            Nenhum profissional publicado de momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {activeEmployees.map((emp) => {
            const linkedServices = getServiceNames(emp.serviceIds || []);
            return (
              <article
                key={emp.id}
                className="bg-white border border-[#E6DDD6] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[3/4] bg-[#F3EDE8] overflow-hidden">
                  <SafeImage
                    src={emp.photoUrl}
                    alt={emp.fullName}
                    fallbackTitle={emp.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#6B5E57] mb-1.5">
                    <span className="text-[#A8646B] font-medium">{emp.specialty}</span>
                    <span aria-hidden="true">·</span>
                    <span className={emp.available ? 'text-[#2D6A4F]' : 'text-[#9B2226]'}>
                      {emp.available ? 'Disponível' : 'Agenda fechada'}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-medium text-[#1E1916] mb-3">
                    {emp.fullName}
                  </h2>
                  <p className="text-sm text-[#6B5E57] leading-relaxed mb-5 flex-1">
                    {emp.bio}
                  </p>

                  {linkedServices.length > 0 && (
                    <div className="mb-5 pt-4 border-t border-[#E6DDD6]">
                      <p className="text-xs font-semibold text-[#1E1916] mb-1.5">
                        Serviços associados
                      </p>
                      <p className="text-xs text-[#6B5E57] leading-relaxed">
                        {linkedServices.join(' · ')}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E6DDD6]">
                    <span className="font-mono-tabular text-xs text-[#6B5E57]">
                      {emp.startHour} – {emp.endHour}
                    </span>
                    <button
                      type="button"
                      disabled={!emp.available}
                      onClick={() => onBookEmployee(emp.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E1916] text-white text-xs font-medium hover:bg-[#332B27] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Agendar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
