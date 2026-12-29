import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Store,
  Search,
  MapPin,
  Phone,
  MessageCircle,
  Award,
  Plus,
  X,
  Sprout,
  Trash2,
  Edit3,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Culture, ProduitMarche, StatutProduitMarche } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

const COMMUNES = ['Ziguinchor', 'Nyassia', 'Bignona', 'Oussouye', 'Sédhiou'];
const UNITES = ['kg', 'sac (25 kg)', 'caisse (20 kg)', 'panier (5 kg)', 'botte', 'unité'];

function cleanPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

export const MarchePage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [produits, setProduits] = useState<ProduitMarche[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCultureId, setSelectedCultureId] = useState<string>(
    searchParams.get('cultureId') || ''
  );
  const [selectedZone, setSelectedZone] = useState<string>(
    searchParams.get('localisation') || ''
  );
  const [selectedStatut, setSelectedStatut] = useState<string>('');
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
    return produits.filter((p) => {
      if (onlyMine && user && p.producteurId !== user.id) return false;
      if (selectedCultureId && String(p.culture?.id) !== selectedCultureId) return false;
      if (
        selectedZone &&
        !p.localisation.toLowerCase().includes(selectedZone.toLowerCase())
      ) {
        return false;
      }
      if (selectedStatut && p.statut !== selectedStatut) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.titre} ${p.description || ''} ${p.localisation} ${p.culture?.nom || ''} ${p.producteurNom}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [produits, onlyMine, user, selectedCultureId, selectedZone, selectedStatut, query]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormError('');
    setForm({
      titre: '',
      description: '',
      prixUnitaire: '',
      unite: 'kg',
      quantiteDisponible: '',
      localisation: user?.localisation || 'Ziguinchor',
      telephoneContact: user?.telephone || '',
      whatsappContact: user?.telephone || '',
      imageUrl: '',
      statut: 'DISPONIBLE',
      cultureId: cultures[0] ? String(cultures[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p: ProduitMarche) => {
    setEditingId(p.id);
    setFormError('');
    setForm({
      titre: p.titre,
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
      setFormError('Échec du téléversement de l’image (PNG, JPG ou WEBP uniquement).');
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
        description: form.description,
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
        showToast('Offre mise à jour avec succès.');
      } else {
        await api.post('/marche', payload);
        showToast('Votre produit est maintenant en ligne sur le Marché Local !');
      }
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Impossible d’enregistrer cette offre. Vérifiez les champs.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Retirer cette offre du Marché Local ?')) return;
    try {
      await api.delete(`/marche/${id}`);
      setProduits((prev) => prev.filter((p) => p.id !== id));
      showToast('Offre retirée.');
    } catch {
      showToast('Erreur lors de la suppression.');
    }
  };

  const trackContact = (id: number) => {
    api.post(`/marche/${id}/contact`).catch(() => {});
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedCultureId('');
    setSelectedZone('');
    setSelectedStatut('');
    setOnlyMine(false);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[#0b3d2e] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      <PageHeader
        eyebrow="Volet Commercial • Circuit Court"
        title="Marché Local Casamance"
        subtitle="Produits frais directement des maraîchers formés et producteurs locaux — sans intermédiaire."
        action={
          isAuthenticated ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publier ma récolte</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-sm font-bold shadow-xs transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>Vendre mes produits</span>
            </Link>
          )
        }
      />

      {/* Barre de recherche & filtres pilules */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 mb-6 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher tomate, piment, oignon, Nyassia, nom du producteur..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>

          <select
            value={selectedStatut}
            onChange={(e) => setSelectedStatut(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 bg-white"
          >
            <option value="">Toutes disponibilités</option>
            <option value="DISPONIBLE">Disponible maintenant</option>
            <option value="PRECOMMANDE">Pré-récolte / Précommande</option>
          </select>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setOnlyMine((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                onlyMine
                  ? 'bg-[#0b3d2e] text-white border-[#0b3d2e]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
              }`}
            >
              Mes offres
            </button>
          )}
        </div>

        {/* Filtres Culture */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase text-slate-400 mr-1">Culture :</span>
          <button
            type="button"
            onClick={() => setSelectedCultureId('')}
            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
              !selectedCultureId ? 'bg-[#0b3d2e] text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Toutes
          </button>
          {cultures.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCultureId(String(c.id))}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                selectedCultureId === String(c.id)
                  ? 'bg-[#0b3d2e] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {c.nom}
            </button>
          ))}
        </div>

        {/* Filtres Commune Casamance */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase text-slate-400 mr-1">Zone :</span>
          <button
            type="button"
            onClick={() => setSelectedZone('')}
            className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
              !selectedZone ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Toute la Casamance
          </button>
          {COMMUNES.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setSelectedZone(zone)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                selectedZone.toLowerCase() === zone.toLowerCase()
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {zone}
            </button>
          ))}
        </div>
      </div>

      {/* Grille des produits */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : filteredProduits.length === 0 ? (
        <EmptyState
          icon={<Store className="w-6 h-6" />}
          title="Aucune offre ne correspond à vos filtres"
          description="Essayez une autre commune ou publiez directement votre propre récolte."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-[#0b3d2e] text-white text-sm font-semibold cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProduits.map((p) => {
            const isOwner = user && (p.producteurId === user.id || user.roles?.includes('ROLE_ADMIN'));
            const waDigits = cleanPhoneForWhatsApp(p.whatsappContact || p.telephoneContact);
            const waMsg = encodeURIComponent(
              `Bonjour ${p.producteurNom}, je suis intéressé(e) par votre offre "${p.titre}" (${p.prixUnitaire} FCFA/${p.unite}) sur Casa AgriSchool.`
            );

            return (
              <article
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="relative h-48 bg-emerald-50">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.titre}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-emerald-300">
                      <Sprout className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge
                      variant={
                        p.statut === 'DISPONIBLE'
                          ? 'emerald'
                          : p.statut === 'PRECOMMANDE'
                          ? 'amber'
                          : 'slate'
                      }
                    >
                      {p.statut === 'DISPONIBLE'
                        ? 'Disponible'
                        : p.statut === 'PRECOMMANDE'
                        ? 'Pré-récolte'
                        : 'Épuisé'}
                    </Badge>
                    {p.culture && <Badge variant="forest">{p.culture.nom}</Badge>}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      {p.localisation}
                    </span>
                    {p.producteurForme && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                        <Award className="w-3.5 h-3.5" />
                        Producteur formé
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-slate-900 text-base leading-snug">{p.titre}</h3>
                  {p.description && (
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{p.description}</p>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                    <div>
                      <span className="text-xl font-extrabold text-emerald-800 tabular-nums">
                        {p.prixUnitaire.toLocaleString('fr-FR')} FCFA
                      </span>
                      <span className="text-xs text-slate-500 font-medium"> / {p.unite}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      Stock : {p.quantiteDisponible} {p.unite}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mt-2">
                    Producteur : <strong className="text-slate-800">{p.producteurNom}</strong>
                  </p>

                  {/* Actions contact direct */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <a
                      href={`https://wa.me/${waDigits}?text=${waMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackContact(p.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${p.telephoneContact}`}
                      onClick={() => trackContact(p.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Appeler</span>
                    </a>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Modifier"
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          title="Supprimer"
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Modale Publier / Modifier une offre */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Modifier mon offre' : 'Publier une récolte au Marché Local'}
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
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Titre du produit *
                </label>
                <input
                  type="text"
                  required
                  value={form.titre}
                  onChange={(e) => setForm({ ...form, titre: e.target.value })}
                  placeholder="Ex: Tomates fraîches Mongal F1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Culture</label>
                  <select
                    value={form.cultureId}
                    onChange={(e) => setForm({ ...form, cultureId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">Autre / Mixte</option>
                    {cultures.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Commune / Zone *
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
                    Quantité *
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    required
                    value={form.quantiteDisponible}
                    onChange={(e) => setForm({ ...form, quantiteDisponible: e.target.value })}
                    placeholder="100"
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Statut</label>
                  <select
                    value={form.statut}
                    onChange={(e) =>
                      setForm({ ...form, statut: e.target.value as StatutProduitMarche })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="DISPONIBLE">Disponible maintenant</option>
                    <option value="PRECOMMANDE">Pré-récolte / Précommande</option>
                    <option value="EPUISE">Épuisé</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description courte
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Qualité, mode de culture, livraison possible..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Photo (optionnel — sinon image de la culture)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://... ou téléverser"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? '...' : 'Image'}</span>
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
                  className="px-5 py-2.5 rounded-xl bg-[#0b3d2e] hover:bg-emerald-800 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Publication...' : editingId ? 'Enregistrer' : 'Publier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
