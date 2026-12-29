import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tractor, Store, MessageSquare, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { Exploitation, Alerte, Formation, QuestionForum } from '../types';

function getShortCourseLabel(f: Formation): string {
  const lower = f.titre.toLowerCase();
  if (lower.includes('irrigation')) return 'Irrigation';
  if (lower.includes('compost')) return 'Compostage';
  return f.culture?.nom || f.titre.split(' ').slice(0, 2).join(' ');
}

const RING_COLORS = [
  '#08341d',
  '#15803d',
  '#10b981',
  '#0d9488',
  '#65a30d',
  '#84cc16',
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [exploitations, setExploitations] = useState<Exploitation[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [mesCours, setMesCours] = useState<Formation[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<QuestionForum[]>([]);
  const [hoveredCourseId, setHoveredCourseId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [expRes, altRes, formRes, mesCoursRes, forumRes] = await Promise.all([
          api.get<Exploitation[]>('/exploitations').catch(() => ({ data: [] })),
          api.get<Alerte[]>('/alertes').catch(() => ({ data: [] })),
          api.get<Formation[]>('/formations').catch(() => ({ data: [] })),
          api.get<Formation[]>('/formations/mes-cours').catch(() => ({ data: [] })),
          api.get<QuestionForum[]>('/forum/questions').catch(() => ({ data: [] })),
        ]);
        setExploitations(expRes.data || []);
        setAlertes(altRes.data || []);
        setFormations(formRes.data || []);
        setMesCours(mesCoursRes.data || []);
        setRecentQuestions((forumRes.data || []).slice(0, 3));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <div className="w-10 h-10 border-4 border-[#08341d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Données graphiques 100 % dynamiques BDD
  const totalSurfaceHa = exploitations.reduce((acc, e) => acc + (e.superficie || 0), 0);
  const cultivatedSurfaceHa = exploitations.reduce(
    (acc, e) =>
      acc +
      (e.culturesDeclarees || []).reduce((cAcc, c) => cAcc + (c.superficieCultivee || 0), 0),
    0
  );
  const cultivatedPct =
    totalSurfaceHa > 0 ? Math.min(100, Math.round((cultivatedSurfaceHa / totalSurfaceHa) * 100)) : 0;

  const ringCourses = formations.slice(0, 6).map((f, idx) => {
    const leconsCount =
      (f.modules || []).reduce((acc, m) => acc + (m.lecons?.length || 0), 0) || 2;
    const isEnrolled = mesCours.some((m) => m.id === f.id);
    return {
      id: f.id,
      ref: f.codePublic || String(f.id),
      label: getShortCourseLabel(f),
      leconsCount,
      isEnrolled,
      color: RING_COLORS[idx % RING_COLORS.length],
    };
  });

  const totalRingLecons = Math.max(
    1,
    ringCourses.reduce((acc, c) => acc + c.leconsCount, 0)
  );
  const courseRingRadius = 74;
  const courseRingCirc = 2 * Math.PI * courseRingRadius;
  let runningOffset = 0;
  const ringSegments = ringCourses.map((c) => {
    const segLen = (c.leconsCount / totalRingLecons) * courseRingCirc;
    const gap = ringCourses.length > 1 ? 5 : 0;
    const dashLen = Math.max(4, segLen - gap);
    const offset = runningOffset;
    runningOffset += segLen;
    return { ...c, dashLen, offset };
  });
  const activeCourse = ringSegments.find((s) => s.id === hoveredCourseId) || null;

  const freeSurfaceHa = Math.max(0, totalSurfaceHa - cultivatedSurfaceHa);
  const gaugeRadius = 86;
  const gaugeArcLength = Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeArcLength * (1 - cultivatedPct / 100);
  const gaugeAngle = Math.PI * (1 - cultivatedPct / 100);
  const dotX = 110 + gaugeRadius * Math.cos(gaugeAngle);
  const dotY = 114 - gaugeRadius * Math.sin(gaugeAngle);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-7 space-y-6 animate-fade-up">
      {/* 4 KPI Cards unifiées (1re vert forêt plein, 3 blanches) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Link
          to="/formations"
          className="rounded-2xl bg-gradient-to-br from-[#08341d] to-[#146c3e] text-white p-6 shadow-sm hover:shadow-md transition-all"
        >
          <p className="text-xs font-semibold text-emerald-100/90">Formations</p>
          <p className="text-3xl font-extrabold mt-2 tabular-nums">
            {mesCours.length > 0 ? mesCours.length : formations.length}
          </p>
        </Link>

        <Link
          to="/exploitations"
          className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
        >
          <p className="text-xs font-semibold text-slate-500">Parcelles</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {exploitations.length}
          </p>
        </Link>

        <Link
          to="/profil"
          className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
        >
          <p className="text-xs font-semibold text-slate-500">Points acquis</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {user?.points || 0}
          </p>
        </Link>

        <Link
          to="/alertes"
          className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
        >
          <p className="text-xs font-semibold text-slate-500">Alertes actives</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {alertes.length}
          </p>
        </Link>
      </div>

      {/* Graphiques : Barres verticales Formations + Donut Surface cultivée */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Parcours disponibles
            </h2>
            <Link
              to="/formations"
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 transition-colors"
            >
              Catalogue →
            </Link>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8 pt-1">
            {/* Diagramme circulaire interactif multi-segments */}
            <div className="relative shrink-0 flex items-center justify-center">
              <svg
                width="196"
                height="196"
                viewBox="0 0 196 196"
                className="-rotate-90 drop-shadow-xs"
              >
                <circle
                  cx="98"
                  cy="98"
                  r={courseRingRadius}
                  fill="none"
                  stroke="#eef6f1"
                  strokeWidth="22"
                />
                {ringSegments.map((seg) => {
                  const isActive = hoveredCourseId === seg.id;
                  const isDimmed = hoveredCourseId !== null && !isActive;
                  return (
                    <circle
                      key={seg.id}
                      cx="98"
                      cy="98"
                      r={courseRingRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? 26 : 21}
                      strokeDasharray={`${seg.dashLen} ${courseRingCirc - seg.dashLen}`}
                      strokeDashoffset={-seg.offset}
                      strokeLinecap="round"
                      className="transition-all duration-300 cursor-pointer"
                      style={{ opacity: isDimmed ? 0.35 : 1 }}
                      onMouseEnter={() => setHoveredCourseId(seg.id)}
                      onMouseLeave={() => setHoveredCourseId(null)}
                    />
                  );
                })}
              </svg>

              {/* Centre dynamique du diagramme */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
                {activeCourse ? (
                  <>
                    <span className="text-2xl font-extrabold text-[#08341d] tabular-nums leading-none">
                      {activeCourse.leconsCount}
                    </span>
                    <span className="text-[11px] font-bold text-slate-700 mt-1 line-clamp-1">
                      {activeCourse.label}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {activeCourse.isEnrolled ? 'Inscrit' : 'chapitres'}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-3xl font-extrabold text-slate-900 tabular-nums leading-none">
                      {ringCourses.length}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 mt-1">
                      Parcours
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Légende interactive cliquable */}
            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ringSegments.map((seg) => {
                const isActive = hoveredCourseId === seg.id;
                return (
                  <Link
                    key={seg.id}
                    to={`/formations/${seg.ref}`}
                    onMouseEnter={() => setHoveredCourseId(seg.id)}
                    onMouseLeave={() => setHoveredCourseId(null)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border transition-all ${
                      isActive
                        ? 'bg-[#f4faf6] border-emerald-400 shadow-2xs -translate-y-0.5'
                        : 'bg-white border-slate-100 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                      {seg.leconsCount} ch.
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 flex flex-col justify-between space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Occupation des parcelles
          </h2>

          {/* Jauge demi-cercle moderne (compteur de terrain) */}
          <div className="relative flex flex-col items-center justify-center pt-2">
            <svg
              width="220"
              height="132"
              viewBox="0 0 220 132"
              className="overflow-visible"
            >
              <defs>
                <linearGradient id="parcelGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#08341d" />
                  <stop offset="55%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#84cc16" />
                </linearGradient>
              </defs>

              {/* Arc de fond */}
              <path
                d="M 24 114 A 86 86 0 0 1 196 114"
                fill="none"
                stroke="#e8f5ee"
                strokeWidth="18"
                strokeLinecap="round"
              />

              {/* Arc de progression dégradé */}
              <path
                d="M 24 114 A 86 86 0 0 1 196 114"
                fill="none"
                stroke="url(#parcelGaugeGrad)"
                strokeWidth="18"
                strokeLinecap="round"
                strokeDasharray={gaugeArcLength}
                strokeDashoffset={gaugeDashOffset}
                className="transition-all duration-700"
              />

              {/* Repère lumineux sur l'arc */}
              {cultivatedPct > 0 && (
                <circle
                  cx={dotX}
                  cy={dotY}
                  r="8"
                  fill="#ffffff"
                  stroke="#08341d"
                  strokeWidth="4"
                  className="drop-shadow-xs transition-all duration-700"
                />
              )}
            </svg>

            <div className="absolute bottom-2 flex flex-col items-center text-center">
              <span className="text-3xl font-black text-slate-900 tabular-nums leading-none">
                {cultivatedPct}%
              </span>
              <span className="text-xs font-semibold text-slate-500 mt-1 tabular-nums">
                {cultivatedSurfaceHa.toFixed(1)} / {totalSurfaceHa.toFixed(1)} ha
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-[#08341d]" />
              <span>{cultivatedSurfaceHa.toFixed(1)} ha actifs</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
              <span>{freeSurfaceHa.toFixed(1)} ha libres</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 raccourcis propres */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/exploitations"
          className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
              <Tractor className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold text-slate-900">Gérer mes parcelles</span>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-800" />
        </Link>

        <Link
          to="/marche"
          className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold text-slate-900">Vendre au Marché Local</span>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-800" />
        </Link>

        <Link
          to="/forum"
          className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold text-slate-900">
              Forum ({recentQuestions.length}+)
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-800" />
        </Link>
      </div>

      {/* Ligne inférieure : Mes formations + Mes parcelles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              {mesCours.length > 0 ? 'Mes cours en cours' : 'Formations recommandées'}
            </h2>
            <Link
              to="/formations"
              className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
            >
              Tout voir →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {(mesCours.length > 0 ? mesCours : formations).slice(0, 4).map((f) => (
              <Link
                key={f.id}
                to={`/formations/${f.codePublic || f.id}`}
                className="py-3.5 flex items-center justify-between gap-4 text-sm group"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 group-hover:text-emerald-800 truncate">
                    {f.titre}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {getShortCourseLabel(f)} · {(f.prixFcfa || 1500).toLocaleString('fr-FR')} F
                  </p>
                </div>
                <span className="px-3 py-1 rounded-lg bg-[#f4faf6] text-[#08341d] text-xs font-bold shrink-0">
                  Ouvrir →
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Mes parcelles</h2>
            <Link
              to="/exploitations"
              className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
            >
              Gérer →
            </Link>
          </div>

          {exploitations.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              Aucune parcelle déclarée pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {exploitations.map((exp) => (
                <div key={exp.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">{exp.nom}</p>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-bold shrink-0">
                      {exp.superficie} {exp.uniteSuperficie}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{exp.localisation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
