# Design — Chantier 2 (Vague 2A) : Refonte UI/UX Interactive & Volet Commercial « Marché Local »

Date : 2026-12-29
Projet : Casa AgriSchool (`RiaTech221/casa-agrischool`)
Approche retenue : Approche 1 — Full-Stack Légère, PWA-First & Zéro Dépendance Lourde

---

## 1. Intention et « Pourquoi »

Casa AgriSchool dispose désormais d'un socle technique déployé en production (**Vercel** + **Render** + **TiDB Cloud** + **Flyway** + **PWA**). Toutefois, l'interface actuelle reste trop dense en texte, peu interactive et monolithique (`HomePage.tsx` 930 lignes, `Navbar.tsx` 680 lignes, `FormationDetailPage.tsx` 790 lignes). De plus, la plateforme doit maintenant intégrer son **5ᵉ pilier : le Volet Commercial (« Marché Local »)** afin de relier directement les producteurs (formés sur la plateforme ou producteurs locaux) aux consommateurs locaux de Casamance et concrétiser la mission : *« Former • Anticiper • Accompagner • Réduire les risques de mévente »*.

La **Vague 2A** refond l'identité visuelle, la navigation mobile PWA et toute l'expérience **Publique + Maraîcher**, tout en ajoutant le **Marché Local** bout-en-bout (Backend Flyway `V3` + Frontend). Les back-offices Expert et Admin seront harmonisés dans la **Vague 2B**.

---

## 2. Objectifs, Non-objectifs et Anti-objectifs

### Objectifs (In-scope — Vague 2A)
1. **Volet Commercial « Marché Local » (Backend + Frontend)** :
   - **Backend** :
     - Migration Flyway `V3__create_produits_marche.sql` (table `produits_marche` compatible MySQL 8, TiDB Cloud et H2).
     - Entité `ProduitMarche` (`id`, `titre`, `description`, `prixUnitaire` en FCFA, `unite` ex. `kg`/`sac`/`caisse`/`panier`, `quantiteDisponible`, `localisation` ex. `Ziguinchor`, `Nyassia`, `Bignona`, `Oussouye`, `Sédhiou`, `telephoneContact`, `whatsappContact`, `imageUrl`, `statut` : `DISPONIBLE` | `PRECOMMANDE` | `EPUISE`, `dateDisponibilite`, `nbContacts`, `culture`, `producteur`, `createdAt`, `updatedAt`).
     - DTO de réponse `ProduitMarcheDto` exposant `producteurForme` (`boolean` : vrai si le producteur a au moins une formation terminée ou un badge expert vérifié), nom/prénom du producteur et informations de contact direct.
     - `MarcheController` (`/api/marche`) :
       - `GET /api/marche` (public, filtres optionnels `?cultureId=`, `?localisation=`, `?statut=`, `?q=`).
       - `GET /api/marche/{id}` (public).
       - `POST /api/marche/{id}/contact` (public, incrémente `nbContacts` pour mesurer la mise en relation).
       - `GET /api/marche/mes-produits` (authentifié).
       - `POST /api/marche` (authentifié — publie une offre ; hérite automatiquement du téléphone du producteur si omis).
       - `PUT /api/marche/{id}` & `DELETE /api/marche/{id}` (propriétaire ou `ROLE_ADMIN`).
     - Autorisation publique des `GET /api/marche/**` et `POST /api/marche/*/contact` dans `WebSecurityConfig`.
     - Mise en cache Workbox `NetworkFirst` sur `/api/marche` (GET catalogue public) dans `vite.config.ts`.
     - 5 produits maraîchers de démonstration Casamance dans `DataInitializer` (Tomate fraîche de Nyassia, Piment de Casamance bio de Bignona, Oignon Violet de Galmi, Gombo frais d'Oussouye, Lot mixte maraîcher).
   - **Frontend (`MarchePage.tsx`, route `/marche`)** :
     - Vitrine épurée en grille responsive avec recherche instantanée, filtres pilules (Culture, Commune de Casamance, Disponibilité).
     - Cartes visuelles mettant en avant : photo, prix FCFA / unité, quantité, commune, badge **« Producteur formé Casa AgriSchool »**, et **contact direct en 1 clic** (**Appeler** `tel:` + **WhatsApp** `https://wa.me/...` pré-rempli avec le nom du produit + appel non-bloquant `POST /api/marche/{id}/contact`).
     - Tiroir/modale de publication rapide pour tout producteur connecté (et gestion de ses propres annonces : marquer `DISPONIBLE` / `PRECOMMANDE` / `EPUISE`, modifier, supprimer).
2. **Design System Épuré & Mobile-First (WCAG AA)** :
   - Inspiré de **FabLab UniPod UASZ** (vert forêt/émeraude `#0b3d2e` → `#15803d`, blanc pur, bandes menthe très pâle `#f0fdf4`, badges pilules, beaucoup d'air) et d'**atingi** (contraste élevé WCAG AA lisible en extérieur sur smartphone).
   - Tokens CSS propres dans `frontend/src/index.css` + petits composants UI réutilisables (`frontend/src/components/ui/` : `PageHeader`, `Badge`, `EmptyState`, `SkeletonCard`, `StatCard`).
3. **Navigation Allégée & PWA Mobile** :
   - Nouvelle `Navbar.tsx` épurée (logo, 5 liens clairs : `Accueil`, `Formations`, `Marché`, `Alertes`, `Forum`, + bouton compte/connexion propre, ~150-200 lignes au lieu de 680).
   - Nouveau composant `MobileBottomNav.tsx` fixe en bas sur mobile (`md:hidden`) : `Accueil`, `Formations`, `Marché`, `Alertes`, `Forum` avec état actif clair et `safe-area-inset-bottom`.
4. **Refonte Interactive de `HomePage.tsx`** (divisée en composants focalisés, fin du pavé de 930 lignes) :
   - **Hero aéré** (style FabLab UniPod UASZ) + **barre de recherche globale immédiate** (style Warwi, redirigeant vers `/formations?q=` ou `/marche?q=`) + grille 2×2 visuelle en verre dépoli.
   - **Bandeau KPI flottant** chevauchant le hero (données temps réel API : Cultures, Formations, Produits au Marché, Questions & Experts).
   - **Assistant Express Maraîcher** (widget interactif inspiré du générateur FabLab) : l'utilisateur choisit une culture + superficie → obtient immédiatement le cycle cultural indicatif, le rendement estimé, la formation recommandée et les alertes actives liées.
   - **Carte Interactive de Casamance (SVG natif hors-ligne)** (inspirée de Warwi) : 5 bassins cliquables (**Ziguinchor**, **Bignona**, **Oussouye**, **Nyassia**, **Sédhiou**) affichant le nombre de produits au marché et redirigeant en 1 clic vers `/marche?localisation=...`.
   - **Aperçus visuels courts** : 3 formations phares, 4 produits frais du Marché Local, et 3 dernières questions du Forum.
5. **Parcours Apprendre & Attestation PDF (`FormationsPage`, `FormationDetailPage`, `QuizPage`)** :
   - Catalogue visuel épuré avec filtres pilules (Culture, Niveau) et badge « Consultable hors-ligne ».
   - Lecteur de formation étape par étape (barre de progression visuelle, navigation leçon précédente/suivante fluide, aperçu/téléchargement PDF clair).
   - Quiz gamifié avec barre de progression, chrono clair, feedback immédiat et **Attestation de Réussite PDF / Imprimable** (`CertificateModal.tsx`, inspirée d'atingi) générée côté client dès que le score ≥ 70 % (nom de l'apprenant, titre de la formation, score, date, sceau Casa AgriSchool).
6. **Refonte Épurée des Pages Maraîcher & Auth** :
   - `AlertesPage.tsx` (filtres par gravité/culture, cartes compactes et lisibles, marquage lu en 1 tap).
   - `ForumPage.tsx` & `QuestionDetailPage.tsx` (filtres catégories/tri, badges Expert ISRA/DRDR mis en valeur, pose de question rapide).
   - `DashboardPage.tsx` & `ExploitationsPage.tsx` (KPI clairs, accès rapide Mes Formations / Mes Produits au Marché / Mes Parcelles).
   - `LoginPage.tsx` & `RegisterPage.tsx` (design split-screen épuré, message doux en cas de réveil du serveur Render).

### Non-objectifs (Out-of-scope pour la Vague 2A)
- Refonte des back-offices `ExpertDashboardPage.tsx`, `ExpertQuizPage.tsx`, `AdminPage.tsx`, `ExpertLayout.tsx`, `AdminLayout.tsx` (réservé à la **Vague 2B**).
- Paiement en ligne (Wave / Orange Money) ou panier e-commerce multi-vendeurs (hors périmètre V1 : on privilégie la mise en relation directe sans friction).
- Cartographie Leaflet/Mapbox avec tuiles externes payantes ou dépendantes du réseau.

### Anti-objectifs
- Casser les routes ou contrats d'API existants utilisés par les espaces Expert/Admin.
- Introduire des fichiers `application.yml`/`application.yaml` côté backend.
- Surcharger à nouveau l'interface de longs paragraphes descriptifs : chaque écran doit privilégier la scannabilité, les icônes, les filtres et l'action directe.

---

## 3. Contraintes

- **Compatibilité TiDB Cloud & Flyway** : toute nouvelle migration SQL (`V3__create_produits_marche.sql`) doit être 100 % compatible MySQL 8, TiDB Cloud et H2 (`MODE=MySQL`), et passer `.\mvnw.cmd test` avec `ddl-auto=validate` sous profil `test`.
- **PWA & Réseau 3G** : zéro dépendance lourde ajoutée (pas de Leaflet ni Framer Motion), bundle léger, `npm run lint` (0 erreur) et `npm run build` verts avec `dist/sw.js` et `dist/manifest.webmanifest`.
- **Développement sur `develop`** : tous les commits sont validés sur `develop` avant promotion vers `release`, `deploy` et `main`.

---

## 4. Approches considérées et choix retenu

- **Approche 1 — Full-Stack Légère, PWA-First & Zéro Dépendance Lourde *(Retenue)*** : backend Flyway `V3` + `/api/marche`, Design System Tailwind v4, carte Casamance SVG native hors-ligne, Assistant Express Maraîcher, certificat imprimable/PDF natif.
- **Approche 2 — Leaflet + Framer Motion *(Écartée)*** : plus lourde sur mobile 3G et tuiles cartographiques inutilisables hors-ligne sur le terrain.

---

## 5. Arbitrages techniques (suite à la revue)

- **Navigation unifiée** : `MaraicherLayout` + `MaraicherSidebar` sont conservés et modernisés sur desktop (avec ajout de **Marché Local** `/marche`), tandis que `MobileBottomNav` (`md:hidden`) assure la navigation PWA mobile autant pour les visiteurs que pour les maraîchers connectés.
- **Alertes actives accessibles sans connexion** : ajout de `GET /api/alertes/public` (filtrable par `?cultureId=`) et accès public à `/alertes` en lecture ; le suivi « Lu » et le filtrage personnalisé par exploitations déclarées s'activent automatiquement une fois connecté.
- **Photos produits du Marché Local** : par défaut pré-remplies avec l'image de la culture sélectionnée, avec possibilité de saisir une URL ou téléverser une image via `/api/files/upload` (sans dépendance cloud payante en V1).
- **Attestation de réussite PDF (`CertificateModal.tsx`)** : accessible immédiatement sur `QuizPage` après réussite d'un quiz (`reussi === true`) **et** ré-ouvrable à tout moment depuis `FormationDetailPage` dès que la formation est `TERMINEE` (100 %).
- **KPI publics optimisés 3G** : ajout d'un endpoint public léger `GET /api/public/stats` retournant en une seule requête les compteurs réels (`cultures`, `formations`, `produitsMarche`, `questionsForum`, `expertsVerifies`).

## 6. Ce qui reste à la discrétion de l'implémentation

- Le tracé SVG stylisé exact de la carte de Casamance (position relative des 5 zones Ziguinchor, Bignona, Oussouye, Nyassia, Sédhiou).
- Les données agronomiques indicatives de l'Assistant Express Maraîcher (durée de cycle en jours, rendement moyen/ha pour Tomate, Piment, Oignon, Gombo).
- Le découpage précis des sous-composants dans `frontend/src/components/home/`, `frontend/src/components/marche/` et `frontend/src/components/ui/`.
