import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Store,
  BookOpen,
  Bell,
  MessageSquare,
  Home,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const PUBLIC_LINKS = [
  { label: 'Accueil', to: '/', icon: Home, match: (p: string) => p === '/' },
  { label: 'Formations', to: '/formations', icon: BookOpen, match: (p: string) => p.startsWith('/formations') },
  { label: 'Marché Local', to: '/marche', icon: Store, match: (p: string) => p.startsWith('/marche') },
  { label: 'Alertes', to: '/alertes', icon: Bell, match: (p: string) => p.startsWith('/alertes') },
  { label: 'Forum', to: '/forum', icon: MessageSquare, match: (p: string) => p.startsWith('/forum') },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Les layouts dédiés (Maraîcher, Expert, Admin) gèrent leur propre barre supérieure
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
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#0b3d2e] text-white flex items-center justify-center shadow-xs group-hover:bg-emerald-700 transition-colors">
            <Sprout className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg block">
              Casa <span className="text-emerald-700">AgriSchool</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 hidden sm:block">
              Casamance • Former &amp; Vendre
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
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

        {/* Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <>
              <Link
                to={getDashboardRoute()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0b3d2e] text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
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
                className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Connexion
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full bg-[#0b3d2e] text-white text-sm font-semibold hover:bg-emerald-800 transition-colors shadow-xs"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Menu"
          className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {PUBLIC_LINKS.map(({ label, to, icon: Icon, match }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                match(pathname)
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardRoute()}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-xl bg-[#0b3d2e] text-white text-sm font-semibold"
                >
                  Mon Espace ({user?.prenom})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-center px-4 py-2 rounded-xl text-rose-600 bg-rose-50 text-sm font-semibold cursor-pointer"
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-sm font-semibold"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl bg-[#0b3d2e] text-white text-sm font-semibold"
                >
                  S&apos;inscrire
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
