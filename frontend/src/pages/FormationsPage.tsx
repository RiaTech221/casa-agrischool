import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Sprout,
  ArrowRight,
  Search,
  ShieldCheck,
  CheckCircle2,
  Leaf,
  Droplets,
  Flame,
} from 'lucide-react';
import api from '../services/api';
import { Formation, Culture } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { EmptyState } from '../components/ui/EmptyState';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { SplitHeading } from '../components/ui/SplitHeading';
import { TiltCard } from '../components/ui/TiltCard';

const JOURNEY_STEPS = [
  { num: '01', title: '7 jours gratuits' },
  { num: '02', title: 'Quiz 90 %' },
  { num: '03', title: 'Wave · Orange Money' },
  { num: '04', title: 'Attestation PDF' },
];

function getCourseVisual(f: Formation): string {
  if (f.imageUrl) return f.imageUrl;
  const text = `${f.titre} ${f.culture?.nom || ''}`.toLowerCase();
  if (text.includes('irrigation') || text.includes('goutte')) {
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('compost') || text.includes('bio')) {
    return 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700&auto=format&fit=crop&q=80';
  }
  if (f.culture?.imageUrl) return f.culture.imageUrl;
  return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80';
}

function getCourseThemeTag(f: Formation): string {
  const lower = f.titre.toLowerCase();
  if (lower.includes('irrigation')) return 'Irrigation';
  if (lower.includes('compost')) return 'Agroécologie';
  return f.culture?.nom || 'Maraîchage';
}

function getCultureIcon(name?: string) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('piment')) return Flame;
  if (lower.includes('oignon')) return Droplets;
  if (lower.includes('gombo')) return Leaf;
  return Sprout;
}

export const FormationsPage: React.FC = () => {
  const { isAuthenticated, isExpert } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const cultureFilter = searchParams.get('cultureId') || '';

  const [activeTab, setActiveTab] = useState<'catalogue' | 'mes-cours'>('catalogue');
  const [formations, setFormations] = useState<Formation[]>([]);
  const [mesCours, setMesCours] = useState<Formation[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<number | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeCourseIdx, setActiveCourseIdx] = useState(0);
  const [coursesPaused, setCoursesPaused] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % JOURNEY_STEPS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const fetchData = async () => {
    try {
      const [formRes, cultRes] = await Promise.all([
        api.get<Formation[]>(cultureFilter ? `/formations?cultureId=${cultureFilter}` : '/formations'),
        api.get<Culture[]>('/cultures'),
      ]);
      setFormations(formRes.data || []);
      setCultures(cultRes.data || []);

      if (isAuthenticated) {
        const myRes = await api.get<Formation[]>('/formations/mes-cours').catch(() => ({ data: [] }));
        setMesCours(myRes.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [cultureFilter, isAuthenticated]);

  const handleEnroll = async (formation: Formation) => {
    const ref = formation.codePublic || String(formation.id);
    if (!isAuthenticated) {
      navigate(`/formations/${ref}`);
      return;
    }
    setEnrollingId(formation.id);
    try {
      await api.post(`/formations/${ref}/inscrire`);
      await fetchData();
      navigate(`/formations/${ref}`);
    } catch {
      navigate(`/formations/${ref}`);
    } finally {
      setEnrollingId(null);
    }
  };

  const isEnrolled = (fId: number) => mesCours.some((m) => m.id === fId);

  const displayedFormations = useMemo(() => {
    const base = activeTab === 'mes-cours' ? mesCours : formations;
    return base.filter((f) => {
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${f.titre} ${f.description || ''} ${f.culture?.nom || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, mesCours, formations, searchQuery]);

  // Vague lumineuse cyclique sur le catalogue Formations (pause au survol)
  useEffect(() => {
    if (coursesPaused || displayedFormations.length === 0) return;
    const id = window.setInterval(() => {
      setActiveCourseIdx((prev) => (prev + 1) % displayedFormations.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [coursesPaused, displayedFormations.length]);

  return (
    <div className="bg-white">
      {/* HERO OBLIQUE ILLUSTRÉ — Zéro texte résiduel */}
      <ObliqueHero
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Apprenez. Cultivez. Réussissez."
        actions={
          !isAuthenticated ? (
            <>
              <a
                href="#courses-section"
                className="px-5 py-3 rounded-full bg-white text-[#08341d] hover:bg-emerald-50 active:scale-[0.97] font-bold text-sm transition-all shadow-md"
              >
                Explorer les formations
              </a>
              <Link
                to="/marche"
                className="px-5 py-3 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-md text-white border border-white/30 active:scale-[0.97] font-bold text-sm transition-all"
              >
                Marché Local
              </Link>
            </>
          ) : isExpert ? (
            <Link
              to="/expert/formations"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#08341d] text-white font-bold text-xs"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Gérer mes formations</span>
            </Link>
          ) : undefined
        }
        stats={[
          { value: `${formations.length}+`, label: 'Formations' },
          { value: '7 j', label: 'Plan gratuit' },
          { value: '90%', label: 'Quiz pour débloquer' },
          { value: 'PDF', label: 'Guides & Attestation' },
        ]}
      />

      {/* BANDE 4 ÉTAPES — Connecteur animé + rotation badge + reflet glissant */}
      {!isAuthenticated && (
        <section className="py-14 bg-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
            {/* Ligne de liaison pointillée animée entre les 4 étapes (desktop) */}
            <svg
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute top-1/2 left-10 right-10 -translate-y-1/2 w-[calc(100%-5rem)] h-4"
            >
              <line
                x1="0"
                y1="8"
                x2="100%"
                y2="8"
                stroke="#34d399"
                strokeWidth="2"
                strokeOpacity="0.45"
                className="animate-dash-flow"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-5">
              {JOURNEY_STEPS.map((s, idx) => {
                const isActive = activeStepIdx === idx;
                return (
                  <Reveal key={s.num} variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'} delay={idx * 80}>
                    <div
                      onMouseEnter={() => setActiveStepIdx(idx)}
                      className={`relative overflow-hidden rounded-2xl px-6 py-5 flex items-center gap-4 border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-default ${
                        isActive
                          ? 'bg-[#edfbf3] border-emerald-400 shadow-lg -translate-y-1.5 scale-[1.03]'
                          : 'bg-white border-emerald-100 hover:border-emerald-300'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent animate-glass-sheen"
                        />
                      )}
                      <span
                        className={`relative z-10 w-11 h-11 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 transition-all duration-500 ${
                          isActive
                            ? 'bg-[#08341d] text-emerald-300 scale-110 -rotate-6 shadow-[0_8px_20px_-4px_rgba(8,52,29,0.45)]'
                            : 'bg-emerald-50 text-[#08341d]'
                        }`}
                      >
                        {s.num}
                      </span>
                      <h3 className="relative z-10 font-bold text-slate-900 text-sm sm:text-base">
                        {s.title}
                      </h3>
                      <div className="absolute bottom-0 inset-x-0 h-[3px] bg-emerald-100/70 overflow-hidden">
                        {isActive && (
                          <div
                            key={`step-bar-${idx}`}
                            className="h-full bg-gradient-to-r from-emerald-500 to-[#08341d] animate-tile-bar"
                          />
                        )}
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION CATALOGUE SUR BANDE MENTHE PÂLE (#f4faf6) */}
      <section
        id="courses-section"
        className={`${isAuthenticated ? 'py-7' : 'py-16 sm:py-20'} bg-[#f4faf6]`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header + Recherche (exact alignement FabLab) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SplitHeading
                as="h2"
                text="Nos"
                accentText="Formations"
                className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
              />
              {isAuthenticated && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalogue')}
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      activeTab === 'catalogue'
                        ? 'bg-[#08341d] text-white'
                        : 'bg-white text-slate-600 border border-slate-300'
                    }`}
                  >
                    Toutes
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('mes-cours')}
                    className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                      activeTab === 'mes-cours'
                        ? 'bg-[#08341d] text-white'
                        : 'bg-white text-slate-600 border border-slate-300'
                    }`}
                  >
                    Mes cours ({mesCours.length})
                  </button>
                </div>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          {/* Pilules catégories aérées */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors border ${
                !cultureFilter
                  ? 'bg-[#08341d] text-white border-[#08341d]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
              }`}
            >
              Toutes
            </button>
            {cultures.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSearchParams({ cultureId: String(c.id) })}
                className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors border ${
                  cultureFilter === String(c.id)
                    ? 'bg-[#08341d] text-white border-[#08341d]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                }`}
              >
                {c.nom}
              </button>
            ))}
          </div>

          {/* Grille 3 colonnes — cartes minimalistes + hover reveal exact FabLab */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-60 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : displayedFormations.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title="Aucune formation trouvée"
              description="Essayez une autre filière ou réinitialisez la recherche."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveTab('catalogue');
                    setSearchParams({});
                  }}
                  className="px-4 py-2 rounded-lg bg-[#08341d] text-white text-xs font-bold cursor-pointer"
                >
                  Afficher toutes les formations
                </button>
              }
            />
          ) : (
            <div
              key={`${activeTab}-${cultureFilter || 'all'}`}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-2"
            >
              {displayedFormations.map((f, idx) => {
                const enrolled = isEnrolled(f.id);
                const CultureIcon = getCultureIcon(f.culture?.nom);
                const coverImg = getCourseVisual(f);
                const tag = getCourseThemeTag(f);
                const isSpotlight = !coursesPaused && activeCourseIdx === idx;

                return (
                  <TiltCard key={f.id} waveIndex={idx}>
                  <article
                    onMouseEnter={() => setCoursesPaused(true)}
                    onMouseLeave={() => setCoursesPaused(false)}
                    style={{ animationDelay: `${(idx % 6) * 75}ms` }}
                    className={`animate-card-enter h-full group relative bg-white rounded-3xl overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col border ${
                      isSpotlight
                        ? 'border-emerald-400 shadow-xl ring-2 ring-emerald-300/60'
                        : 'border-emerald-100 shadow-xs hover:border-emerald-400 hover:shadow-xl'
                    }`}
                  >
                    {/* Zone média visuelle riche (photo réelle lumineuse + zoom fluide) */}
                    <div className="relative h-52 bg-emerald-50 overflow-hidden">
                      <img
                        src={coverImg}
                        alt={f.titre}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
                          isSpotlight ? 'scale-105' : 'group-hover:scale-110'
                        }`}
                      />
                      {isSpotlight && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-glass-sheen"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#06251c]/70 via-transparent to-transparent" />

                      <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold">
                        <CultureIcon className="w-3.5 h-3.5" />
                        {tag}
                      </span>

                      {enrolled && (
                        <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/25 backdrop-blur-md text-white text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Inscrit
                        </span>
                      )}

                      {/* Overlay verre dépoli au survol uniquement */}
                      <div className="absolute inset-0 bg-[#08341d]/90 backdrop-blur-xs p-6 flex flex-col justify-end gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-250">
                        <p className="text-sm text-emerald-50 line-clamp-2 leading-relaxed">
                          {f.description}
                        </p>

                        <button
                          type="button"
                          disabled={enrollingId === f.id}
                          onClick={() => handleEnroll(f)}
                          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white hover:bg-emerald-50 text-[#08341d] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                        >
                          <span>
                            {enrolled
                              ? 'Continuer le cours'
                              : enrollingId === f.id
                              ? 'Ouverture...'
                              : 'Voir le cours'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Pied de carte ultra-aéré : Titre + Prix uniquement */}
                    <Link
                      to={`/formations/${f.codePublic || f.id}`}
                      className="px-6 py-5 bg-white flex items-center justify-between gap-4 flex-1"
                    >
                      <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                        {f.titre}
                      </h3>
                      <span className="text-sm font-extrabold text-[#08341d] shrink-0 tabular-nums">
                        {(f.prixFcfa || 1500).toLocaleString('fr-FR')} F
                      </span>
                    </Link>
                  </article>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BANDE CTA BAS DE PAGE — uniquement sur la vitrine publique */}
      {!isAuthenticated && (
        <section className="py-16 bg-[#e8f5ee]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <SplitHeading
              as="h2"
              text="Prêt à vendre vos"
              accentText="récoltes ?"
              className="text-2xl sm:text-3xl font-extrabold text-slate-900"
            />
            <Reveal variant="right" delay={120}>
              <Link
                to="/marche"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#08341d] hover:bg-emerald-800 active:scale-[0.97] text-white text-sm font-bold transition-all shadow-sm group shrink-0"
              >
                <span>Accéder au Marché Local</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Reveal>
          </div>
        </section>
      )}
    </div>
  );
};
