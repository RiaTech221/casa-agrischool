import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Flame,
  Droplets,
  Leaf,
  Lock,
  Play,
  Sprout,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { Formation, Lecon, ProgressionFormation } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { CertificateModal } from '../components/CertificateModal';

function getCultureIcon(name?: string) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('piment')) return Flame;
  if (lower.includes('oignon')) return Droplets;
  if (lower.includes('gombo')) return Leaf;
  return Sprout;
}

function getTutorialVideo(cultureName?: string, chapterIndex = 0) {
  const lower = (cultureName || '').toLowerCase();
  if (lower.includes('piment')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/6qL4G7T6G9E',
      watchUrl: 'https://www.youtube.com/results?search_query=culture+piment+maraichage+senegal+agroecologie',
      label: 'Tutoriel pratique — Conduite agroécologique du piment',
    };
  }
  if (lower.includes('oignon')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/4v9kP2zS3hQ',
      watchUrl: 'https://www.youtube.com/results?search_query=culture+oignon+senegal+maraichage',
      label: "Tutoriel pratique — Itinéraire technique de l'oignon",
    };
  }
  if (lower.includes('gombo')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/9tP7kL2mN8A',
      watchUrl: 'https://www.youtube.com/results?search_query=culture+gombo+maraichage+afrique',
      label: 'Tutoriel pratique — Culture du gombo en Casamance',
    };
  }
  return chapterIndex === 0
    ? {
        embedUrl: 'https://www.youtube.com/embed/p3l4f1R3G2k',
        watchUrl: 'https://www.youtube.com/results?search_query=pepiniere+tomate+maraichage+senegal',
        label: 'Tutoriel pratique — Réussir la pépinière de tomate',
      }
    : {
        embedUrl: 'https://www.youtube.com/embed/m7Q2xK8vN4c',
        watchUrl: 'https://www.youtube.com/results?search_query=repiquage+tuteurage+tomate+maraichage',
        label: 'Tutoriel pratique — Repiquage et tuteurage de la tomate',
      };
}

export const FormationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isExpert, refreshUser } = useAuth();
  const canManage = isAdmin || isExpert;

  const [formation, setFormation] = useState<Formation | null>(null);
  const [progression, setProgression] = useState<ProgressionFormation | null>(null);
  const [activeLecon, setActiveLecon] = useState<Lecon | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [moyenPaiement, setMoyenPaiement] = useState('Wave Sénégal');
  const [markingRead, setMarkingRead] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [showCertificate, setShowCertificate] = useState(false);

  const allLecons = useMemo(() => {
    if (!formation?.modules) return [];
    return formation.modules.flatMap((m) =>
      (m.lecons || []).map((l) => ({ ...l, moduleTitre: m.titre }))
    );
  }, [formation]);

  const loadFormation = async () => {
    setLoadError('');
    try {
      const fRes = await api.get<Formation>(`/formations/${id}`, { timeout: 25000 });
      const loaded = fRes.data;
      setFormation(loaded);

      const flat = (loaded.modules || []).flatMap((m) => m.lecons || []);
      if (flat.length > 0 && !activeLecon) {
        setActiveLecon(flat[0]);
      }

      if (isAuthenticated) {
        const pRes = await api
          .get<ProgressionFormation>(`/formations/${id}/progression`)
          .catch(() => null);
        if (pRes?.data) {
          setProgression(pRes.data);
        }
      }
    } catch (err) {
      console.error('Erreur chargement formation:', err);
      setLoadError('Le serveur met quelques secondes à se réveiller. Cliquez sur Réessayer.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFormation();
  }, [id, isAuthenticated]);

  const isLeconUnlocked = (index: number) => {
    if (canManage) return true;
    if (progression?.accesPayantDebloque) return true; // Pass Accès Libre débloque tout sans contrainte
    if (progression?.delaiGratuitExpire) return false; // Délai gratuit expiré -> paiement requis
    if (index === 0) return true; // Chapitre 1 toujours en aperçu gratuit
    if (!isAuthenticated || !progression?.estInscrit) return false;
    const prevLecon = allLecons[index - 1];
    if (!prevLecon) return true;
    // En mode gratuit : la leçon précédente DOIT être validée par son quiz (>= 90%)
    const validated = progression.leconsValideesIds || [];
    return validated.includes(prevLecon.id);
  };

  const handleUnlockPaidAccess = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setUnlocking(true);
    try {
      const res = await api.post<ProgressionFormation>(`/formations/${id}/debloquer`, {
        moyenPaiement,
      });
      setProgression(res.data);
      setFeedback(`Pass Accès Libre activé (${moyenPaiement}) ! Toutes les leçons et fiches PDF sont débloquées.`);
      setTimeout(() => setFeedback(''), 4500);
    } catch {
      setFeedback('Impossible d’activer le Pass Accès Libre pour le moment.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setEnrolling(true);
    try {
      await api.post(`/formations/${id}/inscrire`);
      await loadFormation();
      setFeedback('Inscription confirmée ! Tous les supports PDF et quiz sont ouverts.');
      setTimeout(() => setFeedback(''), 3500);
    } catch {
      setFeedback("Erreur lors de l'inscription.");
    } finally {
      setEnrolling(false);
    }
  };

  const handleMarkAsRead = async (leconId: number) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setMarkingRead(true);
    try {
      await api.post(`/formations/lecons/${leconId}/terminer-lecture`);
      await loadFormation();
      await refreshUser();
      setFeedback('Chapitre marqué comme lu ! Le quiz est maintenant débloqué.');
      setTimeout(() => setFeedback(''), 3500);
    } catch {
      try {
        await api.post(`/formations/lecons/${leconId}/complete`);
        await loadFormation();
        await refreshUser();
      } catch {
        setFeedback('Inscrivez-vous d’abord à la formation pour valider ce chapitre.');
      }
    } finally {
      setMarkingRead(false);
    }
  };

  const renderMarkdownContent = (content?: string) => {
    if (!content) return null;
    return content.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-2" />;
      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={idx} className="text-base font-extrabold text-[#08341d] pt-3 pb-1">
            {trimmed.replace('### ', '')}
          </h3>
        );
      }
      if (trimmed.startsWith('- ')) {
        return (
          <li key={idx} className="ml-5 list-disc text-sm text-slate-700 leading-relaxed">
            {trimmed.replace('- ', '')}
          </li>
        );
      }
      return (
        <p key={idx} className="text-sm text-slate-700 leading-relaxed">
          {trimmed}
        </p>
      );
    });
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center items-center">
        <div className="w-10 h-10 border-4 border-[#08341d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!formation) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          {loadError || 'Formation introuvable'}
        </h2>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadFormation();
            }}
            className="px-4 py-2 rounded-lg bg-[#08341d] text-white text-xs font-bold cursor-pointer"
          >
            Réessayer
          </button>
          <Link to="/formations" className="text-sm font-bold text-emerald-700 hover:underline">
            ← Retour au catalogue
          </Link>
        </div>
      </div>
    );
  }

  const CultureIcon = getCultureIcon(formation.culture?.nom);
  const activeIndex = Math.max(
    0,
    allLecons.findIndex((l) => l.id === activeLecon?.id)
  );
  const isCompleted =
    progression?.statut === 'TERMINEE' || (progression?.pourcentage || 0) >= 100;
  const activeIsValidated = activeLecon
    ? (progression?.leconsValideesIds || []).includes(activeLecon.id)
    : false;
  const activeIsRead = activeLecon
    ? (progression?.leconsLuesIds || []).includes(activeLecon.id)
    : false;

  return (
    <div className="bg-white pb-16">
      {/* BANDEAU OBLIQUE COMPACT */}
      <ObliqueHero
        compact
        eyebrow={`${formation.culture?.nom || 'MARAÎCHAGE'} · ${formation.niveau}`}
        title={formation.titre}
        subtitle="Formateur : Expert certifié ISRA / DRDR · Casa AgriSchool"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/formations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour aux formations</span>
            </Link>
            {canManage && (
              <Link
                to={`/expert/quiz?formationId=${formation.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#08341d] text-xs font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Gérer les quiz</span>
              </Link>
            )}
          </div>
        }
      />

      {/* CONTENU 2 COLONNES (exact rendu FabLab Images 1 & 2) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* COLONNE GAUCHE (8 cols) : Chapitre actif + Programme du cours */}
          <div className="lg:col-span-8 space-y-6">
            {/* Carte Chapitre actif */}
            {activeLecon && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 text-xs font-bold">
                    Chapitre {activeIndex + 1}
                  </span>
                  {activeIndex === 0 && !progression?.estInscrit && (
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold">
                      Aperçu gratuit
                    </span>
                  )}
                  {activeIsValidated && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-900 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Validé
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                    <Clock className="w-3.5 h-3.5" /> {activeLecon.dureeEstimee || 10} min
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {activeLecon.titre}
                </h2>

                {/* Encart Tutoriel vidéo pratique (style FabLab) */}
                {(() => {
                  const tuto = getTutorialVideo(formation.culture?.nom, activeIndex);
                  return (
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
                      <div className="relative bg-gradient-to-br from-[#08341d] via-[#0d542e] to-[#127b43] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-white">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                            <Play className="w-6 h-6 text-white fill-white" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                              Tutoriel vidéo terrain
                            </p>
                            <p className="text-sm sm:text-base font-extrabold">{tuto.label}</p>
                          </div>
                        </div>
                        <a
                          href={tuto.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#08341d] hover:bg-emerald-50 text-xs font-extrabold shrink-0 transition-colors"
                        >
                          <span>Regarder sur YouTube</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })()}

                {/* Contenu pédagogique lisible */}
                <div className="bg-[#f8fbf9] border border-emerald-100 rounded-2xl p-5 sm:p-6 space-y-2">
                  {renderMarkdownContent(activeLecon.contenu)}
                </div>

                {/* Support PDF attaché */}
                {activeLecon.fichierJointUrl && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#f4faf6] border border-emerald-200/70">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#08341d] text-white flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase text-emerald-800">
                          Fiche technique PDF incluse
                        </p>
                        <p className="text-sm font-semibold text-slate-800 truncate">
                          {activeLecon.fichierJointNom || 'Support_de_cours.pdf'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={activeLecon.fichierJointUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-emerald-300 text-[#08341d] hover:bg-emerald-50 text-xs font-bold shrink-0 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ouvrir le PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Actions chapitre (Marquer comme lu + Passer le quiz) */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                  {isAuthenticated && progression?.estInscrit ? (
                    <>
                      {!activeIsRead && !activeIsValidated ? (
                        <button
                          type="button"
                          disabled={markingRead}
                          onClick={() => handleMarkAsRead(activeLecon.id)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{markingRead ? 'Enregistrement...' : 'Marquer le chapitre comme lu'}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" /> Lecture enregistrée
                        </span>
                      )}

                      {activeLecon.quiz && (
                        <Link
                          to={`/quiz/${activeLecon.quiz.id}`}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Passer le quiz du chapitre</span>
                        </Link>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Inscrivez-vous gratuitement à droite pour débloquer tous les chapitres, quiz et l&apos;attestation PDF.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Programme du cours (exact rendu FabLab Image 2) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Programme du cours ({allLecons.length} chapitre{allLecons.length > 1 ? 's' : ''})
              </h3>

              <div className="space-y-3">
                {allLecons.map((lecon, idx) => {
                  const unlocked = isLeconUnlocked(idx);
                  const isCurrent = activeLecon?.id === lecon.id;
                  const validated = (progression?.leconsValideesIds || []).includes(lecon.id);

                  return (
                    <button
                      key={lecon.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && setActiveLecon(lecon)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                        isCurrent
                          ? 'bg-[#f4faf6] border-[#08341d] ring-1 ring-[#08341d]/20'
                          : unlocked
                          ? 'bg-white border-slate-200 hover:border-emerald-300 cursor-pointer'
                          : 'bg-slate-50/70 border-slate-200/70 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            isCurrent || validated
                              ? 'bg-[#08341d] text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-sm truncate">
                            {lecon.titre}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {idx === 0 && !progression?.estInscrit
                              ? 'Aperçu gratuit · Support PDF inclus'
                              : unlocked
                              ? `${lecon.dureeEstimee || 10} min${lecon.fichierJointUrl ? ' · Fiche PDF' : ''}${lecon.quiz ? ' · Quiz' : ''}`
                              : 'Verrouillé · Validez le chapitre précédent'}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 ${
                          isCurrent
                            ? 'bg-emerald-100 text-emerald-900'
                            : validated
                            ? 'bg-emerald-50 text-emerald-700'
                            : unlocked
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-slate-100 text-slate-500 inline-flex items-center gap-1'
                        }`}
                      >
                        {isCurrent ? (
                          'En lecture'
                        ) : validated ? (
                          'Validé'
                        ) : unlocked ? (
                          'Ouvrir'
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> Verrouillé
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* COLONNE DROITE STICKY (4 cols — exact rendu carte verte + CTA FabLab) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              {/* Visuel vert forêt en haut */}
              <div className="relative h-40 bg-gradient-to-br from-[#08341d] via-[#0d542e] to-[#1a8a4c] flex items-center justify-center">
                <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                  {formation.culture?.nom || 'Maraîchage'}
                </span>
                <CultureIcon className="w-12 h-12 text-white/90 stroke-[1.5]" />
              </div>

                      <div className="p-6 space-y-5">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-extrabold text-slate-900">
                      {(formation.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA
                    </span>
                    <span className="block text-[11px] font-semibold text-emerald-700">
                      ou Gratuit pendant {formation.dureeGratuiteJours || 7} jours
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    {formation.niveau}
                  </span>
                </div>

                {/* Statut Plan Gratuit / Expiration / Pass Accès Libre */}
                {isAuthenticated && progression?.estInscrit ? (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-[#f4faf6] border border-emerald-200/70 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700">Votre progression</span>
                        <span className="text-[#08341d]">{progression.pourcentage || 0}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-emerald-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#08341d] rounded-full transition-all duration-500"
                          style={{ width: `${progression.pourcentage || 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-emerald-800">
                        {progression.accesPayantDebloque
                          ? `✓ Pass Accès Libre actif (${progression.moyenPaiement || 'Payé'})`
                          : progression.delaiGratuitExpire
                          ? '⚠ Délai gratuit expiré — activez le Pass pour continuer'
                          : `Plan gratuit : ${progression.joursRestantsGratuits || 1} jour(s) restant(s)`}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#f4faf6] border border-emerald-200/70 text-xs text-emerald-900 font-medium">
                    <strong>Plan gratuit ({formation.dureeGratuiteJours || 7} jours)</strong> : validez chaque quiz (≥ 90 %) pour débloquer la leçon suivante.
                  </div>
                )}

                {/* Bouton Inscription Gratuite (si pas encore inscrit) */}
                {(!isAuthenticated || !progression?.estInscrit) && (
                  <button
                    type="button"
                    disabled={enrolling}
                    onClick={handleEnroll}
                    className="w-full py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#08341d] border border-emerald-300 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {enrolling
                      ? 'Inscription...'
                      : isAuthenticated
                      ? `Démarrer gratuitement (${formation.dureeGratuiteJours || 7} jours)`
                      : 'Se connecter (Plan gratuit)'}
                  </button>
                )}

                {/* Encart Pass Accès Libre Payant (Wave / Orange Money — exactement comme FabLab) */}
                {!progression?.accesPayantDebloque && !isCompleted && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <label className="block text-xs font-bold text-slate-700">
                      Pass Accès Libre (sans contrainte ni limite de jours)
                    </label>
                    <select
                      value={moyenPaiement}
                      onChange={(e) => setMoyenPaiement(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                    >
                      <option value="Wave Sénégal">Wave Sénégal</option>
                      <option value="Orange Money">Orange Money</option>
                    </select>
                    <button
                      type="button"
                      disabled={unlocking}
                      onClick={handleUnlockPaidAccess}
                      className="w-full py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {unlocking
                        ? 'Activation...'
                        : `Débloquer tout · ${(formation.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA`}
                    </button>
                  </div>
                )}

                {/* Attestation PDF si formation validée par quiz */}
                {isCompleted && (
                  <button
                    type="button"
                    onClick={() => setShowCertificate(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-amber-300" />
                    <span>Télécharger mon Attestation PDF</span>
                  </button>
                )}

                {/* Liste d'avantages */}
                <ul className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <li>• {allLecons.length} chapitre{allLecons.length > 1 ? 's' : ''} + tutoriels vidéo &amp; PDF</li>
                  <li>• Déblocage progressif dès 90 % au quiz</li>
                  <li>• Pass Accès Libre disponible via Wave / OM</li>
                  <li>• Attestation PDF délivrée après réussite des quiz</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <CertificateModal
        open={showCertificate}
        onClose={() => setShowCertificate(false)}
        learnerName={user ? `${user.prenom} ${user.nom}` : 'Apprenant Casa AgriSchool'}
        courseTitle={formation.titre}
        score={progression?.pourcentage || 100}
        date={progression?.dateFin}
      />
    </div>
  );
};
