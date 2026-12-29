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

const JOURNEY_STEPS = [
  { num: '01', title: 'Se former', desc: 'Essai gratuit 7 jours inclus' },
  { num: '02', title: 'Valider 90%', desc: 'Quiz requis pour débloquer la suite' },
  { num: '03', title: 'Pass Libre', desc: 'Wave · Orange Money pour tout ouvrir' },
  { num: '04', title: 'Certifier', desc: 'Attestation PDF après réussite' },
];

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

  const handleEnroll = async (formationId: number) => {
    if (!isAuthenticated) {
      navigate(`/formations/${formationId}`);
      return;
    }
    setEnrollingId(formationId);
    try {
      await api.post(`/formations/${formationId}/inscrire`);
      await fetchData();
      navigate(`/formations/${formationId}`);
    } catch {
      navigate(`/formations/${formationId}`);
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

  const getCourseStats = (f: Formation) => {
    const leconsCount = (f.modules || []).reduce((acc, m) => acc + (m.lecons?.length || 0), 0);
    const totalMinutes = (f.modules || []).reduce(
      (acc, m) => acc + (m.lecons || []).reduce((lAcc, l) => lAcc + (l.dureeEstimee || 10), 0),
      0
    );
    return { leconsCount, totalMinutes };
  };

  return (
    <div className="bg-white">
      {/* HERO OBLIQUE — exact rendu #/catalog du FabLab */}
      <ObliqueHero
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Apprenez. Cultivez. Réussissez."
        subtitle="Formations pratiques, fiches PDF et quiz certifiants pour maîtriser les cultures maraîchères de Casamance."
        actions={
          <>
            <a
              href="#courses-section"
              className="px-5 py-3 rounded-lg bg-white text-[#08341d] hover:bg-emerald-50 font-bold text-sm transition-colors shadow-sm"
            >
              Explorer les formations
            </a>
            <Link
              to="/marche"
              className="px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-colors"
            >
              Visiter le Marché Local
            </Link>
            {isExpert && (
              <Link
                to="/expert/formations"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 font-bold text-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Gérer</span>
              </Link>
            )}
          </>
        }
        stats={[
          { value: `${formations.length}+`, label: 'Formations' },
          { value: '7 j', label: 'Plan gratuit' },
          { value: '90%', label: 'Quiz pour débloquer' },
          { value: 'PDF', label: 'Guides & Attestation' },
        ]}
      />

      {/* BANDE 4 ÉTAPES (01 à 04 — exact rendu FabLab) */}
      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {JOURNEY_STEPS.map((s) => (
              <div
                key={s.num}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-2"
              >
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-extrabold">
                  {s.num}
                </span>
                <h3 className="font-extrabold text-slate-900 text-base">{s.title}</h3>
                <p className="text-xs text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION CATALOGUE SUR BANDE MENTHE PÂLE (#f4faf6) */}
      <section id="courses-section" className="py-12 sm:py-16 bg-[#f4faf6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Header + Recherche (exact alignement FabLab) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08341d]">Formations</h2>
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

          {/* Pilules catégories rectangulaires (exact style FabLab) */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer transition-colors border ${
                !cultureFilter
                  ? 'bg-[#08341d] text-white border-[#08341d]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-600'
              }`}
            >
              Toutes
            </button>
            {cultures.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSearchParams({ cultureId: String(c.id) })}
                className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer transition-colors border ${
                  cultureFilter === String(c.id)
                    ? 'bg-[#08341d] text-white border-[#08341d]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-600'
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
              {displayedFormations.map((f) => {
                const { leconsCount, totalMinutes } = getCourseStats(f);
                const enrolled = isEnrolled(f.id);
                const CultureIcon = getCultureIcon(f.culture?.nom);

                return (
                  <article
                    key={f.id}
                    className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
                  >
                    {/* Zone média verte dégradée + icône centrée + overlay au survol */}
                    <div className="relative h-44 bg-gradient-to-br from-[#08341d] via-[#0d542e] to-[#1a8a4c] flex items-center justify-center overflow-hidden">
                      <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-white text-[11px] font-bold">
                        {f.culture?.nom || 'Maraîchage'}
                      </span>

                      {enrolled && (
                        <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-100 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Inscrit
                        </span>
                      )}

                      <CultureIcon className="w-12 h-12 text-white/90 stroke-[1.5] group-hover:scale-110 transition-transform duration-300" />

                      {/* Overlay au survol (exactement comme FabLab #/catalog) */}
                      <div className="absolute inset-0 bg-[#08341d]/95 backdrop-blur-xs p-5 flex flex-col justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                            {f.niveau} · {totalMinutes || 20} MIN · {leconsCount || 2} LEÇONS
                          </p>
                          <p className="text-xs text-emerald-50 mt-2 line-clamp-3 leading-relaxed">
                            {f.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={enrollingId === f.id}
                            onClick={() => handleEnroll(f.id)}
                            className="w-full py-2.5 rounded-lg bg-white hover:bg-emerald-50 text-[#08341d] text-xs font-extrabold transition-colors cursor-pointer"
                          >
                            {enrolled
                              ? 'Continuer le cours'
                              : enrollingId === f.id
                              ? 'Inscription...'
                              : 'Voir le cours'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Pied de carte ultra-épuré (titre à gauche, badge Gratuit / Niveau à droite) */}
                    <Link
                      to={`/formations/${f.id}`}
                      className="px-5 py-4 bg-white flex items-center justify-between gap-3 flex-1"
                    >
                      <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                        {f.titre}
                      </h3>
                      <span className="text-xs font-extrabold text-[#08341d] shrink-0 text-right">
                        {f.dureeGratuiteJours || 7}j gratuit
                        <span className="block text-[10px] font-semibold text-slate-500">
                          Pass {(f.prixFcfa || 1500).toLocaleString('fr-FR')} F
                        </span>
                      </span>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* BANDE CTA BAS DE PAGE (exact rendu FabLab Image 5) */}
      <section className="py-12 bg-[#e8f5ee]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Prêt à vendre vos récoltes ?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Exposez directement vos produits maraîchers aux consommateurs de Casamance.
            </p>
          </div>
          <Link
            to="/marche"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors shrink-0"
          >
            <span>Accéder au Marché Local</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
