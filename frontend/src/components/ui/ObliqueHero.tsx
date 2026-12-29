import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookOpen,
  Store,
  Sprout,
  Mic,
  Clock,
  Award,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SplitHeading } from './SplitHeading';

export interface HeroStatTile {
  value: string | number;
  label: string;
}

interface ObliqueHeroProps {
  eyebrow: string;
  title: React.ReactNode;
  accentTitle?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  stats?: HeroStatTile[];
  compact?: boolean;
  backgroundImage?: string;
}

/**
 * Carrousel 100 % UNIQUE par section (aucune image partagée entre 2 sections) :
 * - Image 1 : Visuel authentique Casamance généré sur mesure (stocké en local)
 * - Image 2 : Photographie agricole haute définition dédiée exclusivement à cette section
 */
function getSectionHeroImages(pathname: string): string[] {
  if (pathname.startsWith('/formations')) {
    return [
      '/images/hero/formations-casamance.jpg',
      'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/marche')) {
    return [
      '/images/hero/marche-casamance.jpg',
      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/alertes')) {
    return [
      '/images/hero/alertes-casamance.jpg',
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/forum')) {
    return [
      '/images/hero/forum-casamance.jpg',
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/contact')) {
    return [
      '/images/hero/contact-casamance.jpg',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  // Accueil : 2 visuels exclusifs à l'Accueil
  return [
    '/images/hero/accueil-casamance.jpg',
    'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1600&auto=format&fit=crop&q=85',
  ];
}

function getTileIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('formation')) return BookOpen;
  if (lower.includes('marché') || lower.includes('offre')) return Store;
  if (lower.includes('vocal') || lower.includes('voix')) return Mic;
  if (lower.includes('gratuit') || lower.includes('plan')) return Clock;
  if (lower.includes('quiz')) return CheckCircle2;
  if (lower.includes('pdf') || lower.includes('attestation') || lower.includes('guide'))
    return FileText;
  if (lower.includes('circuit')) return Sprout;
  return Award;
}

export const ObliqueHero: React.FC<ObliqueHeroProps> = ({
  eyebrow,
  title,
  accentTitle,
  subtitle,
  actions,
  stats,
  compact = false,
  backgroundImage,
}) => {
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTileIdx, setActiveTileIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const slides = backgroundImage ? [backgroundImage] : getSectionHeroImages(pathname);
  const statsCount = stats?.length ?? 0;

  // Fondu enchaîné cinématique des images de fond toutes les 5.5 s
  useEffect(() => {
    setSlideIdx(0);
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [pathname, slides.length]);

  // Rotation lumineuse cyclique sur les 4 cadres statistiques
  useEffect(() => {
    if (statsCount === 0) return;
    const id = window.setInterval(() => {
      setActiveTileIdx((prev) => (prev + 1) % statsCount);
    }, 2400);
    return () => window.clearInterval(id);
  }, [statsCount]);

  // Dans l'espace connecté (sidebar Apprenant/Expert/Admin), ne JAMAIS afficher la bande oblique vitrine
  const inSidebarWorkspace =
    isAuthenticated &&
    pathname !== '/' &&
    !pathname.startsWith('/contact') &&
    !pathname.startsWith('/a-propos');

  if (inSidebarWorkspace) {
    if (!actions) return null;
    return (
      <div className="bg-[#f4faf6]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 flex flex-wrap items-center justify-end gap-3">
          {actions}
        </div>
      </div>
    );
  }

  const hasStats = !compact && stats && stats.length > 0;

  const handleStatsPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 8, ry: x * 8 });
  };

  return (
    <section className="relative overflow-hidden bg-[#06251c] text-white">
      {/* Carrousel d'images uniques par section + mouvement Ken Burns */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {slides.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover animate-hero-pan transition-opacity duration-[1600ms] ease-out ${
              idx === slideIdx ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        {/* Halos lumineux doux dérivants */}
        <div className="absolute -top-24 right-10 w-80 h-80 rounded-full bg-emerald-300/18 blur-3xl animate-orb-breath" />
        <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-lime-200/12 blur-3xl animate-orb-breath-delayed" />
        {/* Dégradé directionnel gauche uniquement pour garder les photos nettes et lumineuses */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#06251c]/75 via-[#08341d]/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06251c]/45 via-transparent to-black/15" />
      </div>

      <div
        className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          compact ? 'pt-28 pb-24 sm:pt-32 sm:pb-28' : 'pt-28 pb-28 sm:pt-36 sm:pb-36'
        }`}
      >
        <div
          className={
            hasStats
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-center'
              : 'max-w-3xl'
          }
        >
          <div className={hasStats ? 'lg:col-span-7 space-y-5' : 'space-y-4'}>
            <div
              className="animate-fade-up inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-black/30 backdrop-blur-md border border-white/25 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100"
              style={{ animationDelay: '40ms' }}
            >
              <span className="w-4 h-[2px] rounded-full bg-emerald-400" />
              <span>{eyebrow}</span>
            </div>

            {typeof title === 'string' ? (
              <SplitHeading
                as="h1"
                immediate
                baseDelay={90}
                text={title}
                accentText={accentTitle}
                accentClassName="text-emerald-300"
                className={`font-extrabold leading-[1.04] drop-shadow-md ${
                  compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-5xl'
                }`}
              />
            ) : (
              <h1
                className={`animate-fade-up font-extrabold tracking-[-0.035em] leading-[1.05] drop-shadow-md ${
                  compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-5xl'
                }`}
                style={{ animationDelay: '80ms' }}
              >
                {title}
              </h1>
            )}

            {subtitle && (
              <p
                className="animate-fade-up text-sm sm:text-base text-white/90 max-w-xl leading-relaxed drop-shadow-xs"
                style={{ animationDelay: '220ms' }}
              >
                {subtitle}
              </p>
            )}

            {actions && (
              <div
                className="animate-fade-up flex flex-wrap items-center gap-3 pt-2"
                style={{ animationDelay: '320ms' }}
              >
                {actions}
              </div>
            )}
          </div>

          {hasStats && (
            <div
              className="lg:col-span-5 animate-fade-up relative"
              style={{ animationDelay: '240ms' }}
            >
              {/* Anneaux orbitaux rotatifs subtils derrière le bloc 4 cadres */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 280"
                className="pointer-events-none absolute -inset-6 w-[calc(100%+3rem)] h-[calc(100%+3rem)] opacity-70"
              >
                <g className="animate-spin-slow">
                  <circle
                    cx="180"
                    cy="140"
                    r="128"
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="1.2"
                    strokeOpacity="0.35"
                    strokeDasharray="6 10"
                  />
                  <circle cx="308" cy="140" r="4" fill="#a7f3d0" opacity="0.9" />
                </g>
                <g className="animate-spin-reverse-slow">
                  <circle
                    cx="180"
                    cy="140"
                    r="102"
                    fill="none"
                    stroke="#bef264"
                    strokeWidth="1"
                    strokeOpacity="0.28"
                    strokeDasharray="3 12"
                  />
                  <circle cx="180" cy="38" r="3" fill="#bef264" opacity="0.85" />
                </g>
              </svg>

              {/* Cadre verre flottant 3D avec tuiles animées à icônes rotatives & barre live */}
              <div
                onPointerMove={handleStatsPointerMove}
                onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
                style={{
                  transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
                className="animate-float-gentle relative z-10 bg-white/12 backdrop-blur-xl border border-white/30 rounded-3xl p-4 grid grid-cols-2 gap-3.5 shadow-[0_28px_64px_-18px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-out"
              >
                {stats.map((tile, i) => {
                  const isActive = activeTileIdx === i;
                  const Icon = getTileIcon(tile.label);
                  return (
                    <div
                      key={tile.label}
                      onMouseEnter={() => setActiveTileIdx(i)}
                      className={`relative overflow-hidden rounded-2xl p-4 flex flex-col items-center justify-center text-center border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-default ${
                        isActive
                          ? 'bg-gradient-to-br from-emerald-500/35 via-[#0a462c]/90 to-[#06251c]/95 border-emerald-300 shadow-[0_16px_32px_-8px_rgba(52,211,153,0.5)] -translate-y-2 scale-[1.04]'
                          : 'bg-[#06251c]/55 border-white/20 hover:bg-[#08341d]/75 hover:border-emerald-300/50 hover:-translate-y-1'
                      }`}
                    >
                      {/* Reflet lumineux glissant sur la tuile active */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-glass-sheen"
                        />
                      )}

                      {/* Badge icône qui tourne et s'illumine */}
                      <div
                        className={`relative z-10 w-9 h-9 rounded-xl flex items-center justify-center mb-2 transition-all duration-500 ${
                          isActive
                            ? 'bg-emerald-300 text-[#06251c] scale-110 -rotate-6 shadow-[0_0_20px_rgba(110,231,183,0.75)]'
                            : 'bg-white/15 text-emerald-200 rotate-0'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="overflow-clip relative z-10">
                        <p
                          className={`text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums transition-all duration-300 ${
                            isActive ? 'text-white scale-105' : 'text-white/95'
                          }`}
                        >
                          {tile.value}
                        </p>
                      </div>
                      <p className="relative z-10 text-[11px] font-semibold text-emerald-100/90 mt-0.5">
                        {tile.label}
                      </p>

                      {/* Barre de progression lumineuse en bas de la tuile active */}
                      <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 overflow-hidden">
                        {isActive && (
                          <div
                            key={`tile-bar-${i}`}
                            className="h-full bg-gradient-to-r from-emerald-300 to-lime-300 animate-tile-bar"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Indicateurs discrets du fondu cinématique des photos */}
      {slides.length > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-16 right-6 sm:right-10 z-10 flex items-center gap-1.5"
        >
          {slides.map((s, idx) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === slideIdx ? 'w-6 bg-emerald-300' : 'w-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      )}

      {/* Signature oblique diagonal cut sloping downward left -> right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-14 sm:h-16 bg-white"
        style={{ clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }}
      />
    </section>
  );
};
