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
  const fillPercent = Math.min(100, Math.max(6, (superficie / 5) * 100));

  // Paramètres de la jauge orbitale rotative
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fillPercent / 100);

  if (cultures.length === 0) return null;

  return (
    <div className="relative overflow-hidden bg-white border border-emerald-200/80 rounded-3xl p-7 sm:p-10 shadow-sm space-y-8">
      {/* Orbes doux animés en fond */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-emerald-100/60 blur-3xl animate-orb-breath"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-lime-100/50 blur-3xl animate-orb-breath-delayed"
      />

      {/* En-tête : titre mot-par-mot ODC + sélecteur de culture 100 % BDD */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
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

      {/* Corps 2 colonnes avec jauge orbitale rotative à anneaux entremêlés */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          {/* Cadran orbital rotatif + curseur superficie */}
          <div className="bg-[#edfbf3] border border-emerald-200/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
            {/* Anneaux contre-rotatifs entremêlés + jauge circulaire dynamique */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 160 160" className="w-full h-full">
                {/* Anneau extérieur rotatif sens horaire */}
                <g className="animate-spin-slow">
                  <circle
                    cx="80"
                    cy="80"
                    r="72"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.4"
                    strokeOpacity="0.45"
                    strokeDasharray="6 8"
                  />
                  <circle cx="152" cy="80" r="3.5" fill="#059669" />
                </g>

                {/* Anneau intermédiaire contre-rotatif entremêlé */}
                <g className="animate-spin-reverse-slow">
                  <circle
                    cx="80"
                    cy="80"
                    r="65"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.2"
                    strokeOpacity="0.55"
                    strokeDasharray="3 9"
                  />
                  <circle cx="80" cy="15" r="2.8" fill="#0ea5e9" />
                </g>

                {/* Piste de la jauge */}
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="#ffffff"
                  stroke="#d1fae5"
                  strokeWidth="8"
                />

                {/* Arc de progression animé */}
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#08341d"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 80 80)"
                  className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </svg>

              {/* Valeur centrale vivante */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Récolte
                </span>
                <span className="text-base font-black text-[#08341d] tabular-nums leading-tight mt-0.5">
                  ~{animatedYield.toLocaleString('fr-FR')}
                </span>
                <span className="text-[10px] font-bold text-slate-500">kg</span>
              </div>
            </div>

            {/* Contrôle superficie + barre */}
            <div className="flex-1 w-full space-y-3.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="superficie-range" className="text-sm font-bold text-slate-700">
                  Superficie
                </label>
                <span className="text-2xl font-extrabold text-[#08341d] tabular-nums">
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
              <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800/80">
                <span>0.1 ha</span>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-[#08341d] font-bold">
                  {activeCulture?.nom}
                </span>
                <span>5.0 ha</span>
              </div>
            </div>
          </div>

          <div
            key={`stats-${activeCulture?.id}`}
            className="animate-card-flip-in grid grid-cols-2 gap-4"
          >
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 space-y-1.5 hover:border-emerald-300 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Cycle · {periode}</span>
              </div>
              <p className="text-xl font-extrabold text-slate-900">{cycleJours}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-[#f4faf6] p-5 space-y-1.5 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-300">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>Rendement / ha</span>
              </div>
              <p className="text-xl font-extrabold text-[#08341d] tabular-nums">
                {rendementHa.toLocaleString('fr-FR')} kg
              </p>
            </div>
          </div>
        </div>

        <div
          key={`reco-${activeCulture?.id}`}
          className="animate-card-flip-in lg:col-span-6 space-y-5"
          style={{ animationDelay: '80ms' }}
        >
          {recommendedFormation && (
            <Link
              to={`/formations/${recommendedFormation.codePublic || recommendedFormation.id}`}
              className="group rounded-2xl bg-[#edfbf3] hover:bg-emerald-100/70 border border-emerald-200/80 p-6 flex items-center justify-between gap-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#08341d] text-white flex items-center justify-center shrink-0 group-hover:rotate-6 group-hover:scale-105 transition-transform duration-300">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-800">Formation dédiée</p>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate group-hover:text-emerald-900">
                    {recommendedFormation.titre}
                  </h3>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#08341d] shrink-0 group-hover:translate-x-1.5 transition-transform" />
            </Link>
          )}

          {relatedAlertes.length > 0 && (
            <div className="rounded-2xl border border-emerald-100 bg-white p-6 space-y-3 hover:border-emerald-200 transition-colors">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                  </span>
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
