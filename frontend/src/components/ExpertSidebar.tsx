import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  BookOpen,
  Award,
  Users,
  Bell,
  MessageSquare,
  Home,
  X,
} from 'lucide-react';
import { CasaLogo } from './ui/CasaLogo';

interface ExpertSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const ExpertSidebar: React.FC<ExpertSidebarProps> = ({
  isOpen,
  onClose,
  isCollapsed,
}) => {
  const location = useLocation();

  const navItems = [
    { label: "Vue d'ensemble", path: '/expert', icon: LayoutGrid },
    { label: 'Mes Formations', path: '/expert/formations', icon: BookOpen },
    { label: 'Quiz (90 %)', path: '/expert/formations/quiz', icon: Award },
    { label: 'Apprenants', path: '/expert/apprenants', icon: Users },
    { label: 'Alertes Agricoles', path: '/expert/alertes', icon: Bell },
    { label: 'Forum', path: '/expert/forum', icon: MessageSquare },
  ];

  const isItemActive = (itemPath: string) => {
    if (itemPath === '/expert') {
      return location.pathname === '/expert' || location.pathname === '/expert/';
    }
    if (itemPath === '/expert/formations') {
      return (
        (location.pathname === '/expert/formations' ||
          location.pathname === '/expert/formations/') &&
        !location.pathname.includes('/quiz')
      );
    }
    if (itemPath === '/expert/formations/quiz') {
      return location.pathname.includes('/quiz');
    }
    return location.pathname === itemPath || location.pathname.startsWith(itemPath + '/');
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#08341d] text-white flex flex-col transition-all duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-20' : 'lg:w-64'} w-64`}
      >
        {/* Brand header sobre (exact style FabLab Formateur) */}
        <div
          className={`h-20 flex items-center px-5 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/expert" className="flex items-center gap-3 min-w-0">
            <CasaLogo variant="light" size={22} className="w-10 h-10 rounded-full" />
            {!isCollapsed && (
              <div className="leading-tight truncate">
                <span className="text-base font-extrabold tracking-tight text-white block">
                  Casa <span className="text-emerald-300">AgriSchool</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-emerald-200/75 font-bold">
                  CASAMANCE · EXPERT
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 text-emerald-200 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation épurée */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = isItemActive(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-white/15 text-white border-l-4 border-[#7cc22e] shadow-xs'
                    : 'text-emerald-100/80 hover:bg-white/8 hover:text-white border-l-4 border-transparent'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${
                    active ? 'text-[#a3e635]' : 'text-emerald-200/70'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Pied de sidebar — uniquement Retour à la vitrine */}
        <div className="p-4 border-t border-white/10">
          <Link
            to="/"
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-colors ${
              isCollapsed ? 'px-0' : ''
            }`}
            title="Retour à la vitrine"
          >
            <Home className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Retour à la vitrine</span>}
          </Link>
        </div>
      </aside>
    </>
  );
};
