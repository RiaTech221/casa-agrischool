# 🌱 Casa AgriSchool

> **« Former • Anticiper • Accompagner • Réduire les risques de mévente »**

Plateforme numérique **PWA mobile-first** d'apprentissage, d'alertes saisonnières et d'entraide agricole destinée aux maraîchers de **Casamance / Ziguinchor** (Sénégal).

[![CI — Build, Tests & Docker Verify](https://github.com/RiaTech221/casa-agrischool/actions/workflows/ci.yml/badge.svg)](https://github.com/RiaTech221/casa-agrischool/actions/workflows/ci.yml)
[![CD — Publish GHCR Images & Deploy](https://github.com/RiaTech221/casa-agrischool/actions/workflows/cd-ghcr.yml/badge.svg)](https://github.com/RiaTech221/casa-agrischool/actions/workflows/cd-ghcr.yml)

---

## 🏗️ Architecture & Stack Technique

| Couche | Technologies | Hébergement / Cible |
|---|---|---|
| **Frontend (PWA Mobile-First)** | React 19, TypeScript, Vite 8, Tailwind CSS v4, `vite-plugin-pwa` (Workbox), React Router 7, Axios, Lucide React | **Vercel** (`frontend/vercel.json`) |
| **Backend (API REST)** | Java 21, Spring Boot 3.3.5, Spring Data JPA, Spring Security + JWT, Spring Boot Actuator, Flyway, OpenAPI/Swagger | **Render** (`render.yaml`, Docker) |
| **Base de données** | MySQL 8 (local/Docker) • **TiDB Cloud Serverless MySQL** (production, TLS `VERIFY_IDENTITY`) | **TiDB Cloud** |
| **Conteneurisation & CI/CD** | Docker multi-stage, Nginx, Docker Compose, GitHub Actions, **GitHub Container Registry (GHCR)** | **GitHub Actions + GHCR** |

```
[ Mobile / Navigateur PWA ] ──HTTPS──▶ [ Vercel (React PWA) ]
                                              │ API REST + JWT
                                              ▼
                                 [ Render (Spring Boot Docker) ]
                                              │ JDBC + TLS (port 4000)
                                              ▼
                                   [ TiDB Cloud (MySQL) ]
```

---

## 🌟 Les 4 Piliers Métiers

1. **Apprendre** — Catalogue de formations par culture (Tomate, Piment, Oignon, Gombo), modules, leçons avec supports PDF, suivi de progression et quiz notés côté serveur.
2. **Planifier** — Alertes saisonnières ciblées selon les cultures déclarées et le calendrier agricole (niveaux `URGENCE`, `ATTENTION`, `INFO`).
3. **Demander** — Forum communautaire avec identification des **experts agricoles certifiés** (ISRA / DRDR) et système de votes/meilleure réponse.
4. **Suivre** — Espaces dédiés **Maraîcher**, **Expert** et **Administrateur** (exploitations, cultures actives, progression, points & badges).

---

## 📁 Organisation du Dépôt

```text
casa-agrischool/
├── .github/workflows/
│   ├── ci.yml                 # CI : contrôle application.properties, tests Maven/Flyway, lint+build PWA, Docker verify
│   └── cd-ghcr.yml            # CD : publication images Docker sur GHCR + webhook Render (branche deploy)
├── backend/
│   ├── Dockerfile             # Image multi-stage Maven -> JRE 21 non-root + healthcheck /actuator/health
│   ├── .env.example           # Variables d'environnement backend (local & TiDB Cloud)
│   ├── pom.xml                # Java 21, Spring Boot 3.3.5, Flyway, Actuator, JWT, OpenAPI
│   └── src/main/resources/
│       ├── application.properties        # Configuration commune (aucun application.yaml)
│       ├── application-dev.properties    # Développement local / Docker (ddl-auto=validate, démo ON)
│       ├── application-prod.properties   # Production Render + TiDB Cloud (TLS, démo OFF)
│       ├── application-test.properties   # Tests CI H2 mode MySQL + Flyway + ddl-auto=validate
│       └── db/migration/
│           ├── V1__init_schema.sql       # Schéma complet des 20 entités JPA + user_roles
│           └── V2__seed_roles.sql        # Rôles de base idempotents
├── frontend/
│   ├── Dockerfile             # Image multi-stage Node 22 -> Nginx 1.27 SPA/PWA
│   ├── nginx.conf             # Config Nginx SPA + headers sécurité + no-cache sw.js/manifest
│   ├── vercel.json            # Config Vercel SPA + headers PWA/sécurité
│   ├── .env.example           # Variables d'environnement frontend (VITE_API_URL)
│   └── vite.config.ts         # Configuration Vite + VitePWA (manifest FR, Workbox)
├── docker-compose.yml         # Stack complète locale : MySQL 8 + Backend + Frontend (+ phpMyAdmin optionnel)
├── render.yaml                # Blueprint Render (service web Docker sur branche deploy)
└── docs/superpowers/          # Spécifications d'architecture et plans d'implémentation
```

---

## 🚀 Démarrage Rapide

### Option 1 — Stack complète avec Docker Compose (recommandé)
```powershell
docker compose up --build
```
- **Frontend PWA** : `http://localhost:3000`
- **Backend API** : `http://localhost:8080/api` (Healthcheck : `http://localhost:8080/actuator/health`)
- **Swagger UI** : `http://localhost:8080/swagger-ui.html`
- **phpMyAdmin (optionnel)** : `docker compose --profile tools up -d` → `http://localhost:8081`

### Option 2 — En local (Java 21 + Node 22)

1. **Backend (Spring Boot)** — depuis `backend/` :
   ```powershell
   $env:SPRING_PROFILES_ACTIVE="dev"
   .\mvnw.cmd spring-boot:run
   ```
   Tests complets (H2 + Flyway + validation JPA + sécurité) :
   ```powershell
   .\mvnw.cmd test
   ```

2. **Frontend (React + Vite PWA)** — depuis `frontend/` :
   ```powershell
   npm install
   npm run dev
   ```
   Build de production PWA :
   ```powershell
   npm run lint
   npm run build
   ```

---

## 🌿 Stratégie de Branches Git

Le dépôt suit un flux à **4 branches** strictement alignées sur `application.properties` (aucun `application.yaml`) :

| Branche | Rôle | Automatisation |
|---|---|---|
| `develop` | Intégration quotidienne et nouvelles fonctionnalités | CI complète (`ci.yml`) |
| `release` | Stabilisation pré-production et préparation de version | CI + publication image GHCR (`cd-ghcr.yml`) |
| `deploy` | Branche de déploiement automatique Cloud | CI + GHCR + déploiement auto **Render** & **Vercel** |
| `main` | Production stable de référence | CI + publication image GHCR tag `latest` |

---

## ☁️ Déploiement Cloud (TiDB Cloud + Render + Vercel)

### 1. Base de données — TiDB Cloud Serverless (MySQL)
1. Créer un cluster Serverless TiDB Cloud et une base `casa_agrischool`.
2. Récupérer l'URL JDBC avec TLS obligatoire :
   ```text
   jdbc:mysql://<gateway>.prod.aws.tidbcloud.com:4000/casa_agrischool?sslMode=VERIFY_IDENTITY&serverTimezone=UTC
   ```
3. Au démarrage, **Flyway** applique automatiquement les migrations (`baseline-on-migrate=true` protège une base déjà existante).

### 2. Backend — Render (`render.yaml`)
1. Connecter le dépôt GitHub à Render en tant que **Blueprint** (`render.yaml`) ou service Docker sur la branche `deploy` (`rootDir: backend`).
2. Renseigner les variables secrètes dans Render :
   - `SPRING_PROFILES_ACTIVE=prod`
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
   - `JWT_SECRET` (minimum 256 bits en Base64)
   - `CORS_ALLOWED_ORIGINS` (ex. `https://casa-agrischool.vercel.app`)
3. *(Optionnel)* Ajouter `RENDER_DEPLOY_HOOK_URL` dans les secrets GitHub Actions pour déclencher le déploiement après publication GHCR sur `deploy`.

### 3. Frontend PWA — Vercel
1. Importer le dépôt sur Vercel avec **Root Directory** = `frontend`.
2. Définir la variable d'environnement :
   - `VITE_API_URL=https://<votre-service>.onrender.com/api`
3. `frontend/vercel.json` gère automatiquement le routage SPA, les en-têtes de sécurité et le rafraîchissement du Service Worker PWA.

---

## 🔑 Comptes de Démonstration (profil `dev` uniquement)

En production (`SPRING_PROFILES_ACTIVE=prod`), les comptes de démonstration sont **désactivés par défaut** (`APP_SEED_DEMO_DATA=false`) ; seuls les 3 rôles de base sont créés via Flyway (`V2__seed_roles.sql`). En développement (`dev`) :

| Profil | Email | Mot de passe |
|---|---|---|
| **Maraîcher** | `maraicher@agrischool.sn` | `passer123` |
| **Expert Vérifié** | `expert@agrischool.sn` | `passer123` |
| **Administrateur** | `admin@agrischool.sn` | `passer123` |
