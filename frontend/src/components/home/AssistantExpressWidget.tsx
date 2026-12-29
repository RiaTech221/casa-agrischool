import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Calendar,
  TrendingUp,
  BookOpen,
  Bell,
  Store,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { Alerte, Culture, Formation } from '../../types';
import { Badge } from '../ui/Badge';

interface AssistantExpressWidgetProps {
  cultures: Culture[];
  formations: Formation[];
  alertes: Alerte[];
}

interface AgronomicGuide {
  cycleJours: string;
  rendementHaKg: number;
  periodeIdeale: string;
  conseilCle: string;
}

const AGRONOMIC_GUIDES: Record<string, AgronomicGuide> = {
  tomate: {
    cycleJours: '85 – 100 jours',
    rendementHaKg: 25000,
    periodeIdeale: 'Novembre à Avril (saison sèche fraîche)',
    conseilCle: 'Semences tolérantes (Mongal F1) + tuteurage dès 2 semaines après repiquage.',
  },
  piment: {
    cycleJours: '90 – 120 jours',
    rendementHaKg: 12000,
    periodeIdeale: 'Octobre à Mai',
    conseilCle: 'Paillage organique + purin de neem préventif contre thrips et mouches blanches.',
  },
  oignon: {
    cycleJours: '110 – 130 jours',
    rendementHaKg: 28000,
    periodeIdeale: 'Novembre à Mars',
    conseilCle: 'Stopper l’arrosage 10 jours avant récolte pour une meilleure conservation.',
  },
  gombo: {
    cycleJours: '55 – 70 jours',
    rendementHaKg: 10000,
    periodeIdeale: 'Toute l’année (résistant à la chaleur)',
    conseilCle: 'Récolter tous les 2 jours tant que les fruits restent tendres.',
  },
};

function getGuide(cultureName: string): AgronomicGuide {
  const lower = cultureName.toLowerCase();
  if (lower.includes('tomate')) return AGRONOMIC_GUIDES.tomate;
  if (lower.includes('piment')) return AGRONOMIC_GUIDES.piment;
  if (lower.includes('oignon')) return AGRONOMIC_GUIDES.oignon;
  if (lower.includes('gombo')) return AGRONOMIC_GUIDES.gombo;
  return {
    cycleJours: '75 – 95 jours',
    rendementHaKg: 15000,
    periodeIdeale: 'Contre-saison maraîchère en Casamance',
    conseilCle: 'Privilégier le compost local et un arrosage régulier au pied.',
  };
}

export const AssistantExpressWidget: React.FC<AssistantExpressWidgetProps> = ({
  cultures,
  formations,
  alertes,
}) => {
  const [selectedCultureId, setSelectedCultureId] = useState<number | null>(null);
  const [superficie, setSuperficie] = useState<number>(0.5);

  const activeCulture = useMemo(() => {
    if (selectedCultureId) {
      return cultures.find((c) => c.id === selectedCultureId) || cultures[0];
    }
    return cultures[0];
  }, [cultures, selectedCultureId]);

  const guide = useMemo(
    () => (activeCulture ? getGuide(activeCulture.nom) : AGRONOMIC_GUIDES.tomate),
    [activeCulture]
  );

  const recommendedFormation = useMemo(() => {
    if (!activeCulture) return formations[0];
    return (
      formations.find((f) => f.culture?.id === activeCulture.id) || formations[0]
    );
  }, [activeCulture, formations]);

  const relatedAlertes = useMemo(() => {
    if (!activeCulture) return alertes.slice(0, 2);
    return alertes
      .filter((a) => !a.culture || a.culture.id === activeCulture.id)
      .slice(0, 2);
  }, [activeCulture, alertes]);

  const rendementEstime = Math.round(guide.rendementHaKg * superficie);

  if (cultures.length === 0) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <Badge variant="emerald" className="mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Outil interactif terrain
          </Badge>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Assistant Express Maraîcher
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Choisissez votre culture et votre superficie pour obtenir cycle, rendement estimé, alerte et formation dédiée.
          </p>
        </div>

        {/* Sélecteur rapide de culture */}
        <div className="flex flex-wrap gap-2">
          {cultures.map((culture) => {
            const selected = activeCulture?.id === culture.id;
            return (
              <button
                key={culture.id}
                type="button"
                onClick={() => setSelectedCultureId(culture.id)}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0b3d2e] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
              >
                {culture.nom}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contrôle superficie + Résultats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#f2fbf6] border border-emerald-100 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="superficie-range"
                className="text-sm font-bold text-slate-800"
              >
                Superficie cultivée
              </label>
              <span className="text-lg font-extrabold text-emerald-800 tabular-nums">
                {superficie.toFixed(2)} ha ({Math.round(superficie * 10000).toLocaleString('fr-FR')} m²)
              </span>
            </div>
            <input
              id="superficie-range"
              type="range"
              min="0.1"
              max="5"
              step="0.1"
              value={superficie}
              onChange={(e) => setSuperficie(parseFloat(e.target.value))}
              className="w-full accent-emerald-700 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>0,1 ha</span>
              <span>1 ha</span>
              <span>2,5 ha</span>
              <span>5 ha</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase">
                <Calendar className="w-4 h-4" />
                Cycle moyen
              </div>
              <p className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                {guide.cycleJours}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{guide.periodeIdeale}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase">
                <TrendingUp className="w-4 h-4" />
                Récolte estimée
              </div>
              <p className="text-base sm:text-lg font-extrabold text-slate-900 mt-1 tabular-nums">
                ~{rendementEstime.toLocaleString('fr-FR')} kg
              </p>
              <p className="text-xs text-slate-500 mt-0.5">En conduite optimisée</p>
            </div>
          </div>

          <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <strong className="text-slate-900">Conseil clé :</strong> {guide.conseilCle}
          </p>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* Formation recommandée */}
          {recommendedFormation && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-800 mb-1">
                  <BookOpen className="w-4 h-4" />
                  Formation recommandée
                </div>
                <h3 className="font-bold text-slate-900 text-base truncate">
                  {recommendedFormation.titre}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                  {recommendedFormation.description}
                </p>
              </div>
              <Link
                to={`/formations/${recommendedFormation.codePublic || recommendedFormation.id}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0b3d2e] text-white text-sm font-semibold hover:bg-emerald-800 transition-colors shrink-0"
              >
                <span>Démarrer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* Alertes liées */}
          <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="flex items-center gap-2 text-xs font-bold uppercase text-amber-800">
                <Bell className="w-4 h-4 text-amber-600" />
                Vigilance saisonnière ({activeCulture?.nom})
              </span>
              <Link to="/alertes" className="text-xs font-semibold text-emerald-700 hover:underline">
                Toutes les alertes →
              </Link>
            </div>
            {relatedAlertes.length > 0 ? (
              <div className="space-y-2.5">
                {relatedAlertes.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/60 border border-amber-100"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{a.titre}</p>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{a.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Aucune alerte critique active pour cette culture.</p>
            )}
          </div>

          {/* Lien direct Marché Local */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs sm:text-sm text-slate-600">
              Prêt à écouler votre récolte de <strong>{activeCulture?.nom}</strong> sans mévente ?
            </p>
            <Link
              to={`/marche?cultureId=${activeCulture?.id ?? ''}`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-950"
            >
              <Store className="w-4 h-4" />
              <span>Voir les offres sur le Marché Local</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
