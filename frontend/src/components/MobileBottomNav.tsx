import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, BookOpen, Store, Bell, MessageSquare } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Accueil', to: '/', icon: Home, match: (p: string) => p === '/' },
  { label: 'Formations', to: '/formations', icon: BookOpen, match: (p: string) => p.startsWith('/formations') || p.startsWith('/quiz') },
  { label: 'Marché', to: '/marche', icon: Store, match: (p: string) => p.startsWith('/marche') },
  { label: 'Alertes', to: '/alertes', icon: Bell, match: (p: string) => p.startsWith('/alertes') },
  { label: 'Forum', to: '/forum', icon: MessageSquare, match: (p: string) => p.startsWith('/forum') },
];

export const MobileBottomNav: React.FC = () => {
  const { pathname } = useLocation();

  // Masquer sur l'auth plein écran et les back-offices Expert / Admin
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/expert') ||
    pathname.startsWith('/admin')
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navigation principale mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 safe-pb"
    >
      <div className="grid grid-cols-5 h-16">
        {NAV_ITEMS.map(({ label, to, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span
                className={`p-1.5 rounded-xl transition-colors ${
                  active ? 'bg-emerald-50 text-emerald-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
