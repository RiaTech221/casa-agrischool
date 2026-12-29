import React from 'react';
import { useLocation } from 'react-router-dom';
import { Sprout, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const Footer: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  if (location.pathname.startsWith('/expert') || location.pathname.startsWith('/admin')) {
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

  return (
    <footer className="bg-[#06251c] text-emerald-200 border-t border-emerald-900/60 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-white font-bold">
          <Sprout className="w-4 h-4 text-emerald-400" />
          <span>Casa AgriSchool</span>
          <span className="text-emerald-400/70 font-normal">• Casamance, Sénégal</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-emerald-300/90">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            Ziguinchor, Bignona, Oussouye
          </span>
          <span className="inline-flex items-center gap-1">
            <Phone className="w-3.5 h-3.5 text-emerald-400" />
            contact@agrischool.sn
          </span>
        </div>

        <p className="text-emerald-400/70">© 2026 Casa AgriSchool</p>
      </div>
    </footer>
  );
};
