# Guide Complet — Casa AgriSchool

> **Plateforme agricole digitale de Casamance (Sénégal)** : formations maraîchères vidéo & PDF, alertes saisonnières, forum d'entraide, marché local en circuit court et **Mode Terrain · Voix & Photo** (Wolof, Français, Diola).
>
> **Slogan officiel** : *« Cultiver votre savoir et récolter votre réussite. »*

---

## Liens de production & Dépôt

| Service | Rôle | URL | Branche Git |
| :--- | :--- | :--- | :--- |
| **Vercel** | Frontend React + Vite + PWA | https://casa-agrischool.vercel.app | `main` |
| **Render** | Backend API Java 21 / Spring Boot (Docker) | https://casa-agrischool.onrender.com | `deploy` |
| **TiDB Cloud** | Base de données MySQL Serverless (TLS) | Cluster `casa-agrischool-db` | — |
| **GitHub** | Code source & pipelines CI/CD | https://github.com/RiaTech221/casa-agrischool | `main`, `develop`, `release`, `deploy` |
| **Google AI Studio** | Cerveau IA multimodal (`gemini-flash-lite-latest`) + TTS | https://aistudio.google.com/api-keys | Variable `GEMINI_API_KEY` |
| **Hugging Face** | Relais vocal Wolof (`facebook/mms-tts-wol`) | https://huggingface.co/settings/tokens | Variable `HF_API_TOKEN` |

---

## Partie 1 — Guide Utilisateur (Prise en main rapide)

### 1.1 Accès public (sans créer de compte)
Tout visiteur peut explorer immédiatement la vitrine sur https://casa-agrischool.vercel.app :
- **Accueil** : présentation de Casa AgriSchool (*Qui sommes-nous ?*, *C'est pour qui ?*, 4 valeurs, repères terrain *20 000+ unités agricoles* & *Ferme de Niaouiss*), aperçu du **Marché Local**, **Carte interactive de Casamance**, **Formations** et **Simulateur de récolte** (100 % calculé depuis la base de données).
- **Formations** : catalogue illustré avec filtres par culture, **1er tutoriel vidéo gratuit** lisible sans connexion, plan d'essai **7 jours gratuits**, fiches PDF et attestations.
- **Marché Local** : parcours par rayon (Légumes frais, Piments & Épices, Fruits & Vergers, Semences & Plants, Compost & Intrants, Matériel agricole), recherche, filtre commune et tri par prix.
  - **Déblocage de contact à 500 FCFA (logique invité sans inscription préalable)** : un acheteur non connecté clique sur **« Débloquer · 500 F »**, renseigne simplement son **Prénom**, **Nom** et **Numéro Wave / Orange Money** et valide. Son compte acheteur est **créé automatiquement**, il est connecté dans la foulée et les boutons **WhatsApp** & **Appeler** du vendeur restent débloqués **à vie**.
- **Alertes Agricoles** : conseils saisonniers et alertes phytosanitaires (le détail se déplie au survol).
- **Forum d'Entraide** : consultation libre et possibilité de **poser une question sans se connecter**, avec bouton **Écouter** (`1× / 0.8×`) sur chaque question et chaque réponse.

### 1.2 Mode Terrain · Voix & Photo (Accessibilité « Zéro lecture »)
Accessible partout via le bouton flottant vert forêt **« Waxal / Parler »** en bas à droite :
1. **Choisir la langue** : **WO** (Wolof), **FR** (Français) ou **DY** (Diola).
2. **Sélectionner visuellement une culture** (Tomate, Piment, Oignon, Gombo) grâce aux photos en haut du panneau.
3. **Parler ou photographier une feuille** :
   - Appuyer sur le **micro** pour enregistrer un message vocal (réécoutable dans la conversation comme une note vocale WhatsApp).
   - Appuyer sur **l'appareil photo** pour joindre une photo de feuille ou de ravageur (compressée automatiquement pour les réseaux faibles).
4. **Écouter la réponse vocale** : lecture audio automatique avec vitesse **1× (normale)** ou **0.8× (lente)**.
5. **Boucle de compréhension (3 boutons visuels)** :
   - **Réécouter / Écouter** : relance la lecture audio.
   - **Plus simple** : reformule le conseil en 2 phrases très courtes et concrètes.
   - **Agronome** : transmet directement le cas vers le Forum pour validation par un agronome certifié (mis en avant automatiquement en cas de doute ou de question sur un pesticide/dosage chimique).

### 1.3 Les 3 Espaces Connectés
Tous les espaces partagent une interface unifiée (sidebar vert forêt `#08341d` avec logo officiel et lien **Retour à la vitrine**, menu profil en haut à droite avec **Mon profil** et **Déconnexion**).

| Rôle | Route principale | Fonctionnalités clés |
| :--- | :--- | :--- |
| **Maraîcher / Apprenant** | `/dashboard` | Vue d'ensemble (diagramme circulaire interactif des parcours + jauge demi-cercle d'occupation des parcelles), gestion visuelle **Mes Parcelles** (cartes photos cultures + jauge %), suivi des **Formations** (quiz 90 % pour débloquer le chapitre suivant, Pass Accès Libre Wave/OM, attestation PDF), publication d'annonces & suivi des **Contacts débloqués** au Marché Local. |
| **Formateur / Expert** | `/expert` | Tableau de bord graphique, CRUD complet des **Formations**, **Modules** et **Leçons** (éditeur synchronisé avec la vitrine, cartes chapitres vidéo YouTube extensibles sur place sans modale), gestion des **Quiz (seuil 90 %)**, suivi des apprenants, publication d'**Alertes** et réponses certifiées sur le **Forum**. |
| **Administrateur** | `/admin` | Vue d'ensemble KPI & graphiques, gestion des utilisateurs et rôles, validation des formations, modération du forum, alertes globales et supervision des exploitations. |

---

## Partie 2 — Architecture Technique & Stack

```
[ Navigateur / Mobile PWA (Vercel - branche main) ]
     React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · vite-plugin-pwa
                          │
                          ▼ HTTPS REST / JWT (24h)
[ API Backend (Render Docker - branche deploy) ]
     Java 21 · Spring Boot 3.3.5 · Spring Security · Flyway (V1 → V6)
        ├──► [ TiDB Cloud Serverless (MySQL 8 TLS) ]   (Données & Flyway)
        ├──► [ Google AI Studio API ]                  (Gemini Flash Lite + TTS)
        ├──► [ Hugging Face Inference Router ]         (Meta MMS-TTS Wolof)
        ├──► [ Relais Neural MP3 illimité ]            (Secours vocal 0 FCFA)
        └──► [ PaiementService (Wave / Orange Money) ] (Sandbox → Live)
```

### Choix d'architecture clés
1. **Configuration 100 % `.properties`** : aucun fichier `.yml` ou `.yaml` dans le backend (`application.properties`, `application-dev.properties`, `application-prod.properties`, `application-test.properties`).
2. **Migrations de schéma versionnées (Flyway)** dans `backend/src/main/resources/db/migration/` :
   - `V1` à `V5` : schéma initial, rôles, formations, quiz, marché local, codes publics non devinables (`/formations/cas-...`).
   - `V6__marche_categories_and_contact_unlocks.sql` : colonnes agronomiques des cultures (`cycle_jours`, `rendement_ha_kg`, `periode_ideale`), catégories du marché (`CategorieMarche`) et table `deblocages_contacts_marche` (déblocage à vie à 500 FCFA).
3. **Sécurité & Confidentialité** :
   - Authentification JWT stateless (expiration 24 h), BCrypt, protection brute-force (`LoginAttemptService`), headers de sécurité HTTP.
   - Masquage côté serveur des numéros des commerçants (`+221 77 *** ** **`, `whatsappContact: null`) tant que le contact n'est pas débloqué par l'acheteur.
   - URLs de formations opaques (`codePublic` de type `cas-d86139e193e0`) empêchant l'énumération `/formations/1`, `/formations/2`.
4. **Chaîne Vocale 3 Niveaux (Anti-silence & 0 FCFA)** dans `AssistantVocalService.java` :
   - **Cerveau** : `gemini-flash-lite-latest` (avec secours `gemini-flash-latest`), reçoit l'audio brut + photo compressée + contexte live de la BDD + garde-fou phytosanitaire.
   - **Voix** :
     1. `gemini-2.5-flash-preview-tts` (WAV 24 kHz) avec cooldown automatique de 15 min sur HTTP `429`.
     2. `facebook/mms-tts-wol` (Hugging Face, si `HF_API_TOKEN` présent et langue = Wolof).
     3. Relais vocal neuronal MP3 gratuit et illimité (~25 Ko, < 300 ms).
   - **Pipeline 2 étapes non-bloquant** : la réponse IA s'affiche immédiatement, puis l'audio est chargé et joué automatiquement en arrière-plan.

---

## Partie 3 — Guide Développeur (Installation, Env & Déploiement)

### 3.1 Prérequis locaux
- **Java JDK 21** *(obligatoire — ne pas utiliser JDK 25/27 qui casse Lombok)*
- **Node.js 20+** et `npm`
- **MySQL 8** local (ou Docker Desktop avec `docker-compose.yml`)
- **Git**

### 3.2 Variables d'environnement

#### Backend (`backend/.env` en local — ignoré par Git ; ou **Render → Environment** en prod)
> `application.properties` charge automatiquement `backend/.env` en local via `spring.config.import=optional:file:.env[.properties],optional:file:backend/.env[.properties]`.

| Variable | Obligatoire | Exemple / Défaut | Description |
| :--- | :---: | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Oui (prod) | `dev` (local) / `prod` (Render) | Profil Spring actif |
| `PORT` | Non | `8080` | Port HTTP (fourni automatiquement par Render) |
| `DB_URL` | Oui (prod) | `jdbc:mysql://localhost:3306/casa_agrischool?...` | URL JDBC MySQL local ou TiDB Cloud (`sslMode=VERIFY_IDENTITY`) |
| `DB_USERNAME` | Oui | `root` ou utilisateur TiDB | Identifiant base de données |
| `DB_PASSWORD` | Oui | *(secret)* | Mot de passe base de données |
| `DB_DDL_AUTO` | Non | `validate` (dev) / `none` (prod) | Stratégie Hibernate DDL |
| `JWT_SECRET` | Oui | *(Base64 ≥ 256 bits)* | Clé de signature JWT (`openssl rand -base64 64`) |
| `JWT_EXPIRATION_MS` | Non | `86400000` (24 h) | Durée de validité des tokens JWT |
| `CORS_ALLOWED_ORIGINS` | Oui (prod) | `https://casa-agrischool.vercel.app` | Origines frontend autorisées (séparées par virgule) |
| `GEMINI_API_KEY` | Recommandé | *(clé Google AI Studio)* | Active l'agent IA multimodal (voix + photo + wolof) |
| `GEMINI_MODEL` | Non | `gemini-flash-lite-latest` | Modèle multimodal principal |
| `GEMINI_TTS_MODEL` | Non | `gemini-2.5-flash-preview-tts` | Modèle TTS prioritaire |
| `HF_API_TOKEN` | Recommandé | *(token Hugging Face Inference)* | Active le relais vocal Wolof `facebook/mms-tts-wol` |
| `PAYMENT_MODE` | Non | `sandbox` (`live` en prod marchande) | Mode paiement Wave & Orange Money |
| `CONTACT_UNLOCK_PRICE_FCFA` | Non | `500` | Prix de déblocage d'un contact vendeur |
| `WAVE_API_KEY` / `OM_API_KEY` | En mode `live` | *(clés marchandes)* | Clés API directes Wave Sénégal & Orange Money |

#### Frontend (`Vercel → Settings → Environment Variables`)
| Variable | Valeur en production | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://casa-agrischool.onrender.com/api` | URL de base de l'API backend (en local, le proxy Vite utilise `/api` → `localhost:8080`) |

### 3.3 Lancer le projet en local (Windows PowerShell)

**1. Démarrer le backend (port 8080) :**
```powershell
$env:JAVA_HOME="C:\Users\RiaTech221\.jdks\openjdk-21.0.2"
Set-Location backend
.\mvnw.cmd spring-boot:run
```

**2. Démarrer le frontend (port 5173) :**
```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

### 3.4 Vérifications & Tests avant déploiement
```powershell
# Tests unitaires & intégration backend (20 tests sur H2 + Flyway V1→V6)
$env:JAVA_HOME="C:\Users\RiaTech221\.jdks\openjdk-21.0.2"
Set-Location backend
.\mvnw.cmd test

# Build production TypeScript + Vite + PWA
Set-Location ..\frontend
npm.cmd run build
```

### 3.5 Workflow Git (4 branches) & Déploiement automatique
Toutes les évolutions se font sur `develop`, puis sont propagées en fast-forward :
```powershell
git checkout develop
git push origin develop

git checkout release; git merge --ff-only develop; git push origin release
git checkout deploy;  git merge --ff-only develop; git push origin deploy   # -> Déploie Render (Backend)
git checkout main;    git merge --ff-only develop; git push origin main     # -> Déploie Vercel (Frontend)
git checkout develop
```

### 3.6 Dépannage rapide
- **Erreur Lombok à la compilation Maven** : vérifier que `$env:JAVA_HOME` pointe bien vers **JDK 21** (et non JDK 25/27).
- **Ancienne interface affichée sur Vercel après un push** : le Service Worker PWA met en cache le bundle ; faire **`Ctrl + Shift + R`** (rechargement forcé).
- **Render met ~30 s à répondre au 1er appel** : normal sur le plan gratuit Render (mise en veille après 15 min d'inactivité). Vérifier `https://casa-agrischool.onrender.com/actuator/health`.
- **Migrations Flyway sur H2 (tests)** : ne jamais mettre plusieurs `ADD COLUMN` séparés par des virgules dans une même instruction `ALTER TABLE` (utiliser un `ALTER TABLE` par colonne).
- **Quota Vercel gratuit** : privilégier les commits groupés sur `develop` puis un seul merge sur `main` pour économiser les déploiements journaliers.
