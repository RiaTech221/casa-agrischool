import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sprout, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const PUBLIC_LINKS = [
  { label: 'Accueil', to: '/', match: (p: string) => p === '/' },
  { label: 'Formations', to: '/formations', match: (p: string) => p.startsWith('/formations') },
  { label: 'Marché Local', to: '/marche', match: (p: string) => p.startsWith('/marche') },
  { label: 'Alertes', to: '/alertes', match: (p: string) => p.startsWith('/alertes') },
  { label: 'Forum', to: '/forum', match: (p: string) => p.startsWith('/forum') },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const inSidebarWorkspace =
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#0b3d2e] text-white flex items-center justify-center group-hover:bg-emerald-700 transition-colors">
            <Sprout className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg">
            Casa <span className="text-emerald-700">AgriSchool</span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden md:flex items-center gap-1">
          {PUBLIC_LINKS.map(({ label, to, match }) => {
            const active = match(pathname);
            return (
              <Link
                key={to}
                to={to}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <Link
                to={getDashboardRoute()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0b3d2e] text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Mon Espace</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Déconnexion"
                className="p-2 rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Connexion
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full bg-[#0b3d2e] text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
