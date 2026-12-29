import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Store,
  Search,
  MapPin,
  Phone,
  MessageCircle,
  Plus,
  X,
  Sprout,
  Trash2,
  Edit3,
  Upload,
  CheckCircle2,
  ShoppingBag,
  Lock,
  Unlock,
  Smartphone,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  CategorieMarche,
  CategorieMarcheCount,
  Culture,
  ProduitMarche,
  StatutProduitMarche,
} from '../types';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ObliqueHero } from '../components/ui/ObliqueHero';
import { Reveal } from '../components/ui/Reveal';
import { TiltCard } from '../components/ui/TiltCard';

const COMMUNES = ['Ziguinchor', 'Nyassia', 'Bignona', 'Oussouye', 'Sédhiou'];
const UNITES = [
  'kg',
  'sac (25 kg)',
  'sac (50 kg)',
  'caisse (15 kg)',
  'caisse (20 kg)',
  'panier (5 kg)',
  'sachet / plateau',
  'kit complet',
  'botte',
  'unité',
];

function computeVitrinePrice(prixProducteur: number): {
  commission: number;
  prixVitrine: number;
} {
  if (!Number.isFinite(prixProducteur) || prixProducteur <= 0) {
    return { commission: 0, prixVitrine: 0 };
  }
  const raw = Math.round(prixProducteur * 0.1);
  const rounded = Math.round(raw / 50) * 50;
  const commission = Math.max(100, rounded);
  return { commission, prixVitrine: prixProducteur + commission };
}

function cleanPhoneForWhatsApp(phone?: string | null): string {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

export const MarchePage: React.FC = () => {
  const { user, isAuthenticated, applySession } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [produits, setProduits] = useState<ProduitMarche[]>([]);
  const [categories, setCategories] = useState<CategorieMarcheCount[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres 100 % dynamiques (API / BDD)
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('TOUT');
  const [selectedZone, setSelectedZone] = useState<string>(
    searchParams.get('localisation') || ''
  );
  const [sortBy, setSortBy] = useState<'recent' | 'price-asc' | 'price-desc'>('recent');
  const [filterMode, setFilterMode] = useState<'all' | 'mine' | 'unlocked'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [activeProductIdx, setActiveProductIdx] = useState(0);
  const [gridPaused, setGridPaused] = useState(false);

  const activeExtraFilters =
    (selectedZone ? 1 : 0) +
    (sortBy !== 'recent' ? 1 : 0) +
    (filterMode !== 'all' ? 1 : 0);

  // Modale publication / édition
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  // Modale paiement déblocage contact (500 FCFA via Wave / Orange Money — connecté ou invité LekkRek)
  const [unlockTarget, setUnlockTarget] = useState<ProduitMarche | null>(null);
  const [moyenPaiement, setMoyenPaiement] = useState<'Wave Sénégal' | 'Orange Money'>('Wave Sénégal');
  const [telephonePaiement, setTelephonePaiement] = useState('');
  const [guestPrenom, setGuestPrenom] = useState('');
  const [guestNom, setGuestNom] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  const [form, setForm] = useState({
    titre: '',
    categorie: 'LEGUMES' as CategorieMarche,
    description: '',
    prixUnitaire: '',
    unite: 'kg',
    quantiteDisponible: '',
    localisation: 'Ziguinchor',
    telephoneContact: '',
    whatsappContact: '',
    imageUrl: '',
    statut: 'DISPONIBLE' as StatutProduitMarche,
    cultureId: '',
  });

  const loadMetadata = async () => {
    try {
      const [catRes, cultRes] = await Promise.all([
        api.get<CategorieMarcheCount[]>('/marche/categories'),
        api.get<Culture[]>('/cultures'),
      ]);
      setCategories(catRes.data || []);
      setCultures(cultRes.data || []);
    } catch (err) {
      console.error('Erreur chargement rayons:', err);
    }
  };

  const loadProduits = async () => {
    setLoading(true);
    try {
      if (filterMode === 'unlocked' && isAuthenticated) {
        const res = await api.get<ProduitMarche[]>('/marche/mes-contacts');
        setProduits(res.data || []);
        return;
      }

      const params = new URLSearchParams();
      const cultureParam = searchParams.get('cultureId');
      if (cultureParam) params.set('cultureId', cultureParam);
      if (selectedCategory !== 'TOUT') params.set('categorie', selectedCategory);
      if (selectedZone) params.set('localisation', selectedZone);
      if (query.trim()) params.set('q', query.trim());

      const qs = params.toString();
      const res = await api.get<ProduitMarche[]>(qs ? `/marche?${qs}` : '/marche');
      setProduits(res.data || []);
    } catch (err) {
      console.error('Erreur chargement Marché Local:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetadata();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProduits();
    }, 180);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedZone, query, filterMode, searchParams, isAuthenticated]);

  const displayedProduits = useMemo(() => {
    const list =
      filterMode === 'mine' && user
        ? produits.filter((p) => p.producteurId === user.id)
        : produits;

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.prixUnitaire - b.prixUnitaire);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.prixUnitaire - a.prixUnitaire);
    }
    return list;
  }, [produits, filterMode, user, sortBy]);

  // Vague lumineuse cyclique sur les produits du Marché Local (pause au survol)
  useEffect(() => {
    if (gridPaused || displayedProduits.length === 0) return;
    const id = window.setInterval(() => {
      setActiveProductIdx((prev) => (prev + 1) % displayedProduits.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [gridPaused, displayedProduits.length]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const openUnlockModal = (p: ProduitMarche) => {
    setUnlockTarget(p);
    setTelephonePaiement(user?.telephone || '');
    setGuestPrenom(user?.prenom || '');
    setGuestNom(user?.nom || '');
    setUnlockError('');
  };

  const handleConfirmUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockTarget) return;
    setUnlocking(true);
    setUnlockError('');
    try {
      const res = await api.post<{
        produit: ProduitMarche;
        compteCreeAuto: boolean;
        token?: string | null;
        userId?: number;
        prenom?: string;
        nom?: string;
        email?: string;
        telephone?: string;
        roles?: string[];
      }>(`/marche/${unlockTarget.id}/debloquer-contact`, {
        moyenPaiement,
        telephonePaiement,
        ...(isAuthenticated
          ? {}
          : {
              prenom: guestPrenom,
              nom: guestNom,
            }),
      });

      const data = res.data;
      const updated = data.produit;

      if (!isAuthenticated && data.token && data.userId) {
        applySession(data.token, {
          id: data.userId,
          prenom: data.prenom || guestPrenom || 'Client',
          nom: data.nom || guestNom || 'Marché',
          email: data.email || '',
          telephone: data.telephone || telephonePaiement,
          roles: data.roles || ['ROLE_MARAICHER'],
          points: 0,
        });
      }

      setProduits((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setUnlockTarget(null);
      showToast(
        data.compteCreeAuto
          ? `Compte créé automatiquement et contact de ${updated.producteurNom} débloqué à vie !`
          : `Contact de ${updated.producteurNom} débloqué à vie via ${moyenPaiement} !`
      );
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Impossible de finaliser le paiement pour le moment.';
      setUnlockError(msg);
    } finally {
      setUnlocking(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormError('');
    setForm({
      titre: '',
      categorie: 'LEGUMES',
      description: '',
      prixUnitaire: '',
      unite: 'kg',
      quantiteDisponible: '',
      localisation: user?.localisation || 'Ziguinchor',
      telephoneContact: user?.telephone || '',
      whatsappContact: user?.telephone || '',
      imageUrl: '',
      statut: 'DISPONIBLE',
      cultureId: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p: ProduitMarche) => {
    setEditingId(p.id);
    setFormError('');
    setForm({
      titre: p.titre,
      categorie: p.categorie || 'LEGUMES',
      description: p.description || '',
      prixUnitaire: String(p.prixProducteur ?? p.prixUnitaire),
      unite: p.unite,
      quantiteDisponible: String(p.quantiteDisponible),
      localisation: p.localisation,
      telephoneContact: p.telephoneContact,
      whatsappContact: p.whatsappContact || p.telephoneContact,
      imageUrl: p.imageUrl || '',
      statut: p.statut,
      cultureId: p.culture ? String(p.culture.id) : '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    setUploading(true);
    try {
      const res = await api.post<{ fileUrl: string }>('/files/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.fileUrl) {
        setForm((prev) => ({ ...prev, imageUrl: res.data.fileUrl }));
      }
    } catch {
      setFormError('Échec du téléversement (PNG, JPG ou WEBP uniquement).');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        titre: form.titre,
        categorie: form.categorie,
        description: form.description.trim(),
        prixUnitaire: Number(form.prixUnitaire),
        unite: form.unite,
        quantiteDisponible: Number(form.quantiteDisponible),
        localisation: form.localisation,
        telephoneContact: form.telephoneContact,
        whatsappContact: form.whatsappContact || form.telephoneContact,
        imageUrl: form.imageUrl || undefined,
        statut: form.statut,
        cultureId: form.cultureId ? Number(form.cultureId) : null,
      };
      if (editingId) {
        await api.put(`/marche/${editingId}`, payload);
        showToast('Annonce mise à jour.');
      } else {
        await api.post('/marche', payload);
        showToast('Votre produit est en vente sur le Marché Local !');
      }
      setModalOpen(false);
      await Promise.all([loadMetadata(), loadProduits()]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Impossible de publier cette annonce. Vérifiez les champs.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Retirer ce produit du Marché Local ?')) return;
    try {
      await api.delete(`/marche/${id}`);
      setProduits((prev) => prev.filter((p) => p.id !== id));
      await loadMetadata();
      showToast('Produit retiré.');
    } catch {
      showToast('Erreur lors de la suppression.');
    }
  };

  const trackContact = (id: number) => {
    api.post(`/marche/${id}/contact`).catch(() => {});
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('TOUT');
    setSelectedZone('');
    setFilterMode('all');
    setSortBy('recent');
    setSearchParams({});
  };

  return (
    <div className={isAuthenticated ? 'bg-[#f4faf6] min-h-screen' : 'bg-white'}>
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[#08341d] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* HERO OBLIQUE COMPACT */}
      <ObliqueHero
        compact
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Marché Local"
        actions={
          !isAuthenticated ? (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#08341d] hover:bg-emerald-50 font-bold text-sm shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Exposer mes produits</span>
            </Link>
          ) : undefined
        }
      />

      <div
        className={`max-w-7xl mx-auto px-5 sm:px-8 ${
          isAuthenticated ? 'py-6' : 'py-12'
        } space-y-7`}
      >
        {/* Bandeau défilant en direct des offres du Marché Local (style PayDunya) */}
        {!isAuthenticated && produits.length > 0 && (
          <div className="-mx-5 sm:-mx-8 overflow-hidden py-1">
            <div className="animate-marquee-left gap-3 px-4">
              {[...produits, ...produits].map((item, i) => (
                <button
                  key={`marche-tick-${item.id}-${i}`}
                  type="button"
                  onClick={() => setQuery(item.titre.split(' ')[0])}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#edfbf3] hover:bg-emerald-100 border border-emerald-200/80 text-xs font-bold text-[#08341d] transition-colors shrink-0 cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="max-w-[160px] truncate">{item.titre}</span>
                  <span className="text-emerald-700 font-extrabold tabular-nums">
                    {item.prixUnitaire.toLocaleString('fr-FR')} F
                  </span>
                  <span className="text-slate-500 font-medium">· {item.localisation}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* BARRE UNIQUE ÉPURÉE : Recherche + Rayons + Filtres (tiroir) + Vendre */}
        <div className="space-y-3">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un produit..."
                className="w-full pl-11 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-700 shadow-2xs"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setFilterMode('all');
                setSelectedCategory(e.target.value);
              }}
              aria-label="Filtrer par rayon"
              className="shrink-0 w-48 px-4 py-2.5 rounded-full border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-700 focus:outline-none focus:border-emerald-700 cursor-pointer shadow-2xs truncate"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label} ({cat.count})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                showFilters || activeExtraFilters > 0
                  ? 'bg-emerald-50 text-[#08341d] border-emerald-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filtres</span>
              {activeExtraFilters > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#08341d] text-white text-[11px] font-extrabold inline-flex items-center justify-center">
                  {activeExtraFilters}
                </span>
              )}
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={openCreateModal}
                className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#08341d] text-white hover:bg-emerald-800 font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Vendre</span>
              </button>
            )}
          </div>

          {/* Tiroir de filtres secondaires (ouvert uniquement à la demande) */}
          {showFilters && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs flex flex-wrap items-center gap-2.5 animate-fade-up">
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="px-3.5 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
              >
                <option value="">Toute la Casamance</option>
                {COMMUNES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'recent' | 'price-asc' | 'price-desc')
                }
                className="px-3.5 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 bg-white cursor-pointer"
              >
                <option value="recent">Plus récents</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
              </select>

              {isAuthenticated && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setFilterMode(filterMode === 'unlocked' ? 'all' : 'unlocked')
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      filterMode === 'unlocked'
                        ? 'bg-[#08341d] text-white border-[#08341d]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                    }`}
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Contacts débloqués</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFilterMode(filterMode === 'mine' ? 'all' : 'mine')
                    }
                    className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      filterMode === 'mine'
                        ? 'bg-[#08341d] text-white border-[#08341d]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                    }`}
                  >
                    Mes annonces
                  </button>
                </>
              )}

              {(query ||
                selectedCategory !== 'TOUT' ||
                selectedZone ||
                filterMode !== 'all' ||
                sortBy !== 'recent') && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="ml-auto px-3 py-1.5 text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          )}
        </div>

        {/* GRILLE VITRINE MARCHANDE AÉRÉE */}
        {loading ? (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
              isAuthenticated ? '' : 'xl:grid-cols-4'
            } gap-6`}
          >
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-white/80 animate-pulse" />
            ))}
          </div>
        ) : displayedProduits.length === 0 ? (
          <EmptyState
            icon={<Store className="w-6 h-6" />}
            title={
              filterMode === 'unlocked'
                ? 'Aucun contact débloqué'
                : 'Aucun produit trouvé'
            }
            description={
              filterMode === 'unlocked'
                ? 'Les numéros que vous débloquez (500 F) restent accessibles ici à vie.'
                : 'Essayez une autre catégorie ou publiez votre annonce.'
            }
            action={
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 rounded-full bg-[#08341d] text-white text-sm font-bold cursor-pointer"
              >
                Tout afficher
              </button>
            }
          />
        ) : (
          <div
            key={`${selectedCategory}-${selectedZone}-${filterMode}-${sortBy}`}
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
              isAuthenticated ? '' : 'xl:grid-cols-4'
            } gap-6`}
          >
            {displayedProduits.map((p, idx) => {
              const isOwner =
                user && (p.producteurId === user.id || user.roles?.includes('ROLE_ADMIN'));
              const unlocked = Boolean(p.contactDebloque);
              const unlockPrice = p.prixDeblocageContactFcfa ?? 500;
              const isSpotlight = !gridPaused && activeProductIdx === idx;
              const waDigits = cleanPhoneForWhatsApp(p.whatsappContact || p.telephoneContact);
              const waMsg = encodeURIComponent(
                `Bonjour ${p.producteurNom}, je souhaite commander "${p.titre}" (${p.prixUnitaire} FCFA/${p.unite}) vu sur Casa AgriSchool.`
              );

              return (
                <Reveal
                  key={p.id}
                  variant={idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}
                  delay={(idx % 6) * 70}
                >
                <TiltCard waveIndex={idx}>
                <article
                  onMouseEnter={() => setGridPaused(true)}
                  onMouseLeave={() => setGridPaused(false)}
                  className={`h-full group relative bg-white rounded-3xl overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col border ${
                    isSpotlight
                      ? 'border-emerald-400 shadow-xl ring-2 ring-emerald-300/60'
                      : 'border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-xl'
                  }`}
                >
                  {/* Visuel photo avec prix & localisation incrustés */}
                  <div className="relative h-52 bg-emerald-950/10 overflow-hidden">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.titre}
                        className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
                          isSpotlight ? 'scale-105' : 'group-hover:scale-110'
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-emerald-300">
                        <ShoppingBag className="w-10 h-10" />
                      </div>
                    )}
                    {isSpotlight && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-glass-sheen"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                    {/* Statut en haut à gauche */}
                    {p.statut !== 'DISPONIBLE' && (
                      <div className="absolute top-3.5 left-3.5">
                        <Badge variant={p.statut === 'PRECOMMANDE' ? 'amber' : 'slate'}>
                          {p.statut === 'PRECOMMANDE' ? 'Pré-récolte' : 'Épuisé'}
                        </Badge>
                      </div>
                    )}

                    {/* Actions propriétaire discrètes en haut à droite */}
                    {isOwner && (
                      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Modifier"
                          className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-amber-600 flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          title="Supprimer"
                          className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-rose-600 flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Prix + Localisation incrustés sur l'image */}
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-white/95 text-[#08341d] text-xs font-extrabold tabular-nums shadow-xs whitespace-nowrap">
                        {p.prixUnitaire.toLocaleString('fr-FR')} F
                        <span className="font-semibold text-slate-500"> / {p.unite}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs text-white text-[11px] font-semibold truncate">
                        <MapPin className="w-3 h-3 text-emerald-300 shrink-0" />
                        <span className="truncate">{p.localisation}</span>
                      </span>
                    </div>
                  </div>

                  {/* Titre clair + Action contact sur une seule ligne */}
                  <div className="p-5 flex-1 flex flex-col gap-4">
                    <h3 className="font-extrabold text-slate-900 text-[15px] leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                      {p.titre}
                    </h3>

                    <div className="mt-auto flex items-center gap-2">
                      {unlocked ? (
                        <>
                          <a
                            href={`https://wa.me/${waDigits}?text=${waMsg}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackContact(p.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          <a
                            href={`tel:${p.telephoneContact}`}
                            onClick={() => trackContact(p.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border border-emerald-200/70 text-xs font-bold transition-colors whitespace-nowrap"
                            title={p.telephoneContact}
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Appeler</span>
                          </a>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openUnlockModal(p)}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Lock className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          <span>Débloquer · {unlockPrice} F</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
                </TiltCard>
                </Reveal>
              );
            })}
          </div>
        )}

        {/* MODALE PAIEMENT ÉPURÉE (500 FCFA — WAVE / ORANGE MONEY) */}
        {unlockTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl animate-fade-up">
              {/* Bandeau visuel produit + prix */}
              <div className="relative h-28 bg-[#08341d] overflow-hidden">
                {unlockTarget.imageUrl && (
                  <img
                    src={unlockTarget.imageUrl}
                    alt={unlockTarget.titre}
                    className="w-full h-full object-cover opacity-80"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#08341d]/95 via-[#08341d]/40 to-transparent" />

                <button
                  type="button"
                  onClick={() => setUnlockTarget(null)}
                  aria-label="Fermer"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-xs text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white truncate">
                      {unlockTarget.producteurNom}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-200 truncate">
                      {unlockTarget.localisation}
                    </p>
                  </div>
                  <span className="shrink-0 px-3 py-1 rounded-full bg-white text-[#08341d] text-sm font-black tabular-nums shadow-xs">
                    {unlockTarget.prixDeblocageContactFcfa ?? 500} F
                  </span>
                </div>
              </div>

              <form onSubmit={handleConfirmUnlock} className="p-6 space-y-4">
                {unlockError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                    {unlockError}
                  </div>
                )}

                {/* Sélecteur Wave / Orange Money */}
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'Wave Sénégal', label: 'Wave', dot: 'bg-sky-400' },
                      { id: 'Orange Money', label: 'Orange Money', dot: 'bg-orange-500' },
                    ] as const
                  ).map((provider) => {
                    const selected = moyenPaiement === provider.id;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        onClick={() => setMoyenPaiement(provider.id)}
                        className={`py-2.5 px-3 rounded-full border text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          selected
                            ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs'
                            : 'bg-[#f4faf6] text-slate-700 border-emerald-200/70 hover:border-emerald-500'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${provider.dot}`} />
                        <span>{provider.label}</span>
                      </button>
                    );
                  })}
                </div>

                {!isAuthenticated && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={guestPrenom}
                      onChange={(e) => setGuestPrenom(e.target.value)}
                      placeholder="Prénom"
                      aria-label="Prénom"
                      className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-[#f8fbf9] text-sm focus:bg-white focus:outline-none focus:border-emerald-700"
                    />
                    <input
                      type="text"
                      required
                      value={guestNom}
                      onChange={(e) => setGuestNom(e.target.value)}
                      placeholder="Nom"
                      aria-label="Nom"
                      className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-[#f8fbf9] text-sm focus:bg-white focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                )}

                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={telephonePaiement}
                    onChange={(e) => setTelephonePaiement(e.target.value)}
                    placeholder={`Numéro ${moyenPaiement === 'Wave Sénégal' ? 'Wave' : 'Orange Money'} (+221 77...)`}
                    aria-label="Numéro de paiement"
                    className="w-full pl-11 pr-4 py-2.5 rounded-full border border-slate-200 bg-[#f8fbf9] text-sm focus:bg-white focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={unlocking}
                  className="w-full py-3 rounded-full bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {unlocking
                    ? 'Validation...'
                    : `Payer ${unlockTarget.prixDeblocageContactFcfa ?? 500} F`}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODALE PUBLICATION MARCHANDE */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl my-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {editingId ? 'Modifier mon annonce' : 'Mettre un produit en vente'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rayon *
                    </label>
                    <select
                      value={form.categorie}
                      onChange={(e) =>
                        setForm({ ...form, categorie: e.target.value as CategorieMarche })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {categories
                        .filter((c) => c.id !== 'TOUT')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Commune / Marché *
                    </label>
                    <input
                      type="text"
                      required
                      list="casamance-communes"
                      value={form.localisation}
                      onChange={(e) => setForm({ ...form, localisation: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <datalist id="casamance-communes">
                      {COMMUNES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nom du produit à vendre *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.titre}
                    onChange={(e) => setForm({ ...form, titre: e.target.value })}
                    placeholder="Ex: Mangues Kent, Tomates fraîches, Sac de compost..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Votre prix (FCFA) *
                    </label>
                    <input
                      type="number"
                      min={50}
                      required
                      value={form.prixUnitaire}
                      onChange={(e) => setForm({ ...form, prixUnitaire: e.target.value })}
                      placeholder="500"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Unité *</label>
                    <select
                      value={form.unite}
                      onChange={(e) => setForm({ ...form, unite: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {UNITES.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Stock *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="0.5"
                      required
                      value={form.quantiteDisponible}
                      onChange={(e) => setForm({ ...form, quantiteDisponible: e.target.value })}
                      placeholder="50"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                {Number(form.prixUnitaire) > 0 && (() => {
                  const base = Number(form.prixUnitaire);
                  const { commission, prixVitrine } = computeVitrinePrice(base);
                  return (
                    <div className="px-4 py-2.5 rounded-2xl bg-[#f4faf6] border border-emerald-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-600">
                        Votre prix : <strong className="text-slate-900">{base.toLocaleString('fr-FR')} F</strong>
                      </span>
                      <span className="font-extrabold text-[#08341d]">
                        Prix vitrine : {prixVitrine.toLocaleString('fr-FR')} F{' '}
                        <span className="font-semibold text-emerald-700">(+{commission.toLocaleString('fr-FR')} F)</span>
                      </span>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Téléphone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.telephoneContact}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          telephoneContact: e.target.value,
                          whatsappContact: e.target.value,
                        })
                      }
                      placeholder="+221770000000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Culture liée (optionnel)
                    </label>
                    <select
                      value={form.cultureId}
                      onChange={(e) => setForm({ ...form, cultureId: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="">Aucune / Autre produit</option>
                      {cultures.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Qualité, livraison, point de retrait..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Photo du produit
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder="Lien image ou téléverser"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border border-emerald-200 text-xs font-bold cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? '...' : 'Photo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Publication...' : editingId ? 'Enregistrer' : 'Publier'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
