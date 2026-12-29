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

/**
 * Photos parlantes haute définition choisies spécifiquement pour chaque section
 * (visibles et lumineuses, sans être masquées par un voile vert opaque).
 */
function getSectionHeroImage(pathname: string): string {
  if (pathname.startsWith('/formations')) {
    // Mains d'agriculteur plantant de jeunes pousses vertes en plein champ
    return 'https://images.unsplash.com/photo-1592419044706-39796d40f98b?w=1800&auto=format&fit=crop&q=85';
  }
  if (pathname.startsWith('/marche')) {
    // Étal coloré de tomates fraîches, piments, légumes du marché local
    return 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1800&auto=format&fit=crop&q=85';
  }
  if (pathname.startsWith('/alertes')) {
    // Irrigation et gouttelettes sur jeunes cultures maraîchères
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=1800&auto=format&fit=crop&q=85';
  }
  if (pathname.startsWith('/forum')) {
    // Producteurs échangeant ensemble dans une parcelle verte
    return 'https://images.unsplash.com/photo-1595855759920-86582396756a?w=1800&auto=format&fit=crop&q=85';
  }
  if (pathname.startsWith('/contact')) {
    // Champ maraîcher ensoleillé et verdoyant
    return 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1800&auto=format&fit=crop&q=85';
  }
  // Accueil : parcelle maraîchère luxuriante sous le soleil
  return 'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?w=1800&auto=format&fit=crop&q=85';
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
    <section className="relative overflow-hidden bg-[#06251c] text-white">
      {/* Photo parlante lumineuse (opacity-95) + léger dégradé directionnel gauche pour garder l'image bien visible */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={heroBg}
          alt=""
          className="w-full h-full object-cover opacity-95 animate-hero-kenburns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#052116]/85 via-[#072b1c]/55 to-[#052116]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#052116]/60 via-transparent to-[#052116]/30" />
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
              className="animate-fade-up inline-flex items-center px-3.5 py-1 rounded-full bg-black/30 backdrop-blur-md border border-white/25 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100"
              style={{ animationDelay: '0ms' }}
            >
              {eyebrow}
            </div>

            <h1
              className={`animate-fade-up font-extrabold tracking-tight leading-[1.08] drop-shadow-md ${
                compact ? 'text-3xl sm:text-4xl' : 'text-3xl sm:text-5xl'
              }`}
              style={{ animationDelay: '80ms' }}
            >
              {title}
            </h1>

            {subtitle && (
              <p
                className="animate-fade-up text-sm sm:text-base text-white/90 max-w-xl leading-relaxed drop-shadow-xs"
                style={{ animationDelay: '150ms' }}
              >
                {subtitle}
              </p>
            )}

            {actions && (
              <div
                className="animate-fade-up flex flex-wrap items-center gap-3 pt-2"
                style={{ animationDelay: '210ms' }}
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
              <div className="bg-black/28 backdrop-blur-md border border-white/25 rounded-3xl p-4 grid grid-cols-2 gap-3 shadow-2xl">
                {stats.map((tile, i) => (
                  <div
                    key={tile.label}
                    style={{ animationDelay: `${260 + i * 65}ms` }}
                    className="animate-fade-up bg-[#052116]/60 hover:bg-[#052116]/75 border border-white/15 rounded-2xl px-4 py-5 text-center transition-all duration-300 hover:-translate-y-1"
                  >
                    <p className="text-xl sm:text-2xl font-extrabold text-white tracking-tight tabular-nums">
                      {tile.value}
                    </p>
                    <p className="text-xs font-medium text-emerald-100/90 mt-1">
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
