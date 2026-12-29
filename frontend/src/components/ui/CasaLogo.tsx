import React from 'react';

interface CasaLogoProps {
  /** 'light' = icône blanche (sur fond vert foncé), 'dark' = icône vert forêt (sur fond blanc) */
  variant?: 'light' | 'dark';
  /** 'badge' = écusson blanc dans un carré vert forêt arrondi (idéal Navbar / Footer) */
  mode?: 'badge' | 'bare';
  size?: number;
  className?: string;
}

/**
 * Emblème officiel Casa AgriSchool :
 * Écusson géométrique (soleil, collines/nuages, pousse centrale & sillons agricoles).
 */
export const CasaEmblem: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Contour écusson officiel */}
    <path
      d="M6 5 H42 V28 C42 37.5 34.5 43 24 44.5 C13.5 43 6 37.5 6 28 Z"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    {/* Séparations quadrants haut */}
    <line x1="6" y1="21" x2="42" y2="21" stroke="currentColor" strokeWidth="2.4" />
    <line x1="24" y1="5" x2="24" y2="44" stroke="currentColor" strokeWidth="2.4" />

    {/* Quadrant haut-gauche : Soleil */}
    <circle cx="15" cy="13" r="3.6" stroke="currentColor" strokeWidth="2.4" />

    {/* Quadrant haut-droit : Collines / nuages */}
    <path
      d="M24 18.5 C26.5 15 29.5 14.5 31.5 15.5 C33.5 11.5 38.5 11.5 42 16"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Sillons géométriques de la parcelle (gauche & droite) */}
    <path
      d="M14 21 V32 L24 43"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M34 21 V32 L24 43"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <line x1="6" y1="32" x2="14" y2="32" stroke="currentColor" strokeWidth="2.2" />
    <line x1="34" y1="32" x2="42" y2="32" stroke="currentColor" strokeWidth="2.2" />

    {/* Feuille gauche de la pousse */}
    <path
      d="M24 33 C19.5 33 16.5 29.5 17 25.5 C21 25.5 24 28.5 24 33 Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {/* Feuille droite de la pousse */}
    <path
      d="M24 31 C28.5 31 31.5 28 31 24 C27 24 24 27 24 31 Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const CasaLogo: React.FC<CasaLogoProps> = ({
  variant = 'dark',
  mode = 'badge',
  size = 24,
  className = '',
}) => {
  if (mode === 'bare') {
    return (
      <CasaEmblem
        size={size}
        className={`${variant === 'light' ? 'text-white' : 'text-[#147551]'} ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
        variant === 'light'
          ? 'bg-white/15 border border-white/25 text-white'
          : 'bg-[#147551] text-white shadow-xs'
      } ${className}`}
    >
      <CasaEmblem size={size} />
    </div>
  );
};
