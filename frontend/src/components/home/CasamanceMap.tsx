import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Store } from 'lucide-react';
import { ProduitMarche } from '../../types';

interface CasamanceMapProps {
  produits: ProduitMarche[];
}

interface ZoneInfo {
  name: string;
  x: number;
  y: number;
  specialite: string;
}

const ZONES: ZoneInfo[] = [
  { name: 'Bignona', x: 158, y: 74, specialite: 'Piment · Tomate · Mangue' },
  { name: 'Oussouye', x: 96, y: 186, specialite: 'Gombo · Maraîchage côtier' },
  { name: 'Ziguinchor', x: 196, y: 148, specialite: 'Oignon · Marché central' },
  { name: 'Nyassia', x: 222, y: 204, specialite: 'Tomate Mongal F1 · Piment' },
  { name: 'Sédhiou', x: 352, y: 114, specialite: 'Paniers mixtes · Oignon' },
];

const HUB = { x: 196, y: 148 }; // Ziguinchor

export const CasamanceMap: React.FC<CasamanceMapProps> = ({ produits }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(2);
  const [paused, setPaused] = useState<boolean>(false);

  // Rotation automatique vivante entre les 5 bassins (style PayDunya carte 7 pays, pause au survol)
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % ZONES.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [paused]);

  const countForZone = (zoneName: string) =>
    produits.filter((p) =>
      p.localisation?.toLowerCase().includes(zoneName.toLowerCase())
    ).length;

  const activeZone = ZONES[selectedIdx] || ZONES[2];
  const activeCount = countForZone(activeZone.name);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden bg-gradient-to-br from-[#06251c] via-[#08341d] to-[#0d4d2c] text-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-emerald-800/60"
    >
      {/* Orbes ambiants animés (style PayDunya dark map) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl animate-orb-breath"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-lime-300/12 blur-3xl animate-orb-breath-delayed"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Carte interactive sombre avec flux animés & ondes radar */}
        <div className="lg:col-span-7 bg-[#041b14]/80 backdrop-blur-md rounded-2xl border border-white/10 p-4 sm:p-5 shadow-inner">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Bassin maraîcher · Casamance
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              En direct
            </span>
          </div>

          <svg
            viewBox="0 0 460 260"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Carte interactive animée des bassins maraîchers de Casamance"
          >
            <defs>
              <pattern id="casaDots" width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#34d399" opacity="0.16" />
              </pattern>
              <linearGradient id="riverGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                <stop offset="50%" stopColor="#34d399" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#a3e635" stopOpacity="0.4" />
              </linearGradient>
            </defs>

            {/* Trame pointillée façon carte PayDunya */}
            <rect x="0" y="0" width="460" height="260" rx="16" fill="url(#casaDots)" />

            {/* Silhouette organique de la Casamance */}
            <path
              d="M 42,60 C 120,30 280,35 420,65 L 432,195 C 320,235 160,240 55,210 Z"
              fill="#0d4d2c"
              fillOpacity="0.38"
              stroke="#34d399"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />

            {/* Fleuve Casamance lumineux */}
            <path
              d="M 48,170 C 130,155 215,155 290,132 C 345,115 390,105 425,98"
              fill="none"
              stroke="url(#riverGlow)"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Liaisons animées vers le marché central (Ziguinchor) */}
            {ZONES.filter((z) => z.name !== 'Ziguinchor').map((z) => {
              const isActive = z.name === activeZone.name;
              return (
                <line
                  key={`link-${z.name}`}
                  x1={z.x}
                  y1={z.y}
                  x2={HUB.x}
                  y2={HUB.y}
                  stroke={isActive ? '#a3e635' : '#34d399'}
                  strokeWidth={isActive ? 2.4 : 1.3}
                  strokeOpacity={isActive ? 0.95 : 0.35}
                  className="animate-dash-flow transition-all duration-300"
                />
              );
            })}

            {/* Points interactifs avec ondes radar */}
            {ZONES.map((zone, idx) => {
              const isSelected = idx === selectedIdx;
              const count = countForZone(zone.name);
              return (
                <g
                  key={zone.name}
                  onClick={() => setSelectedIdx(idx)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={zone.x}
                      cy={zone.y}
                      r="14"
                      fill="#a3e635"
                      className="animate-radar-ping"
                    />
                  )}
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={isSelected ? 12 : 8}
                    fill={isSelected ? '#a3e635' : '#10b981'}
                    stroke="#06251c"
                    strokeWidth="2.5"
                    className="transition-all duration-300"
                  />
                  <text
                    x={zone.x}
                    y={zone.y - 16}
                    textAnchor="middle"
                    fontSize={isSelected ? '13' : '11'}
                    fontWeight={isSelected ? '800' : '600'}
                    fill={isSelected ? '#ffffff' : '#a7f3d0'}
                  >
                    {zone.name}
                  </text>
                  {count > 0 && (
                    <text
                      x={zone.x}
                      y={zone.y + 3.5}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="900"
                      fill="#06251c"
                    >
                      {count}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Panneau dynamique synchronisé avec la zone active */}
        <div className="lg:col-span-5 space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
            Au plus près des parcelles
          </h2>

          <div
            key={activeZone.name}
            className="animate-fade-up bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 p-5 space-y-4 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold text-white">{activeZone.name}</h3>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-xs font-extrabold">
                <Store className="w-3.5 h-3.5" />
                {activeCount} offre{activeCount > 1 ? 's' : ''}
              </span>
            </div>

            <p className="text-sm font-semibold text-emerald-100/90">
              {activeZone.specialite}
            </p>

            <Link
              to={`/marche?localisation=${encodeURIComponent(activeZone.name)}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-white text-[#08341d] text-xs sm:text-sm font-extrabold hover:bg-emerald-50 active:scale-[0.97] transition-all shadow-sm group"
            >
              <span>Voir le marché à {activeZone.name}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {ZONES.map((z, idx) => (
              <button
                key={z.name}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
                  idx === selectedIdx
                    ? 'bg-[#a3e635] text-[#06251c] shadow-xs scale-105'
                    : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
