# Chantier 1 — Socle Architecture, DevOps, Cloud & PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Professionnaliser le dépôt Casa AgriSchool (nettoyage, 4 branches Git `main`/`develop`/`release`/`deploy`, `application.properties` multi-profils, Flyway, Actuator, Docker + GHCR, CI/CD GitHub Actions, Render/Vercel/TiDB Cloud et socle React PWA) avant la refonte UI/UX du Chantier 2.

**Architecture:** Le backend Java 21 / Spring Boot 3.3.5 passe sur des migrations SQL versionnées Flyway avec 4 profils strictement en `.properties` (`base`, `dev`, `prod` TiDB Cloud TLS, `test` H2), expose `/actuator/health` et intègre les correctifs sécurité du commit `caceac5`. Le frontend React 19 / Vite 8 devient une PWA installable via `vite-plugin-pwa` avec headers de cache optimisés pour Vercel et Nginx. L'ensemble est conteneurisé (Docker multi-stage + `docker-compose.yml` full-stack) et automatisé via GitHub Actions (CI + publication GHCR + déploiement Render sur `deploy`).

**Tech Stack:** Java 21, Spring Boot 3.3.5, Spring Data JPA, Spring Security, Spring Boot Actuator, Flyway (`flyway-core`, `flyway-mysql`), H2, MySQL 8 / TiDB Cloud, React 19, TypeScript, Vite 8, Tailwind CSS v4, `vite-plugin-pwa`, Docker, Nginx, GitHub Actions, GHCR, Render, Vercel.

**Spec:** [2026-12-29-socle-architecture-devops-pwa-design.md](file:///c:/Users/RiaTech221/Desktop/CasaAgriSchool/docs/superpowers/specs/2026-12-29-socle-architecture-devops-pwa-design.md)

## Global Constraints

- Aucun fichier `application.yml` ou `application.yaml` dans le backend sur aucune branche : uniquement `application.properties` et ses profils (`application-dev.properties`, `application-prod.properties`, `application-test.properties`).
- Ne jamais commiter de secrets réels (`JWT_SECRET`, mots de passe TiDB Cloud, tokens) dans Git.
- Ne pas refondre les pages UI métier React existantes (réservé au Chantier 2) ; limiter les ajouts frontend au socle PWA (`index.html`, `vite.config.ts`, `vercel.json`, icônes, composant léger d'installation/hors-ligne branché dans `App.tsx`).
- Préserver la compatibilité avec une base TiDB Cloud existante (`spring.flyway.baseline-on-migrate=true`, `ddl-auto=${DB_DDL_AUTO:none}` en `prod`) tout en imposant `ddl-auto=validate` en `dev` et `test`.
- Branches Git finales synchronisées en local et sur `origin` : exactement `main`, `develop`, `release`, `deploy` ; suppression de `Version1`, `Djiouwairiatou`, `V1sécurisé`.

## Review Focus

- **Parité Flyway ↔ JPA** : si `V1__init_schema.sql` diverge d'une seule colonne/contrainte par rapport aux 20 entités JPA, `ddl-auto=validate` fera échouer le démarrage — couvert par le test d'intégration Spring Boot (`CasaAgrischoolBackendApplicationTests`) sous profil `test` avec Flyway + `ddl-auto=validate`.
- **Conflit `V2__seed_roles.sql` ↔ `DataInitializer`** : `DataInitializer` vérifiait `roleRepository.count() > 0` ; avec les rôles déjà semés par Flyway, il ne créerait plus les données de démo en `dev` — corrigé en vérifiant `userRepository.count() > 0` et couvert par un test vérifiant que `DataInitializer` est inactif quand `app.seed.demo-data=false` et actif quand `true`.
- **Path Traversal & MIME sur `FileUploadController`** : un nom de fichier `../../secret.pdf` ou une extension `.exe` doit retourner `400 Bad Request` — couvert par un test unitaire/MockMvc dédié dans `FileUploadControllerTest`.
- **Healthcheck Render sans JWT** : `GET /actuator/health` doit répondre `200 OK` sans en-tête `Authorization` — couvert par un test MockMvc dans `CasaAgrischoolBackendApplicationTests`.
- **Service Worker PWA & cache Vercel/Nginx** : `sw.js` et `manifest.webmanifest` doivent être servis avec `Cache-Control: no-cache` pour éviter qu'un client mobile reste bloqué sur une ancienne version — vérifié dans `frontend/vercel.json`, `frontend/nginx.conf` et le build `vite build` (présence de `dist/manifest.webmanifest` et `dist/sw.js`).

---

### Task 1: Assainissement du dépôt & fichiers d'environnement

**Files:**
- Delete: `backend/src/main/java/TestJDBC.java` (et dé-stager le rename), `backend/TestJDBC.class`, `EN TOUCHANT MARAICHER C'est formati.txt`
- Modify: `.gitignore`
- Modify: `backend/.env.example`
- Create: `frontend/.env.example`

**Interfaces:**
- Consumes: État actuel du dépôt sur la branche courante.
- Produces: Dépôt racine propre sans fichiers temporaires/compilés, `.gitignore` complet, templates `.env.example` documentés (incluant TiDB Cloud TLS, `SPRING_PROFILES_ACTIVE`, `APP_SEED_DEMO_DATA` et `VITE_API_URL`).

- [ ] **Step 1: Supprimer les fichiers résiduels et nettoyer l'index Git**
  - Exécuter `git reset HEAD backend/src/main/java/TestJDBC.java` si stagé, puis supprimer `backend/TestJDBC.java`, `backend/src/main/java/TestJDBC.java`, `backend/TestJDBC.class` et `EN TOUCHANT MARAICHER C'est formati.txt`.
- [ ] **Step 2: Mettre à jour `.gitignore` à la racine**
  - Couvrir `.idea/`, `*.iml`, `.vscode/`, `.env`, `.env.local`, `.env.*.local`, `uploads/`, `backend/uploads/`, `backend/target/`, `*.class`, `*.log`, `frontend/node_modules/`, `frontend/dist/`, `.DS_Store`, `Thumbs.db`.
- [ ] **Step 3: Mettre à jour `backend/.env.example` et créer `frontend/.env.example`**
  - `backend/.env.example` : ajouter `SPRING_PROFILES_ACTIVE=prod`, exemple `DB_URL` TiDB Cloud avec `sslMode=VERIFY_IDENTITY`, `DB_DDL_AUTO=none`, `APP_SEED_DEMO_DATA=false`, `SWAGGER_ENABLED=false`, `PORT=8080`.
  - `frontend/.env.example` : documenter `VITE_API_URL=http://localhost:8080/api` (et exemple URL Render en production).
- [ ] **Step 4: Vérifier l'état Git**
  - Run: `git status`
  - Expected: aucun fichier `TestJDBC.*` ni `.txt` résiduel présent.
- [ ] **Step 5: Commit**
  - `git add -A && git commit -m "chore: clean repository artifacts and add env templates"`

---

### Task 2: Backend — Flyway, Actuator, profils `.properties` & correctifs sécurité `caceac5`

**Files:**
- Modify: `backend/pom.xml`
- Modify: `backend/src/main/resources/application.properties`
- Create: `backend/src/main/resources/application-dev.properties`
- Create: `backend/src/main/resources/application-prod.properties`
- Create: `backend/src/main/resources/application-test.properties`
- Create: `backend/src/main/resources/db/migration/V1__init_schema.sql`
- Create: `backend/src/main/resources/db/migration/V2__seed_roles.sql`
- Modify: `backend/src/main/java/sn/casaagrischool/api/config/DataInitializer.java`
- Modify: `backend/src/main/java/sn/casaagrischool/api/security/WebSecurityConfig.java`
- Modify: `backend/src/main/java/sn/casaagrischool/api/controller/FileUploadController.java`
- Test: `backend/src/test/java/sn/casaagrischool/api/CasaAgrischoolBackendApplicationTests.java`
- Test: `backend/src/test/java/sn/casaagrischool/api/controller/FileUploadControllerTest.java`

**Interfaces:**
- Consumes: Les 20 entités JPA dans `sn.casaagrischool.api.entity.*`.
- Produces:
  - Endpoint public `GET /actuator/health` (statut `200`, `{"status":"UP"}`).
  - Migrations Flyway `V1__init_schema.sql` (20 tables + table de jointure `user_roles`) et `V2__seed_roles.sql` (3 rôles).
  - Profils Spring `dev`, `prod`, `test` exclusivement en `.properties`.
  - `DataInitializer` activé uniquement si `app.seed.demo-data=true`.
  - `FileUploadController` rejetant les types MIME/extensions non autorisés et les tentatives de path traversal (`400 Bad Request`).

- [ ] **Step 1: Écrire les tests backend (failing tests)**
  - Dans `CasaAgrischoolBackendApplicationTests.java` (`@SpringBootTest`, `@AutoConfigureMockMvc`, `@ActiveProfiles("test")`) :
    - `contextLoadsAndFlywaySchemaMatchesJpa()` : vérifie le démarrage Spring Boot + Flyway + `ddl-auto=validate` et la présence des 3 rôles semés par `V2__seed_roles.sql` sans aucun utilisateur de démo (`userRepository.count() == 0`).
    - `actuatorHealthIsPubliclyAccessible()` : `mockMvc.perform(get("/actuator/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"))`.
  - Dans `FileUploadControllerTest.java` :
    - `rejectsDisallowedExtensionAndMimeType()` : upload d'un `.exe` / `application/octet-stream` → `400`.
    - `rejectsPathTraversalOnDownload()` : téléchargement `..%2Fsecret.pdf` → `400`.
- [ ] **Step 2: Ajouter `spring-boot-starter-actuator`, `flyway-core` et `flyway-mysql` dans `backend/pom.xml`**
  - Utiliser les versions gérées par `spring-boot-starter-parent:3.3.5`.
- [ ] **Step 3: Inspecter les 20 entités JPA et écrire `V1__init_schema.sql` + `V2__seed_roles.sql`**
  - Lire toutes les entités JPA (`@Table`, `@Column`, `@JoinColumn`, `@JoinTable`, types, nullability, longueurs) pour générer un `V1__init_schema.sql` strictement conforme à Hibernate 6 / MySQL 8 / TiDB Cloud / H2 (`MODE=MySQL`).
  - Écrire `V2__seed_roles.sql` insérant `ROLE_MARAICHER`, `ROLE_EXPERT`, `ROLE_ADMIN` de façon idempotente (`INSERT INTO roles (nom, description) SELECT ... WHERE NOT EXISTS (...)` pour compatibilité H2 + MySQL + TiDB).
- [ ] **Step 4: Configurer les 4 fichiers `application*.properties`**
  - `application.properties` : `server.port=${PORT:8080}`, datasource via `${DB_URL:...}`, Flyway activé avec `baseline-on-migrate=true`, `management.endpoints.web.exposure.include=health,info`, `management.endpoint.health.show-details=when-authorized`, `app.seed.demo-data=${APP_SEED_DEMO_DATA:false}`, `springdoc.api-docs.enabled=${SWAGGER_ENABLED:true}`, `springdoc.swagger-ui.enabled=${SWAGGER_ENABLED:true}`.
  - `application-dev.properties` : `spring.jpa.hibernate.ddl-auto=validate`, `app.seed.demo-data=true`, `spring.jpa.show-sql=false`.
  - `application-prod.properties` : `DB_URL` par défaut avec `?sslMode=VERIFY_IDENTITY&serverTimezone=UTC`, `spring.jpa.hibernate.ddl-auto=${DB_DDL_AUTO:none}`, `app.seed.demo-data=${APP_SEED_DEMO_DATA:false}`, `springdoc.swagger-ui.enabled=${SWAGGER_ENABLED:false}`.
  - `application-test.properties` : H2 `jdbc:h2:mem:casa_test;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1`, `spring.jpa.hibernate.ddl-auto=validate`, `spring.flyway.enabled=true`, `app.seed.demo-data=false`.
- [ ] **Step 5: Mettre à jour `DataInitializer.java`, `WebSecurityConfig.java` et `FileUploadController.java`**
  - `DataInitializer` : ajouter `@ConditionalOnProperty(name = "app.seed.demo-data", havingValue = "true", matchIfMissing = false)` ; remplacer `if (roleRepository.count() > 0)` par `if (userRepository.count() > 0)` et récupérer/créer les rôles via `roleRepository.findByNom(...)`.
  - `WebSecurityConfig` : autoriser `.requestMatchers("/actuator/health", "/actuator/info").permitAll()` et ajouter l'en-tête CSP compatible Swagger UI (`default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:`).
  - `FileUploadController` : porter la validation MIME (`application/pdf` ou `image/*`), extension (`^\.(pdf|png|jpe?g|webp)$`) et vérification anti-path-traversal (`targetLocation.startsWith(this.uploadDir)` / `filePath.startsWith(this.uploadDir)`).
- [ ] **Step 6: Exécuter les tests Maven et vérifier**
  - Run: `.\mvnw.cmd test` (depuis `backend/`)
  - Expected: `BUILD SUCCESS`, tous les tests verts (Flyway + Hibernate `validate` + `/actuator/health` + `FileUploadControllerTest`).
- [ ] **Step 7: Commit**
  - `git add backend/ && git commit -m "feat(backend): add Flyway migrations, Actuator, properties profiles and security hardening"`

---

### Task 3: Frontend — Socle PWA Mobile-First & Configuration Vercel

**Files:**
- Modify: `frontend/package.json` (ajout `vite-plugin-pwa`)
- Modify: `frontend/vite.config.ts`
- Modify: `frontend/index.html`
- Modify: `frontend/vercel.json`
- Create: `frontend/public/pwa-192x192.png`
- Create: `frontend/public/pwa-512x512.png`
- Create: `frontend/public/apple-touch-icon.png`
- Create: `frontend/src/components/PwaStatusBar.tsx`
- Modify: `frontend/src/App.tsx` (brancher `<PwaStatusBar />`)

**Interfaces:**
- Consumes: Build Vite 8 / React 19 existant dans `frontend/`.
- Produces:
  - Application PWA valide (`dist/manifest.webmanifest`, `dist/sw.js`, icônes 192/512/apple-touch-icon).
  - Composant `PwaStatusBar` (affiche un bandeau discret hors-ligne si `!navigator.onLine` et un bouton d'installation PWA lorsque `beforeinstallprompt` est déclenché).
  - `frontend/vercel.json` configuré avec rewrite SPA + headers de sécurité + `Cache-Control: no-cache` sur `/sw.js` et `/manifest.webmanifest`.

- [ ] **Step 1: Installer `vite-plugin-pwa`**
  - Run (depuis `frontend/`): `npm install -D vite-plugin-pwa`
- [ ] **Step 2: Générer les icônes PWA (`pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon.png`)**
  - Générer des icônes PNG propres aux couleurs vert émeraude Casa AgriSchool (`#15803d`) dans `frontend/public/`.
- [ ] **Step 3: Configurer `frontend/index.html` et `frontend/vite.config.ts`**
  - `index.html` : `lang="fr"`, `<title>Casa AgriSchool — Formation & Accompagnement Maraîcher</title>`, meta `description`, `theme-color` (`#15803d`), `apple-touch-icon`, `mobile-web-app-capable`.
  - `vite.config.ts` : ajouter `VitePWA({ registerType: 'autoUpdate', includeAssets: ['favicon.svg', 'apple-touch-icon.png'], manifest: { name: 'Casa AgriSchool', short_name: 'AgriSchool', description: '...', theme_color: '#15803d', background_color: '#ffffff', display: 'standalone', orientation: 'portrait', start_url: '/', lang: 'fr', icons: [...] }, workbox: { runtimeCaching: [NetworkFirst pour /api/(cultures|formations|forum/categories)] } })`.
- [ ] **Step 4: Créer `frontend/src/components/PwaStatusBar.tsx` et le brancher dans `frontend/src/App.tsx`**
  - Gérer `online`/`offline` et `beforeinstallprompt` proprement en TypeScript sans dépendance externe supplémentaire.
- [ ] **Step 5: Enrichir `frontend/vercel.json`**
  - Ajouter les headers de sécurité (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) et `Cache-Control: public, max-age=0, must-revalidate` sur `/sw.js` et `/manifest.webmanifest`, tout en conservant le rewrite SPA vers `/index.html`.
- [ ] **Step 6: Vérifier typecheck, lint et build PWA**
  - Run (depuis `frontend/`): `npm run lint` puis `npm run build`
  - Vérifier que `frontend/dist/manifest.webmanifest` et `frontend/dist/sw.js` sont bien générés.
  - Expected: `tsc -b && vite build` réussit sans erreur et les artefacts PWA existent dans `dist/`.
- [ ] **Step 7: Commit**
  - `git add frontend/ && git commit -m "feat(frontend): add PWA support, mobile metadata and Vercel headers"`

---

### Task 4: Dockerisation complète (Backend, Frontend Nginx, Docker Compose)

**Files:**
- Modify: `backend/Dockerfile`
- Create: `backend/.dockerignore`
- Create: `frontend/Dockerfile`
- Create: `frontend/nginx.conf`
- Create: `frontend/.dockerignore`
- Modify: `docker-compose.yml`

**Interfaces:**
- Consumes: `backend/pom.xml` + `/actuator/health` (Task 2) et `frontend/package.json` + build PWA (Task 3).
- Produces:
  - Image backend multi-stage (`maven:3.9.9-eclipse-temurin-21-jammy` → `eclipse-temurin:21-jre-jammy`, utilisateur non-root `appuser`, `HEALTHCHECK` sur `/actuator/health`).
  - Image frontend multi-stage (`node:22-alpine` → `nginx:1.27-alpine`, `VITE_API_URL` build arg, `nginx.conf` SPA + gzip + `no-cache` sur `sw.js`/`manifest.webmanifest`).
  - `docker-compose.yml` full-stack (`mysqldb`, `backend`, `frontend`, et `phpmyadmin` sous `profiles: ["tools"]`).

- [ ] **Step 1: Optimiser `backend/Dockerfile` et créer `backend/.dockerignore`**
  - Cache des dépendances Maven (`COPY pom.xml .` + `mvn dependency:go-offline`), création d'un utilisateur non-root, installation `curl` ou healthcheck Java/wget sur `http://localhost:${PORT:-8080}/actuator/health`, dossier `/app/uploads` appartenant à `appuser`.
- [ ] **Step 2: Créer `frontend/Dockerfile`, `frontend/nginx.conf` et `frontend/.dockerignore`**
  - `nginx.conf` : `try_files $uri $uri/ /index.html;`, proxy `/api/` optionnel ou headers sécurité, `Cache-Control: no-cache` pour `/sw.js` et `/manifest.webmanifest`, cache long pour `/assets/`.
- [ ] **Step 3: Mettre à jour `docker-compose.yml` à la racine**
  - Services : `mysqldb` (MySQL 8.0 + healthcheck `mysqladmin ping`), `backend` (build `./backend`, dépend de `mysqldb` healthy, `SPRING_PROFILES_ACTIVE=dev`), `frontend` (build `./frontend`, port `3000:80`, dépend de `backend`), `phpmyadmin` (`profiles: ["tools"]`, port `8081:80`).
- [ ] **Step 4: Valider la syntaxe Docker Compose (et build si Docker daemon actif)**
  - Run: `docker compose config` (si Docker est disponible localement ; sinon validation statique des fichiers).
  - Expected: configuration valide sans erreur.
- [ ] **Step 5: Commit**
  - `git add backend/Dockerfile backend/.dockerignore frontend/Dockerfile frontend/nginx.conf frontend/.dockerignore docker-compose.yml && git commit -m "feat(docker): add full-stack Dockerfiles, Nginx PWA config and docker-compose"`

---

### Task 5: Déploiement Cloud (Render Blueprint) & Pipelines CI/CD GitHub Actions (CI + GHCR)

**Files:**
- Create: `render.yaml`
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/cd-ghcr.yml`

**Interfaces:**
- Consumes: `backend/Dockerfile`, `frontend/Dockerfile`, `backend/mvnw`, `frontend/package.json`.
- Produces:
  - `render.yaml` : Blueprint Render `type: web`, `runtime: docker`, `rootDir: backend`, `branch: deploy`, `healthCheckPath: /actuator/health`, variables `SPRING_PROFILES_ACTIVE=prod`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `DB_DDL_AUTO=none`, `APP_SEED_DEMO_DATA=false`, `SWAGGER_ENABLED=false`.
  - `.github/workflows/ci.yml` : jobs `backend-ci` (Java 21 + `mvn test`), `frontend-ci` (Node 22 + `npm ci` + `npm run lint` + `npm run build` + vérif présence `dist/sw.js` et `dist/manifest.webmanifest`), `docker-verify` (build sans push des 2 images), `no-yaml-spring-check` (échoue si `application.yml`/`application.yaml` apparaît dans `backend/src/`).
  - `.github/workflows/cd-ghcr.yml` : déclenché sur `push` vers `deploy`, `release`, `main` et tags `v*` → build & push `ghcr.io/riatech221/casa-agrischool-backend` et `ghcr.io/riatech221/casa-agrischool-frontend` + appel conditionnel à `secrets.RENDER_DEPLOY_HOOK_URL` **uniquement** sur `refs/heads/deploy`.

- [ ] **Step 1: Créer `render.yaml` à la racine**
  - Configurer le service `casa-agrischool-api` en `runtime: docker` sur la branche `deploy` avec `sync: false` pour tous les secrets (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`).
- [ ] **Step 2: Créer `.github/workflows/ci.yml`**
  - Déclencheur `push` et `pull_request` sur `['develop', 'release', 'deploy', 'main']`.
  - Inclure un garde-fou automatique vérifiant qu'aucun `application.yml`/`application.yaml` n'existe dans `backend/src/`.
- [ ] **Step 3: Créer `.github/workflows/cd-ghcr.yml`**
  - Utiliser `docker/login-action@v3`, `docker/metadata-action@v5`, `docker/build-push-action@v6` avec cache GHA (`type=gha`).
  - Ajouter le step conditionnel `Trigger Render Deploy Hook` uniquement si `github.ref == 'refs/heads/deploy'` et `secrets.RENDER_DEPLOY_HOOK_URL != ''`.
- [ ] **Step 4: Valider les fichiers YAML**
  - Vérifier l'indentation et la validité syntaxique de `render.yaml`, `ci.yml` et `cd-ghcr.yml`.
- [ ] **Step 5: Commit**
  - `git add render.yaml .github/ && git commit -m "feat(ci-cd): add Render blueprint and GitHub Actions CI/GHCR workflows"`

---

### Task 6: Nouveau README.md, synchronisation des 4 branches Git & nettoyage distant

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: Tous les livrables des Tasks 1 à 5.
- Produces:
  - `README.md` complet et structuré (badges CI, architecture globale Vercel/Render/TiDB Cloud/GHCR, workflow des 4 branches `develop`/`release`/`deploy`/`main`, démarrage local & Docker Compose, configuration TiDB Cloud SSL, Flyway, PWA, variables d'environnement).
  - Les 4 branches locales et distantes (`develop`, `release`, `deploy`, `main`) synchronisées sur le socle validé.
  - Suppression sur `origin` des branches obsolètes (`Version1`, `Djiouwairiatou`, `V1sécurisé`).

- [ ] **Step 1: Réécrire `README.md`**
  - Documenter clairement l'architecture, les 4 piliers, la stack, le démarrage local (Maven/Vite et Docker Compose), les profils `application.properties`, Flyway, le workflow Git (4 branches), la PWA, et le guide pas-à-pas de déploiement (TiDB Cloud → Render → Vercel → secrets GitHub).
- [ ] **Step 2: Commit du README et du spec/plan**
  - `git add README.md docs/ && git commit -m "docs: rewrite README and record Chantier 1 architecture spec and plan"`
- [ ] **Step 3: Vérification finale avant push**
  - Vérifier qu'aucun fichier `application.yml`/`application.yaml` n'existe dans le repo.
  - Re-lancer `.\mvnw.cmd test` (backend) et `npm run build` (frontend) pour confirmation finale.
- [ ] **Step 4: Créer/synchroniser les 4 branches (`develop`, `release`, `deploy`, `main`) et pousser sur `origin`**
  - Créer/mettre à jour localement `develop`, `release`, `main` depuis `deploy`, pousser les 4 branches vers `origin`, puis supprimer les branches distantes obsolètes (`git push origin --delete Version1 Djiouwairiatou "V1sécurisé"`).
  - Terminer sur la branche `develop` prêt pour le Chantier 2.
