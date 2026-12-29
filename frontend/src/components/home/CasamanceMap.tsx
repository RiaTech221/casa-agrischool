import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Store } from 'lucide-react';
import { ProduitMarche } from '../../types';
import { SplitHeading } from '../ui/SplitHeading';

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
  { name: 'Bignona', x: 158, y: 76, specialite: 'Piment · Tomate · Mangue' },
  { name: 'Oussouye', x: 96, y: 186, specialite: 'Gombo · Maraîchage côtier' },
  { name: 'Ziguinchor', x: 196, y: 148, specialite: 'Oignon · Marché central' },
  { name: 'Nyassia', x: 222, y: 204, specialite: 'Tomate Mongal F1 · Piment' },
  { name: 'Sédhiou', x: 352, y: 114, specialite: 'Paniers mixtes · Oignon' },
];

// Courbes entremêlées (Bézier) reliant les bassins maraîchers entre eux
const INTERTWINED_ROUTES = [
  { id: 'r-big-zig', d: 'M 158,76 Q 140,120 196,148', zone: 'Bignona', dur: '3.2s' },
  { id: 'r-ous-zig', d: 'M 96,186 Q 142,140 196,148', zone: 'Oussouye', dur: '3.6s' },
  { id: 'r-nya-zig', d: 'M 222,204 Q 240,174 196,148', zone: 'Nyassia', dur: '2.9s' },
  { id: 'r-sed-zig', d: 'M 352,114 Q 275,92 196,148', zone: 'Sédhiou', dur: '4.1s' },
  { id: 'r-big-sed', d: 'M 158,76 Q 260,42 352,114', zone: 'Bignona', dur: '4.8s' },
  { id: 'r-ous-nya', d: 'M 96,186 Q 160,224 222,204', zone: 'Oussouye', dur: '4.4s' },
  { id: 'r-nya-sed', d: 'M 222,204 Q 310,192 352,114', zone: 'Sédhiou', dur: '4.6s' },
];

export const CasamanceMap: React.FC<CasamanceMapProps> = ({ produits }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(2);
  const [paused, setPaused] = useState<boolean>(false);

  // Rotation automatique vivante entre les 5 bassins (pause au survol)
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
      className="relative overflow-hidden bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-emerald-200/80"
    >
      {/* Halo menthe très doux en arrière-plan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-100/70 blur-3xl animate-orb-breath"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-sky-100/60 blur-3xl animate-orb-breath-delayed"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Carte interactive vert menthe clair avec anneaux rotatifs + courbes entremêlées + flux vivants */}
        <div className="lg:col-span-7 bg-[#edfbf3] rounded-2xl border border-emerald-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0b4f32] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              Bassins maraîchers de Casamance
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-800">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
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
              <pattern id="casaMintDots" width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#10b981" opacity="0.16" />
              </pattern>
            </defs>

            {/* Trame pointillée légère */}
            <rect x="0" y="0" width="460" height="260" rx="16" fill="url(#casaMintDots)" />

            {/* Silhouette organique de la Casamance en vert menthe frais */}
            <path
              d="M 42,60 C 120,30 280,35 420,65 L 432,195 C 320,235 160,240 55,210 Z"
              fill="#d1fae5"
              fillOpacity="0.82"
              stroke="#34d399"
              strokeWidth="2"
            />

            {/* Anneaux orbitaux contre-rotatifs autour du carrefour central (Ziguinchor) */}
            <g className="animate-spin-slow">
              <circle
                cx="196"
                cy="148"
                r="56"
                fill="none"
                stroke="#10b981"
                strokeWidth="1.2"
                strokeOpacity="0.3"
                strokeDasharray="6 10"
              />
              <circle cx="252" cy="148" r="2.8" fill="#10b981" opacity="0.7" />
            </g>
            <g className="animate-spin-reverse-slow">
              <circle
                cx="196"
                cy="148"
                r="82"
                fill="none"
                stroke="#0ea5e9"
                strokeWidth="1.1"
                strokeOpacity="0.24"
                strokeDasharray="4 12"
              />
              <circle cx="196" cy="66" r="2.5" fill="#0ea5e9" opacity="0.65" />
            </g>

            {/* Fleuve Casamance bleu ciel + courant animé */}
            <path
              d="M 48,170 C 130,155 215,155 290,132 C 345,115 390,105 425,98"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M 48,170 C 130,155 215,155 290,132 C 345,115 390,105 425,98"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="animate-river-flow"
            />
            <text
              x="275"
              y="164"
              fontSize="11"
              fontWeight="700"
              fill="#0284c7"
              opacity="0.85"
            >
              Fleuve Casamance
            </text>

            {/* Courbes entremêlées animées + particules lumineuses circulant en continu */}
            {INTERTWINED_ROUTES.map((route) => {
              const isHighlighted =
                route.zone === activeZone.name || activeZone.name === 'Ziguinchor';
              return (
                <g key={route.id}>
                  <path
                    d={route.d}
                    fill="none"
                    stroke={isHighlighted ? '#059669' : '#34d399'}
                    strokeWidth={isHighlighted ? 2.2 : 1.3}
                    strokeOpacity={isHighlighted ? 0.8 : 0.35}
                    className="animate-dash-flow transition-all duration-300"
                  />
                  {/* Particule voyageant le long de la courbe entremêlée */}
                  <circle
                    r={isHighlighted ? 3.5 : 2.2}
                    fill={isHighlighted ? '#08341d' : '#10b981'}
                    opacity={isHighlighted ? 0.95 : 0.55}
                  >
                    <animateMotion dur={route.dur} repeatCount="indefinite" path={route.d} />
                  </circle>
                </g>
              );
            })}

            {/* Points interactifs avec doubles anneaux rotatifs + ondes radar émeraude */}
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
                    <>
                      <circle
                        cx={zone.x}
                        cy={zone.y}
                        r="16"
                        fill="#10b981"
                        className="animate-radar-ping"
                      />
                      <circle
                        cx={zone.x}
                        cy={zone.y}
                        r="21"
                        fill="none"
                        stroke="#059669"
                        strokeWidth="1.6"
                        strokeDasharray="5 5"
                        className="animate-spin-slow"
                      />
                    </>
                  )}
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={isSelected ? 13 : 9.5}
                    fill={isSelected ? '#08341d' : '#0f7644'}
                    stroke="#ffffff"
                    strokeWidth="3"
                    className="transition-all duration-300"
                  />
                  <text
                    x={zone.x}
                    y={zone.y - 20}
                    textAnchor="middle"
                    fontSize={isSelected ? '13.5' : '12'}
                    fontWeight={isSelected ? '800' : '700'}
                    fill="#06251c"
                  >
                    {zone.name}
                  </text>
                  {count > 0 && (
                    <text
                      x={zone.x}
                      y={zone.y + 3.5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      {count}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Panneau dynamique synchronisé "Au plus près des parcelles" */}
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
              <span className="w-5 h-[2px] rounded-full bg-emerald-500" />
              5 zones actives
            </span>
            <SplitHeading
              as="h2"
              text="Au plus près des"
              accentText="parcelles"
              className="text-2xl sm:text-3xl font-extrabold text-[#08341d] leading-tight"
            />
          </div>

          <div
            key={activeZone.name}
            className="animate-card-flip-in bg-[#f4faf6] rounded-2xl border border-emerald-200/80 p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold text-[#08341d]">{activeZone.name}</h3>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-800 text-xs font-extrabold shadow-2xs">
                <Store className="w-3.5 h-3.5 text-emerald-600" />
                {activeCount} offre{activeCount > 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeZone.specialite.split('·').map((tag, idx) => (
                <span
                  key={tag}
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className="animate-fade-up px-2.5 py-1 rounded-full bg-white border border-emerald-200/70 text-xs font-bold text-emerald-900"
                >
                  {tag.trim()}
                </span>
              ))}
            </div>

            {/* Barre de progression cyclique fluide */}
            <div className="h-1 w-full rounded-full bg-emerald-200/60 overflow-hidden">
              <div
                key={`bar-${activeZone.name}-${paused ? 'p' : 'r'}`}
                className={`h-full bg-emerald-600 rounded-full ${
                  paused ? 'w-full' : 'animate-progress-fill'
                }`}
              />
            </div>

            <Link
              to={`/marche?localisation=${encodeURIComponent(activeZone.name)}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#08341d] hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold active:scale-[0.97] transition-all shadow-sm group"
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer border ${
                  idx === selectedIdx
                    ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs scale-105'
                    : 'bg-white text-slate-700 border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50'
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
