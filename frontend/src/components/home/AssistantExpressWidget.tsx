import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, TrendingUp, BookOpen, Bell, ArrowRight } from 'lucide-react';
import { Alerte, Culture, Formation } from '../../types';
import { SplitHeading } from '../ui/SplitHeading';

interface AssistantExpressWidgetProps {
  cultures: Culture[];
  formations: Formation[];
  alertes: Alerte[];
}

/**
 * Compteur animé fluide (style solde live PayDunya) lorsqu'on change la superficie ou la culture.
 */
function useAnimatedNumber(target: number, durationMs = 380): number {
  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const startVal = fromRef.current;
    const diff = target - startVal;
    if (diff === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + diff * eased);
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = target;
    };
  }, [target, durationMs]);

  return display;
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

  const rendementHa = activeCulture?.rendementHaKg ?? 15000;
  const cycleJours = activeCulture?.cycleJours ?? '75 – 95 j';
  const periode = activeCulture?.periodeIdeale ?? 'Contre-saison';
  const rendementEstime = Math.round(rendementHa * superficie);
  const animatedYield = useAnimatedNumber(rendementEstime);
  const fillPercent = Math.min(100, Math.max(4, (superficie / 5) * 100));

  if (cultures.length === 0) return null;

  return (
    <div className="relative overflow-hidden bg-white border border-emerald-200/80 rounded-3xl p-7 sm:p-10 shadow-sm space-y-8">
      {/* En-tête sobre : titre + sélecteur de culture 100 % BDD */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
            <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
            Simulateur terrain
          </span>
          <SplitHeading
            as="h2"
            text="Estimer une"
            accentText="récolte"
            className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {cultures.map((culture) => {
            const selected = activeCulture?.id === culture.id;
            return (
              <button
                key={culture.id}
                type="button"
                onClick={() => setSelectedCultureId(culture.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer border ${
                  selected
                    ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs scale-105'
                    : 'bg-white text-slate-700 border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50'
                }`}
              >
                {culture.nom}
              </button>
            );
          })}
        </div>
      </div>

      {/* Corps 2 colonnes animé */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-[#edfbf3] border border-emerald-200/70 rounded-2xl p-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="superficie-range" className="text-sm font-bold text-slate-700">
                Superficie
              </label>
              <span className="text-2xl font-extrabold text-[#08341d] tabular-nums transition-all">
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
            <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-emerald-100">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-[#08341d] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          <div
            key={`stats-${activeCulture?.id}`}
            className="animate-card-enter grid grid-cols-2 gap-4"
          >
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 space-y-1.5 hover:border-emerald-300 hover:shadow-sm transition-all duration-300">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Cycle · {periode}</span>
              </div>
              <p className="text-xl font-extrabold text-slate-900">{cycleJours}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-[#f4faf6] p-5 space-y-1.5 hover:shadow-sm transition-all duration-300">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>Récolte estimée</span>
              </div>
              <p className="text-xl font-extrabold text-[#08341d] tabular-nums">
                ~{animatedYield.toLocaleString('fr-FR')} kg
              </p>
            </div>
          </div>
        </div>

        <div
          key={`reco-${activeCulture?.id}`}
          className="animate-card-enter lg:col-span-6 space-y-5"
          style={{ animationDelay: '70ms' }}
        >
          {recommendedFormation && (
            <Link
              to={`/formations/${recommendedFormation.codePublic || recommendedFormation.id}`}
              className="group rounded-2xl bg-[#edfbf3] hover:bg-emerald-100/70 border border-emerald-200/80 p-6 flex items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#08341d] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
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
            <div className="rounded-2xl border border-emerald-100 bg-white p-6 space-y-3 hover:border-emerald-200 transition-colors">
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
                    className="py-2.5 flex items-center justify-between gap-3 text-sm font-semibold text-slate-800 hover:text-emerald-800 transition-colors group"
                  >
                    <span className="truncate">{a.titre}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-1 transition-all shrink-0" />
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
