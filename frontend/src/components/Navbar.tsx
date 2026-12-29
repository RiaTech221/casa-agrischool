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
    /* Exact morphing ODC : barre pleine largeur aérée en haut -> pilule compacte et fine centrée au scroll */
    <header className="sticky top-0 z-50 h-0">
      <div
        className={`pointer-events-none absolute inset-x-0 transition-all duration-700 ease-[cubic-bezier(0.45,0,0.2,1)] ${
          scrolled ? 'top-3 px-3 sm:px-6' : 'top-0 px-0'
        }`}
      >
        <div
          className={`pointer-events-auto mx-auto flex items-center justify-between gap-2 backdrop-blur-xl transition-all duration-700 ease-[cubic-bezier(0.45,0,0.2,1)] ${
            scrolled
              ? 'max-w-[740px] h-11 px-3 rounded-full bg-white/92 ring-1 ring-emerald-900/12 shadow-[0_14px_36px_-12px_rgba(8,52,29,0.34)]'
              : 'max-w-full h-16 px-4 sm:px-8 lg:px-12 rounded-none bg-white/96 border-b border-emerald-100/80 shadow-none'
          }`}
        >
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <CasaLogo
              size={scrolled ? 16 : 21}
              className={`rounded-full group-hover:bg-[#0d542e] transition-all duration-500 ${
                scrolled ? 'w-7 h-7' : 'w-9 h-9'
              }`}
            />
            <span
              className={`font-extrabold text-slate-900 tracking-tight transition-all duration-500 whitespace-nowrap ${
                scrolled ? 'text-xs sm:text-[13px]' : 'text-sm sm:text-base'
              }`}
            >
              Casa <span className="text-[#147551]">AgriSchool</span>
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-0.5">
            {PUBLIC_LINKS.map(({ label, to, match }) => {
              const active = match(pathname);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`rounded-full font-semibold whitespace-nowrap transition-all duration-300 ${
                    scrolled ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
                  } ${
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
                  className={`ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-700 text-white font-semibold hover:bg-[#08341d] active:scale-[0.97] transition-all duration-300 whitespace-nowrap ${
                    scrolled ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
                  }`}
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
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </nav>

          {/* Sur mobile, si connecté, accès rapide Mon Espace */}
          {isAuthenticated && (
            <Link
              to={getDashboardRoute()}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#08341d] text-white text-xs font-semibold active:scale-[0.97] transition-transform"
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
