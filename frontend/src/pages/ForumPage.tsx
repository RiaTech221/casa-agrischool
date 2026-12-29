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
          <button
            type="button"
            onClick={() => {
              if (selectedCat) setCatId(String(selectedCat));
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 bg-white text-[#08341d] hover:bg-emerald-50 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Poser une question</span>
          </button>
        }
      />

      <section className="py-14 sm:py-16 bg-[#f4faf6] min-h-[65vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* COLONNE GAUCHE (8 cols) : Discussions vivantes */}
            <div className="lg:col-span-8 space-y-6">
              {/* Barre recherche + tri */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex items-center gap-2">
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
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
                        sortFilter === tab.id
                          ? 'bg-[#08341d] text-white border-[#08341d]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSearch} className="w-full sm:w-64 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher..."
                    className="w-full pl-11 pr-4 py-2 rounded-full border border-slate-200 text-sm bg-white focus:border-emerald-700 focus:outline-none"
                  />
                </form>
              </div>

              {/* Cartes de discussion */}
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-40 rounded-3xl bg-white/80 animate-pulse" />
                  ))}
                </div>
              ) : questions.length === 0 ? (
                <div className="bg-white rounded-3xl p-14 text-center space-y-4 border border-slate-200/80">
                  <MessageSquare className="w-10 h-10 text-emerald-700/50 mx-auto" />
                  <h3 className="text-base font-bold text-slate-900">Aucune discussion ici</h3>
                  <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-[#08341d] text-white text-xs font-bold cursor-pointer"
                  >
                    Poser une question
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((q, idx) => {
                    const author = getAuthorDisplay(q);
                    const replyCount = q.reponses?.length || 0;
                    const isResolved =
                      q.reponses?.some((r) => r.estMeilleureReponse) || q.statut === 'RESOLUE';

                    return (
                      <Link
                        key={q.id}
                        to={`/forum/questions/${q.id}`}
                        style={{ animationDelay: `${idx * 50}ms` }}
                        className="animate-fade-up group block bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-full bg-[#08341d] text-white flex items-center justify-center font-bold text-xs shrink-0">
                              {author.initial}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate inline-flex items-center gap-1">
                                {author.name}
                                {author.isExpert && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                              </p>
                              <p className="text-xs text-slate-400">
                                {new Date(q.createdAt).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                              isResolved
                                ? 'bg-[#08341d] text-white'
                                : 'bg-[#f4faf6] text-[#08341d]'
                            }`}
                          >
                            {isResolved && <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>
                              {replyCount} réponse{replyCount > 1 ? 's' : ''}
                            </span>
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors leading-snug">
                          {q.titre}
                        </h3>

                        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                          {q.contenu}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          {q.culture ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                              <Sprout className="w-3.5 h-3.5" />
                              <span>{q.culture.nom}</span>
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#08341d] group-hover:translate-x-0.5 transition-transform">
                            <span>Lire la discussion</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* COLONNE DROITE STICKY (4 cols) : Action + Thèmes */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
              <div className="rounded-3xl bg-gradient-to-br from-[#08341d] to-[#12663a] p-7 text-white shadow-sm space-y-4">
                <h3 className="text-lg font-extrabold leading-snug">
                  Un souci sur votre parcelle ?
                </h3>
                <p className="text-xs text-emerald-100/90 leading-relaxed">
                  Posez votre question librement, même sans compte.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedCat) setCatId(String(selectedCat));
                    setShowModal(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white hover:bg-emerald-50 text-[#08341d] text-sm font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Poser une question</span>
                </button>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
                <h4 className="text-sm font-extrabold text-slate-900">Thèmes</h4>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCat(null)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      selectedCat === null
                        ? 'bg-[#08341d] text-white'
                        : 'text-slate-700 hover:bg-[#f4faf6]'
                    }`}
                  >
                    Toutes les discussions
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCat(c.id)}
                      className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        selectedCat === c.id
                          ? 'bg-[#08341d] text-white'
                          : 'text-slate-700 hover:bg-[#f4faf6]'
                      }`}
                    >
                      {c.nom}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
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
