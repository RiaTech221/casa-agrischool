import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Sprout,
  MapPin,
  Phone,
  Award,
  BookOpen,
  Store,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { Alerte, Culture, Formation, ProduitMarche, PublicStats } from '../types';
import { Badge } from '../components/ui/Badge';
import { AssistantExpressWidget } from '../components/home/AssistantExpressWidget';
import { CasamanceMap } from '../components/home/CasamanceMap';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [statsRes, cultRes, formRes, marcheRes, alertRes] = await Promise.all([
          api.get<PublicStats>('/public/stats').catch(() => null),
          api.get<Culture[]>('/cultures').catch(() => ({ data: [] })),
          api.get<Formation[]>('/formations').catch(() => ({ data: [] })),
          api.get<ProduitMarche[]>('/marche').catch(() => ({ data: [] })),
          api.get<Alerte[]>('/alertes/public').catch(() => ({ data: [] })),
        ]);
        if (statsRes?.data) setStats(statsRes.data);
        setCultures(cultRes.data || []);
        setFormations(formRes.data || []);
        setProduits(marcheRes.data || []);
        setAlertes(alertRes.data || []);
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/marche?q=${encodeURIComponent(q)}` : '/marche');
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-16">
      {/* HERO ÉPURÉ — zéro répétition, focalisé sur l'essentiel */}
      <section className="bg-gradient-to-br from-[#06251c] via-[#0b3d2e] to-[#15803d] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Cultiver votre savoir et{' '}
                <span className="text-emerald-300">récolter votre réussite</span>
              </h1>

              <p className="text-base sm:text-lg text-emerald-100/90 max-w-lg leading-relaxed">
                Formations maraîchères pratiques, alertes de saison et mise en relation directe avec les consommateurs locaux de Casamance.
              </p>

              {/* Une seule recherche claire */}
              <form
                onSubmit={handleSearch}
                className="bg-white rounded-2xl p-1.5 shadow-lg max-w-lg flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un produit ou une commune (Tomate, Nyassia...)"
                  className="flex-1 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer shrink-0"
                >
                  Chercher
                </button>
              </form>

              {/* Chiffres clés intégrés sobrement */}
              <div className="flex flex-wrap items-center gap-6 pt-2 text-emerald-100">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-300" />
                  <span className="text-sm font-bold text-white tabular-nums">
                    {loading ? '—' : stats.produitsMarche}
                  </span>
                  <span className="text-xs">offres au marché</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-300" />
                  <span className="text-sm font-bold text-white tabular-nums">
                    {loading ? '—' : stats.formations}
                  </span>
                  <span className="text-xs">formations</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span className="text-sm font-bold text-white tabular-nums">
                    {loading ? '—' : stats.expertsVerifies}
                  </span>
                  <span className="text-xs">experts ISRA / DRDR</span>
                </div>
              </div>
            </div>

            {/* Visuel vivant : produit phare du marché ou illustration */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    En direct des parcelles de Casamance
                  </span>
                  <Link to="/marche" className="text-white hover:underline">
                    Voir tout →
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {produits.slice(0, 3).map((p) => (
                    <Link
                      key={p.id}
                      to={`/marche?q=${encodeURIComponent(p.titre)}`}
                      className="flex items-center gap-3 bg-white/95 hover:bg-white text-slate-900 rounded-2xl p-2.5 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-50 shrink-0">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.titre} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-emerald-600">
                            <Sprout className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{p.titre}</p>
                        <p className="text-[11px] text-slate-500">{p.localisation}</p>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-800 shrink-0 tabular-nums">
                        {p.prixUnitaire.toLocaleString('fr-FR')} F
                      </span>
                    </Link>
                  ))}
                  {!loading && produits.length === 0 && (
                    <p className="text-xs text-emerald-100 py-4 text-center">
                      Chargement des récoltes locales...
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTENU PRINCIPAL AÉRÉ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        {/* 1. Marché Local — Récoltes disponibles */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Marché Local
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Contact direct avec les producteurs, sans intermédiaire.
              </p>
            </div>
            <Link
              to="/marche"
              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900 shrink-0"
            >
              <span>Tout voir</span>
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
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      {p.localisation}
                    </span>
                    {p.producteurForme && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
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
                      <span>Contacter</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Carte interactive de Casamance */}
        <CasamanceMap produits={produits} />

        {/* 3. Formations pratiques */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Formations pratiques
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Modules courts accessibles hors-ligne avec attestation PDF.
              </p>
            </div>
            <Link
              to="/formations"
              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900 shrink-0"
            >
              <span>Catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {formations.slice(0, 2).map((f) => (
              <Link
                key={f.id}
                to={`/formations/${f.id}`}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-emerald-300 hover:shadow-md transition-all flex flex-col sm:flex-row"
              >
                <div className="sm:w-44 h-40 sm:h-auto bg-emerald-50 shrink-0 overflow-hidden">
                  {f.imageUrl && (
                    <img
                      src={f.imageUrl}
                      alt={f.titre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 mb-2">
                    {f.culture && <Badge variant="emerald">{f.culture.nom}</Badge>}
                    <Badge variant="slate">{f.niveau}</Badge>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base group-hover:text-emerald-800">
                    {f.titre}
                  </h3>
                  <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    Ouvrir le cours <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Assistant Express Maraîcher */}
        <AssistantExpressWidget
          cultures={cultures}
          formations={formations}
          alertes={alertes}
        />
      </div>
    </div>
  );
};
