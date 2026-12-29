import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser, logout, isExpert, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAdmin && !location.pathname.startsWith('/admin')) {
      navigate('/admin/profil', { replace: true });
    } else if (isExpert && !isAdmin && !location.pathname.startsWith('/expert')) {
      navigate('/expert/profile', { replace: true });
    }
  }, [isAdmin, isExpert, location.pathname, navigate]);

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [localisation, setLocalisation] = useState('');
  const [specialite, setSpecialite] = useState('');
  const [organisme, setOrganisme] = useState('');
  const [biographie, setBiographie] = useState('');

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (user) {
      setNom(user.nom || '');
      setPrenom(user.prenom || '');
      setTelephone(user.telephone || '');
      setLocalisation(user.localisation || '');

      if (user.profilExpert) {
        setSpecialite(user.profilExpert.specialite || '');
        setOrganisme(user.profilExpert.organisme || '');
        setBiographie(user.profilExpert.biographie || '');
      }
    }
  }, [user]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');

    try {
      await api.put('/auth/profile', {
        nom,
        prenom,
        telephone,
        localisation,
        specialite,
        organisme,
        biographie,
      });
      await refreshUser();
      setSuccessMsg('Modifications enregistrées.');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Erreur lors de la mise à jour du profil';
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const initials = `${user.prenom?.[0] || ''}${user.nom?.[0] || ''}`.toUpperCase() || 'U';
  const roleLabel = isAdmin ? 'Administrateur' : isExpert ? 'Expert Agronome' : 'Maraîcher';

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-7 space-y-6 animate-fade-up">
      {/* Bandeau profil vert forêt sobre (exact style FabLab Mon profil) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#08341d] via-[#0e522e] to-[#147551] p-6 sm:p-8 text-white flex items-center gap-5 shadow-xs">
        <div className="w-16 h-16 rounded-full bg-white/15 border border-white/30 flex items-center justify-center text-xl font-extrabold shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
              {user.prenom} {user.nom}
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold text-emerald-100">
              {roleLabel}
            </span>
          </div>
          <p className="text-sm text-emerald-100/85 mt-1 truncate">{user.email}</p>
        </div>
      </div>

      {/* 2 cartes blanches : Informations personnelles + Compte & Sécurité */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleUpdate}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 space-y-5"
        >
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Informations personnelles
          </h3>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Prénom</label>
              <input
                type="text"
                required
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Nom</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Adresse email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-[#f4faf6] text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Téléphone</label>
              <input
                type="tel"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Localisation</label>
              <input
                type="text"
                value={localisation}
                onChange={(e) => setLocalisation(e.target.value)}
                placeholder="Ziguinchor, Casamance"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
              />
            </div>
          </div>

          {isExpert && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Fonction / Spécialité
                </label>
                <input
                  type="text"
                  value={specialite}
                  onChange={(e) => setSpecialite(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Organisme</label>
                <input
                  type="text"
                  value={organisme}
                  onChange={(e) => setOrganisme(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 space-y-6">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Compte &amp; Sécurité
          </h3>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Rôle attribué</span>
              <span className="font-bold text-slate-900">{roleLabel}</span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Plateforme</span>
              <span className="font-bold text-slate-900">Casa AgriSchool</span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <span className="text-slate-500">Authentification</span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                Session JWT active
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              Déconnectez-vous en toute sécurité de votre session sur cet appareil.
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
