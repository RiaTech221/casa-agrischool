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
  Wrench,
  Leaf,
  Apple,
  Flame,
  Package,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Culture, ProduitMarche, StatutProduitMarche } from '../types';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ObliqueHero } from '../components/ui/ObliqueHero';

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

const CATEGORIES_MARCHE = [
  { id: 'TOUT', label: 'Tout le marché', icon: ShoppingBag, keywords: [] as string[] },
  { id: 'LEGUMES', label: 'Légumes frais', icon: Sprout, keywords: ['légumes', 'tomate', 'oignon', 'gombo', 'panier', 'chou', 'carotte', 'aubergine'] },
  { id: 'PIMENTS', label: 'Piments & Épices', icon: Flame, keywords: ['piment', 'épice', 'gingembre', 'ail'] },
  { id: 'FRUITS', label: 'Fruits & Vergers', icon: Apple, keywords: ['fruit', 'mangue', 'cajou', 'anacarde', 'madd', 'ditakh', 'citron', 'orange'] },
  { id: 'SEMENCES', label: 'Semences & Plants', icon: Leaf, keywords: ['semence', 'plant', 'pépinière', 'graine', 'bouture'] },
  { id: 'INTRANTS', label: 'Compost & Intrants', icon: Package, keywords: ['compost', 'neem', 'purin', 'fumier', 'intrant', 'engrais'] },
  { id: 'MATERIEL', label: 'Matériel agricole', icon: Wrench, keywords: ['matériel', 'kit', 'goutte', 'irrigation', 'arrosoir', 'filet', 'bâche'] },
];

function cleanPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

function matchesCategory(p: ProduitMarche, catId: string): boolean {
  if (catId === 'TOUT') return true;
  const cat = CATEGORIES_MARCHE.find((c) => c.id === catId);
  if (!cat) return true;
  const text = `${p.titre} ${p.description || ''} ${p.culture?.nom || ''}`.toLowerCase();
  return cat.keywords.some((kw) => text.includes(kw));
}

export const MarchePage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [produits, setProduits] = useState<ProduitMarche[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters spécifiques Marché
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('TOUT');
  const [selectedZone, setSelectedZone] = useState<string>(
    searchParams.get('localisation') || ''
  );
  const [sortBy, setSortBy] = useState<'recent' | 'price-asc' | 'price-desc'>('recent');
  const [onlyMine, setOnlyMine] = useState(false);

  // Publish / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    titre: '',
    categorieTag: 'Légumes frais',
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

  const loadData = async () => {
    try {
      const [prodRes, cultRes] = await Promise.all([
        api.get<ProduitMarche[]>('/marche'),
        api.get<Culture[]>('/cultures'),
      ]);
      setProduits(prodRes.data || []);
      setCultures(cultRes.data || []);
    } catch (err) {
      console.error('Erreur chargement Marché Local:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredProduits = useMemo(() => {
    const cultureParam = searchParams.get('cultureId');
    const list = produits.filter((p) => {
      if (onlyMine && user && p.producteurId !== user.id) return false;
      if (cultureParam && String(p.culture?.id) !== cultureParam) return false;
      if (!matchesCategory(p, selectedCategory)) return false;
      if (
        selectedZone &&
        !p.localisation.toLowerCase().includes(selectedZone.toLowerCase())
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.titre} ${p.description || ''} ${p.localisation} ${p.culture?.nom || ''} ${p.producteurNom}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.prixUnitaire - b.prixUnitaire);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.prixUnitaire - a.prixUnitaire);
    }
    return list;
  }, [produits, onlyMine, user, searchParams, selectedCategory, selectedZone, query, sortBy]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormError('');
    setForm({
      titre: '',
      categorieTag: 'Légumes frais',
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
      categorieTag: 'Légumes frais',
      description: p.description || '',
      prixUnitaire: String(p.prixUnitaire),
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
      const cleanDesc = form.description.trim().startsWith('[')
        ? form.description.trim()
        : `[${form.categorieTag}] ${form.description.trim()}`.trim();

      const payload = {
        titre: form.titre,
        description: cleanDesc,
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
      await loadData();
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
    setOnlyMine(false);
    setSortBy('recent');
    setSearchParams({});
  };

  return (
    <div className="bg-white">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[#08341d] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      {/* HERO OBLIQUE COMPACT UNIFORME — sobre, sans liste à rallonge */}
      <ObliqueHero
        compact
        eyebrow="CASA AGRISCHOOL · CASAMANCE"
        title="Marché Local"
        actions={
          isAuthenticated ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#08341d] hover:bg-emerald-50 font-bold text-sm shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Vendre un produit</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#08341d] hover:bg-emerald-50 font-bold text-sm shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Exposer mes produits</span>
            </Link>
          )
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">

      {/* RAYONS — wrap fluide, zéro barre de scroll horizontale */}
      <div className="flex flex-wrap gap-2.5">
        {CATEGORIES_MARCHE.map(({ id, label, icon: Icon }) => {
          const active = selectedCategory === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedCategory(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-[#08341d] text-white border-[#08341d] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500 hover:text-emerald-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* BARRE DE RECHERCHE + ZONE + TRI */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedZone}
            onChange={(e) => setSelectedZone(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 bg-white cursor-pointer"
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
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'price-asc' | 'price-desc')}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 bg-white cursor-pointer"
          >
            <option value="recent">Plus récents</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
          </select>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setOnlyMine((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                onlyMine
                  ? 'bg-[#08341d] text-white border-[#08341d]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
              }`}
            >
              Mes annonces
            </button>
          )}

          {(query || selectedCategory !== 'TOUT' || selectedZone || onlyMine) && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-2 text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
            >
              Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* GRILLE VITRINE MARCHANDE AÉRÉE */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 rounded-3xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredProduits.length === 0 ? (
        <EmptyState
          icon={<Store className="w-6 h-6" />}
          title="Aucun produit trouvé"
          description="Essayez une autre catégorie ou publiez votre annonce."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-[#08341d] text-white text-sm font-bold cursor-pointer"
            >
              Tout afficher
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProduits.map((p, idx) => {
            const isOwner = user && (p.producteurId === user.id || user.roles?.includes('ROLE_ADMIN'));
            const waDigits = cleanPhoneForWhatsApp(p.whatsappContact || p.telephoneContact);
            const waMsg = encodeURIComponent(
              `Bonjour ${p.producteurNom}, je souhaite commander "${p.titre}" (${p.prixUnitaire} FCFA/${p.unite}) vu sur le Marché Local Casa AgriSchool.`
            );

            return (
              <article
                key={p.id}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="animate-fade-up group bg-white border border-slate-200/80 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                <div className="relative h-48 bg-emerald-50/50 overflow-hidden">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.titre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-300">
                      <ShoppingBag className="w-10 h-10" />
                    </div>
                  )}

                  {p.statut !== 'DISPONIBLE' && (
                    <div className="absolute top-3 left-3">
                      <Badge variant={p.statut === 'PRECOMMANDE' ? 'amber' : 'slate'}>
                        {p.statut === 'PRECOMMANDE' ? 'Pré-récolte' : 'Épuisé'}
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col gap-3">
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
                    {p.titre}
                  </h3>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-extrabold text-[#08341d] tabular-nums">
                      {p.prixUnitaire.toLocaleString('fr-FR')} F{' '}
                      <span className="text-xs font-medium text-slate-400">/ {p.unite}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium shrink-0">
                      <MapPin className="w-3 h-3" />
                      {p.localisation}
                    </span>
                  </div>

                  <div className="mt-auto pt-2 flex items-center gap-2">
                    <a
                      href={`https://wa.me/${waDigits}?text=${waMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackContact(p.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#08341d] hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${p.telephoneContact}`}
                      onClick={() => trackContact(p.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#f4faf6] hover:bg-emerald-100 text-[#08341d] border border-emerald-200/70 text-xs font-bold transition-colors"
                      title={`Appeler ${p.producteurNom}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Appeler</span>
                    </a>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Modifier"
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-emerald-800 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          title="Supprimer"
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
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
                    Rayon / Catégorie *
                  </label>
                  <select
                    value={form.categorieTag}
                    onChange={(e) => setForm({ ...form, categorieTag: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {CATEGORIES_MARCHE.filter((c) => c.id !== 'TOUT').map((c) => (
                      <option key={c.id} value={c.label}>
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
                  placeholder="Ex: Mangues Kent, Tomates fraîches, Sac de compost, Kit irrigation..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prix (FCFA) *
                  </label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={form.prixUnitaire}
                    onChange={(e) => setForm({ ...form, prixUnitaire: e.target.value })}
                    placeholder="1000"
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
                  Description (qualité, livraison, point de retrait)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ex: Récolté ce matin, disponible au marché Saint-Maur ou livraison Ziguinchor..."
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
                    placeholder="Lien image ou téléverser une photo"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold cursor-pointer shrink-0">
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
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Publication...' : editingId ? 'Enregistrer' : 'Publier au marché'}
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
