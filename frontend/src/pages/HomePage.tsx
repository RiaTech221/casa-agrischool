import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  Store,
  Bell,
  MessageSquare,
  ArrowRight,
  Sprout,
  ShieldCheck,
  MapPin,
  Phone,
  Sparkles,
  Award,
} from 'lucide-react';
import api from '../services/api';
import { Alerte, Culture, Formation, ProduitMarche, PublicStats, QuestionForum } from '../types';
import { Badge } from '../components/ui/Badge';
import { AssistantExpressWidget } from '../components/home/AssistantExpressWidget';
import { CasamanceMap } from '../components/home/CasamanceMap';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState<'formations' | 'marche'>('marche');

  const [stats, setStats] = useState<PublicStats>({
    cultures: 4,
    formations: 2,
    produitsMarche: 5,
    questionsForum: 1,
    expertsVerifies: 1,
  });
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [produits, setProduits] = useState<ProduitMarche[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [questions, setQuestions] = useState<QuestionForum[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [statsRes, cultRes, formRes, marcheRes, alertRes, questRes] = await Promise.all([
          api.get<PublicStats>('/public/stats').catch(() => null),
          api.get<Culture[]>('/cultures').catch(() => ({ data: [] })),
          api.get<Formation[]>('/formations').catch(() => ({ data: [] })),
          api.get<ProduitMarche[]>('/marche').catch(() => ({ data: [] })),
          api.get<Alerte[]>('/alertes/public').catch(() => ({ data: [] })),
          api.get<QuestionForum[]>('/forum/questions').catch(() => ({ data: [] })),
        ]);
        if (statsRes?.data) setStats(statsRes.data);
        setCultures(cultRes.data || []);
        setFormations(formRes.data || []);
        setProduits(marcheRes.data || []);
        setAlertes(alertRes.data || []);
        setQuestions((questRes.data || []).slice(0, 3));
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/${searchTarget}?q=${encodeURIComponent(q)}` : `/${searchTarget}`);
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* HERO — Style épuré FabLab UniPod UASZ + recherche immédiate Warwi */}
      <section className="relative bg-gradient-to-br from-[#06251c] via-[#0b3d2e] to-[#15803d] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-emerald-100 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Casamance • Formation • Alertes • Marché Local</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Produire mieux,{' '}
                <span className="inline-block bg-emerald-400/20 text-emerald-200 px-3 py-0.5 rounded-xl border border-emerald-300/30">
                  vendre direct
                </span>{' '}
                en Casamance.
              </h1>

              <p className="text-base sm:text-lg text-emerald-100/90 max-w-xl leading-relaxed">
                Formations pratiques hors-ligne, alertes saisonnières ciblées et vitrine directe entre maraîchers formés et consommateurs locaux.
              </p>

              {/* Recherche globale instantanée */}
              <form
                onSubmit={handleSearch}
                className="bg-white rounded-2xl p-2 shadow-xl max-w-xl flex flex-col sm:flex-row gap-2"
              >
                <div className="flex rounded-xl bg-slate-100 p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSearchTarget('marche')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      searchTarget === 'marche'
                        ? 'bg-[#0b3d2e] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Marché
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchTarget('formations')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      searchTarget === 'formations'
                        ? 'bg-[#0b3d2e] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Formations
                  </button>
                </div>

                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchTarget === 'marche'
                        ? 'Tomate, Piment, Nyassia, Ziguinchor...'
                        : 'Tomate, pépinière, goutte-à-goutte...'
                    }
                    className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
                >
                  Chercher
                </button>
              </form>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/marche"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0b3d2e] font-bold text-sm hover:bg-emerald-50 transition-colors shadow-sm"
                >
                  <Store className="w-4 h-4" />
                  <span>Explorer le Marché Local</span>
                </Link>
                <Link
                  to="/formations"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Suivre une formation</span>
                </Link>
              </div>
            </div>

            {/* Grille visuelle 2x2 verre dépoli (inspirée FabLab UniPod UASZ) */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {[
                {
                  icon: BookOpen,
                  title: 'Apprendre',
                  desc: 'Modules courts + Attestation PDF',
                  to: '/formations',
                },
                {
                  icon: Store,
                  title: 'Vendre direct',
                  desc: 'Producteurs ↔ Consommateurs',
                  to: '/marche',
                },
                {
                  icon: Bell,
                  title: 'Anticiper',
                  desc: 'Alertes ravageurs & météo',
                  to: '/alertes',
                },
                {
                  icon: MessageSquare,
                  title: 'Entraide',
                  desc: 'Experts ISRA / DRDR certifiés',
                  to: '/forum',
                },
              ].map(({ icon: Icon, title, desc, to }) => (
                <Link
                  key={title}
                  to={to}
                  className="group bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-5 transition-all hover:-translate-y-0.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-200 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-base">{title}</h3>
                  <p className="text-xs text-emerald-100/80 mt-1">{desc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BANDEAU KPI FLOTTANT (inspiré Warwi) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-24 relative z-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Cultures clés', value: stats.cultures, icon: Sprout },
            { label: 'Formations actives', value: stats.formations, icon: BookOpen },
            { label: 'Offres Marché Local', value: stats.produitsMarche, icon: Store },
            { label: 'Experts certifiés', value: stats.expertsVerifies, icon: ShieldCheck },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-md p-4 sm:p-5 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                  {loading ? '—' : value}
                </p>
                <p className="text-xs font-semibold text-slate-500 mt-1">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        {/* 1. Assistant Express Maraîcher */}
        <AssistantExpressWidget
          cultures={cultures}
          formations={formations}
          alertes={alertes}
        />

        {/* 2. Aperçu Marché Local (Produits frais) */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Circuit court Casamance
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
                Produits frais du Marché Local
              </h2>
            </div>
            <Link
              to="/marche"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900"
            >
              <span>Voir tout le marché</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {produits.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="relative h-40 bg-emerald-50">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.titre}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-300">
                      <Sprout className="w-10 h-10" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3">
                    <Badge variant={p.statut === 'DISPONIBLE' ? 'emerald' : 'amber'}>
                      {p.statut === 'DISPONIBLE' ? 'Disponible' : 'Pré-récolte'}
                    </Badge>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{p.localisation}</span>
                    {p.producteurForme && (
                      <span className="ml-auto inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Award className="w-3.5 h-3.5" /> Formé
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2">{p.titre}</h3>
                  <p className="text-lg font-extrabold text-emerald-800 mt-2">
                    {p.prixUnitaire.toLocaleString('fr-FR')} FCFA{' '}
                    <span className="text-xs font-medium text-slate-500">/ {p.unite}</span>
                  </p>
                  <div className="mt-auto pt-3">
                    <Link
                      to={`/marche?q=${encodeURIComponent(p.titre)}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Contacter {p.producteurNom.split(' ')[0]}</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Carte interactive de Casamance */}
        <CasamanceMap produits={produits} />

        {/* 4. Formations phares & Entraide Forum */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Parcours certifiants
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Formations pratiques
                </h2>
              </div>
              <Link to="/formations" className="text-sm font-bold text-emerald-700 hover:underline">
                Catalogue →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formations.slice(0, 2).map((f) => (
                <Link
                  key={f.id}
                  to={`/formations/${f.id}`}
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-emerald-300 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="h-36 bg-emerald-900/10 overflow-hidden">
                    {f.imageUrl && (
                      <img
                        src={f.imageUrl}
                        alt={f.titre}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      {f.culture && <Badge variant="emerald">{f.culture.nom}</Badge>}
                      <Badge variant="slate">{f.niveau}</Badge>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-emerald-800">
                      {f.titre}
                    </h3>
                    <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      Ouvrir le cours <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Communauté
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Questions récentes
                </h2>
              </div>
              <Link to="/forum" className="text-sm font-bold text-emerald-700 hover:underline">
                Forum →
              </Link>
            </div>

            <div className="space-y-3">
              {questions.map((q) => (
                <Link
                  key={q.id}
                  to={`/forum/questions/${q.id}`}
                  className="block bg-white border border-slate-200 rounded-2xl p-4 hover:border-emerald-300 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Badge variant={q.statut === 'RESOLUE' ? 'emerald' : 'amber'}>
                      {q.statut === 'RESOLUE' ? 'Résolue' : 'Ouverte'}
                    </Badge>
                    {q.culture && <span className="text-xs text-slate-500">{q.culture.nom}</span>}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2">{q.titre}</h3>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {q.reponses?.length || 0} réponse{(q.reponses?.length || 0) > 1 ? 's' : ''}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
