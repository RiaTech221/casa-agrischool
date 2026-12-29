import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CasaLogo } from './ui/CasaLogo';

const PUBLIC_LINKS = [
  { label: 'Accueil', to: '/', match: (p: string) => p === '/' },
  { label: 'Formations', to: '/formations', match: (p: string) => p.startsWith('/formations') },
  { label: 'Marché Local', to: '/marche', match: (p: string) => p.startsWith('/marche') },
  { label: 'Alertes', to: '/alertes', match: (p: string) => p.startsWith('/alertes') },
  { label: 'Forum', to: '/forum', match: (p: string) => p.startsWith('/forum') },
  { label: 'Contact', to: '/contact', match: (p: string) => p.startsWith('/contact') },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Hystérésis ODC : compact à >= 72px, plein écran à <= 20px (zéro clignotement)
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 20 : y >= 72));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const inSidebarWorkspace =
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/expert') ||
    pathname.startsWith('/admin') ||
    (isAuthenticated &&
      (pathname.startsWith('/dashboard') ||
        pathname.startsWith('/exploitations') ||
        pathname.startsWith('/formations') ||
        pathname.startsWith('/marche') ||
        pathname.startsWith('/alertes') ||
        pathname.startsWith('/forum') ||
        pathname.startsWith('/quiz') ||
        pathname.startsWith('/profil') ||
        pathname.startsWith('/profile')));

  if (inSidebarWorkspace) {
    return null;
  }

  const getDashboardRoute = () => {
    if (user?.roles?.includes('ROLE_ADMIN')) return '/admin';
    if (user?.roles?.includes('ROLE_EXPERT')) return '/expert';
    return '/dashboard';
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    /* PayDunya pattern: pleine largeur avant scroll, puis pilule flottante fluide au scroll */
    <header className="sticky top-0 z-50 h-0">
      <div
        className={`pointer-events-none absolute inset-x-0 transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          scrolled ? 'top-3 px-3 sm:px-6' : 'top-0 px-0'
        }`}
      >
        <div
          className={`pointer-events-auto mx-auto h-14 flex items-center justify-between gap-4 backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
            scrolled
              ? 'max-w-5xl px-4 sm:px-5 rounded-full bg-white/92 ring-1 ring-emerald-900/12 shadow-[0_12px_32px_-16px_rgba(8,52,29,0.32)]'
              : 'max-w-full px-4 sm:px-8 lg:px-12 rounded-none bg-white/95 border-b border-emerald-100/80 shadow-none'
          }`}
        >
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <CasaLogo size={21} className="w-9 h-9 rounded-full group-hover:bg-[#0d542e] transition-colors" />
            <span className="font-extrabold text-slate-900 tracking-tight text-sm sm:text-base">
              Casa <span className="text-[#147551]">AgriSchool</span>
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-1">
            {PUBLIC_LINKS.map(({ label, to, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-[#08341d] text-white'
                      : 'text-slate-700 hover:text-[#08341d] hover:bg-emerald-50'
                  }`}
                >
                  {label}
                </Link>
              );
            })}

            {isAuthenticated && (
              <>
                <Link
                  to={getDashboardRoute()}
                  className="ml-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-[#08341d] active:scale-[0.97] transition-all duration-150"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Mon Espace</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Déconnexion"
                  className="p-1.5 rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </nav>

          {/* Sur mobile, si connecté, accès rapide Mon Espace */}
          {isAuthenticated && (
            <Link
              to={getDashboardRoute()}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#08341d] text-white text-xs font-semibold active:scale-[0.97] transition-transform"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Mon Espace</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
