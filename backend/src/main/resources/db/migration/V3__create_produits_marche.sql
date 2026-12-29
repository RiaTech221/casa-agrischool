-- ==================================================================
-- Casa AgriSchool — Migration V3 : Volet Commercial (Marché Local)
-- Compatible MySQL 8, TiDB Cloud et H2 (MODE=MySQL)
-- ==================================================================

CREATE TABLE IF NOT EXISTS produits_marche (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    prix_unitaire INT NOT NULL,
    unite VARCHAR(50) NOT NULL,
    quantite_disponible DOUBLE NOT NULL,
    localisation VARCHAR(120) NOT NULL,
    telephone_contact VARCHAR(30) NOT NULL,
    whatsapp_contact VARCHAR(30),
    image_url VARCHAR(500),
    statut VARCHAR(30) NOT NULL DEFAULT 'DISPONIBLE',
    date_disponibilite DATE,
    nb_contacts INT NOT NULL DEFAULT 0,
    culture_id BIGINT,
    producteur_id BIGINT NOT NULL,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_produits_marche_culture FOREIGN KEY (culture_id) REFERENCES cultures (id),
    CONSTRAINT fk_produits_marche_producteur FOREIGN KEY (producteur_id) REFERENCES users (id) ON DELETE CASCADE
);
