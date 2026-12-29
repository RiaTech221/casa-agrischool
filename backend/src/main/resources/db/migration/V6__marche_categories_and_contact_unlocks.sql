-- V6 : Rayons dynamiques Marché Local, données agronomiques Cultures & Déblocage contact (500 FCFA)

ALTER TABLE produits_marche
    ADD COLUMN categorie VARCHAR(40) NOT NULL DEFAULT 'LEGUMES';

ALTER TABLE cultures ADD COLUMN cycle_jours VARCHAR(40) NULL;
ALTER TABLE cultures ADD COLUMN rendement_ha_kg INT NULL;
ALTER TABLE cultures ADD COLUMN periode_ideale VARCHAR(80) NULL;

CREATE TABLE IF NOT EXISTS deblocages_contact_marche (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    acheteur_id BIGINT NOT NULL,
    produit_id BIGINT NOT NULL,
    montant_fcfa INT NOT NULL DEFAULT 500,
    moyen_paiement VARCHAR(40) NOT NULL,
    telephone_paiement VARCHAR(30) NULL,
    reference_paiement VARCHAR(80) NOT NULL,
    statut_paiement VARCHAR(30) NOT NULL DEFAULT 'VALIDE',
    date_deblocage TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_deblocage_acheteur_produit UNIQUE (acheteur_id, produit_id),
    CONSTRAINT fk_deblocage_acheteur FOREIGN KEY (acheteur_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_deblocage_produit FOREIGN KEY (produit_id) REFERENCES produits_marche(id) ON DELETE CASCADE
);

CREATE INDEX idx_produits_marche_categorie ON produits_marche(categorie);
CREATE INDEX idx_deblocages_acheteur ON deblocages_contact_marche(acheteur_id);
