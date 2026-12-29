import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AuthSplitShell } from '../components/auth/AuthSplitShell';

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
    setFillInfo('Identifiants pré-remplis.');
  };

  return (
    <AuthSplitShell activeTab="login">
      <div className="space-y-6">
        <h2 className="text-2xl font-extrabold text-slate-900">Connexion</h2>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {fillInfo && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{fillInfo}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Email ou Téléphone
            </label>
            <input
              type="text"
              required
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
              placeholder="maraicher@agrischool.sn"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#f8fafc] text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-[#147551] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#f8fafc] text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-[#147551] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#147551] hover:bg-[#0e5a3d] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
          >
            {loading ? 'Connexion...' : 'Connexion'}
          </button>
        </form>

        {/* Accès démo discret */}
        <div className="pt-5 border-t border-slate-100 space-y-2.5">
          <p className="text-[11px] font-semibold text-slate-400">Accès rapide démo</p>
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
                className="py-2 px-2 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#147551] text-xs font-semibold transition-colors cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </AuthSplitShell>
  );
};
