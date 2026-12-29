import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Plus,
  Search,
  X,
  RotateCcw,
} from 'lucide-react';
import api from '../services/api';
import { AdminStats, User, Formation, Alerte, Exploitation, QuestionForum } from '../types';

interface AdminPageProps {
  defaultTab?: 'dashboard' | 'users' | 'formations' | 'moderation' | 'alertes' | 'exploitations';
}

export const AdminPage: React.FC<AdminPageProps> = ({ defaultTab = 'dashboard' }) => {
  const location = useLocation();

  const getInitialTab = (): 'dashboard' | 'users' | 'formations' | 'moderation' | 'alertes' | 'exploitations' => {
    if (location.pathname === '/admin' || location.pathname === '/admin/') return 'dashboard';
    if (location.pathname.includes('/utilisateurs')) return 'users';
    if (location.pathname.includes('/formations')) return 'formations';
    if (location.pathname.includes('/forum')) return 'moderation';
    if (location.pathname.includes('/alertes')) return 'alertes';
    if (location.pathname.includes('/exploitations')) return 'exploitations';
    return defaultTab;
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [location.pathname, defaultTab]);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [questions, setQuestions] = useState<QuestionForum[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [exploitations, setExploitations] = useState<Exploitation[]>([]);
  const [loading, setLoading] = useState(true);

  // Users CRUD state
  const [showUserModal, setShowUserModal] = useState(false);
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [userForm, setUserForm] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    motDePasse: '',
    localisation: '',
    role: 'ROLE_MARAICHER' as 'ROLE_MARAICHER' | 'ROLE_EXPERT' | 'ROLE_ADMIN',
    actif: true,
  });
  const [userFilterRole, setUserFilterRole] = useState<string>('ALL');
  const [userSearch, setUserSearch] = useState<string>('');
  const [resetting, setResetting] = useState(false);

  // Formations CRUD state
  const [showFormationModal, setShowFormationModal] = useState(false);
  const [editFormationId, setEditFormationId] = useState<number | null>(null);
  const [formationForm, setFormationForm] = useState({
    titre: '',
    description: '',
    niveau: 'DEBUTANT' as 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE',
    statut: 'PUBLIE' as 'BROUILLON' | 'PUBLIE' | 'ARCHIVE',
    imageUrl: '',
  });

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const q = searchParams.get('q');
    if (q) {
      setUserSearch(q);
      if (activeTab !== 'users') setActiveTab('users');
    }
  }, [location.search]);

  const loadData = async () => {
    try {
      const [statsRes, usersRes, formRes, questRes, alertRes, expRes] = await Promise.all([
        api.get<AdminStats>('/admin/stats'),
        api.get<User[]>('/admin/users'),
        api.get<Formation[]>('/formations').catch(() => ({ data: [] })),
        api.get<QuestionForum[]>('/forum/questions').catch(() => ({ data: [] })),
        api.get<Alerte[]>('/alertes').catch(() => ({ data: [] })),
        api
          .get<Exploitation[]>('/admin/exploitations')
          .catch(() => api.get<Exploitation[]>('/exploitations'))
          .catch(() => ({ data: [] })),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setFormations(formRes.data || []);
      setQuestions(questRes.data || []);
      setAlertes(alertRes.data || []);
      setExploitations(expRes.data || []);
    } catch (err) {
      console.error('Error loading admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResetProgressAndPoints = async () => {
    if (
      !window.confirm(
        'Réinitialiser toutes les progressions de cours, quiz validés et points à 0 ?'
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      const res = await api.post('/admin/reset-progress-and-points');
      alert(res.data.message || 'Données réinitialisées.');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur lors de la réinitialisation.';
      alert(msg);
    } finally {
      setResetting(false);
    }
  };

  const handleToggleActive = async (userId: number) => {
    try {
      await api.put(`/admin/users/${userId}/toggle-active`);
      loadData();
    } catch {
      alert('Erreur lors de la modification du statut');
    }
  };

  const handleVerifyExpert = async (expertId: number, verify: boolean) => {
    try {
      await api.put(`/admin/experts/${expertId}/verify?verify=${verify}`);
      loadData();
    } catch {
      alert('Erreur lors de la validation');
    }
  };

  const openNewUserModal = () => {
    setEditUserId(null);
    setUserForm({
      nom: '',
      prenom: '',
      telephone: '',
      email: '',
      motDePasse: '',
      localisation: '',
      role: 'ROLE_MARAICHER',
      actif: true,
    });
    setShowUserModal(true);
  };

  const openEditUserModal = (u: User) => {
    setEditUserId(u.id);
    const hasRole = (roleName: string) =>
      (u.roles as unknown[])?.some((r) => (typeof r === 'string' ? r : (r as { nom?: string })?.nom) === roleName);
    const mainRole = hasRole('ROLE_ADMIN')
      ? 'ROLE_ADMIN'
      : hasRole('ROLE_EXPERT')
      ? 'ROLE_EXPERT'
      : 'ROLE_MARAICHER';

    setUserForm({
      nom: u.nom || '',
      prenom: u.prenom || '',
      telephone: u.telephone || '',
      email: u.email || '',
      motDePasse: '',
      localisation: u.localisation || '',
      role: mainRole,
      actif: u.actif !== false,
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editUserId) {
        const payload: Record<string, unknown> = {
          nom: userForm.nom,
          prenom: userForm.prenom,
          telephone: userForm.telephone,
          email: userForm.email,
          localisation: userForm.localisation,
          roles: [userForm.role],
          actif: userForm.actif,
        };
        if (userForm.motDePasse.trim()) payload.motDePasse = userForm.motDePasse.trim();
        await api.put(`/admin/users/${editUserId}`, payload);
      } else {
        if (!userForm.motDePasse) {
          alert('Le mot de passe est obligatoire pour créer un compte');
          return;
        }
        await api.post('/admin/users', {
          nom: userForm.nom,
          prenom: userForm.prenom,
          telephone: userForm.telephone,
          email: userForm.email,
          motDePasse: userForm.motDePasse,
          localisation: userForm.localisation,
          roles: [userForm.role],
          actif: userForm.actif,
        });
      }
      setShowUserModal(false);
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Erreur lors de l'enregistrement.";
      alert(msg);
    }
  };

  const handleDeleteUser = async (userId: number, name: string) => {
    if (!window.confirm(`Supprimer définitivement le compte de ${name} ?`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur lors de la suppression.';
      alert(msg);
    }
  };

  const openNewFormationModal = () => {
    setEditFormationId(null);
    setFormationForm({
      titre: '',
      description: '',
      niveau: 'DEBUTANT',
      statut: 'PUBLIE',
      imageUrl: '',
    });
    setShowFormationModal(true);
  };

  const openEditFormationModal = (f: Formation) => {
    setEditFormationId(f.id);
    setFormationForm({
      titre: f.titre,
      description: f.description,
      niveau: f.niveau,
      statut: f.statut,
      imageUrl: f.imageUrl || '',
    });
    setShowFormationModal(true);
  };

  const handleSaveFormation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editFormationId) {
        await api.put(`/formations/${editFormationId}`, formationForm);
      } else {
        await api.post('/formations', formationForm);
      }
      setShowFormationModal(false);
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Erreur lors de l'enregistrement.";
      alert(msg);
    }
  };

  const handleDeleteFormation = async (id: number) => {
    if (!window.confirm('Supprimer cette formation et tous ses chapitres ?')) return;
    try {
      await api.delete(`/formations/${id}`);
      loadData();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!window.confirm('Supprimer cette question du forum ?')) return;
    try {
      await api.delete(`/forum/questions/${id}`);
      loadData();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const getUserRoleLabel = (u: User) => {
    const roles = (u.roles as unknown[]) || [];
    const has = (name: string) =>
      roles.some((r) => (typeof r === 'string' ? r : (r as { nom?: string })?.nom) === name);
    if (has('ROLE_ADMIN')) return 'Admin';
    if (has('ROLE_EXPERT')) return 'Expert';
    return 'Maraîcher';
  };

  // Données graphiques dynamiques (style FabLab Admin)
  const barChartData = useMemo(() => {
    const maxPrice = Math.max(2500, ...formations.map((f) => f.prixFcfa || 1500));
    return formations.slice(0, 6).map((f) => {
      const price = f.prixFcfa || 1500;
      const pct = Math.max(18, Math.round((price / maxPrice) * 100));
      const lower = f.titre.toLowerCase();
      const shortLabel = lower.includes('irrigation')
        ? 'Irrigation'
        : lower.includes('compost')
        ? 'Compostage'
        : f.culture?.nom || f.titre.split(' ').slice(0, 2).join(' ');
      return { id: f.id, label: shortLabel, value: price, pct };
    });
  }, [formations]);

  const maraicherRatio = useMemo(() => {
    if (!stats || stats.totalUsers === 0) return 0;
    return Math.round((stats.totalMaraichers / stats.totalUsers) * 100);
  }, [stats]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const roles = (u.roles as unknown[]) || [];
      if (
        userFilterRole !== 'ALL' &&
        !roles.some((r) => (typeof r === 'string' ? r : (r as { nom?: string })?.nom) === userFilterRole)
      ) {
        return false;
      }
      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        return (
          `${u.prenom} ${u.nom}`.toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.telephone || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, userFilterRole, userSearch]);

  const pendingExperts = useMemo(
    () => users.filter((u) => u.profilExpert && !u.profilExpert.estVerifie),
    [users]
  );

  if (loading || !stats) {
    return (
      <div className="py-24 flex justify-center items-center">
        <div className="w-10 h-10 border-4 border-[#08341d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Donut SVG math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - maraicherRatio / 100);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-7 space-y-6">
      {/* ============================================================ */}
      {/* TAB 1 : VUE D'ENSEMBLE (Exact esprit FabLab Admin Image 1)   */}
      {/* ============================================================ */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-up">
          {/* 4 KPI Cards ultra-épurées : 1ère carte vert forêt plein, 3 blanches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Link
              to="/admin/utilisateurs"
              className="rounded-2xl bg-gradient-to-br from-[#08341d] to-[#146c3e] text-white p-6 shadow-sm hover:shadow-md transition-all"
            >
              <p className="text-xs font-semibold text-emerald-100/90">Membres</p>
              <p className="text-3xl font-extrabold mt-2 tabular-nums">{stats.totalUsers}</p>
            </Link>

            <Link
              to="/admin/formations"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Formations</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {formations.length}
              </p>
            </Link>

            <Link
              to="/admin/exploitations"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Exploitations</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {stats.totalExploitations}
              </p>
            </Link>

            <Link
              to="/admin/alertes"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Alertes actives</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {stats.totalAlertesActives}
              </p>
            </Link>
          </div>

          {/* Graphiques : Barres verticales + Donut (exact rendu FabLab Image 1) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar chart */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Tarifs par formation
                </h2>
                <Link
                  to="/admin/formations"
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 transition-colors"
                >
                  Catalogue →
                </Link>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 pt-2 items-end">
                {barChartData.map((bar) => (
                  <div key={bar.id} className="flex flex-col items-center gap-2.5">
                    <div className="w-full max-w-[46px] h-44 rounded-xl bg-[#eef6f1] flex items-end overflow-hidden p-0.5">
                      <div
                        className="w-full rounded-lg bg-gradient-to-t from-[#08341d] via-[#116b3b] to-[#22c55e] transition-all duration-700"
                        style={{ height: `${bar.pct}%` }}
                        title={`${bar.label} : ${bar.value.toLocaleString('fr-FR')} FCFA`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 truncate max-w-full text-center">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Donut chart */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Répartition membres
              </h2>

              <div className="relative flex items-center justify-center">
                <svg width="148" height="148" viewBox="0 0 148 148" className="-rotate-90">
                  <circle
                    cx="74"
                    cy="74"
                    r={radius}
                    fill="none"
                    stroke="#84cc16"
                    strokeWidth="16"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r={radius}
                    fill="none"
                    stroke="#08341d"
                    strokeWidth="16"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {maraicherRatio}%
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">Maraîchers</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#08341d]" />
                  <span>Maraîchers ({stats.totalMaraichers})</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
                  <span>Experts ({stats.totalExperts})</span>
                </div>
              </div>
            </div>
          </div>

          {/* Ligne inférieure : Derniers utilisateurs + Validation Experts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Derniers membres</h2>
                <Link
                  to="/admin/utilisateurs"
                  className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
                >
                  Tout voir →
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {users.slice(0, 4).map((u) => (
                  <div
                    key={u.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {u.prenom} {u.nom}
                      </p>
                      <p className="text-xs text-slate-400 truncate">{u.email}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f4faf6] text-[#08341d] text-xs font-bold shrink-0">
                      {getUserRoleLabel(u)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Validation experts
                  </h2>
                  <Link
                    to="/admin/utilisateurs"
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
                  >
                    Gérer →
                  </Link>
                </div>

                {pendingExperts.length > 0 ? (
                  <div className="space-y-2.5">
                    {pendingExperts.map((exp) => (
                      <div
                        key={exp.id}
                        className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {exp.prenom} {exp.nom}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{exp.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleVerifyExpert(exp.profilExpert!.id, true)}
                          className="px-3 py-1.5 rounded-lg bg-[#08341d] text-white text-xs font-bold cursor-pointer shrink-0"
                        >
                          Valider
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">
                      Tous les experts sont validés
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={handleResetProgressAndPoints}
                  disabled={resetting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{resetting ? 'Réinitialisation...' : 'Réinitialiser démo'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2 : UTILISATEURS (Exact style FabLab Admin Image 3)      */}
      {/* ============================================================ */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Rechercher un membre..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>

              {[
                { id: 'ALL', label: 'Tous' },
                { id: 'ROLE_MARAICHER', label: 'Maraîcher' },
                { id: 'ROLE_EXPERT', label: 'Expert' },
                { id: 'ROLE_ADMIN', label: 'Admin' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setUserFilterRole(r.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                    userFilterRole === r.id
                      ? 'bg-[#08341d] text-white border-[#08341d]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openNewUserModal}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvel utilisateur</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Nom</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Rôle</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isExp = u.profilExpert != null;
                  return (
                    <tr key={u.id} className="hover:bg-[#f9fcfa] transition-colors">
                      <td className="py-4 pr-4 font-bold text-slate-900">
                        {u.prenom} {u.nom}
                      </td>
                      <td className="py-4 px-4 text-slate-600">{u.email}</td>
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-bold">
                          {getUserRoleLabel(u)}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {isExp && !u.profilExpert?.estVerifie ? (
                          <button
                            type="button"
                            onClick={() => handleVerifyExpert(u.profilExpert!.id, true)}
                            className="px-3 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
                          >
                            Valider Expert
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u.id)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                              u.actif
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {u.actif ? 'Actif' : 'Inactif'}
                          </button>
                        )}
                      </td>
                      <td className="py-4 pl-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditUserModal(u)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id, `${u.prenom} ${u.nom}`)}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3 : FORMATIONS (Exact style FabLab Admin Image 4)        */}
      {/* ============================================================ */}
      {activeTab === 'formations' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Formations ({formations.length})
            </h2>
            <button
              type="button"
              onClick={openNewFormationModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle formation</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Titre</th>
                  <th className="py-3 px-4">Culture</th>
                  <th className="py-3 px-4">Niveau</th>
                  <th className="py-3 px-4">Tarif</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {formations.map((f) => (
                  <tr key={f.id} className="hover:bg-[#f9fcfa] transition-colors">
                    <td className="py-4 pr-4 font-bold text-slate-900 max-w-md">{f.titre}</td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-semibold">
                        {f.culture?.nom || 'Maraîchage'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-600">{f.niveau}</td>
                    <td className="py-4 px-4 font-extrabold text-slate-900 tabular-nums">
                      {(f.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditFormationModal(f)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFormation(f.id)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4 : MODÉRATION FORUM (Exact style FabLab Admin Image 5)  */}
      {/* ============================================================ */}
      {activeTab === 'moderation' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Modération Forum ({questions.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Sujet</th>
                  <th className="py-3 px-4">Auteur</th>
                  <th className="py-3 px-4">Réponses</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {questions.map((q) => (
                  <tr key={q.id} className="hover:bg-[#f9fcfa] transition-colors">
                    <td className="py-4 pr-4 font-bold text-slate-900 max-w-md">{q.titre}</td>
                    <td className="py-4 px-4 text-slate-600">
                      {q.auteur ? `${q.auteur.prenom} ${q.auteur.nom}` : q.auteurNom || 'Invité'}
                    </td>
                    <td className="py-4 px-4 text-slate-700 font-semibold tabular-nums">
                      {q.reponses?.length || 0}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                          q.statut === 'RESOLUE'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {q.statut === 'RESOLUE' ? 'Résolue' : 'Ouverte'}
                      </span>
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5 : ALERTES AGRICOLES                                    */}
      {/* ============================================================ */}
      {activeTab === 'alertes' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Alertes Régionales ({alertes.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Alerte</th>
                  <th className="py-3 px-4">Culture</th>
                  <th className="py-3 px-4">Niveau</th>
                  <th className="py-3 pl-4 text-right">Validité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alertes.map((a) => (
                  <tr key={a.id} className="hover:bg-[#f9fcfa] transition-colors">
                    <td className="py-4 pr-4">
                      <p className="font-bold text-slate-900">{a.titre}</p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{a.message}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-semibold">
                        {a.culture?.nom || 'Général'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                          a.niveau === 'URGENCE'
                            ? 'bg-rose-50 text-rose-700'
                            : a.niveau === 'ATTENTION'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {a.niveau}
                      </span>
                    </td>
                    <td className="py-4 pl-4 text-right text-xs text-slate-500 tabular-nums">
                      {a.dateDebut} → {a.dateFin}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6 : EXPLOITATIONS MARAÎCHÈRES                            */}
      {/* ============================================================ */}
      {activeTab === 'exploitations' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Exploitations ({exploitations.length})
            </h2>
            {exploitations.length > 0 && (
              <span className="px-3.5 py-1.5 rounded-lg bg-[#f4faf6] text-[#08341d] text-xs font-bold tabular-nums">
                {exploitations.reduce((acc, e) => acc + (e.superficie || 0), 0).toFixed(1)} ha au total
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Exploitation</th>
                  <th className="py-3 px-4">Localisation</th>
                  <th className="py-3 px-4">Superficie</th>
                  <th className="py-3 pl-4">Cultures</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exploitations.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#f9fcfa] transition-colors">
                    <td className="py-4 pr-4 font-bold text-slate-900">{exp.nom}</td>
                    <td className="py-4 px-4 text-slate-600">{exp.localisation || 'Casamance'}</td>
                    <td className="py-4 px-4 font-bold text-[#08341d] tabular-nums">
                      {exp.superficie} {exp.uniteSuperficie}
                    </td>
                    <td className="py-4 pl-4">
                      <div className="flex flex-wrap gap-1.5">
                        {exp.culturesDeclarees && exp.culturesDeclarees.length > 0 ? (
                          exp.culturesDeclarees.map((c) => (
                            <span
                              key={c.id}
                              className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-semibold"
                            >
                              {c.culture?.nom || 'Culture'}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL CRÉATION / ÉDITION FORMATION                           */}
      {/* ============================================================ */}
      {showFormationModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editFormationId ? 'Modifier la formation' : 'Nouvelle formation'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormationModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFormation} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
                <input
                  type="text"
                  required
                  value={formationForm.titre}
                  onChange={(e) => setFormationForm({ ...formationForm, titre: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formationForm.description}
                  onChange={(e) =>
                    setFormationForm({ ...formationForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Niveau</label>
                  <select
                    value={formationForm.niveau}
                    onChange={(e) =>
                      setFormationForm({
                        ...formationForm,
                        niveau: e.target.value as 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="DEBUTANT">Débutant</option>
                    <option value="INTERMEDIAIRE">Intermédiaire</option>
                    <option value="AVANCE">Avancé</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Statut</label>
                  <select
                    value={formationForm.statut}
                    onChange={(e) =>
                      setFormationForm({
                        ...formationForm,
                        statut: e.target.value as 'BROUILLON' | 'PUBLIE' | 'ARCHIVE',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="BROUILLON">Brouillon</option>
                    <option value="PUBLIE">Publié</option>
                    <option value="ARCHIVE">Archivé</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Image URL (optionnel)
                </label>
                <input
                  type="text"
                  value={formationForm.imageUrl}
                  onChange={(e) => setFormationForm({ ...formationForm, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormationModal(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
                >
                  {editFormationId ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL CRÉATION / ÉDITION UTILISATEUR                         */}
      {/* ============================================================ */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editUserId ? "Modifier l'utilisateur" : 'Nouvel utilisateur'}
              </h3>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={userForm.prenom}
                    onChange={(e) => setUserForm({ ...userForm, prenom: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={userForm.nom}
                    onChange={(e) => setUserForm({ ...userForm, nom: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={userForm.telephone}
                    onChange={(e) => setUserForm({ ...userForm, telephone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mot de passe {editUserId ? '(optionnel)' : '*'}
                </label>
                <input
                  type="password"
                  required={!editUserId}
                  value={userForm.motDePasse}
                  onChange={(e) => setUserForm({ ...userForm, motDePasse: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rôle</label>
                  <select
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        role: e.target.value as 'ROLE_MARAICHER' | 'ROLE_EXPERT' | 'ROLE_ADMIN',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="ROLE_MARAICHER">Maraîcher</option>
                    <option value="ROLE_EXPERT">Expert</option>
                    <option value="ROLE_ADMIN">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Localisation
                  </label>
                  <input
                    type="text"
                    value={userForm.localisation}
                    onChange={(e) => setUserForm({ ...userForm, localisation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="userActif"
                  checked={userForm.actif}
                  onChange={(e) => setUserForm({ ...userForm, actif: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-700 h-4 w-4"
                />
                <label htmlFor="userActif" className="text-xs font-semibold text-slate-700">
                  Compte actif
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
                >
                  {editUserId ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
