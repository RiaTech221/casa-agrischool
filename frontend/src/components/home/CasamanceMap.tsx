import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Store } from 'lucide-react';
import { ProduitMarche } from '../../types';
import { Badge } from '../ui/Badge';

interface CasamanceMapProps {
  produits: ProduitMarche[];
}

interface ZoneInfo {
  name: string;
  subtitle: string;
  x: number;
  y: number;
  specialite: string;
}

const ZONES: ZoneInfo[] = [
  { name: 'Bignona', subtitle: 'Nord Casamance', x: 165, y: 78, specialite: 'Piment, Tomate, Mangue' },
  { name: 'Oussouye', subtitle: 'Basse-Casamance', x: 105, y: 185, specialite: 'Gombo, Maraîchage côtier' },
  { name: 'Ziguinchor', subtitle: 'Capitale régionale', x: 195, y: 152, specialite: 'Oignon, Marché central' },
  { name: 'Nyassia', subtitle: 'Bassin maraîcher', x: 218, y: 205, specialite: 'Tomate Mongal F1, Piment' },
  { name: 'Sédhiou', subtitle: 'Moyenne-Casamance', x: 345, y: 118, specialite: 'Paniers mixtes, Oignon' },
];

export const CasamanceMap: React.FC<CasamanceMapProps> = ({ produits }) => {
  const [selectedZone, setSelectedZone] = useState<string>('Ziguinchor');

  const countForZone = (zoneName: string) =>
    produits.filter((p) =>
      p.localisation?.toLowerCase().includes(zoneName.toLowerCase())
    ).length;

  const activeZone = ZONES.find((z) => z.name === selectedZone) || ZONES[2];
  const activeCount = countForZone(activeZone.name);

  return (
    <section className="bg-[#f2fbf6] border border-emerald-100 rounded-3xl p-5 sm:p-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Carte SVG hors-ligne */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Bassins maraîchers de Casamance
            </span>
            <Badge variant="emerald">100 % hors-ligne</Badge>
          </div>

          <svg
            viewBox="0 0 460 260"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Carte interactive des bassins maraîchers de Casamance"
          >
            {/* Fond océan / fleuve Casamance stylisé */}
            <rect x="0" y="0" width="460" height="260" rx="16" fill="#ecfdf5" />
            <path
              d="M 42,60 C 120,30 280,35 420,65 L 432,195 C 320,235 160,240 55,210 Z"
              fill="#d1fae5"
              stroke="#6ee7b7"
              strokeWidth="2"
            />
            {/* Fleuve Casamance */}
            <path
              d="M 48,170 C 130,155 215,155 290,132 C 345,115 390,105 425,98"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.55"
            />
            <text x="278" y="152" fontSize="10" fill="#0369a1" fontWeight="600" opacity="0.8">
              Fleuve Casamance
            </text>

            {/* Points interactifs */}
            {ZONES.map((zone) => {
              const isSelected = zone.name === selectedZone;
              const count = countForZone(zone.name);
              return (
                <g
                  key={zone.name}
                  onClick={() => setSelectedZone(zone.name)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={zone.x}
                      cy={zone.y}
                      r="20"
                      fill="#15803d"
                      opacity="0.18"
                    />
                  )}
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={isSelected ? 11 : 8}
                    fill={isSelected ? '#0b3d2e' : '#15803d'}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <text
                    x={zone.x}
                    y={zone.y - 15}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight={isSelected ? '800' : '600'}
                    fill="#06251c"
                  >
                    {zone.name}
                  </text>
                  {count > 0 && (
                    <text
                      x={zone.x}
                      y={zone.y + 4}
                      textAnchor="middle"
                      fontSize="9"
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

        {/* Panneau détails zone sélectionnée */}
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Réseau local producteurs ↔ consommateurs
          </p>
          <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">
            Achetez directement au plus près des parcelles
          </h2>

          <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{activeZone.name}</h3>
                <p className="text-xs text-slate-500">{activeZone.subtitle}</p>
              </div>
              <Badge variant={activeCount > 0 ? 'emerald' : 'slate'}>
                <Store className="w-3.5 h-3.5" />
                {activeCount} offre{activeCount > 1 ? 's' : ''}
              </Badge>
            </div>

            <p className="text-sm text-slate-600">
              <strong className="text-slate-800">Spécialités phares :</strong> {activeZone.specialite}
            </p>

            <Link
              to={`/marche?localisation=${encodeURIComponent(activeZone.name)}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b3d2e] text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
            >
              <span>Explorer le marché à {activeZone.name}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ZONES.map((z) => (
              <button
                key={z.name}
                type="button"
                onClick={() => setSelectedZone(z.name)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  z.name === selectedZone
                    ? 'bg-[#0b3d2e] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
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
