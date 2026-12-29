import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sprout, MapPin } from 'lucide-react';
import api from '../services/api';
import { Alerte, Culture, Formation, ProduitMarche, PublicStats } from '../types';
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

      {/* SECTION 1 — Marché Local (Épuré & aéré) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08341d]">
              Marché Local
            </h2>
            <Link
              to="/marche"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <span>Tout le marché</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {produits.slice(0, 4).map((p) => (
              <Link
                key={p.id}
                to={`/marche?q=${encodeURIComponent(p.titre)}`}
                className="group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                <div className="relative h-48 bg-emerald-50 overflow-hidden">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.titre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-300">
                      <Sprout className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                    {p.titre}
                  </h3>
                  <div className="mt-auto flex items-baseline justify-between gap-2 pt-1">
                    <span className="text-base font-extrabold text-[#08341d] tabular-nums">
                      {p.prixUnitaire.toLocaleString('fr-FR')} F
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {p.localisation}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — Carte interactive de Casamance (Bande menthe pâle #f4faf6) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CasamanceMap produits={produits} />
        </div>
      </section>

      {/* SECTION 3 — Formations (Fond blanc pur) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08341d]">
              Formations
            </h2>
            <Link
              to="/formations"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <span>Tout le catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {formations.slice(0, 2).map((f) => (
              <Link
                key={f.id}
                to={`/formations/${f.codePublic || f.id}`}
                className="group bg-white border border-slate-200/80 rounded-3xl overflow-hidden hover:border-emerald-400 hover:shadow-lg transition-all duration-300 flex flex-col sm:flex-row"
              >
                <div className="sm:w-48 h-44 sm:h-auto bg-emerald-50 shrink-0 overflow-hidden">
                  {f.imageUrl && (
                    <img
                      src={f.imageUrl}
                      alt={f.titre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    {f.culture && (
                      <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                        {f.culture.nom}
                      </span>
                    )}
                    <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-emerald-800 transition-colors">
                      {f.titre}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#08341d]">
                    Ouvrir le cours <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — Simulateur de récolte (Bande menthe pâle #f4faf6) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-t border-emerald-100">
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
