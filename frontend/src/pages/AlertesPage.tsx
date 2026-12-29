import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Info,
  AlertOctagon,
  CheckCircle2,
  Sprout,
  Check,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Alerte } from '../types';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { TiltCard } from '../components/ui/TiltCard';

const FILTERS = [
  { id: 'TOUS', label: 'Toutes' },
  { id: 'URGENCE', label: 'Urgence' },
  { id: 'ATTENTION', label: 'Attention' },
  { id: 'INFO', label: 'Conseils' },
];

function getAlertImage(alerte: Alerte): string {
  if (alerte.culture?.imageUrl) return alerte.culture.imageUrl;
  const text = `${alerte.titre} ${alerte.type}`.toLowerCase();
  if (text.includes('arrosage') || text.includes('paillage') || text.includes('meteo')) {
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=700&auto=format&fit=crop&q=80';
}

export const AlertesPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [filterLevel, setFilterLevel] = useState<string>('TOUS');
  const [loading, setLoading] = useState(true);

  const loadAlertes = async () => {
    try {
      const endpoint = isAuthenticated ? '/alertes' : '/alertes/public';
      const res = await api.get<Alerte[]>(endpoint);
      setAlertes(res.data || []);

      if (isAuthenticated) {
        const unread = (res.data || []).filter((a) => !a.lu);
        for (const alerte of unread) {
          api.put(`/alertes/${alerte.id}/read`).catch(() => {});
        }
        if (unread.length > 0) {
          setAlertes((prev) =>
            prev.map((a) => (!a.lu ? { ...a, lu: true, dateLecture: new Date().toISOString() } : a))
          );
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlertes();
  }, [isAuthenticated]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.put(`/alertes/${id}/read`);
      setAlertes((prev) =>
        prev.map((a) => (a.id === id ? { ...a, lu: true, dateLecture: new Date().toISOString() } : a))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const filteredAlertes = alertes.filter((a) =>
    filterLevel === 'TOUS' ? true : a.niveau === filterLevel
  );

  return (
    <div className="bg-white">
      <ObliqueHero
        compact
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Alertes Agricoles"
      />

      <section
        className={`${
          isAuthenticated ? 'py-6' : 'py-14 sm:py-16'
        } bg-[#f4faf6] min-h-[60vh]`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Filtres simples animés */}
          <Reveal variant="up">
            <div className="flex flex-wrap items-center gap-2.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterLevel(f.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer border ${
                    filterLevel === f.id
                      ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs scale-105'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </Reveal>

          {/* Grille 3 colonnes visuelle (même énergie que Formations & Marché) */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 rounded-3xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : filteredAlertes.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-3 border border-slate-200/80">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Aucune alerte active</h3>
            </div>
          ) : (
            <div
              key={filterLevel}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {filteredAlertes.map((alerte, idx) => {
                const isUrgence = alerte.niveau === 'URGENCE';
                const isAttention = alerte.niveau === 'ATTENTION';

                const gradientTint = isUrgence
                  ? 'from-rose-950/90 via-rose-900/45 to-transparent'
                  : isAttention
                  ? 'from-amber-950/90 via-amber-900/40 to-transparent'
                  : 'from-[#08341d]/90 via-[#08341d]/35 to-transparent';

                const badgeStyle = isUrgence
                  ? 'bg-rose-500 text-white'
                  : isAttention
                  ? 'bg-amber-400 text-amber-950'
                  : 'bg-emerald-500 text-white';

                const IconComp = isUrgence ? AlertOctagon : isAttention ? AlertTriangle : Info;

                return (
                  <Reveal
                    key={alerte.id}
                    variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
                    delay={(idx % 6) * 75}
                  >
                  <TiltCard waveIndex={idx}>
                  <article
                    className="h-full group bg-white rounded-3xl overflow-hidden border border-slate-200/80 hover:border-emerald-400 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                  >
                    {/* Visuel photo thématique + badge niveau */}
                    <div className="relative h-44 bg-[#08341d] overflow-hidden">
                      <img
                        src={getAlertImage(alerte)}
                        alt={alerte.titre}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-90 group-hover:scale-110 transition-transform duration-700 ease-out"
                      />
                      <div className={`absolute inset-0 bg-gradient-to-t ${gradientTint}`} />

                      <span
                        className={`absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shadow-xs ${badgeStyle}`}
                      >
                        {isUrgence && (
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                          </span>
                        )}
                        <IconComp className="w-3.5 h-3.5" />
                        <span>
                          {isUrgence ? 'Urgence' : isAttention ? 'Attention' : 'Conseil'}
                        </span>
                      </span>

                      {alerte.culture && (
                        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold">
                          <Sprout className="w-3.5 h-3.5" />
                          <span>{alerte.culture.nom}</span>
                        </span>
                      )}
                    </div>

                    {/* Contenu épuré : titre parlant, détail révélé uniquement au survol */}
                    <div className="p-5 flex-1 flex flex-col gap-2">
                      <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                        {alerte.titre}
                      </h3>

                      <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-all duration-300">
                        <p className="overflow-hidden text-xs text-slate-600 leading-relaxed pt-1">
                          {alerte.message}
                        </p>
                      </div>

                      {isAuthenticated && !alerte.lu && (
                        <div className="pt-2 mt-auto">
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(alerte.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Marquer comme lue</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                  </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
