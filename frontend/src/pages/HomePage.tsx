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
import { SplitHeading } from '../components/ui/SplitHeading';
import { TiltCard } from '../components/ui/TiltCard';
import { AssistantExpressWidget } from '../components/home/AssistantExpressWidget';
import { CasamanceMap } from '../components/home/CasamanceMap';

const VALUES = [
  { title: 'Savoir fertile', caption: 'Du champ aux rendements.', icon: Sprout },
  { title: 'Innovation utile', caption: 'Simple pour le terrain.', icon: Compass },
  { title: 'Communauté fiable', caption: 'De Ziguinchor à Oussouye.', icon: Users },
  { title: 'Durabilité locale', caption: 'Circuit court Casamance.', icon: Leaf },
];

const AUDIENCES = [
  {
    title: 'Petits maraîchers',
    tag: 'Ziguinchor',
    image:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Moyens producteurs',
    tag: 'Planification',
    image:
      'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Coopératives locales',
    tag: 'Collectifs',
    image:
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=700&auto=format&fit=crop&q=80',
  },
  {
    title: 'Jeunes entrepreneurs',
    tag: 'Certifié',
    image:
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700&auto=format&fit=crop&q=80',
  },
];

export const HomePage: React.FC = () => {
  const [stats, setStats] = useState<PublicStats>({
    cultures: 4,
    formations: 6,
    produitsMarche: 9,
    questionsForum: 4,
    expertsVerifies: 1,
  });
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [produits, setProduits] = useState<ProduitMarche[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [activeValueIdx, setActiveValueIdx] = useState(0);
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

  // Animation cyclique douce sur les 4 valeurs (style PayDunya "Encaissement / Paiement client")
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveValueIdx((prev) => (prev + 1) % VALUES.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bg-white overflow-x-hidden">
      {/* HERO OBLIQUE ILLUSTRÉ — Révélation mot-par-mot ODC, zéro texte résiduel */}
      <ObliqueHero
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Cultiver votre savoir et"
        accentTitle="récolter votre réussite."
        actions={
          <>
            <Link
              to="/formations"
              className="px-5 py-3 rounded-full bg-white text-[#08341d] hover:bg-emerald-50 active:scale-[0.97] font-bold text-sm transition-all shadow-md"
            >
              Explorer les formations
            </Link>
            <Link
              to="/marche"
              className="px-5 py-3 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-md text-white border border-white/30 active:scale-[0.97] font-bold text-sm transition-all"
            >
              Marché Local
            </Link>
          </>
        }
        stats={[
          { value: loading ? '—' : `${stats.formations}+`, label: 'Formations' },
          { value: loading ? '—' : `${stats.produitsMarche}+`, label: 'Offres Marché' },
          { value: '100%', label: 'Circuit court' },
          { value: '24/7', label: 'Mode Vocal' },
        ]}
      />

      {/* SECTION 0A — Qui sommes-nous ? (Bento animé cyclique style PayDunya, zéro pavé de texte) */}
      <section className="py-16 sm:py-22 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <Reveal variant="up">
                <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
                  Qui sommes-nous ?
                </span>
              </Reveal>
              <SplitHeading
                as="h2"
                text="Chaque parcelle devient une"
                accentText="salle de classe vivante."
                className="text-3xl sm:text-4xl font-extrabold text-[#08341d] leading-[1.08]"
              />

              <Reveal variant="mask-up" delay={140} className="pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="animate-float-gentle inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#08341d] text-white shadow-md">
                    <span className="text-base font-black text-emerald-300 tabular-nums">
                      20 000+
                    </span>
                    <span className="text-xs font-semibold text-emerald-50">
                      unités agricoles
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-200/80">
                    <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="text-xs font-bold text-[#08341d]">
                      Ferme de Niaouiss
                    </span>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* 4 Valeurs interactives avec halo menthe frais animé cyclique (style PayDunya, palette légère) */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-4">
              {VALUES.map((val, idx) => {
                const Icon = val.icon;
                const isActive = activeValueIdx === idx;
                return (
                  <Reveal key={val.title} variant="zoom" delay={idx * 75}>
                    <div
                      onMouseEnter={() => setActiveValueIdx(idx)}
                      className={`h-full rounded-3xl p-6 border transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-default space-y-3 ${
                        isActive
                          ? 'bg-[#e3f9ec] text-[#08341d] border-emerald-400 shadow-lg -translate-y-1.5 scale-[1.02] ring-2 ring-emerald-300/60'
                          : 'bg-[#f4faf6] text-slate-900 border-emerald-100 hover:border-emerald-300'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                          isActive
                            ? 'bg-emerald-600 text-white scale-110 shadow-sm'
                            : 'bg-white text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-extrabold">{val.title}</h3>
                      <p
                        className={`text-xs font-medium transition-opacity duration-300 ${
                          isActive ? 'text-emerald-900 opacity-100' : 'text-slate-500 opacity-80'
                        }`}
                      >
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

      {/* SECTION 0B — C'est pour qui ? (Marquee horizontal infini + titre mot-par-mot ODC) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-y border-emerald-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Reveal variant="up">
              <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
                Communauté
              </span>
            </Reveal>
            <SplitHeading
              as="h2"
              text="C'est pour"
              accentText="qui ?"
              className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
            />
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0 group"
          >
            <span>Rejoindre</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Défilement horizontal infini (pause au survol) */}
        <div className="relative">
          <div className="animate-marquee-left gap-6 px-3">
            {[...AUDIENCES, ...AUDIENCES].map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="group relative w-72 sm:w-80 h-64 rounded-3xl overflow-hidden bg-[#08341d] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 shrink-0"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#06251c]/90 via-[#06251c]/20 to-transparent" />
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-white text-[11px] font-bold">
                  {item.tag}
                </span>
                <div className="absolute bottom-5 left-5 right-5">
                  <h3 className="text-lg font-extrabold text-white drop-shadow-xs">
                    {item.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1 — Marché Local (Flux live PayDunya + entrée échelonnée + photos vives) */}
      <section className="py-16 sm:py-20 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="space-y-1.5">
              <Reveal variant="up">
                <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
                  Circuit court
                </span>
              </Reveal>
              <SplitHeading
                as="h2"
                text="Marché"
                accentText="Local"
                className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
              />
            </div>
            <Link
              to="/marche"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0 group"
            >
              <span>Tout le marché</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Bandeau flux en direct des prix du marché (style badges flux PayDunya) */}
        {produits.length > 0 && (
          <div className="mb-8 py-2">
            <div className="animate-marquee-left gap-3 px-3">
              {[...produits, ...produits].map((p, i) => (
                <Link
                  key={`ticker-${p.id}-${i}`}
                  to={`/marche?q=${encodeURIComponent(p.titre)}`}
                  className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#edfbf3] hover:bg-emerald-100 border border-emerald-200/80 text-xs font-bold text-[#08341d] transition-colors shrink-0"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="max-w-[160px] truncate">{p.titre}</span>
                  <span className="text-emerald-700 font-extrabold tabular-nums">
                    {p.prixUnitaire.toLocaleString('fr-FR')} F
                  </span>
                  <span className="text-slate-500 font-medium">· {p.localisation}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {produits.slice(0, 4).map((p, idx) => (
              <Reveal
                key={p.id}
                variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
                delay={idx * 85}
              >
                <TiltCard waveIndex={idx}>
                <Link
                  to={`/marche?q=${encodeURIComponent(p.titre)}`}
                  className="h-full group bg-white border border-emerald-100 hover:border-emerald-300 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl active:scale-[0.98] transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-52 bg-emerald-50 overflow-hidden">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.titre}
                        className="w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-emerald-300">
                        <Sprout className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#08341d] text-xs font-extrabold tabular-nums shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {p.prixUnitaire.toLocaleString('fr-FR')} F
                    </span>
                    <span className="absolute bottom-3 right-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs text-white text-[11px] font-semibold">
                      <MapPin className="w-3 h-3 text-emerald-300 shrink-0" />
                      {p.localisation}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                      {p.titre}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-emerald-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                  </div>
                </Link>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2 — Bassin maraîcher de Casamance (Carte interactive sombre très animée style PayDunya) */}
      <section className="py-16 sm:py-20 bg-[#f4faf6] border-y border-emerald-100">
        <Reveal variant="zoom" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CasamanceMap produits={produits} />
        </Reveal>
      </section>

      {/* SECTION 3 — Formations (Fond blanc pur) */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <div className="space-y-1.5">
              <Reveal variant="up">
                <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
                  <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
                  Parcours certifiants
                </span>
              </Reveal>
              <SplitHeading
                as="h2"
                text="Nos"
                accentText="Formations"
                className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
              />
            </div>
            <Link
              to="/formations"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950 shrink-0 group"
            >
              <span>Tout le catalogue</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {formations.slice(0, 2).map((f, idx) => (
              <Reveal
                key={f.id}
                variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
                delay={idx * 110}
              >
                <TiltCard waveIndex={idx}>
                <Link
                  to={`/formations/${f.codePublic || f.id}`}
                  className="h-full group bg-[#f4faf6] hover:bg-white border border-emerald-200/70 hover:border-emerald-400 rounded-3xl overflow-hidden hover:shadow-xl active:scale-[0.98] transition-all duration-300 flex flex-col sm:flex-row"
                >
                  <div className="relative sm:w-56 h-52 sm:h-auto bg-emerald-100 shrink-0 overflow-hidden">
                    {f.imageUrl && (
                      <img
                        src={f.imageUrl}
                        alt={f.titre}
                        className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#08341d] text-[11px] font-extrabold shadow-xs">
                      7 j gratuits
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {f.culture && (
                        <span className="inline-block px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-800 text-xs font-bold">
                          {f.culture.nom}
                        </span>
                      )}
                      <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-emerald-800 transition-colors">
                        {f.titre}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-emerald-100">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#08341d]">
                        Ouvrir le cours{' '}
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                      </span>
                      <span className="text-xs font-extrabold text-emerald-700 tabular-nums">
                        {(f.prixFcfa || 1500).toLocaleString('fr-FR')} F
                      </span>
                    </div>
                  </div>
                </Link>
                </TiltCard>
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
