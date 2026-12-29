import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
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
 * Carrousels cinématiques de 3 photos agricoles haute définition par section
 * (toutes vérifiées chargées, fondu enchaîné fluide + zoom-pan organique).
 */
function getSectionHeroImages(pathname: string): string[] {
  if (pathname.startsWith('/formations')) {
    return [
      'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/marche')) {
    return [
      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/alertes')) {
    return [
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/forum')) {
    return [
      'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  if (pathname.startsWith('/contact')) {
    return [
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1600&auto=format&fit=crop&q=85',
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=1600&auto=format&fit=crop&q=85',
    ];
  }
  // Accueil : parcelle maraîchère, jeunes plants et récolte fraîche en fondu cinématique
  return [
    'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=1600&auto=format&fit=crop&q=85',
  ];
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
    }, 2200);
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
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  return (
    <section className="relative overflow-hidden bg-[#06251c] text-white">
      {/* Carrousel d'images de fond parlantes en fondu enchaîné + mouvement Ken Burns */}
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
        {/* Légers halos de lumière solaire dérivants */}
        <div className="absolute -top-24 right-10 w-80 h-80 rounded-full bg-emerald-300/18 blur-3xl animate-orb-breath" />
        <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-lime-200/12 blur-3xl animate-orb-breath-delayed" />
        {/* Dégradé directionnel gauche uniquement pour garder les photos lumineuses et nettes */}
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
              className="lg:col-span-5 animate-fade-up"
              style={{ animationDelay: '240ms' }}
            >
              {/* Cadre verre flottant avec inclinaison 3D interactive + reflet cyclique sur chaque tuile */}
              <div
                onPointerMove={handleStatsPointerMove}
                onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
                style={{
                  transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
                className="animate-float-gentle relative bg-white/10 backdrop-blur-xl border border-white/25 rounded-3xl p-4 grid grid-cols-2 gap-3.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-out"
              >
                {stats.map((tile, i) => {
                  const isActive = activeTileIdx === i;
                  return (
                    <div
                      key={tile.label}
                      onMouseEnter={() => setActiveTileIdx(i)}
                      className={`relative overflow-hidden rounded-2xl px-4 py-5 text-center border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-default ${
                        isActive
                          ? 'bg-[#08341d]/85 border-emerald-300/80 shadow-[0_12px_28px_-8px_rgba(52,211,153,0.45)] -translate-y-1.5 scale-[1.03]'
                          : 'bg-[#052116]/60 border-white/15 hover:bg-[#062b1c]/75 hover:border-white/30'
                      }`}
                    >
                      {/* Reflet lumineux glissant sur la tuile active */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-200/25 to-transparent animate-glass-sheen"
                        />
                      )}

                      {/* Pastille vivante en haut à droite de la tuile active */}
                      <span
                        aria-hidden="true"
                        className={`absolute top-2.5 right-2.5 w-2 h-2 rounded-full transition-all duration-300 ${
                          isActive
                            ? 'bg-emerald-300 scale-100 shadow-[0_0_8px_#6ee7b7]'
                            : 'bg-white/20 scale-75'
                        }`}
                      />

                      <div className="overflow-clip relative z-10">
                        <p
                          className={`text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums transition-colors duration-300 ${
                            isActive ? 'text-emerald-200' : 'text-white'
                          }`}
                        >
                          {tile.value}
                        </p>
                      </div>
                      <p className="relative z-10 text-xs font-medium text-emerald-100/90 mt-1">
                        {tile.label}
                      </p>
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
