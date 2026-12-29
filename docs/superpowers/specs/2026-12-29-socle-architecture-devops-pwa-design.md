# Design — Chantier 1 : Socle Architecture, DevOps, Cloud & PWA (Casa AgriSchool)

Date : 2026-12-29
Projet : Casa AgriSchool (`RiaTech221/casa-agrischool`)
Statut : Brouillon soumis à validation

---

## 1. Intention et « Pourquoi »

Casa AgriSchool dispose déjà d'un MVP fonctionnel (Java 21 / Spring Boot 3.3.5 + React 19 / Vite 8 / Tailwind CSS v4) couvrant les 4 piliers métiers (Apprendre, Planifier, Demander, Suivre) pour les maraîchers de Casamance / Ziguinchor.

L'objectif de ce **Chantier 1** est de professionnaliser toute l'infrastructure, le dépôt Git, la conteneurisation, les migrations de base de données, les pipelines CI/CD et le socle **PWA mobile-first** avant d'entamer la refonte visuelle et interactive (Chantier 2). Un socle propre, reproductible et automatisé garantit que chaque évolution du Chantier 2 pourra être testée, validée et déployée en continu sur **Vercel** (Frontend), **Render** (Backend) et **TiDB Cloud MySQL** (Base de données).

---

## 2. Objectifs, Non-objectifs et Anti-objectifs

### Objectifs (In-scope)
1. **Assainissement du dépôt** : suppression des fichiers résiduels (`backend/TestJDBC.*`, `EN TOUCHANT MARAICHER C'est formati.txt`, dossiers d'uploads non trackés), `.gitignore` racine complet, réorganisation claire de la documentation (`README.md`, `.env.example` frontend et backend).
2. **Stratégie Git & Branches propres** : exactement 4 branches actives synchronisées en local et sur GitHub :
   - `develop` : intégration continue, tests et développement actif.
   - `release` : stabilisation pré-production et versioning.
   - `deploy` : branche cible de déploiement automatique (Render / Vercel).
   - `main` : production stable.
   - Suppression des anciennes branches distantes obsolètes (`Version1`, `Djiouwairiatou`, `V1sécurisé`) après récupération des correctifs utiles du commit `caceac5` (notamment sécurité / upload).
3. **Configuration strictement `application.properties`** : aucun fichier `application.yml` / `application.yaml` sur aucune branche. Profils dédiés :
   - `application.properties` (base commune sûre par défaut : lit `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, Flyway, Actuator, OpenAPI — afin qu'un service Render déjà existant sans `SPRING_PROFILES_ACTIVE=prod` continue de fonctionner sans coupure).
   - `application-dev.properties` (MySQL local / Docker, `ddl-auto=validate`, `app.seed.demo-data=true`, logs SQL utiles).
   - `application-prod.properties` (TiDB Cloud MySQL avec TLS/SSL obligatoire, `ddl-auto=${DB_DDL_AUTO:none}` par sécurité pour une base TiDB existante, `app.seed.demo-data=${APP_SEED_DEMO_DATA:false}`, Swagger désactivable par env).
   - `application-test.properties` (H2 en mode MySQL, `ddl-auto=validate`, Flyway activé pour valider en CI la stricte conformité schéma ↔ entités JPA).
4. **Migrations SQL versionnées avec Flyway & Initialisation des données** :
   - Ajout de `flyway-core` et `flyway-mysql` dans `backend/pom.xml`.
   - `V1__init_schema.sql` aligné avec les 20 entités JPA existantes, compatible MySQL 8, TiDB Cloud et H2 (mode MySQL).
   - `V2__seed_roles.sql` qui insère les 3 rôles de base (`ROLE_MARAICHER`, `ROLE_EXPERT`, `ROLE_ADMIN`) de manière idempotente (`INSERT IGNORE`).
   - `spring.flyway.baseline-on-migrate=true` pour ne pas casser une base TiDB Cloud déjà peuplée.
   - `DataInitializer` conditionné par `@ConditionalOnProperty(name = "app.seed.demo-data", havingValue = "true", matchIfMissing = false)` : actif en `dev`, désactivé par défaut en `prod` pour ne pas exposer de comptes de démo (`passer123`) en production.
5. **Observabilité, Sécurité & Récupération de `caceac5`** :
   - Ajout de `spring-boot-starter-actuator`, exposition de `/actuator/health` (public dans `WebSecurityConfig` pour Render et Docker `HEALTHCHECK`).
   - Récupération des correctifs backend de `caceac5` (`FileUploadController` validation MIME/extension/path-traversal + en-tête CSP dans `WebSecurityConfig` compatible Swagger UI). Les bannières frontend de `LoginPage.tsx`/`RegisterPage.tsx` ne sont pas reprises ici (elles seront traitées proprement dans le Chantier 2).
6. **Dockerisation complète & GHCR** :
   - `backend/Dockerfile` multi-stage optimisé (cache Maven, JRE `eclipse-temurin:21-jre-jammy` avec CA système pour TiDB Cloud TLS, utilisateur non-root, `HEALTHCHECK`, support `PORT` Render).
   - `frontend/Dockerfile` multi-stage (build Vite + Nginx avec config SPA + cache PWA/assets).
   - `docker-compose.yml` complet à la racine : `mysqldb` (MySQL 8), `backend`, `frontend`, et `phpmyadmin` sous profil optionnel `--profile tools`.
   - Publication automatique d'images Docker versionnées sur **GitHub Container Registry (GHCR)** (`ghcr.io/riatech221/casa-agrischool-backend` et `ghcr.io/riatech221/casa-agrischool-frontend`).
7. **Déploiement Cloud (Vercel + Render + TiDB Cloud)** :
   - `render.yaml` (Blueprint Render en `runtime: docker` pointant sur `backend/Dockerfile` et la branche `deploy`, afin de fonctionner même sur un dépôt privé sans token GHCR) avec healthcheck `/actuator/health`, `SPRING_PROFILES_ACTIVE=prod` et la liste complète des variables TiDB Cloud / JWT / CORS.
   - `frontend/vercel.json` enrichi : rewrite SPA + headers de sécurité + cache optimal pour les assets et le service worker PWA (`sw.js`, `manifest.webmanifest` sans cache agressif).
8. **Pipelines CI/CD GitHub Actions** :
   - `.github/workflows/ci.yml` : déclenché sur PR et push vers `develop`, `release`, `deploy`, `main` → build + tests Maven (profil `test` avec Flyway + `ddl-auto=validate`), typecheck + lint + build Vite, vérification de build Docker.
   - `.github/workflows/cd-ghcr.yml` : déclenché sur push vers `deploy`, `release`, `main` (et tags `v*`) → build & push des images Docker vers GHCR avec tags sémantiques/branche ; déclenchement optionnel du webhook `RENDER_DEPLOY_HOOK_URL` **uniquement sur la branche `deploy`** (pour éviter qu'un push sur `release` n'écrase la prod).
9. **Socle Frontend PWA (Mobile-First)** :
   - Installation et configuration de `vite-plugin-pwa` (Workbox, stratégie `autoUpdate`).
   - Métadonnées françaises dans `frontend/index.html` (`lang="fr"`, titre *Casa AgriSchool*, `theme-color`, `apple-mobile-web-app-capable`).
   - Manifest PWA complet + icônes générées (`192x192`, `512x512`, `maskable`, `apple-touch-icon`).
   - Mise en cache des assets statiques et stratégie `NetworkFirst` sur les endpoints de lecture publics (`/api/cultures`, `/api/formations`, `/api/forum/categories`) pour un usage résilient sur le terrain.
   - Composant léger de bannière/invite d'installation PWA + indicateur hors-ligne prêt pour le Chantier 2.

### Non-objectifs (Out-of-scope pour le Chantier 1)
- Refonte visuelle, refonte des pages React ou simplification de `HomePage.tsx` (réservé au **Chantier 2**).
- Refonte fonctionnelle des rôles/entités métier (nouveaux parcours UX, nouveaux écrans).
- Configuration manuelle des secrets dans les tableaux de bord externes (TiDB Cloud, Render, Vercel) : nous fournissons les fichiers de config, la documentation exacte des variables et les templates, sans jamais stocker de secrets en dur dans Git.

### Anti-objectifs (Ce qui ferait échouer ce chantier)
- Présence d'un fichier `.yaml`/`.yml` pour la configuration Spring Boot (seul `application.properties` est autorisé ; `render.yaml`, `docker-compose.yml` et GitHub Actions `.yml` restent bien sûr en YAML car imposés par leurs outils).
- Casser la base TiDB Cloud existante ou empêcher le démarrage local sur MySQL 8 / H2.
- Commiter des secrets (`JWT_SECRET`, mots de passe TiDB Cloud, tokens).
- Laisser le frontend ou le backend dans un état qui ne compile plus ou échoue aux tests.

---

## 3. Contraintes

- **Stack imposée** : React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (PWA) ; Java 21 + Spring Boot 3.3.5 + Maven ; MySQL 8 / TiDB Cloud MySQL.
- **Hébergement imposé** : Vercel (Frontend), Render (Backend), TiDB Cloud (Base de données MySQL avec TLS obligatoire).
- **Branches Git imposées** : `main`, `develop`, `deploy`, `release` — toutes alignées avec `application.properties`.
- **Environnement de développement** : Windows PowerShell (compatibilité `mvnw.cmd` et `mvnw` pour Linux/CI/Docker).

---

## 4. Approches considérées et choix retenu

### Approche A — Socle Production-Ready Équilibré
- Repo propre, 4 branches Git, profils `application.properties` + Actuator, Docker multi-stage + `docker-compose.yml`, `render.yaml` + `vercel.json`, GitHub Actions CI/CD, PWA via `vite-plugin-pwa`.
- Conserve `hibernate.ddl-auto=update` sans migrations SQL ni registry d'images.
- *Compromis* : plus léger à court terme, mais moins sûr pour les évolutions de schéma en production sur TiDB Cloud et sans artefact Docker versionné.

### Approche B — Socle Entreprise Strict *(Retenue par l'utilisateur)*
- Tout ce que propose l'Approche A, **plus** :
  - **Flyway** (`V1__init_schema.sql`, `baseline-on-migrate=true`, `ddl-auto=validate` en prod) pour garantir l'intégrité et la traçabilité du schéma sur TiDB Cloud.
  - **GHCR (GitHub Container Registry)** alimenté automatiquement par GitHub Actions pour versionner et tracer chaque image déployée.
- *Compromis* : demande de créer une nouvelle migration SQL (`V2__...sql`) lors des futures modifications d'entités, ce qui est un avantage net en fiabilité et en discipline d'ingénierie.

---

## 5. Décisions techniques clés

| Domaine | Décision | Justification |
|---|---|---|
| **Config Spring** | `application.properties` + `application-{dev,prod,test}.properties` | Exigence stricte : pas de `application.yaml`. Profil `prod` active TLS TiDB Cloud (`sslMode=VERIFY_IDENTITY`). |
| **Migrations DB** | Flyway (`flyway-core` + `flyway-mysql`) | Versionnage sûr des tables MySQL/TiDB. `baseline-on-migrate=true` protège une base déjà existante. |
| **Healthcheck** | Spring Boot Actuator (`/actuator/health`) | Standard Render & Docker `HEALTHCHECK`, autorisé sans JWT dans `WebSecurityConfig`. |
| **CORS & Sécurité** | `CORS_ALLOWED_ORIGINS` par env + CSP/headers conservés + récupération propre de `caceac5` | Compatible Vercel preview/prod + sécurisé. |
| **Docker** | Multi-stage backend (`eclipse-temurin:21-jre-jammy`, non-root) + frontend (`nginx:alpine`) | Images légères, certifs CA inclus pour TiDB Cloud TLS, prêtes pour Render et GHCR. |
| **CI/CD** | GitHub Actions (`ci.yml` + `cd-ghcr.yml`) | Build/test Maven + Vite + Docker sur chaque PR/push ; publication GHCR sur `deploy`/`release`/`main`. |
| **PWA** | `vite-plugin-pwa` (`registerType: 'autoUpdate'`) | Standard Vite, génération automatique du Service Worker Workbox et du manifest. |
| **Branches Git** | `main`, `develop`, `release`, `deploy` synchronisées ; suppression de `Version1`, `Djiouwairiatou`, `V1sécurisé` | Workflow clair et dépôt épuré. |

---

## 6. Ce qui reste à la discrétion de l'implémentation

- Le choix exact des noms de jobs/étapes dans `.github/workflows/ci.yml` et `cd-ghcr.yml` et le caching Maven/npm.
- La génération des icônes PNG PWA (`192x192`, `512x512`, `maskable`) à partir de l'identité visuelle verte/agricole Casa AgriSchool.
- L'écriture des tests de fumée backend (`contextLoads` + test `/actuator/health` sous profil `test` avec H2/Flyway) pour que la CI valide réellement le démarrage Spring Boot + Flyway.
- Les détails exacts de la configuration Nginx (`frontend/nginx.conf`) pour la compression gzip et le cache des assets hashés.
