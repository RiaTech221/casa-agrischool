import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  Layers,
  Clock,
  Award,
  FileText,
  CheckCircle2,
  ArrowRight,
  Search,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import api from '../services/api';
import { Formation, Culture } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* BANDEAU ACADÉMIE E-LEARNING (100 % formation, style atingi / COLEAD) */}
      <div className="bg-gradient-to-r from-[#06251c] via-[#0b3d2e] to-teal-800 rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-200">
            <GraduationCap className="w-4 h-4" />
            Académie Casa AgriSchool • E-Learning
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Formez-vous à votre rythme aux techniques maraîchères
          </h1>
          <p className="text-sm text-emerald-100/90">
            Modules courts conçus avec les experts ISRA / DRDR, fiches PDF téléchargeables, quiz pratiques et attestation de réussite.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-emerald-100">
            <span className="inline-flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full">
              <Wifi className="w-3.5 h-3.5" /> Hors-ligne PWA
            </span>
            <span className="inline-flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full">
              <FileText className="w-3.5 h-3.5" /> Fiches PDF
            </span>
            <span className="inline-flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full">
              <Award className="w-3.5 h-3.5 text-amber-300" /> Attestation PDF
            </span>
          </div>
        </div>

        {isExpert && (
          <Link
            to="/expert/formations"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0b3d2e] text-xs sm:text-sm font-bold shrink-0 self-start md:self-center"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Gérer mes cours</span>
          </Link>
        )}
      </div>

      {/* ONGLETS PÉDAGOGIQUES + RECHERCHE + FILTRES */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('catalogue')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                activeTab === 'catalogue'
                  ? 'bg-[#0b3d2e] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Catalogue ({formations.length})
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setActiveTab('mes-cours')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                  activeTab === 'mes-cours'
                    ? 'bg-[#0b3d2e] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Mes cours suivis ({mesCours.length})
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 flex-1 md:max-w-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un cours (pépinière, tomate, neem...)"
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
            </div>

            <select
              value={niveauFilter}
              onChange={(e) => setNiveauFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 bg-white"
            >
              <option value="">Tous niveaux</option>
              <option value="DEBUTANT">Débutant</option>
              <option value="INTERMEDIAIRE">Intermédiaire</option>
              <option value="AVANCE">Avancé</option>
            </select>
          </div>
        </div>

        {/* Filtre thématique par culture */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          <span className="text-xs font-bold uppercase text-slate-400">Filière :</span>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
              !cultureFilter ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Toutes les filières
          </button>
          {cultures.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSearchParams({ cultureId: String(c.id) })}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                cultureFilter === String(c.id)
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {c.nom}
            </button>
          ))}
        </div>
      </div>

      {/* LISTE DES PARCOURS DE FORMATION (cartes horizontales pédagogiques, bien distinctes du Marché) */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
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
              className="px-4 py-2 rounded-xl bg-[#0b3d2e] text-white text-sm font-bold cursor-pointer"
            >
              Voir tout le catalogue
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {displayedFormations.map((f) => {
            const { modulesCount, leconsCount, totalMinutes } = getCourseStats(f);
            const enrolled = isEnrolled(f.id);

            return (
              <article
                key={f.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col sm:flex-row"
              >
                <div className="sm:w-48 h-44 sm:h-auto bg-emerald-950/10 shrink-0 relative">
                  {f.imageUrl ? (
                    <img
                      src={f.imageUrl}
                      alt={f.titre}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-700 bg-emerald-50">
                      <GraduationCap className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <Badge variant="forest">{f.niveau}</Badge>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {f.culture && <Badge variant="emerald">{f.culture.nom}</Badge>}
                    {enrolled && (
                      <Badge variant="sky">
                        <CheckCircle2 className="w-3 h-3" /> Inscrit
                      </Badge>
                    )}
                  </div>

                  <h2 className="font-extrabold text-slate-900 text-base sm:text-lg leading-snug">
                    {f.titre}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 line-clamp-2">
                    {f.description}
                  </p>

                  {/* Métadonnées pédagogiques */}
                  <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-emerald-700" />
                      {modulesCount} module{modulesCount > 1 ? 's' : ''} • {leconsCount} leçon{leconsCount > 1 ? 's' : ''}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-700" />
                      ~{totalMinutes || 15} min
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <Award className="w-3.5 h-3.5" />
                      Attestation
                    </span>
                  </div>

                  <div className="mt-auto pt-4 flex items-center gap-2">
                    {enrolled ? (
                      <Link
                        to={`/formations/${f.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors"
                      >
                        <span>Continuer la formation</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={enrollingId === f.id}
                        onClick={() => handleEnroll(f.id)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span>
                          {enrollingId === f.id
                            ? 'Inscription...'
                            : isAuthenticated
                            ? 'Commencer la formation'
                            : 'Consulter le programme'}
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
  );
};
