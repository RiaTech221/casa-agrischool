import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, ArrowLeft, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const [fillInfo, setFillInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFillInfo('');
    setLoading(true);

    try {
      const loggedUser = await login(identifiant, motDePasse);
      if (loggedUser?.roles?.includes('ROLE_ADMIN')) {
        navigate('/admin');
      } else if (loggedUser?.roles?.includes('ROLE_EXPERT')) {
        navigate('/expert');
      } else {
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Identifiants invalides. Vérifiez votre email ou téléphone et mot de passe.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (email: string) => {
    setIdentifiant(email);
    setMotDePasse('passer123');
    setError('');
    setFillInfo('Identifiants pré-remplis ! Cliquez sur « Se connecter ».');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* PANNEAU GAUCHE PLEIN ÉCRAN (style #/auth FabLab UniPod UASZ avec vague SVG blanche) */}
      <div className="relative lg:col-span-6 bg-gradient-to-br from-[#08341d] via-[#0d542e] to-[#127b43] text-white flex flex-col justify-between p-8 sm:p-14 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-20 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-1/3 w-72 h-72 rounded-full bg-lime-300/10 blur-3xl"
        />

        {/* Bouton retour */}
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Retour à l&apos;accueil</span>
          </Link>
        </div>

        {/* Branding central */}
        <div className="relative z-10 my-12 max-w-md space-y-5 pr-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
              <Sprout className="w-7 h-7 text-emerald-200" />
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight">Casa AgriSchool</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-emerald-200 font-bold">
                Casamance · Sénégal
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Espace Casa AgriSchool
          </h1>
          <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
            Formations maraîchères, alertes saisonnières et vente directe sur le Marché Local en un seul accès.
          </p>
        </div>

        {/* Pied de panneau */}
        <div className="relative z-10 pt-5 border-t border-white/15 text-xs text-emerald-200/80">
          Cultiver votre savoir et récolter votre réussite · Casamance
        </div>

        {/* Vague SVG organique sur le bord droit (exacte signature #/auth FabLab) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 140 1600"
          preserveAspectRatio="none"
          className="hidden lg:block absolute top-0 right-0 h-full w-28 pointer-events-none"
        >
          <path
            d="M 80,0 C 10,360 120,760 40,1180 C 10,1360 55,1500 85,1600 L 140,1600 L 140,0 Z"
            fill="rgba(124, 194, 46, 0.28)"
          />
          <path
            d="M 105,0 C 35,380 135,780 65,1200 C 35,1380 78,1510 108,1600 L 140,1600 L 140,0 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* PANNEAU DROIT BLANC PUR (formulaire centré 368px) */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-[368px] space-y-6">
          {/* Onglets Connexion / Inscription */}
          <div className="grid grid-cols-2 bg-emerald-50 p-1 rounded-xl">
            <span className="text-center py-2 rounded-lg bg-[#08341d] text-white text-xs font-bold">
              Connexion
            </span>
            <Link
              to="/register"
              className="text-center py-2 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-bold transition-colors"
            >
              Inscription
            </Link>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900">Connexion</h2>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {fillInfo && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{fillInfo}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email ou Téléphone
              </label>
              <input
                type="text"
                required
                value={identifiant}
                onChange={(e) => setIdentifiant(e.target.value)}
                placeholder="maraicher@agrischool.sn"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-700"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          {/* Accès démo discret */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Comptes de démonstration
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Maraîcher', email: 'maraicher@agrischool.sn' },
                { label: 'Expert', email: 'expert@agrischool.sn' },
                { label: 'Admin', email: 'admin@agrischool.sn' },
              ].map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => handleQuickFill(acc.email)}
                  className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
