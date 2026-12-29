import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, TrendingUp, BookOpen, Bell, ArrowRight } from 'lucide-react';
import { Alerte, Culture, Formation } from '../../types';

interface AssistantExpressWidgetProps {
  cultures: Culture[];
  formations: Formation[];
  alertes: Alerte[];
}

interface AgronomicGuide {
  cycleJours: string;
  rendementHaKg: number;
  periode: string;
}

const AGRONOMIC_GUIDES: Record<string, AgronomicGuide> = {
  tomate: { cycleJours: '85 – 100 j', rendementHaKg: 25000, periode: 'Nov – Avr' },
  piment: { cycleJours: '90 – 120 j', rendementHaKg: 12000, periode: 'Oct – Mai' },
  oignon: { cycleJours: '110 – 130 j', rendementHaKg: 28000, periode: 'Nov – Mar' },
  gombo: { cycleJours: '55 – 70 j', rendementHaKg: 10000, periode: 'Toute l’année' },
};

function getGuide(cultureName: string): AgronomicGuide {
  const lower = cultureName.toLowerCase();
  if (lower.includes('tomate')) return AGRONOMIC_GUIDES.tomate;
  if (lower.includes('piment')) return AGRONOMIC_GUIDES.piment;
  if (lower.includes('oignon')) return AGRONOMIC_GUIDES.oignon;
  if (lower.includes('gombo')) return AGRONOMIC_GUIDES.gombo;
  return { cycleJours: '75 – 95 j', rendementHaKg: 15000, periode: 'Contre-saison' };
}

export const AssistantExpressWidget: React.FC<AssistantExpressWidgetProps> = ({
  cultures,
  formations,
  alertes,
}) => {
  const [selectedCultureId, setSelectedCultureId] = useState<number | null>(null);
  const [superficie, setSuperficie] = useState<number>(0.5);

  const activeCulture = useMemo(() => {
    if (selectedCultureId) {
      return cultures.find((c) => c.id === selectedCultureId) || cultures[0];
    }
    return cultures[0];
  }, [cultures, selectedCultureId]);

  const guide = useMemo(
    () => (activeCulture ? getGuide(activeCulture.nom) : AGRONOMIC_GUIDES.tomate),
    [activeCulture]
  );

  const recommendedFormation = useMemo(() => {
    if (!activeCulture) return formations[0];
    return formations.find((f) => f.culture?.id === activeCulture.id) || formations[0];
  }, [activeCulture, formations]);

  const relatedAlertes = useMemo(() => {
    if (!activeCulture) return alertes.slice(0, 2);
    return alertes
      .filter((a) => !a.culture || a.culture.id === activeCulture.id)
      .slice(0, 2);
  }, [activeCulture, alertes]);

  const rendementEstime = Math.round(guide.rendementHaKg * superficie);

  if (cultures.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-7 sm:p-10 shadow-xs space-y-8">
      {/* En-tête sobre : titre + sélecteur de culture */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08341d]">
          Estimer une récolte
        </h2>

        <div className="flex flex-wrap gap-2">
          {cultures.map((culture) => {
            const selected = activeCulture?.id === culture.id;
            return (
              <button
                key={culture.id}
                type="button"
                onClick={() => setSelectedCultureId(culture.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer border ${
                  selected
                    ? 'bg-[#08341d] text-white border-[#08341d]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                }`}
              >
                {culture.nom}
              </button>
            );
          })}
        </div>
      </div>

      {/* Corps 2 colonnes aéré */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Gauche : curseur + 2 chiffres clés */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-[#f4faf6] rounded-2xl p-6 space-y-3">
            <div className="flex items-baseline justify-between">
              <label htmlFor="superficie-range" className="text-sm font-bold text-slate-700">
                Superficie
              </label>
              <span className="text-xl font-extrabold text-[#08341d] tabular-nums">
                {superficie.toFixed(1)} ha
              </span>
            </div>
            <input
              id="superficie-range"
              type="range"
              min="0.1"
              max="5"
              step="0.1"
              value={superficie}
              onChange={(e) => setSuperficie(parseFloat(e.target.value))}
              className="w-full accent-[#08341d] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200/80 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>Cycle · {guide.periode}</span>
              </div>
              <p className="text-xl font-extrabold text-slate-900">{guide.cycleJours}</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>Récolte estimée</span>
              </div>
              <p className="text-xl font-extrabold text-[#08341d] tabular-nums">
                ~{rendementEstime.toLocaleString('fr-FR')} kg
              </p>
            </div>
          </div>
        </div>

        {/* Droite : formation associée + alertes en 1 ligne */}
        <div className="lg:col-span-6 space-y-5">
          {recommendedFormation && (
            <Link
              to={`/formations/${recommendedFormation.codePublic || recommendedFormation.id}`}
              className="group rounded-2xl bg-[#f4faf6] hover:bg-emerald-50 border border-emerald-200/70 p-6 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#08341d] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-800">Formation dédiée</p>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate group-hover:text-emerald-900">
                    {recommendedFormation.titre}
                  </h3>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#08341d] shrink-0 group-hover:translate-x-1 transition-transform" />
            </Link>
          )}

          {relatedAlertes.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <span>Alertes en cours</span>
                </span>
                <Link
                  to="/alertes"
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  Toutes →
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {relatedAlertes.map((a) => (
                  <Link
                    key={a.id}
                    to="/alertes"
                    className="py-2.5 flex items-center justify-between gap-3 text-sm font-semibold text-slate-800 hover:text-emerald-800 transition-colors"
                  >
                    <span className="truncate">{a.titre}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
