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

function getCourseVisual(f: Formation): string {
  if (f.imageUrl) return f.imageUrl;
  const text = `${f.titre} ${f.culture?.nom || ''}`.toLowerCase();
  if (text.includes('irrigation') || text.includes('goutte')) {
    return 'https://images.unsplash.com/photo-1622383563227-04401ab4e5ea?w=700&auto=format&fit=crop&q=80';
  }
  if (text.includes('compost') || text.includes('bio')) {
    return 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=700&auto=format&fit=crop&q=80';
  }
  if (f.culture?.imageUrl) return f.culture.imageUrl;
  return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80';
}

function getCultureIcon(name?: string) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('piment')) return Flame;
  if (lower.includes('oignon')) return Droplets;
  if (lower.includes('gombo')) return Leaf;
  return Sprout;
}

function extractYouTubeEmbed(url?: string): { embedUrl: string; watchUrl: string } | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
  if (!match) return null;
  return {
    embedUrl: `https://www.youtube.com/embed/${match[1]}?rel=0`,
    watchUrl: `https://www.youtube.com/watch?v=${match[1]}`,
  };
}

function getTutorialVideo(cultureName?: string, chapterIndex = 0, customUrl?: string) {
  const custom = extractYouTubeEmbed(customUrl);
  if (custom) return custom;

  const lower = (cultureName || '').toLowerCase();
  if (lower.includes('piment')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/fGMA7ysURQI?rel=0',
      watchUrl: 'https://www.youtube.com/watch?v=fGMA7ysURQI',
    };
  }
  if (lower.includes('oignon')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/p1Kj9zPIM3k?rel=0',
      watchUrl: 'https://www.youtube.com/watch?v=p1Kj9zPIM3k',
    };
  }
  if (lower.includes('irrigation') || lower.includes('goutte')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/JdfawADJGes?rel=0',
      watchUrl: 'https://www.youtube.com/watch?v=JdfawADJGes',
    };
  }
  if (lower.includes('gombo')) {
    return {
      embedUrl: 'https://www.youtube.com/embed/JnnhIvj_Wso?rel=0',
      watchUrl: 'https://www.youtube.com/watch?v=JnnhIvj_Wso',
    };
  }
  return chapterIndex === 0
    ? {
        embedUrl: 'https://www.youtube.com/embed/ipmAQ6jK0Tc?rel=0',
        watchUrl: 'https://www.youtube.com/watch?v=ipmAQ6jK0Tc',
      }
    : {
        embedUrl: 'https://www.youtube.com/embed/JnnhIvj_Wso?rel=0',
        watchUrl: 'https://www.youtube.com/watch?v=JnnhIvj_Wso',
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
  const [errorFeedback, setErrorFeedback] = useState('');
  const [showCertificate, setShowCertificate] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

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
    setErrorFeedback('');
    try {
      const res = await api.post<ProgressionFormation>(`/formations/${id}/inscrire`);
      if (res.data) setProgression(res.data);
      await loadFormation();
      setFeedback('Inscription confirmée ! Vos 7 jours gratuits ont démarré.');
      setTimeout(() => setFeedback(''), 3500);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        navigate('/login');
        return;
      }
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Impossible de finaliser l'inscription. Reconnectez-vous si votre session a expiré.";
      setErrorFeedback(msg);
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
    <div className={isAuthenticated ? 'bg-[#f4faf6] min-h-screen pb-16' : 'bg-white pb-20'}>
      {/* BANDEAU OBLIQUE COMPACT (auto-masqué dans l'espace connecté) */}
      <ObliqueHero
        compact
        eyebrow={`${formation.culture?.nom || 'MARAÎCHAGE'} · ${formation.niveau}`}
        title={formation.titre}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/formations"
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                isAuthenticated
                  ? 'bg-white border border-slate-200 hover:border-emerald-500 text-slate-700'
                  : 'bg-white/10 hover:bg-white/20 border border-white/20 text-white'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour aux formations</span>
            </Link>
            {canManage && (
              <Link
                to={`/expert/formations/quiz?formationId=${formation.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#08341d] text-white text-xs font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Gérer les quiz</span>
              </Link>
            )}
          </div>
        }
      />

      {/* CONTENU 2 COLONNES AÉRÉ */}
      <div className={`max-w-7xl mx-auto px-5 sm:px-8 ${isAuthenticated ? 'pt-6' : 'pt-10'}`}>
        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {errorFeedback && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
            {errorFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* COLONNE GAUCHE (8 cols) : Chapitre actif + Programme du cours */}
          <div className="lg:col-span-8 space-y-8">
            {/* Carte Chapitre actif */}
            {activeLecon && (
              <div className="bg-white border border-slate-200/80 rounded-3xl p-7 sm:p-10 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                    Chapitre {activeIndex + 1}
                  </span>
                  {activeIsValidated && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Validé
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                    <Clock className="w-3.5 h-3.5" /> {activeLecon.dureeEstimee || 10} min
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {activeLecon.titre}
                </h2>

                {/* Lecteur vidéo YouTube intégré (16:9, exact style FabLab) */}
                {(() => {
                  const tuto = getTutorialVideo(
                    formation.titre + ' ' + (formation.culture?.nom || ''),
                    activeIndex,
                    activeLecon.tutorielVideoUrl
                  );
                  return (
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                      <div className="aspect-video w-full bg-slate-900">
                        <iframe
                          src={tuto.embedUrl}
                          title={activeLecon.titre}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                      <div className="px-4 py-2.5 flex items-center justify-between text-xs bg-white border-t border-slate-100">
                        <span className="font-medium text-slate-500">Tutoriel vidéo</span>
                        <a
                          href={tuto.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#08341d] hover:underline"
                        >
                          <span>Ouvrir sur YouTube</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })()}

                {/* Actions ressources épurées (zéro long nom de fichier) */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeLecon.fichierJointUrl && (
                    <a
                      href={activeLecon.fichierJointUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f4faf6] hover:bg-emerald-100 border border-emerald-200 text-[#08341d] text-xs font-bold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Fiche PDF</span>
                    </a>
                  )}
                  {activeLecon.contenu && (
                    <button
                      type="button"
                      onClick={() => setShowNotes((v) => !v)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{showNotes ? 'Masquer les notes' : 'Résumé du cours'}</span>
                    </button>
                  )}
                </div>

                {/* Fiche texte affichée uniquement à la demande */}
                {showNotes && activeLecon.contenu && (
                  <div className="bg-[#f8fbf9] border border-emerald-100 rounded-2xl p-5 space-y-2">
                    {renderMarkdownContent(activeLecon.contenu)}
                  </div>
                )}

                {/* Actions chapitre (uniquement pour apprenant inscrit) */}
                {isAuthenticated && progression?.estInscrit && (
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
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
                        <span>Passer le quiz (90 % requis)</span>
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Programme du cours — aéré */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-7 sm:p-8 shadow-xs space-y-5">
              <h3 className="text-xl font-extrabold text-slate-900">
                Programme ({allLecons.length})
              </h3>

              <div className="space-y-3.5">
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
                      className={`w-full text-left px-5 py-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                        isCurrent
                          ? 'bg-[#f4faf6] border-[#08341d] ring-1 ring-[#08341d]/20'
                          : unlocked
                          ? 'bg-white border-slate-200 hover:border-emerald-300 cursor-pointer'
                          : 'bg-slate-50/70 border-slate-200/70 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            isCurrent || validated
                              ? 'bg-[#08341d] text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <p className="font-bold text-slate-900 text-sm sm:text-base truncate">
                          {lecon.titre}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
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

          {/* COLONNE DROITE STICKY (4 cols — photo + CTA ultra-épuré) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm">
              {/* Photo de couverture harmonisée avec le catalogue */}
              <div className="relative h-44 bg-[#08341d] overflow-hidden">
                <img
                  src={getCourseVisual(formation)}
                  alt={formation.titre}
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08341d]/85 via-[#08341d]/25 to-transparent" />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold">
                  <CultureIcon className="w-3.5 h-3.5" />
                  {formation.culture?.nom || 'Maraîchage'}
                </span>
              </div>

              <div className="p-7 space-y-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {(formation.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-xs font-bold text-emerald-800">
                    {formation.dureeGratuiteJours || 7}j gratuits
                  </span>
                </div>

                {/* CTA direct, sans boîte texte redondante */}
                {!isAuthenticated ? (
                  <Link
                    to="/login"
                    className="w-full block text-center py-3.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors shadow-xs"
                  >
                    Se connecter pour s&apos;inscrire
                  </Link>
                ) : !progression?.estInscrit ? (
                  <button
                    type="button"
                    disabled={enrolling}
                    onClick={handleEnroll}
                    className="w-full py-3.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
                  >
                    {enrolling ? 'Inscription...' : `S'inscrire (${formation.dureeGratuiteJours || 7}j gratuits)`}
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-[#f4faf6] border border-emerald-200/70 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700">Progression</span>
                        <span className="text-[#08341d]">{progression.pourcentage || 0}%</span>
                      </div>
                      <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#08341d] rounded-full transition-all duration-500"
                          style={{ width: `${progression.pourcentage || 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-emerald-800">
                        {progression.accesPayantDebloque
                          ? `✓ Pass Accès Libre actif (${progression.moyenPaiement || 'Payé'})`
                          : progression.delaiGratuitExpire
                          ? '⚠ Délai gratuit expiré — Pass requis pour continuer'
                          : `${progression.joursRestantsGratuits || 1} jour(s) gratuit(s) restant(s)`}
                      </p>
                    </div>

                    {isCompleted ? (
                      <button
                        type="button"
                        onClick={() => setShowCertificate(true)}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer"
                      >
                        <Award className="w-4 h-4 text-amber-300" />
                        <span>Mon Attestation PDF</span>
                      </button>
                    ) : !progression.accesPayantDebloque ? (
                      <div className="space-y-2.5 pt-2 border-t border-slate-100">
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
                            : `Pass Accès Libre · ${(formation.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA`}
                        </button>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                  <div className="p-2 rounded-xl bg-slate-50">
                    <Play className="w-4 h-4 text-[#08341d] mx-auto mb-1" />
                    <span className="text-[11px] font-bold text-slate-700 block">Vidéos</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50">
                    <FileText className="w-4 h-4 text-[#08341d] mx-auto mb-1" />
                    <span className="text-[11px] font-bold text-slate-700 block">PDF</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50">
                    <Award className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                    <span className="text-[11px] font-bold text-slate-700 block">Certificat</span>
                  </div>
                </div>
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
