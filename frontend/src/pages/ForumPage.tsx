import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Plus,
  Search,
  CheckCircle2,
  ShieldCheck,
  Sprout,
  X,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import { QuestionForum, CategorieForum, Culture } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { TiltCard } from '../components/ui/TiltCard';

function getForumVisual(q: QuestionForum): string {
  if (q.culture?.imageUrl) return q.culture.imageUrl;
  const text = `${q.titre} ${q.culture?.nom || ''} ${q.categorie?.nom || ''}`.toLowerCase();
  if (text.includes('gombo')) {
    return 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('oignon')) {
    return 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('piment') || text.includes('thrips') || text.includes('neem')) {
    return 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('tomate')) {
    return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('irrigation') || text.includes('arrosage') || text.includes('goutte')) {
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('compost') || text.includes('sol') || text.includes('engrais')) {
    return 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=700&auto=format&fit=crop&q=80';
}

export const ForumPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [questions, setQuestions] = useState<QuestionForum[]>([]);
  const [categories, setCategories] = useState<CategorieForum[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortFilter, setSortFilter] = useState<'recent' | 'popular' | 'unresolved'>('recent');
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [titre, setTitre] = useState('');
  const [contenu, setContenu] = useState('');
  const [auteurNom, setAuteurNom] = useState('');
  const [catId, setCatId] = useState('');
  const [cultureId, setCultureId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadQuestions = async () => {
    try {
      let url = '/forum/questions';
      const params = new URLSearchParams();
      if (selectedCat) params.append('categorieId', String(selectedCat));
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (sortFilter === 'popular') params.append('sort', 'votes');
      if (sortFilter === 'unresolved') params.append('sort', 'unresolved');
      if (params.toString()) url += `?${params.toString()}`;

      const [qRes, cRes, cultRes] = await Promise.all([
        api.get<QuestionForum[]>(url),
        api.get<CategorieForum[]>('/forum/categories'),
        api.get<Culture[]>('/cultures'),
      ]);
      setQuestions(qRes.data || []);
      setCategories(cRes.data || []);
      setCultures(cultRes.data || []);
      if (cRes.data.length > 0 && !catId) setCatId(String(cRes.data[0].id));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [selectedCat, sortFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadQuestions();
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      await api.post('/forum/questions', {
        titre,
        contenu,
        auteurNom: isAuthenticated ? undefined : auteurNom.trim() || 'Producteur',
        categorieId: parseInt(catId, 10),
        cultureId: cultureId ? parseInt(cultureId, 10) : null,
      });
      setShowModal(false);
      setTitre('');
      setContenu('');
      setAuteurNom('');
      loadQuestions();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur lors de la publication.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const getAuthorDisplay = (q: QuestionForum) => {
    if (q.auteur) {
      return {
        name: `${q.auteur.prenom} ${q.auteur.nom}`,
        initial: q.auteur.prenom ? q.auteur.prenom[0] : 'U',
        isExpert:
          q.auteur.roles?.includes('ROLE_EXPERT') || q.auteur.profilExpert?.estVerifie,
      };
    }
    return {
      name: q.auteurNom || 'Producteur',
      initial: q.auteurNom ? q.auteurNom[0].toUpperCase() : 'P',
      isExpert: false,
    };
  };

  return (
    <div className="bg-white">
      <ObliqueHero
        compact
        eyebrow="CASA AGRISCHOOL · COMMUNAUTÉ"
        title="Forum d'Entraide"
        actions={
          !isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                if (selectedCat) setCatId(String(selectedCat));
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer bg-white text-[#08341d] hover:bg-emerald-50"
            >
              <Plus className="w-4 h-4" />
              <span>Poser une question</span>
            </button>
          ) : undefined
        }
      />

      <section
        className={`${
          isAuthenticated ? 'py-6' : 'py-14 sm:py-16'
        } bg-[#f4faf6] min-h-[65vh]`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-6">
          {/* Barre horizontale unique : Tri + Thèmes + Recherche (+ Action en mode connecté) */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              {(
                [
                  { id: 'recent', label: 'Récents' },
                  { id: 'popular', label: 'Populaires' },
                  { id: 'unresolved', label: 'Sans réponse' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer border whitespace-nowrap ${
                    sortFilter === tab.id
                      ? 'bg-[#08341d] text-white border-[#08341d]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={selectedCat ?? ''}
              onChange={(e) =>
                setSelectedCat(e.target.value ? Number(e.target.value) : null)
              }
              aria-label="Filtrer par thème"
              className="w-44 xl:w-52 shrink-0 px-3.5 py-2 rounded-full border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 focus:border-emerald-700 focus:outline-none cursor-pointer truncate"
            >
              <option value="">Tous les thèmes</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>

            <form
              onSubmit={handleSearch}
              className="flex-1 min-w-[170px] relative"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 text-xs sm:text-sm bg-white focus:border-emerald-700 focus:outline-none"
              />
            </form>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  if (selectedCat) setCatId(String(selectedCat));
                  setShowModal(true);
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#08341d] text-white hover:bg-emerald-800 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Poser une question</span>
              </button>
            )}
          </div>

          {/* Grille 3 colonnes visuelle (cartes photos épurées sans surcharge de texte) */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 rounded-3xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : questions.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-4 border border-slate-200/80">
              <MessageSquare className="w-10 h-10 text-emerald-700/50 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Aucune discussion ici</h3>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="px-5 py-2.5 rounded-full bg-[#08341d] text-white text-xs font-bold cursor-pointer"
              >
                Poser une question
              </button>
            </div>
          ) : (
            <div
              key={`${sortFilter}-${selectedCat ?? 'all'}`}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {questions.map((q, idx) => {
                const author = getAuthorDisplay(q);
                const replyCount = q.reponses?.length || 0;
                const isResolved =
                  q.reponses?.some((r) => r.estMeilleureReponse) || q.statut === 'RESOLUE';

                return (
                  <Reveal
                    key={q.id}
                    variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
                    delay={(idx % 6) * 70}
                  >
                  <TiltCard waveIndex={idx}>
                  <Link
                    to={`/forum/questions/${q.id}`}
                    className="h-full group bg-white rounded-3xl overflow-hidden border border-slate-200/80 hover:border-emerald-400 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col"
                  >
                    {/* Visuel thématique parlant */}
                    <div className="relative h-44 bg-[#08341d] overflow-hidden">
                      <img
                        src={getForumVisual(q)}
                        alt={q.titre}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                      {/* Pastille culture en haut à gauche */}
                      {q.culture && (
                        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold">
                          <Sprout className="w-3 h-3" />
                          <span>{q.culture.nom}</span>
                        </span>
                      )}

                      {/* Compteur réponses en haut à droite */}
                      <span
                        className={`absolute top-3.5 right-3.5 inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold shadow-xs ${
                          isResolved
                            ? 'bg-emerald-500 text-white'
                            : 'bg-black/45 backdrop-blur-xs text-white'
                        }`}
                      >
                        {isResolved && <CheckCircle2 className="w-3 h-3" />}
                        <span>
                          {replyCount} rép.
                        </span>
                      </span>

                      {/* Auteur compact en bas de l'image */}
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                          {author.initial}
                        </span>
                        <div className="min-w-0 flex items-center gap-1.5 text-xs text-white/95 font-semibold truncate">
                          <span className="truncate">{author.name}</span>
                          {author.isExpert && (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          )}
                          <span className="text-white/60">·</span>
                          <span className="text-white/75 text-[11px] shrink-0">
                            {new Date(q.createdAt).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Titre seul, épuré et aéré */}
                    <div className="p-5 flex-1 flex items-center justify-between gap-3">
                      <h3 className="text-[15px] font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors leading-snug line-clamp-2">
                        {q.titre}
                      </h3>
                      <span className="w-8 h-8 rounded-full bg-[#f4faf6] group-hover:bg-[#08341d] text-[#08341d] group-hover:text-white flex items-center justify-center shrink-0 transition-all duration-300 group-hover:translate-x-0.5">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </Link>
                  </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modale Poser une Question — libre sans connexion */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-900">Poser une question</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateQuestion} className="space-y-4">
              {!isAuthenticated && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Votre nom (optionnel)
                  </label>
                  <input
                    type="text"
                    value={auteurNom}
                    onChange={(e) => setAuteurNom(e.target.value)}
                    placeholder="Ex: Moussa Diatta"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Question *
                </label>
                <input
                  type="text"
                  required
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder="Ex: Feuilles de tomates qui jaunissent..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Thème *
                  </label>
                  <select
                    value={catId}
                    onChange={(e) => setCatId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-emerald-700 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Culture
                  </label>
                  <select
                    value={cultureId}
                    onChange={(e) => setCultureId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="">Toutes</option>
                    {cultures.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Détails *
                </label>
                <textarea
                  rows={4}
                  required
                  value={contenu}
                  onChange={(e) => setContenu(e.target.value)}
                  placeholder="Décrivez ce que vous observez sur votre parcelle..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Publication...' : 'Publier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
