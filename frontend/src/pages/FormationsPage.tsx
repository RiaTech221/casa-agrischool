import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  Layers,
  Clock,
  Award,
  CheckCircle2,
  ArrowRight,
  Search,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { Formation, Culture } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ObliqueHero } from '../components/ui/ObliqueHero';

const JOURNEY_STEPS = [
  { num: '01', title: 'Choisir', desc: 'Sélectionnez votre filière maraîchère' },
  { num: '02', title: 'Apprendre', desc: 'Lisez les modules & fiches PDF hors-ligne' },
  { num: '03', title: 'Valider', desc: 'Réussissez les quiz chronométrés (≥ 70%)' },
  { num: '04', title: 'Certifier', desc: 'Téléchargez votre attestation PDF' },
];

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
  const [niveauFilter, setNiveauFilter] = useState<string>('');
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
      if (niveauFilter && f.niveau !== niveauFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${f.titre} ${f.description || ''} ${f.culture?.nom || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, mesCours, formations, niveauFilter, searchQuery]);

  const getCourseStats = (f: Formation) => {
    const modulesCount = f.modules?.length || 0;
    const leconsCount = (f.modules || []).reduce((acc, m) => acc + (m.lecons?.length || 0), 0);
    const totalMinutes = (f.modules || []).reduce(
      (acc, m) => acc + (m.lecons || []).reduce((lAcc, l) => lAcc + (l.dureeEstimee || 10), 0),
      0
    );
    return { modulesCount, leconsCount, totalMinutes };
  };

  return (
    <div className="bg-white">
      {/* HERO OBLIQUE DYNAMIQUE (style #/catalog du FabLab) */}
      <ObliqueHero
        eyebrow="ACADÉMIE CASA AGRISCHOOL · E-LEARNING"
        title="Apprenez. Pratiquez. Réussissez."
        subtitle="Formations pratiques, fiches PDF téléchargeables et quiz certifiants conçus avec les experts agronomes de Casamance."
        actions={
          isExpert ? (
            <Link
              to="/expert/formations"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#08341d] font-bold text-sm shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Gérer mes cours</span>
            </Link>
          ) : undefined
        }
        stats={[
          { value: `${formations.length}+`, label: 'Formations actives' },
          { value: 'PDF', label: 'Guides inclus' },
          { value: 'Quiz', label: 'Validation ≥ 70%' },
          { value: '24/7', label: 'Hors-ligne PWA' },
        ]}
      />

      {/* BANDE 4 ÉTAPES (signature #/catalog du FabLab) */}
      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {JOURNEY_STEPS.map((s) => (
              <div
                key={s.num}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-xs"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-extrabold">
                  {s.num}
                </span>
                <h3 className="font-extrabold text-slate-900 text-base">{s.title}</h3>
                <p className="text-xs text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CATALOGUE SUR BANDE MENTHE PÂLE (#f4faf6) */}
      <section className="py-12 sm:py-16 bg-[#f4faf6] border-t border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* En-tête + Recherche */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 mr-2">Formations</h2>
              <button
                type="button"
                onClick={() => setActiveTab('catalogue')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  activeTab === 'catalogue'
                    ? 'bg-[#08341d] text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                Catalogue ({formations.length})
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setActiveTab('mes-cours')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    activeTab === 'mes-cours'
                      ? 'bg-[#08341d] text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  Mes cours ({mesCours.length})
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un cours..."
                  className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                />
              </div>
              <select
                value={niveauFilter}
                onChange={(e) => setNiveauFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700"
              >
                <option value="">Tous niveaux</option>
                <option value="DEBUTANT">Débutant</option>
                <option value="INTERMEDIAIRE">Intermédiaire</option>
                <option value="AVANCE">Avancé</option>
              </select>
            </div>
          </div>

          {/* Pilules filières */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                !cultureFilter
                  ? 'bg-[#08341d] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
              }`}
            >
              Toutes
            </button>
            {cultures.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSearchParams({ cultureId: String(c.id) })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  cultureFilter === String(c.id)
                    ? 'bg-[#08341d] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
                }`}
              >
                {c.nom}
              </button>
            ))}
          </div>

          {/* Grille de cours */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : displayedFormations.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title="Aucune formation pour ce filtre"
              description="Essayez un autre niveau ou parcourez l'ensemble du catalogue."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setNiveauFilter('');
                    setActiveTab('catalogue');
                    setSearchParams({});
                  }}
                  className="px-4 py-2 rounded-xl bg-[#08341d] text-white text-sm font-bold cursor-pointer"
                >
                  Voir tout le catalogue
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedFormations.map((f) => {
                const { modulesCount, leconsCount, totalMinutes } = getCourseStats(f);
                const enrolled = isEnrolled(f.id);

                return (
                  <article
                    key={f.id}
                    className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
                  >
                    <div className="relative h-44 bg-gradient-to-br from-[#08341d] to-[#127b43] overflow-hidden">
                      {f.imageUrl ? (
                        <img
                          src={f.imageUrl}
                          alt={f.titre}
                          className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/80">
                          <GraduationCap className="w-12 h-12" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        {f.culture && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#08341d]/80 backdrop-blur text-white text-[11px] font-bold">
                            {f.culture.nom}
                          </span>
                        )}
                        <Badge variant="slate">{f.niveau}</Badge>
                      </div>
                      {enrolled && (
                        <div className="absolute top-3 right-3">
                          <Badge variant="emerald">
                            <CheckCircle2 className="w-3 h-3" /> Inscrit
                          </Badge>
                        </div>
                      )}
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-2">
                        {f.titre}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                        {f.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-emerald-700" />
                          {modulesCount} mod. • {leconsCount} leç.
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-700" />
                          ~{totalMinutes || 15} min
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-700 ml-auto">
                          <Award className="w-3.5 h-3.5" /> PDF
                        </span>
                      </div>

                      <div className="mt-auto pt-4">
                        {enrolled ? (
                          <Link
                            to={`/formations/${f.id}`}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                          >
                            <span>Continuer le cours</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={enrollingId === f.id}
                            onClick={() => handleEnroll(f.id)}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <span>
                              {enrollingId === f.id
                                ? 'Inscription...'
                                : isAuthenticated
                                ? 'Commencer le cours'
                                : 'Voir le cours'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
