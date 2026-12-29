import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sprout, MapPin, Phone, Award } from 'lucide-react';
import api from '../services/api';
import { Alerte, Culture, Formation, ProduitMarche, PublicStats } from '../types';
import { Badge } from '../components/ui/Badge';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { AssistantExpressWidget } from '../components/home/AssistantExpressWidget';
import { CasamanceMap } from '../components/home/CasamanceMap';

export const HomePage: React.FC = () => {
  const [stats, setStats] = useState<PublicStats>({
    cultures: 4,
    formations: 2,
    produitsMarche: 9,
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

  return (
    <div className="bg-white">
      {/* HERO OBLIQUE UNIFORME (style FabLab UniPod UASZ) */}
      <ObliqueHero
        eyebrow="CASA AGRISCHOOL · CASAMANCE · SÉNÉGAL"
        title={
          <>
            Cultiver votre savoir et{' '}
            <span className="text-emerald-300">récolter votre réussite.</span>
          </>
        }
        subtitle="Formations maraîchères pratiques, alertes saisonnières et vente directe entre producteurs et consommateurs locaux."
        actions={
          <>
            <Link
              to="/formations"
              className="px-5 py-3 rounded-xl bg-white text-[#08341d] hover:bg-emerald-50 font-bold text-sm transition-colors shadow-sm"
            >
              Explorer les formations
            </Link>
            <Link
              to="/marche"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm transition-colors"
            >
              Visiter le Marché Local
            </Link>
          </>
        }
        stats={[
          { value: loading ? '—' : `${stats.formations}+`, label: 'Formations pratiques' },
          { value: loading ? '—' : `${stats.produitsMarche}+`, label: 'Offres Marché Local' },
          { value: '100%', label: 'Circuit court Casamance' },
          { value: 'Ouvert', label: 'À tous · PWA' },
        ]}
      />

      {/* SECTION 1 — Marché Local (Fond blanc pur) */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
                Circuit court
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Produits frais du{' '}
                <span className="inline-block bg-[#08341d] text-white px-3 py-0.5 rounded-lg">
                  Marché Local
                </span>
              </h2>
            </div>
            <Link
              to="/marche"
              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <span>Tout le marché</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {produits.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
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
                      {p.statut === 'DISPONIBLE' ? 'En stock' : 'Pré-récolte'}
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
                  <p className="text-lg font-extrabold text-[#08341d] mt-2 tabular-nums">
                    {p.prixUnitaire.toLocaleString('fr-FR')} FCFA{' '}
                    <span className="text-xs font-medium text-slate-500">/ {p.unite}</span>
                  </p>
                  <div className="mt-auto pt-3">
                    <Link
                      to={`/marche?q=${encodeURIComponent(p.titre)}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Contacter</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — Carte interactive de Casamance (Bande menthe pâle #f4faf6) */}
      <section className="py-12 sm:py-16 bg-[#f4faf6] border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CasamanceMap produits={produits} />
        </div>
      </section>

      {/* SECTION 3 — Formations pratiques (Fond blanc pur) */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
                Académie E-Learning
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Formations{' '}
                <span className="inline-block bg-[#08341d] text-white px-3 py-0.5 rounded-lg">
                  pratiques
                </span>
              </h2>
            </div>
            <Link
              to="/formations"
              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <span>Tout le catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {formations.slice(0, 2).map((f) => (
              <Link
                key={f.id}
                to={`/formations/${f.codePublic || f.id}`}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-emerald-400 hover:shadow-md transition-all flex flex-col sm:flex-row"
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
                  <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                    Ouvrir le cours <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — Assistant Express Maraîcher (Bande menthe pâle #f4faf6) */}
      <section className="py-12 sm:py-16 bg-[#f4faf6] border-t border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AssistantExpressWidget
            cultures={cultures}
            formations={formations}
            alertes={alertes}
          />
        </div>
      </section>
    </div>
  );
};
