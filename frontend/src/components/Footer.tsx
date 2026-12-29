import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CasaLogo } from './ui/CasaLogo';
import { Reveal } from './ui/Reveal';

export const Footer: React.FC = () => {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  if (
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/expert') ||
    location.pathname.startsWith('/admin')
  ) {
    return null;
  }
  if (
    isAuthenticated &&
    (location.pathname.startsWith('/dashboard') ||
      location.pathname.startsWith('/exploitations') ||
      location.pathname.startsWith('/alertes') ||
      location.pathname.startsWith('/marche') ||
      location.pathname.startsWith('/profile') ||
      location.pathname.startsWith('/profil') ||
      location.pathname.startsWith('/formations') ||
      location.pathname.startsWith('/quiz') ||
      location.pathname.startsWith('/forum'))
  ) {
    return null;
  }

  const getDashboardRoute = () => {
    if (user?.roles?.includes('ROLE_ADMIN')) return '/admin';
    if (user?.roles?.includes('ROLE_EXPERT')) return '/expert';
    return '/dashboard';
  };

  return (
    <footer className="bg-[#f4faf6] text-slate-700 border-t border-emerald-100/80 mt-auto">
      {/* Ligne supérieure — épurée, aérée et animée au scroll */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <Reveal variant="left">
          <div className="flex items-center gap-3.5">
            <CasaLogo size={24} />
            <div>
              <p className="font-extrabold text-slate-900 text-base tracking-tight">
                Casa <span className="text-[#147551]">AgriSchool</span>
              </p>
              <p className="text-sm text-slate-500 mt-0.5">
                Cultiver votre savoir et récolter votre réussite.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal variant="right" delay={80}>
          <div className="text-left md:text-right">
            <a
              href="mailto:contact@agrischool.sn"
              className="text-sm font-semibold text-slate-800 hover:text-emerald-700 transition-colors"
            >
              contact@agrischool.sn
            </a>
            <p className="text-xs text-slate-400 mt-0.5">Ziguinchor, Sénégal</p>
          </div>
        </Reveal>
      </div>

      {/* Ligne inférieure — copyright minimaliste + unique bouton Connexion */}
      <div className="border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400">© 2026 Casa AgriSchool</p>

          {isAuthenticated ? (
            <Link
              to={getDashboardRoute()}
              className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
            >
              Mon Espace
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
            >
              Connexion
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
};
