import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sprout, MapPin, Mail, LogIn, LayoutDashboard } from 'lucide-react';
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
    <footer className="bg-[#f2fbf6] text-slate-700 border-t border-emerald-200/70 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
          <div className="w-9 h-9 rounded-xl bg-[#0b3d2e] text-white flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <p className="font-extrabold text-slate-900 text-sm">Casa AgriSchool</p>
            <p className="text-xs text-slate-500">
              Cultiver votre savoir et récolter votre réussite • Casamance, Sénégal
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
            Ziguinchor, Bignona, Oussouye
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-emerald-700" />
            contact@agrischool.sn
          </span>
        </div>

        {/* Bouton unique Connexion / Inscription en bas du footer (style FabLab UniPod UASZ) */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              to={getDashboardRoute()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0b3d2e] hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Mon Espace</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0b3d2e] hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Espace Membre</span>
            </Link>
          )}
        </div>
      </div>

      <div className="border-t border-emerald-200/60 py-3 text-center text-[11px] text-slate-500">
        © 2026 Casa AgriSchool — Tous droits réservés.
      </div>
    </footer>
  );
};
