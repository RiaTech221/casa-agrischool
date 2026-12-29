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
}

export const ObliqueHero: React.FC<ObliqueHeroProps> = ({
  eyebrow,
  title,
  subtitle,
  actions,
  stats,
  compact = false,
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

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#08341d] via-[#0d542e] to-[#127b43] text-white">
      {/* Soft ambient orbs (FabLab UniPod signature) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-10 w-80 h-80 rounded-full bg-lime-300/10 blur-3xl"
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
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100">
              {eyebrow}
            </div>

            <h1
              className={`font-extrabold tracking-tight leading-[1.1] ${
                compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {title}
            </h1>

            {subtitle && (
              <p className="text-sm sm:text-base text-emerald-100/90 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}

            {actions && <div className="flex flex-wrap items-center gap-3 pt-2">{actions}</div>}
          </div>

          {hasStats && (
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 grid grid-cols-2 gap-3 shadow-xl">
                {stats.map((tile) => (
                  <div
                    key={tile.label}
                    className="bg-[#062a17]/55 border border-white/10 rounded-xl px-4 py-5 text-center"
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
