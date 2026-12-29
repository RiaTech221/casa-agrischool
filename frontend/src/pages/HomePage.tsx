import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sprout,
  MapPin,
  Compass,
  Users,
  Leaf,
  Award,
} from 'lucide-react';
import api from '../services/api';
import { Alerte, Culture, Formation, ProduitMarche, PublicStats } from '../types';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { AssistantExpressWidget } from '../components/home/AssistantExpressWidget';
import { CasamanceMap } from '../components/home/CasamanceMap';

const VALUES = [
  {
    title: 'Savoir fertile',
    caption: 'De la pratique aux rendements.',
    icon: Sprout,
  },
  {
    title: 'Innovation utile',
    caption: 'Une tech simple pour le terrain.',
    icon: Compass,
  },
  {
    title: 'Communauté fiable',
    caption: 'Experts certifiés de Ziguinchor à Oussouye.',
    icon: Users,
  },
  {
    title: 'Durabilité locale',
    caption: 'Cultures résilientes et circuit court.',
    icon: Leaf,
  },
];

const AUDIENCES = [
  {
    title: 'Petits maraîchers',
    tag: 'Ziguinchor',
    benefit: 'Augmenter ses rendements et vendre sans mévente.',
    image:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Moyens producteurs',
    tag: 'Planification',
    benefit: 'Semer au bon moment grâce aux alertes saisonnières.',
    image:
      'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Coopératives locales',
    tag: 'Collectifs',
    benefit: 'Former les membres et mutualiser les débouchés.',
    image:
      'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Jeunes entrepreneurs',
    tag: 'Certifié',
    benefit: 'Se lancer avec des parcours validés et un marché direct.',
    image:
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700&auto=format&fit=crop&q=80',
  },
];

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

      {/* SECTION 0A — Qui sommes-nous ? (Visuel & identité Casa AgriSchool) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Mission & Ancrage Casamance */}
            <Reveal variant="left" className="lg:col-span-6 space-y-6">
              <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-[#08341d] text-xs font-extrabold tracking-wide">
                Qui sommes-nous ?
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#08341d] leading-tight">
                Chaque parcelle devient une salle de classe vivante.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Née au cœur de la Casamance, Casa AgriSchool relie l&apos;expertise
                agronomique, les alertes saisonnières et la vente directe pour semer
                au bon moment et récolter sans mévente.
              </p>

              {/* Repères de confiance terrain */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-200/70">
                  <span className="text-base font-black text-[#08341d] tabular-nums">
                    20 000+
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    unités agricoles en Casamance
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-200/70">
                  <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-bold text-[#08341d]">
                    Validé · Ferme de Niaouiss
                  </span>
                </div>
              </div>
            </Reveal>

            {/* 4 Valeurs en grille 2×2 visuelle */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {VALUES.map((val, idx) => {
                const Icon = val.icon;
                return (
                  <Reveal key={val.title} variant="up" delay={idx * 70}>
                    <div className="h-full group bg-[#f4faf6] hover:bg-white rounded-3xl p-6 border border-emerald-100 hover:border-emerald-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 space-y-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#08341d] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {val.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 leading-relaxed">
                        {val.caption}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 0B — C'est pour qui ? (Cartes photos parlantes, détail au survol) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08341d]">
              C&apos;est pour qui ?
            </h2>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0"
            >
              <span>Rejoindre</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {AUDIENCES.map((item, idx) => (
              <Reveal key={item.title} variant="zoom" delay={idx * 75}>
                <div className="group relative h-64 rounded-3xl overflow-hidden bg-[#08341d] shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08341d]/95 via-[#08341d]/35 to-transparent" />

                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold">
                    {item.tag}
                  </span>

                  <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
                    <h3 className="text-lg font-extrabold text-white leading-snug">
                      {item.title}
                    </h3>
                    <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-all duration-300">
                      <p className="overflow-hidden text-xs text-emerald-100/95 leading-relaxed">
                        {item.benefit}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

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
            {produits.slice(0, 4).map((p, idx) => (
              <Reveal key={p.id} variant="up" delay={idx * 70}>
                <Link
                  to={`/marche?q=${encodeURIComponent(p.titre)}`}
                  className="h-full group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-48 bg-emerald-50 overflow-hidden">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.titre}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-out"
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
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — Carte interactive de Casamance (Bande menthe pâle #f4faf6) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-y border-emerald-100">
        <Reveal variant="zoom" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CasamanceMap produits={produits} />
        </Reveal>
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
            {formations.slice(0, 2).map((f, idx) => (
              <Reveal key={f.id} variant="up" delay={idx * 90}>
                <Link
                  to={`/formations/${f.codePublic || f.id}`}
                  className="h-full group bg-white border border-slate-200/80 rounded-3xl overflow-hidden hover:border-emerald-400 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 flex flex-col sm:flex-row"
                >
                  <div className="sm:w-48 h-44 sm:h-auto bg-emerald-50 shrink-0 overflow-hidden">
                    {f.imageUrl && (
                      <img
                        src={f.imageUrl}
                        alt={f.titre}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-out"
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
                      Ouvrir le cours{' '}
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — Simulateur de récolte (Bande menthe pâle #f4faf6) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-t border-emerald-100">
        <Reveal variant="zoom" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AssistantExpressWidget
            cultures={cultures}
            formations={formations}
            alertes={alertes}
          />
        </Reveal>
      </section>
    </div>
  );
};
