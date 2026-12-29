import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CasaLogo } from '../ui/CasaLogo';

interface AuthSplitShellProps {
  activeTab: 'login' | 'register';
  children: React.ReactNode;
}

export const AuthSplitShell: React.FC<AuthSplitShellProps> = ({ activeTab, children }) => {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* PANNEAU GAUCHE PLEIN ÉCRAN — Éclairage émeraude + vague organique animée (style FabLab #/auth) */}
      <div className="relative lg:col-span-6 bg-gradient-to-br from-[#062a17] via-[#0d4f2b] to-[#167342] text-white flex flex-col justify-between p-8 sm:p-14 lg:pr-28 overflow-hidden">
        {/* Éclairages ambiants dynamiques */}
        <div
          aria-hidden="true"
          className="animate-orb-breath pointer-events-none absolute -top-24 right-8 w-[26rem] h-[26rem] rounded-full bg-[#4caf50]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-orb-breath-delayed pointer-events-none absolute bottom-12 left-1/4 w-[22rem] h-[22rem] rounded-full bg-[#7cc22e]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-950/60 blur-3xl"
        />

        {/* Bouton retour */}
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors backdrop-blur-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour à l&apos;accueil</span>
          </Link>
        </div>

        {/* Branding central */}
        <div className="relative z-10 my-12 max-w-lg space-y-6">
          <div className="flex items-center gap-3.5">
            <CasaLogo variant="light" size={28} className="w-12 h-12 rounded-2xl" />
            <div className="h-8 w-px bg-white/20" />
            <div>
              <p className="text-lg font-extrabold tracking-tight text-white leading-none">
                Casa <span className="text-emerald-300">AgriSchool</span>
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-200/85 font-bold mt-1">
                Casamance · Sénégal
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl xl:text-[2.65rem] font-extrabold tracking-tight leading-tight">
            Espace Casa AgriSchool
          </h1>

          <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-md">
            Formations maraîchères, alertes saisonnières et Marché Local en un seul accès.
          </p>
        </div>

        {/* Pied de panneau */}
        <div className="relative z-10 pt-5 border-t border-white/15 text-xs text-emerald-100/80 font-medium">
          Cultiver votre savoir et récolter votre réussite · Casamance
        </div>

        {/* VAGUE ORGANIQUE DOUBLE ANIMÉE ("serpent" fluide sans couture) */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-0 right-0 bottom-0 w-32 overflow-hidden pointer-events-none"
        >
          {/* Couche arrière vert lime ondulante (15s) */}
          <svg
            viewBox="0 0 140 1600"
            preserveAspectRatio="none"
            className="animate-wave-slow absolute top-0 right-0 w-full h-[200%]"
          >
            <path
              d="M 72,0 C 18,200 116,600 72,800 C 18,1000 116,1400 72,1600 L 140,1600 L 140,0 Z"
              fill="rgba(124, 194, 46, 0.34)"
            />
          </svg>

          {/* Couche avant blanche ondulante (10s) */}
          <svg
            viewBox="0 0 140 1600"
            preserveAspectRatio="none"
            className="animate-wave-fast absolute top-0 right-0 w-full h-[200%]"
          >
            <path
              d="M 96,0 C 136,200 46,600 96,800 C 136,1000 46,1400 96,1600 L 140,1600 L 140,0 Z"
              fill="#ffffff"
            />
          </svg>
        </div>
      </div>

      {/* PANNEAU DROIT BLANC PUR AÉRÉ */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-[380px] space-y-7">
          {/* Onglets Connexion / Inscription */}
          <div className="grid grid-cols-2 bg-[#f0f9f4] p-1.5 rounded-xl">
            {activeTab === 'login' ? (
              <>
                <span className="text-center py-2.5 rounded-lg bg-[#08341d] text-white text-xs font-bold shadow-xs">
                  Connexion
                </span>
                <Link
                  to="/register"
                  className="text-center py-2.5 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-bold transition-colors"
                >
                  Inscription
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-center py-2.5 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-bold transition-colors"
                >
                  Connexion
                </Link>
                <span className="text-center py-2.5 rounded-lg bg-[#08341d] text-white text-xs font-bold shadow-xs">
                  Inscription
                </span>
              </>
            )}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
