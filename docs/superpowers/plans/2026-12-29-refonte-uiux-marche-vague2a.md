# Chantier 2 (Vague 2A) — Refonte UI/UX Interactive & Volet Commercial « Marché Local » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refondre l'expérience Publique et Maraîcher de Casa AgriSchool (Design System épuré WCAG AA, navigation PWA mobile, accueil interactif avec Assistant Express & Carte Casamance SVG, Attestation PDF) et intégrer le volet commercial **Marché Local** (Flyway `V3` + API `/api/marche` + mise en relation directe producteurs ↔ consommateurs).

**Architecture:** Extension backend légère (Flyway `V3__create_produits_marche.sql`, `/api/marche`, `/api/alertes/public`, `/api/public/stats`) sans modifier les contrats existants. Côté frontend, création d'un Design System Tailwind v4 cohérent + composants UI réutilisables, décomposition de `HomePage.tsx` et `Navbar.tsx`, ajout de `MobileBottomNav`, `MarchePage`, `AssistantExpressWidget`, `CasamanceMap` et `CertificateModal`, puis harmonisation de toutes les pages Publiques/Maraîcher.

**Tech Stack:** Java 21, Spring Boot 3.3.5, Flyway, H2/MySQL/TiDB Cloud, React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, `vite-plugin-pwa`.

**Spec:** [2026-12-29-refonte-uiux-marche-vague2a-design.md](file:///c:/Users/RiaTech221/Desktop/CasaAgriSchool/docs/superpowers/specs/2026-12-29-refonte-uiux-marche-vague2a-design.md)

## Global Constraints
- Aucun fichier `application.yml`/`application.yaml` côté backend.
- Migration Flyway `V3__create_produits_marche.sql` 100 % compatible MySQL 8, TiDB Cloud et H2 (`MODE=MySQL`), validée par `.\mvnw.cmd test` (`ddl-auto=validate`).
- Zéro dépendance lourde côté frontend (pas de Leaflet ni Framer Motion) ; `npm.cmd run lint` (0 erreur) et `npm.cmd run build` (avec `dist/sw.js` et `dist/manifest.webmanifest`) verts.
- Ne pas casser les routes/pages Expert et Admin (Vague 2B).

## Tasks
- [ ] **Task 1:** Backend — Flyway `V3`, `ProduitMarche` + `/api/marche`, `GET /api/alertes/public`, `GET /api/public/stats`, `DataInitializer` démo marché, tests Maven.
- [ ] **Task 2:** Frontend — Types TS, Design System `index.css`, composants `ui/`, nouvelle `Navbar`, `MobileBottomNav`, `MaraicherLayout`/`MaraicherSidebar`, routes `App.tsx`, cache PWA `vite.config.ts`.
- [ ] **Task 3:** Frontend — `AssistantExpressWidget`, `CasamanceMap` (SVG hors-ligne), refonte `HomePage.tsx`.
- [ ] **Task 4:** Frontend — Volet Commercial `MarchePage.tsx` (filtres, contact direct WhatsApp/Appel, badge producteur formé, publication rapide).
- [ ] **Task 5:** Frontend — `CertificateModal.tsx` (PDF/print) + refonte `FormationsPage`, `FormationDetailPage`, `QuizPage`.
- [ ] **Task 6:** Frontend — Refonte harmonisée `AlertesPage`, `ForumPage`, `QuestionDetailPage`, `DashboardPage`, `ExploitationsPage`, `LoginPage`, `RegisterPage` + vérification complète + push 4 branches Git.
