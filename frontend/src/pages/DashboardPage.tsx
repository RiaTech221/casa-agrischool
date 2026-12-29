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

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [exploitations, setExploitations] = useState<Exploitation[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [mesCours, setMesCours] = useState<Formation[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<QuestionForum[]>([]);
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

  const maxLecons = Math.max(
    2,
    ...formations.map((f) =>
      (f.modules || []).reduce((acc, m) => acc + (m.lecons?.length || 0), 0)
    )
  );
  const barChartData = formations.slice(0, 6).map((f) => {
    const leconsCount = (f.modules || []).reduce((acc, m) => acc + (m.lecons?.length || 0), 0) || 2;
    const isEnrolled = mesCours.some((m) => m.id === f.id);
    const pct = Math.max(25, Math.round((leconsCount / maxLecons) * 100));
    return {
      id: f.id,
      ref: f.codePublic || String(f.id),
      label: getShortCourseLabel(f),
      leconsCount,
      isEnrolled,
      pct,
    };
  });

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - cultivatedPct / 100);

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

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 pt-2 items-end">
            {barChartData.map((bar) => (
              <Link
                key={bar.id}
                to={`/formations/${bar.ref}`}
                className="flex flex-col items-center gap-2.5 group"
              >
                <div className="w-full max-w-[46px] h-44 rounded-xl bg-[#eef6f1] flex items-end overflow-hidden p-0.5">
                  <div
                    className={`w-full rounded-lg transition-all duration-700 ${
                      bar.isEnrolled
                        ? 'bg-gradient-to-t from-[#08341d] via-[#15803d] to-[#84cc16]'
                        : 'bg-gradient-to-t from-[#08341d] via-[#116b3b] to-[#22c55e]'
                    }`}
                    style={{ height: `${bar.pct}%` }}
                    title={`${bar.label} · ${bar.leconsCount} chapitres`}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-600 group-hover:text-[#08341d] truncate max-w-full text-center">
                  {bar.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Occupation des parcelles
          </h2>

          <div className="relative flex items-center justify-center">
            <svg width="148" height="148" viewBox="0 0 148 148" className="-rotate-90">
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke="#84cc16"
                strokeWidth="16"
              />
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke="#08341d"
                strokeWidth="16"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                {cultivatedPct}%
              </span>
              <span className="text-[11px] font-medium text-slate-500">Cultivée</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-[#08341d]" />
              <span>{cultivatedSurfaceHa.toFixed(1)} ha</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
              <span>{totalSurfaceHa.toFixed(1)} ha tot.</span>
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
