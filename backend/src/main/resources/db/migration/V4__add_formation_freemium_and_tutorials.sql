-- ==================================================================
-- Casa AgriSchool — Migration V4 : Modèle Freemium, Pass Accès Libre & Tutoriels
-- Compatible MySQL 8, TiDB Cloud et H2 (MODE=MySQL)
-- ==================================================================

ALTER TABLE formations ADD COLUMN duree_gratuite_jours INT NOT NULL DEFAULT 7;
ALTER TABLE formations ADD COLUMN prix_fcfa INT NOT NULL DEFAULT 1500;

ALTER TABLE lecons ADD COLUMN tutoriel_video_url VARCHAR(500);

ALTER TABLE progressions_formations ADD COLUMN date_expiration_gratuite DATETIME(6);
ALTER TABLE progressions_formations ADD COLUMN acces_payant_debloque BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE progressions_formations ADD COLUMN moyen_paiement VARCHAR(50);

UPDATE quiz SET score_minimum = 90 WHERE score_minimum = 70;
