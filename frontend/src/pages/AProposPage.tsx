import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { SplitHeading } from '../components/ui/SplitHeading';
import { TiltCard } from '../components/ui/TiltCard';

const OBJECTIVES = [
  {
    num: '01',
    title: 'Réduire la mévente',
    badgeClass: 'bg-rose-50 text-rose-600',
    desc: 'Calendrier de récoltes et circuit court pour échelonner les semis et éviter la surproduction sur les marchés locaux.',
  },
  {
    num: '02',
    title: 'Anticiper les ravageurs',
    badgeClass: 'bg-amber-50 text-amber-600',
    desc: 'Alerte précoce instantanée dès qu’une attaque phytosanitaire est détectée en Casamance.',
  },
  {
    num: '03',
    title: 'Conseil agronomique ouvert',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    desc: 'Posez une question à la voix ou par photo et recevez les conseils de nos agronomes vérifiés.',
  },
];

const PARTNERS = [
  { name: 'ISRA', role: 'Recherche Agricole & Semences' },
  { name: 'DRDR Ziguinchor', role: 'Développement Rural Régional' },
  { name: 'ANCAR', role: 'Conseil Agricole & Rural' },
  { name: 'GIE & Coopératives', role: 'Bignona, Oussouye & Nyassia' },
];

export const AProposPage: React.FC = () => {
  return (
    <div className="bg-white pb-20">
      <ObliqueHero
        compact
        eyebrow="NOTRE MISSION · CASAMANCE"
        title="L'excellence maraîchère au cœur de la"
        accentTitle="Casamance."
        actions={
          <>
            <Link
              to="/formations"
              className="px-5 py-3 rounded-full bg-white text-[#08341d] hover:bg-emerald-50 active:scale-[0.97] font-bold text-sm transition-all shadow-md inline-flex items-center gap-2"
            >
              <span>Découvrir les formations</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/forum"
              className="px-5 py-3 rounded-full bg-black/30 hover:bg-black/45 backdrop-blur-md text-white border border-white/30 active:scale-[0.97] font-bold text-sm transition-all"
            >
              Rejoindre le Forum
            </Link>
          </>
        }
      />

      {/* Les Objectifs Clés */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
          <Reveal variant="up">
            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 uppercase tracking-[0.14em]">
              <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
              Pourquoi Casa AgriSchool ?
            </span>
          </Reveal>
          <SplitHeading
            as="h2"
            text="Résoudre les défis du"
            accentText="maraîchage local"
            className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {OBJECTIVES.map((obj, idx) => (
            <Reveal
              key={obj.num}
              variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
              delay={idx * 90}
            >
              <TiltCard waveIndex={idx}>
                <div className="h-full bg-white rounded-3xl p-8 border border-emerald-100 hover:border-emerald-300 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4">
                  <div
                    className={`w-12 h-12 rounded-2xl ${obj.badgeClass} flex items-center justify-center font-black text-base`}
                  >
                    {obj.num}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{obj.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{obj.desc}</p>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Partenaires & Références Techniques */}
      <section className="bg-[#f4faf6] border-y border-emerald-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-10">
          <SplitHeading
            as="h2"
            text="Partenaires &"
            accentText="références techniques"
            className="text-2xl sm:text-3xl font-extrabold text-[#08341d]"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {PARTNERS.map((p, idx) => (
              <Reveal key={p.name} variant="zoom" delay={idx * 80}>
                <TiltCard waveIndex={idx}>
                  <div className="h-full bg-white p-6 rounded-2xl border border-emerald-100 hover:border-emerald-400 shadow-2xs hover:shadow-lg transition-all duration-300">
                    <div className="font-black text-lg text-[#08341d]">{p.name}</div>
                    <p className="text-xs text-slate-500 mt-1.5">{p.role}</p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
