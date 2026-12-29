import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Plus,
  Upload,
  X,
  ArrowLeft,
  Award,
  Video,
  FileText,
  Trash2,
  CheckCircle2,
  Bell,
  MessageSquare,
  Play,
  Minimize2,
} from 'lucide-react';
import api from '../services/api';
import {
  Formation,
  Culture,
  ExpertStats,
  ExpertApprenant,
  Alerte,
  QuestionForum,
} from '../types';

interface ExpertDashboardPageProps {
  defaultTab?: 'dashboard' | 'formations' | 'apprenants' | 'alertes' | 'forum';
}

function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

function extractYouTubeEmbedUrl(url?: string): string | null {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
}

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

function getCourseTag(f: Formation): string {
  const lower = f.titre.toLowerCase();
  if (lower.includes('irrigation')) return 'Irrigation';
  if (lower.includes('compost')) return 'Agroécologie';
  return f.culture?.nom || 'Maraîchage';
}

export const ExpertDashboardPage: React.FC<ExpertDashboardPageProps> = ({
  defaultTab = 'dashboard',
}) => {
  const location = useLocation();

  const getInitialTab = (): 'dashboard' | 'formations' | 'apprenants' | 'alertes' | 'forum' => {
    if (location.pathname === '/expert' || location.pathname === '/expert/') return 'dashboard';
    if (location.pathname.endsWith('/formations')) return 'formations';
    if (location.pathname.includes('/apprenants')) return 'apprenants';
    if (location.pathname.includes('/alertes')) return 'alertes';
    if (location.pathname.includes('/forum')) return 'forum';
    return defaultTab;
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());
  useEffect(() => {
    setActiveTab(getInitialTab());
    setEditorOpen(false);
  }, [location.pathname, defaultTab]);

  const [stats, setStats] = useState<ExpertStats | null>(null);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [apprenants, setApprenants] = useState<ExpertApprenant[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [expertAlertes, setExpertAlertes] = useState<Alerte[]>([]);
  const [expertQuestions, setExpertQuestions] = useState<QuestionForum[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Éditeur inline style FabLab Formateur (Image 6)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingFormation, setEditingFormation] = useState<Formation | null>(null);
  const [formationForm, setFormationForm] = useState({
    titre: '',
    description: '',
    niveau: 'DEBUTANT' as 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE',
    cultureId: '' as string,
    prixFcfa: 1500,
    dureeGratuiteJours: 7,
    imageUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Ajout / Édition de leçon inline (CRUD complet 100 % synchro vitrine)
  const [showAddLecon, setShowAddLecon] = useState(false);
  const [editingLeconId, setEditingLeconId] = useState<number | null>(null);
  const [editingLeconModuleId, setEditingLeconModuleId] = useState<number | null>(null);
  const [leconForm, setLeconForm] = useState({
    titre: '',
    tutorielVideoUrl: '',
    contenu: '',
    dureeEstimee: 10,
    fichierJointUrl: '',
    fichierJointNom: '',
  });
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [savingLecon, setSavingLecon] = useState(false);
  const [expandedLeconId, setExpandedLeconId] = useState<number | null>(null);

  // Modale Alerte
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertForm, setAlertForm] = useState({
    titre: '',
    message: '',
    type: 'PARASITE' as 'METEO' | 'PARASITE' | 'SEMIS' | 'RECOLTE' | 'MARCHE',
    niveau: 'ATTENTION' as 'INFO' | 'ATTENTION' | 'URGENCE',
    cultureId: '' as string,
  });
  const [savingAlert, setSavingAlert] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    try {
      const [statsRes, formRes, appRes, cultRes, alertRes, forumRes] = await Promise.all([
        api.get<ExpertStats>('/expert/stats'),
        api.get<Formation[]>('/expert/formations'),
        api.get<ExpertApprenant[]>('/expert/apprenants'),
        api.get<Culture[]>('/expert/cultures').catch(() => api.get<Culture[]>('/cultures')),
        api.get<Alerte[]>('/alertes'),
        api.get<QuestionForum[]>('/forum/questions'),
      ]);
      const loadedForms = formRes.data || [];
      setStats(statsRes.data);
      setFormations(loadedForms);
      setApprenants(appRes.data || []);
      setCultures(cultRes.data || []);
      setExpertAlertes(alertRes.data || []);
      setExpertQuestions(forumRes.data || []);

      // Rafraîchir la formation en cours d'édition si ouverte
      if (editingFormation) {
        const fresh = loadedForms.find((f) => f.id === editingFormation.id);
        if (fresh) setEditingFormation(fresh);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewFormation = () => {
    setEditingFormation(null);
    setFormationForm({
      titre: '',
      description: '',
      niveau: 'DEBUTANT',
      cultureId: cultures[0] ? String(cultures[0].id) : '',
      prixFcfa: 1500,
      dureeGratuiteJours: 7,
      imageUrl: '',
    });
    setShowAddLecon(false);
    setEditorOpen(true);
  };

  const openEditFormation = (f: Formation) => {
    setEditingFormation(f);
    setFormationForm({
      titre: f.titre,
      description: f.description || '',
      niveau: f.niveau,
      cultureId: f.culture ? String(f.culture.id) : '',
      prixFcfa: f.prixFcfa ?? 1500,
      dureeGratuiteJours: f.dureeGratuiteJours ?? 7,
      imageUrl: f.imageUrl || '',
    });
    setShowAddLecon(false);
    setEditorOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    setUploadingCover(true);
    try {
      const res = await api.post<{ fileUrl: string }>('/files/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.fileUrl) {
        setFormationForm((prev) => ({ ...prev, imageUrl: res.data.fileUrl }));
      }
    } catch {
      alert('Erreur lors du téléversement de l’image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveFormation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        titre: formationForm.titre.trim(),
        description: formationForm.description.trim(),
        niveau: formationForm.niveau,
        cultureId: formationForm.cultureId ? Number(formationForm.cultureId) : null,
        prixFcfa: Number(formationForm.prixFcfa) || 1500,
        dureeGratuiteJours: Number(formationForm.dureeGratuiteJours) || 7,
        imageUrl: formationForm.imageUrl.trim() || null,
      };
      if (editingFormation) {
        const res = await api.put<Formation>(`/expert/formations/${editingFormation.id}`, payload);
        setEditingFormation(res.data);
        showToast('Formation mise à jour sur la vitrine.');
      } else {
        const res = await api.post<Formation>('/expert/formations', payload);
        setEditingFormation(res.data);
        showToast('Formation créée et publiée sur la vitrine !');
      }
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Erreur lors de l'enregistrement.";
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFormation = async (id: number) => {
    if (!window.confirm('Supprimer définitivement cette formation ?')) return;
    try {
      await api.delete(`/expert/formations/${id}`);
      setEditorOpen(false);
      setEditingFormation(null);
      await loadData();
      showToast('Formation supprimée.');
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    setUploadingPdf(true);
    try {
      const res = await api.post<{ fileUrl: string; fileName?: string }>('/files/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.fileUrl) {
        setLeconForm((prev) => ({
          ...prev,
          fichierJointUrl: res.data.fileUrl,
          fichierJointNom: res.data.fileName || file.name,
        }));
      }
    } catch {
      alert('Échec du téléversement PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const openNewLeconForm = () => {
    setEditingLeconId(null);
    setEditingLeconModuleId(null);
    setLeconForm({
      titre: '',
      tutorielVideoUrl: '',
      contenu: '',
      dureeEstimee: 10,
      fichierJointUrl: '',
      fichierJointNom: '',
    });
    setShowAddLecon(true);
  };

  const openEditLeconForm = (lec: {
    id: number;
    moduleId: number;
    titre: string;
    tutorielVideoUrl?: string;
    contenu?: string;
    dureeEstimee?: number;
    fichierJointUrl?: string;
    fichierJointNom?: string;
  }) => {
    setEditingLeconId(lec.id);
    setEditingLeconModuleId(lec.moduleId);
    setLeconForm({
      titre: lec.titre || '',
      tutorielVideoUrl: lec.tutorielVideoUrl || '',
      contenu: lec.contenu || '',
      dureeEstimee: lec.dureeEstimee || 10,
      fichierJointUrl: lec.fichierJointUrl || '',
      fichierJointNom: lec.fichierJointNom || '',
    });
    setShowAddLecon(true);
  };

  const handleSaveLecon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFormation) return;
    setSavingLecon(true);
    try {
      let moduleId = editingLeconModuleId || editingFormation.modules?.[0]?.id;
      if (!moduleId) {
        const modRes = await api.post<{ id: number }>('/expert/modules', {
          titre: 'Programme du cours',
          description: editingFormation.titre,
          ordre: 1,
          formationId: editingFormation.id,
        });
        moduleId = modRes.data.id;
      }

      const existingCount = (editingFormation.modules || []).reduce(
        (acc, m) => acc + (m.lecons?.length || 0),
        0
      );

      const payload = {
        titre: leconForm.titre.trim(),
        contenu: leconForm.contenu.trim(),
        tutorielVideoUrl: leconForm.tutorielVideoUrl.trim() || '',
        typeContenu: leconForm.tutorielVideoUrl.trim() ? 'VIDEO' : 'TEXTE',
        ordre: editingLeconId ? undefined : existingCount + 1,
        dureeEstimee: Number(leconForm.dureeEstimee) || 10,
        fichierJointUrl: leconForm.fichierJointUrl || '',
        fichierJointNom: leconForm.fichierJointNom || '',
        moduleId,
      };

      if (editingLeconId) {
        await api.put(`/expert/lecons/${editingLeconId}`, payload);
        showToast('Chapitre mis à jour sur la vitrine.');
      } else {
        await api.post('/expert/lecons', payload);
        showToast('Chapitre ajouté et visible sur la vitrine.');
      }

      setEditingLeconId(null);
      setEditingLeconModuleId(null);
      setLeconForm({
        titre: '',
        tutorielVideoUrl: '',
        contenu: '',
        dureeEstimee: 10,
        fichierJointUrl: '',
        fichierJointNom: '',
      });
      setShowAddLecon(false);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Erreur lors de l'enregistrement du chapitre.";
      alert(msg);
    } finally {
      setSavingLecon(false);
    }
  };

  const handleDeleteLecon = async (leconId: number) => {
    if (!window.confirm('Supprimer ce chapitre ?')) return;
    try {
      await api.delete(`/expert/lecons/${leconId}`);
      await loadData();
      showToast('Chapitre supprimé.');
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  const handleSaveAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAlert(true);
    try {
      await api.post('/alertes', {
        titre: alertForm.titre.trim(),
        message: alertForm.message.trim(),
        type: alertForm.type,
        niveau: alertForm.niveau,
        cultureId: alertForm.cultureId ? Number(alertForm.cultureId) : null,
      });
      setShowAlertModal(false);
      setAlertForm({
        titre: '',
        message: '',
        type: 'PARASITE',
        niveau: 'ATTENTION',
        cultureId: '',
      });
      await loadData();
      showToast('Alerte diffusée sur la vitrine.');
    } catch {
      alert("Erreur lors de la publication de l'alerte.");
    } finally {
      setSavingAlert(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="py-24 flex justify-center items-center">
        <div className="w-10 h-10 border-4 border-[#08341d] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const allEditorLecons = editingFormation
    ? (editingFormation.modules || []).flatMap((m) =>
        (m.lecons || []).map((l) => ({ ...l, moduleId: m.id }))
      )
    : [];

  // Données graphiques dynamiques pour Vue d'ensemble Formateur
  const allFormationsLecons = formations.flatMap((f) =>
    (f.modules || []).flatMap((m) => m.lecons || [])
  );
  const leconsWithQuiz = allFormationsLecons.filter((l) => Boolean(l.quiz)).length;
  const quizCoveragePct =
    allFormationsLecons.length > 0
      ? Math.round((leconsWithQuiz / allFormationsLecons.length) * 100)
      : 0;
  const leconsWithMedia = allFormationsLecons.filter(
    (l) => Boolean(l.tutorielVideoUrl || l.fichierJointUrl)
  ).length;

  const maxTarif = Math.max(2000, ...formations.map((f) => f.prixFcfa || 1500));
  const barChartData = formations.slice(0, 6).map((f) => {
    const price = f.prixFcfa || 1500;
    const pct = Math.max(20, Math.round((price / maxTarif) * 100));
    return { id: f.id, label: getCourseTag(f), price, pct };
  });

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - quizCoveragePct / 100);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-7 space-y-6">
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-[#08341d] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 1 : VUE D'ENSEMBLE                                       */}
      {/* ============================================================ */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-up">
          {/* 4 KPI Cards style FabLab (1ère verte, 3 blanches) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Link
              to="/expert/formations"
              className="rounded-2xl bg-gradient-to-br from-[#08341d] to-[#146c3e] text-white p-6 shadow-sm hover:shadow-md transition-all"
            >
              <p className="text-xs font-semibold text-emerald-100/90">Mes formations</p>
              <p className="text-3xl font-extrabold mt-2 tabular-nums">{stats.totalFormations}</p>
            </Link>

            <Link
              to="/expert/formations"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Chapitres / Leçons</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {stats.totalLecons}
              </p>
            </Link>

            <Link
              to="/expert/apprenants"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Apprenants</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {stats.totalApprenants}
              </p>
            </Link>

            <Link
              to="/expert/apprenants"
              className="rounded-2xl bg-white border border-slate-200/70 p-6 hover:border-emerald-300 transition-all"
            >
              <p className="text-xs font-semibold text-slate-500">Certifiés</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                {stats.totalTermines}
              </p>
            </Link>
          </div>

          {/* Graphiques visuels dynamiques (exact esprit FabLab Admin) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Barres verticales par formation */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Tarifs par formation
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('formations');
                    openNewFormation();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nouvelle formation</span>
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 pt-2 items-end">
                {barChartData.map((bar) => (
                  <div key={bar.id} className="flex flex-col items-center gap-2.5">
                    <div className="w-full max-w-[46px] h-44 rounded-xl bg-[#eef6f1] flex items-end overflow-hidden p-0.5">
                      <div
                        className="w-full rounded-lg bg-gradient-to-t from-[#08341d] via-[#116b3b] to-[#22c55e] transition-all duration-700"
                        style={{ height: `${bar.pct}%` }}
                        title={`${bar.label} : ${bar.price.toLocaleString('fr-FR')} FCFA`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 truncate max-w-full text-center">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Donut Couverture Quiz & Ressources */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Qualité pédagogique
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
                    {quizCoveragePct}%
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">Avec Quiz</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#08341d]" />
                  <span>Quiz ({leconsWithQuiz})</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-[#f4faf6] flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#84cc16]" />
                  <span>Médias ({leconsWithMedia})</span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions rapides (toutes les fonctionnalités clés en 1 clic) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/expert/formations/quiz"
              className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold text-slate-900">Gérer les Quiz (90 %)</span>
              </div>
              <span className="text-xs font-bold text-emerald-800">Ouvrir →</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold text-slate-900">Publier une alerte</span>
              </div>
              <span className="text-xs font-bold text-emerald-800">Diffuser →</span>
            </button>

            <Link
              to="/expert/forum"
              className="bg-white rounded-2xl border border-slate-200/70 hover:border-emerald-400 p-5 flex items-center justify-between gap-3 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#f4faf6] text-[#08341d] flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold text-slate-900">
                  Forum ({expertQuestions.length})
                </span>
              </div>
              <span className="text-xs font-bold text-emerald-800">Répondre →</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Formations récentes */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Mes formations</h2>
                <Link
                  to="/expert/formations"
                  className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
                >
                  Catalogue →
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {formations.slice(0, 5).map((f) => (
                  <div
                    key={f.id}
                    className="py-3.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{f.titre}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {getCourseTag(f)} · {(f.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA
                      </p>
                    </div>
                    <Link
                      to={`/expert/formations/quiz?formationId=${f.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] text-xs font-bold shrink-0"
                    >
                      Quiz
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Derniers apprenants */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/70 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Apprenants récents</h2>
                <Link
                  to="/expert/apprenants"
                  className="px-3 py-1 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
                >
                  Tout voir →
                </Link>
              </div>

              {apprenants.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  Aucun apprenant inscrit pour le moment.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {apprenants.slice(0, 5).map((a) => (
                    <div
                      key={a.id}
                      className="py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {a.prenom} {a.nom}
                        </p>
                        <p className="text-xs text-slate-400 truncate">{a.formationTitre}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-extrabold tabular-nums">
                        {a.pourcentage}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2 : MES FORMATIONS (Grille photo + Éditeur style FabLab) */}
      {/* ============================================================ */}
      {activeTab === 'formations' && !editorOpen && (
        <div className="space-y-6 animate-fade-up">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Catalogue de mes formations ({formations.length})
            </h2>
            <button
              type="button"
              onClick={openNewFormation}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle formation</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {formations.map((f) => (
              <article
                key={f.id}
                onClick={() => openEditFormation(f)}
                className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
              >
                <div className="relative h-44 bg-[#08341d] overflow-hidden">
                  <img
                    src={getCourseVisual(f)}
                    alt={f.titre}
                    loading="lazy"
                    className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08341d]/85 via-[#08341d]/25 to-transparent" />
                  <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-bold">
                    {getCourseTag(f)}
                  </span>
                </div>

                <div className="p-5 flex items-center justify-between gap-4 flex-1">
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                    {f.titre}
                  </h3>
                  <span className="text-sm font-extrabold text-[#08341d] shrink-0 tabular-nums">
                    {(f.prixFcfa || 1500).toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ÉDITEUR INLINE DE FORMATION (Exact style FabLab Image 6 — 100 % synchro vitrine) */}
      {activeTab === 'formations' && editorOpen && (
        <div className="space-y-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour au catalogue</span>
            </button>

            <div className="flex items-center gap-2">
              {editingFormation && (
                <button
                  type="button"
                  onClick={() => handleDeleteFormation(editingFormation.id)}
                  className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
                >
                  Supprimer
                </button>
              )}
            </div>
          </div>

          {/* Carte formulaire principal */}
          <form
            onSubmit={handleSaveFormation}
            className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingFormation ? 'Modifier la formation' : 'Nouvelle formation'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Titre *</label>
                <input
                  type="text"
                  required
                  value={formationForm.titre}
                  onChange={(e) => setFormationForm({ ...formationForm, titre: e.target.value })}
                  placeholder="Ex: Itinéraire technique de la Tomate"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Culture / Catégorie
                </label>
                <select
                  value={formationForm.cultureId}
                  onChange={(e) =>
                    setFormationForm({ ...formationForm, cultureId: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-emerald-700 outline-none"
                >
                  <option value="">Maraîchage général</option>
                  {cultures.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nom}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Niveau</label>
                <select
                  value={formationForm.niveau}
                  onChange={(e) =>
                    setFormationForm({
                      ...formationForm,
                      niveau: e.target.value as 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE',
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="DEBUTANT">Débutant</option>
                  <option value="INTERMEDIAIRE">Intermédiaire</option>
                  <option value="AVANCE">Avancé</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Essai gratuit (jours)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={formationForm.dureeGratuiteJours}
                  onChange={(e) =>
                    setFormationForm({
                      ...formationForm,
                      dureeGratuiteJours: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tarif (FCFA)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={formationForm.prixFcfa}
                  onChange={(e) =>
                    setFormationForm({ ...formationForm, prixFcfa: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Photo de couverture (vitrine)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formationForm.imageUrl}
                  onChange={(e) => setFormationForm({ ...formationForm, imageUrl: e.target.value })}
                  placeholder="Lien image ou téléverser une photo"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
                />
                <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border border-emerald-200 text-xs font-bold cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  <span>{uploadingCover ? '...' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Résumé *</label>
              <textarea
                rows={3}
                required
                value={formationForm.description}
                onChange={(e) =>
                  setFormationForm({ ...formationForm, description: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? 'Enregistrement...'
                  : editingFormation
                  ? 'Enregistrer les modifications'
                  : 'Créer et publier'}
              </button>
            </div>
          </form>

          {/* Chapitres / Leçons (synchronisés directement avec FormationDetailPage) */}
          {editingFormation && (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Chapitres / Leçons ({allEditorLecons.length})
                </h3>
                <button
                  type="button"
                  onClick={() => (showAddLecon && !editingLeconId ? setShowAddLecon(false) : openNewLeconForm())}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter une leçon</span>
                </button>
              </div>

              {showAddLecon && (
                <form
                  onSubmit={handleSaveLecon}
                  className="p-5 rounded-2xl bg-[#f4faf6] border border-emerald-200/70 space-y-4"
                >
                  <p className="text-xs font-extrabold text-[#08341d]">
                    {editingLeconId ? 'Modifier le chapitre' : 'Nouveau chapitre'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={leconForm.titre}
                      onChange={(e) => setLeconForm({ ...leconForm, titre: e.target.value })}
                      placeholder="Titre du chapitre *"
                      className="sm:col-span-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      value={leconForm.dureeEstimee}
                      onChange={(e) =>
                        setLeconForm({ ...leconForm, dureeEstimee: Number(e.target.value) })
                      }
                      placeholder="Durée (min)"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                    />
                  </div>

                  <input
                    type="url"
                    value={leconForm.tutorielVideoUrl}
                    onChange={(e) =>
                      setLeconForm({ ...leconForm, tutorielVideoUrl: e.target.value })
                    }
                    placeholder="Lien vidéo YouTube (ex: https://www.youtube.com/watch?v=...)"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />

                  {extractYouTubeEmbedUrl(leconForm.tutorielVideoUrl) && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-video max-w-md">
                      <iframe
                        src={extractYouTubeEmbedUrl(leconForm.tutorielVideoUrl)!}
                        title="Aperçu tutoriel"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingPdf
                          ? 'Téléversement...'
                          : leconForm.fichierJointNom || 'Joindre un support PDF'}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={handlePdfUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <textarea
                    rows={3}
                    value={leconForm.contenu}
                    onChange={(e) => setLeconForm({ ...leconForm, contenu: e.target.value })}
                    placeholder="Résumé / notes pédagogiques du chapitre..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddLecon(false);
                        setEditingLeconId(null);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={savingLecon}
                      className="px-5 py-2 rounded-xl bg-[#08341d] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {savingLecon
                        ? 'Enregistrement...'
                        : editingLeconId
                        ? 'Mettre à jour le chapitre'
                        : 'Enregistrer le chapitre'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {allEditorLecons.map((lec, idx) => {
                  const ytId = extractYouTubeId(lec.tutorielVideoUrl);
                  const embedUrl = ytId ? `https://www.youtube.com/embed/${ytId}?rel=0&autoplay=1` : null;
                  const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
                  const isExpanded = expandedLeconId === lec.id;

                  return (
                    <article
                      key={lec.id}
                      className={`group rounded-2xl border overflow-hidden bg-white transition-all duration-300 ${
                        isExpanded
                          ? 'md:col-span-2 border-[#08341d] shadow-lg'
                          : 'border-slate-200/80 hover:border-emerald-400 hover:shadow-md'
                      }`}
                    >
                      {/* Zone média : miniature YouTube cliquable -> lecteur 16:9 agrandi sur place */}
                      {isExpanded && embedUrl ? (
                        <div className="aspect-video w-full bg-slate-950">
                          <iframe
                            src={embedUrl}
                            title={lec.titre}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <div
                          onClick={() => ytId && setExpandedLeconId(lec.id)}
                          className={`relative aspect-video bg-[#08341d] overflow-hidden ${
                            ytId ? 'cursor-pointer' : ''
                          }`}
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={lec.titre}
                              loading="lazy"
                              className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-emerald-200/50">
                              <Video className="w-10 h-10" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#08341d]/90 text-white text-xs font-extrabold">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-bold tabular-nums">
                            {lec.dureeEstimee || 10} min
                          </span>

                          {ytId && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="w-12 h-12 rounded-full bg-white/95 text-[#08341d] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <Play className="w-5 h-5 fill-current ml-0.5" />
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Pied de carte chapitre + actions CRUD */}
                      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                            {lec.titre}
                          </h4>
                          <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
                            {lec.fichierJointUrl && (
                              <a
                                href={lec.fichierJointUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                              >
                                <FileText className="w-3.5 h-3.5" /> Fiche PDF
                              </a>
                            )}
                            {!ytId && (
                              <span className="text-amber-600 font-medium">Sans vidéo</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isExpanded && (
                            <button
                              type="button"
                              onClick={() => setExpandedLeconId(null)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              <Minimize2 className="w-3.5 h-3.5" />
                              <span>Réduire</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditLeconForm(lec)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700 cursor-pointer"
                          >
                            Modifier
                          </button>
                          <Link
                            to={`/expert/formations/quiz?formationId=${editingFormation.id}&leconId=${lec.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] text-xs font-bold"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Quiz</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteLecon(lec.id)}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3 : APPRENANTS                                           */}
      {/* ============================================================ */}
      {activeTab === 'apprenants' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Suivi des apprenants ({apprenants.length})
          </h2>

          {apprenants.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Aucun apprenant inscrit pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 pr-4">Apprenant</th>
                    <th className="py-3 px-4">Formation</th>
                    <th className="py-3 px-4">Progression</th>
                    <th className="py-3 pl-4 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {apprenants.map((a) => (
                    <tr key={a.id} className="hover:bg-[#f9fcfa]">
                      <td className="py-4 pr-4">
                        <p className="font-bold text-slate-900">
                          {a.prenom} {a.nom}
                        </p>
                        <p className="text-xs text-slate-400">{a.email}</p>
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">{a.formationTitre}</td>
                      <td className="py-4 px-4 font-extrabold text-[#08341d] tabular-nums">
                        {a.pourcentage}%
                      </td>
                      <td className="py-4 pl-4 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                            a.statut === 'TERMINEE'
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {a.statut === 'TERMINEE' ? 'Certifié' : 'En cours'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4 : ALERTES AGRICOLES                                    */}
      {/* ============================================================ */}
      {activeTab === 'alertes' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Alertes diffusées ({expertAlertes.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle alerte</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Alerte</th>
                  <th className="py-3 px-4">Culture</th>
                  <th className="py-3 pl-4 text-right">Niveau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expertAlertes.map((a) => (
                  <tr key={a.id} className="hover:bg-[#f9fcfa]">
                    <td className="py-4 pr-4">
                      <p className="font-bold text-slate-900">{a.titre}</p>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{a.message}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-[#f4faf6] text-[#08341d] text-xs font-semibold">
                        {a.culture?.nom || 'Général'}
                      </span>
                    </td>
                    <td className="py-4 pl-4 text-right">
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5 : FORUM                                                */}
      {/* ============================================================ */}
      {activeTab === 'forum' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 space-y-6 animate-fade-up">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Questions de la communauté ({expertQuestions.length})
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Sujet</th>
                  <th className="py-3 px-4">Réponses</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expertQuestions.map((q) => (
                  <tr key={q.id} className="hover:bg-[#f9fcfa]">
                    <td className="py-4 pr-4 font-bold text-slate-900">{q.titre}</td>
                    <td className="py-4 px-4 text-slate-600 tabular-nums">
                      {q.reponses?.length || 0}
                    </td>
                    <td className="py-4 pl-4 text-right">
                      <Link
                        to={`/forum/questions/${q.id}`}
                        className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 text-xs font-bold text-slate-700"
                      >
                        Répondre →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALE NOUVELLE ALERTE */}
      {showAlertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-7 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Diffuser une alerte</h3>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAlert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
                <input
                  type="text"
                  required
                  value={alertForm.titre}
                  onChange={(e) => setAlertForm({ ...alertForm, titre: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Niveau</label>
                  <select
                    value={alertForm.niveau}
                    onChange={(e) =>
                      setAlertForm({
                        ...alertForm,
                        niveau: e.target.value as 'INFO' | 'ATTENTION' | 'URGENCE',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="INFO">Conseil</option>
                    <option value="ATTENTION">Attention</option>
                    <option value="URGENCE">Urgence</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Culture</label>
                  <select
                    value={alertForm.cultureId}
                    onChange={(e) => setAlertForm({ ...alertForm, cultureId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Générale</option>
                    {cultures.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
                <textarea
                  rows={3}
                  required
                  value={alertForm.message}
                  onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 text-sm font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingAlert}
                  className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingAlert ? 'Diffusion...' : 'Diffuser'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
