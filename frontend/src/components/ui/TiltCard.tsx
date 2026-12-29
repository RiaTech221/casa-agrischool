import React, { useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  /** Index de la carte pour décaler l'ondulation organique en vague */
  waveIndex?: number;
}

/**
 * Carte 3D interactive (inspirée d'Orange Digital Center) :
 * - Ondulation douce en vague au repos (pause sur la carte survolée)
 * - Inclinaison 3D fluide suivant la souris + halo lumineux spéculaire émeraude
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  waveIndex = 0,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 11,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  return (
    <div
      className={`h-full animate-card-wave ${className}`}
      style={{ animationDelay: `${(waveIndex % 6) * 0.45}s` }}
    >
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          transform: tilt.hovering
            ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.025, 1.025, 1.025)`
            : 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
        }}
        className="relative h-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
      >
        {children}
        {/* Halo spéculaire émeraude qui suit le curseur */}
        <span
          aria-hidden="true"
          style={{
            opacity: tilt.hovering ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(16, 185, 129, 0.22), transparent 60%)`,
          }}
          className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300 z-20"
        />
      </div>
    </div>
  );
};
