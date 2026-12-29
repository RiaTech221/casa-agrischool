import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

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
    <footer className="bg-[#f4faf6] text-slate-700 border-t border-emerald-100 mt-auto">
      {/* Ligne supérieure — exacte disposition FabLab UniPod UASZ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#08341d] text-white flex items-center justify-center ring-2 ring-emerald-200 shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="font-extrabold text-slate-900 text-base tracking-tight">
                Casa <span className="text-emerald-700">AgriSchool</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                CASAMANCE · SÉNÉGAL
              </p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Cultiver votre savoir et récolter votre réussite · Ziguinchor, Sénégal.
          </p>
        </div>

        <div className="text-left md:text-right space-y-1">
          <p className="text-xs font-extrabold text-slate-900">Contact &amp; Horaires</p>
          <p className="text-xs text-slate-500">
            Lun – Ven : 8h30 – 18h30 · Sam : 9h – 14h · contact@agrischool.sn
          </p>
        </div>
      </div>

      {/* Ligne inférieure — copyright à gauche, unique bouton Connexion à droite */}
      <div className="border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            © 2026 Casa AgriSchool × Casamance, Sénégal
          </p>

          {isAuthenticated ? (
            <Link
              to={getDashboardRoute()}
              className="px-5 py-2 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
            >
              Mon Espace
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
            >
              Connexion
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
};
