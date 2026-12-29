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
    const onScroll = () => setScrolled(window.scrollY > 24);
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
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        scrolled ? 'px-3 sm:px-6 pt-2.5' : 'px-0 pt-0'
      }`}
    >
      <div
        className={`mx-auto flex items-center justify-between gap-4 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
          scrolled
            ? 'max-w-5xl h-12 px-4 sm:px-5 rounded-full bg-white/88 backdrop-blur-xl shadow-[0_10px_30px_-14px_rgba(8,52,29,0.28)] ring-1 ring-emerald-900/10'
            : 'max-w-7xl h-[68px] px-4 sm:px-6 lg:px-8 bg-white/95 backdrop-blur border-b border-slate-200/80'
        }`}
      >
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <CasaLogo
            size={scrolled ? 20 : 24}
            className={`transition-all duration-300 group-hover:bg-[#0d542e] ${
              scrolled ? 'w-8 h-8 rounded-full' : ''
            }`}
          />
          <span
            className={`font-extrabold text-slate-900 tracking-tight transition-all duration-300 ${
              scrolled ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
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
                className={`rounded-full font-semibold transition-all duration-150 ${
                  scrolled ? 'px-3 py-1 text-xs' : 'px-4 py-2 text-sm'
                } ${
                  active
                    ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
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
                className={`ml-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#0b3d2e] text-white font-semibold hover:bg-emerald-800 active:scale-[0.97] transition-all duration-150 ${
                  scrolled ? 'px-3 py-1 text-xs' : 'px-4 py-2 text-sm'
                }`}
              >
                <LayoutDashboard className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                <span>Mon Espace</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Déconnexion"
                className={`rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ${
                  scrolled ? 'p-1.5' : 'p-2'
                }`}
              >
                <LogOut className={scrolled ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              </button>
            </>
          )}
        </nav>

        {/* Sur mobile, si connecté, accès rapide Mon Espace */}
        {isAuthenticated && (
          <Link
            to={getDashboardRoute()}
            className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b3d2e] text-white text-xs font-semibold active:scale-[0.97] transition-transform"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Mon Espace</span>
          </Link>
        )}
      </div>
    </header>
  );
};
