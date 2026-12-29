import React, { useState } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { Menu, RefreshCw, User } from 'lucide-react';
import { AdminSidebar } from '../components/AdminSidebar';

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  const getSectionTitle = () => {
    if (location.pathname.includes('/utilisateurs')) return 'Gestion des Utilisateurs';
    if (location.pathname.includes('/formations')) return 'Catalogue Formations';
    if (location.pathname.includes('/forum')) return 'Modération Forum';
    if (location.pathname.includes('/alertes')) return 'Alertes Agricoles';
    if (location.pathname.includes('/exploitations')) return 'Exploitations & Parcelles';
    return "Vue d'ensemble";
  };

  return (
    <div className="min-h-screen bg-[#f4faf6] flex">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top bar ultra-épurée façon FabLab Admin : fil d'Ariane + 2 icônes */}
        <header className="h-16 bg-white border-b border-slate-200/70 sticky top-0 z-30 px-5 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  setIsCollapsed(!isCollapsed);
                } else {
                  setSidebarOpen(true);
                }
              }}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer lg:hidden"
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm sm:text-base truncate">
              <span className="font-semibold text-slate-400">Admin</span>
              <span className="text-slate-300">/</span>
              <h1 className="font-extrabold text-slate-900 truncate">{getSectionTitle()}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-9 h-9 rounded-full bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] flex items-center justify-center transition-colors cursor-pointer"
              title="Actualiser"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              to="/profil"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-emerald-500 text-slate-700 flex items-center justify-center transition-colors"
              title="Mon profil"
            >
              <User className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
