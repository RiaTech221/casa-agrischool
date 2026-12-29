import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export interface HeroStatTile {
  value: string | number;
  label: string;
}

interface ObliqueHeroProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  actions?: React.ReactNode;
  stats?: HeroStatTile[];
  compact?: boolean;
  backgroundImage?: string;
}

function getSectionHeroImage(pathname: string): string {
  if (pathname.startsWith('/formations')) {
    return 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1600&auto=format&fit=crop&q=80';
  }
  if (pathname.startsWith('/marche')) {
    return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=1600&auto=format&fit=crop&q=80';
  }
  if (pathname.startsWith('/alertes')) {
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=1600&auto=format&fit=crop&q=80';
  }
  if (pathname.startsWith('/forum')) {
    return 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=1600&auto=format&fit=crop&q=80';
  }
  if (pathname.startsWith('/contact')) {
    return 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600&auto=format&fit=crop&q=80';
}

export const ObliqueHero: React.FC<ObliqueHeroProps> = ({
  eyebrow,
  title,
  subtitle,
  actions,
  stats,
  compact = false,
  backgroundImage,
}) => {
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();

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
  const heroBg = backgroundImage || getSectionHeroImage(pathname);

  return (
    <section className="relative overflow-hidden bg-[#062a17] text-white">
      {/* Image parlante thématique par section avec mouvement Ken Burns fluide */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={heroBg}
          alt=""
          className="w-full h-full object-cover opacity-40 animate-hero-kenburns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#062a17]/92 via-[#08341d]/82 to-[#127b43]/72" />
      </div>

      {/* Orbes lumineux organiques (style PayDunya / FabLab) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl animate-orb-breath"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-10 w-80 h-80 rounded-full bg-lime-300/15 blur-3xl animate-orb-breath-delayed"
      />

      <div
        className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          compact ? 'pt-10 pb-24 sm:pt-12 sm:pb-28' : 'pt-12 pb-28 sm:pt-16 sm:pb-32'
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
              className="animate-fade-up inline-flex items-center px-3.5 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100"
              style={{ animationDelay: '0ms' }}
            >
              {eyebrow}
            </div>

            <h1
              className={`animate-fade-up font-extrabold tracking-tight leading-[1.1] drop-shadow-xs ${
                compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-5xl'
              }`}
              style={{ animationDelay: '80ms' }}
            >
              {title}
            </h1>

            {subtitle && (
              <p
                className="animate-fade-up text-sm sm:text-base text-emerald-50/90 max-w-2xl leading-relaxed"
                style={{ animationDelay: '160ms' }}
              >
                {subtitle}
              </p>
            )}

            {actions && (
              <div
                className="animate-fade-up flex flex-wrap items-center gap-3 pt-2"
                style={{ animationDelay: '220ms' }}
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
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 grid grid-cols-2 gap-3 shadow-2xl">
                {stats.map((tile, i) => (
                  <div
                    key={tile.label}
                    style={{ animationDelay: `${260 + i * 60}ms` }}
                    className="animate-fade-up bg-[#062a17]/60 hover:bg-[#062a17]/75 border border-white/15 rounded-xl px-4 py-5 text-center transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <p className="text-xl sm:text-2xl font-extrabold text-white tracking-tight tabular-nums">
                      {tile.value}
                    </p>
                    <p className="text-xs font-medium text-emerald-200/90 mt-1">
                      {tile.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Signature oblique diagonal cut sloping downward left -> right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-14 sm:h-16 bg-white"
        style={{ clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }}
      />
    </section>
  );
};
