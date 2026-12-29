-- ==================================================================
-- Casa AgriSchool — Migration initiale V1 (MySQL 8 / TiDB Cloud / H2)
-- Alignée avec les 20 entités JPA + table de jointure user_roles
-- ==================================================================

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(30) NOT NULL,
    description VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_roles_nom UNIQUE (nom)
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    telephone VARCHAR(30) NOT NULL,
    email VARCHAR(100) NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL,
    localisation VARCHAR(255),
    points INT DEFAULT 0,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_users_telephone UNIQUE (telephone),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS profils_experts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    specialite VARCHAR(255),
    biographie TEXT,
    organisme VARCHAR(255),
    est_verifie BOOLEAN NOT NULL DEFAULT FALSE,
    date_verification DATETIME(6),
    user_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_profils_experts_user UNIQUE (user_id),
    CONSTRAINT fk_profils_experts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cultures (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_cultures_nom UNIQUE (nom)
);

CREATE TABLE IF NOT EXISTS exploitations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    superficie DOUBLE,
    unite_superficie VARCHAR(255),
    localisation VARCHAR(255),
    description TEXT,
    user_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_exploitations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exploitation_cultures (
    id BIGINT NOT NULL AUTO_INCREMENT,
    exploitation_id BIGINT NOT NULL,
    culture_id BIGINT NOT NULL,
    date_debut DATE,
    date_fin_prevue DATE,
    superficie_cultivee DOUBLE,
    statut VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_expl_cultures_exploitation FOREIGN KEY (exploitation_id) REFERENCES exploitations (id) ON DELETE CASCADE,
    CONSTRAINT fk_expl_cultures_culture FOREIGN KEY (culture_id) REFERENCES cultures (id)
);

CREATE TABLE IF NOT EXISTS formations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    niveau VARCHAR(255),
    image_url VARCHAR(255),
    statut VARCHAR(255),
    culture_id BIGINT,
    createur_id BIGINT,
    created_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_formations_culture FOREIGN KEY (culture_id) REFERENCES cultures (id),
    CONSTRAINT fk_formations_createur FOREIGN KEY (createur_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS modules (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    description TEXT,
    ordre INT,
    formation_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_modules_formation FOREIGN KEY (formation_id) REFERENCES formations (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lecons (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    contenu LONGTEXT,
    type_contenu VARCHAR(255),
    ordre INT,
    duree_estimee INT,
    fichier_joint_url TEXT,
    fichier_joint_nom VARCHAR(255),
    module_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_lecons_module FOREIGN KEY (module_id) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    duree_minutes INT,
    score_minimum INT,
    lecon_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_quiz_lecon UNIQUE (lecon_id),
    CONSTRAINT fk_quiz_lecon FOREIGN KEY (lecon_id) REFERENCES lecons (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS questions_quiz (
    id BIGINT NOT NULL AUTO_INCREMENT,
    enonce TEXT NOT NULL,
    ordre INT,
    points INT,
    quiz_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_questions_quiz_quiz FOREIGN KEY (quiz_id) REFERENCES quiz (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reponses_quiz (
    id BIGINT NOT NULL AUTO_INCREMENT,
    texte TEXT NOT NULL,
    est_correcte BOOLEAN NOT NULL DEFAULT FALSE,
    ordre INT,
    question_quiz_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_reponses_quiz_question FOREIGN KEY (question_quiz_id) REFERENCES questions_quiz (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resultats_quiz (
    id BIGINT NOT NULL AUTO_INCREMENT,
    score INT,
    nombre_bonnes_reponses INT,
    total_questions INT,
    reussi BOOLEAN NOT NULL DEFAULT FALSE,
    date_passage DATETIME(6),
    duree_reelle_secondes INT,
    user_id BIGINT NOT NULL,
    quiz_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_resultats_quiz_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_resultats_quiz_quiz FOREIGN KEY (quiz_id) REFERENCES quiz (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lecons_validees (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    lecon_id BIGINT NOT NULL,
    date_validation DATETIME(6) NOT NULL,
    score_quiz INT,
    lecture_terminee BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT uk_user_lecon UNIQUE (user_id, lecon_id),
    CONSTRAINT fk_lecons_validees_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_lecons_validees_lecon FOREIGN KEY (lecon_id) REFERENCES lecons (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS progressions_formations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    pourcentage INT,
    statut VARCHAR(255),
    date_debut DATETIME(6),
    date_fin DATETIME(6),
    user_id BIGINT NOT NULL,
    formation_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_progressions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_progressions_formation FOREIGN KEY (formation_id) REFERENCES formations (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS alertes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(255),
    date_debut DATE,
    date_fin DATE,
    niveau VARCHAR(255),
    statut BOOLEAN NOT NULL DEFAULT TRUE,
    culture_id BIGINT,
    createur_id BIGINT,
    created_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_alertes_culture FOREIGN KEY (culture_id) REFERENCES cultures (id),
    CONSTRAINT fk_alertes_createur FOREIGN KEY (createur_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS utilisateur_alertes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    alerte_id BIGINT NOT NULL,
    lu BOOLEAN NOT NULL DEFAULT FALSE,
    date_lecture DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_utilisateur_alertes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_utilisateur_alertes_alerte FOREIGN KEY (alerte_id) REFERENCES alertes (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories_forum (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    description TEXT,
    icone VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT uk_categories_forum_nom UNIQUE (nom)
);

CREATE TABLE IF NOT EXISTS questions_forum (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(255) NOT NULL,
    contenu TEXT NOT NULL,
    image_url VARCHAR(255),
    statut VARCHAR(255),
    auteur_id BIGINT,
    auteur_nom VARCHAR(255),
    tags VARCHAR(255),
    votes INT DEFAULT 0,
    vues INT DEFAULT 0,
    categorie_id BIGINT NOT NULL,
    culture_id BIGINT,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_questions_forum_auteur FOREIGN KEY (auteur_id) REFERENCES users (id),
    CONSTRAINT fk_questions_forum_categorie FOREIGN KEY (categorie_id) REFERENCES categories_forum (id),
    CONSTRAINT fk_questions_forum_culture FOREIGN KEY (culture_id) REFERENCES cultures (id)
);

CREATE TABLE IF NOT EXISTS reponses_forum (
    id BIGINT NOT NULL AUTO_INCREMENT,
    contenu TEXT NOT NULL,
    est_meilleure_reponse BOOLEAN NOT NULL DEFAULT FALSE,
    question_forum_id BIGINT NOT NULL,
    auteur_id BIGINT,
    auteur_nom VARCHAR(255),
    votes INT DEFAULT 0,
    note_moyenne DOUBLE DEFAULT 0.0,
    total_votes INT DEFAULT 0,
    etoiles INT DEFAULT 0,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_reponses_forum_question FOREIGN KEY (question_forum_id) REFERENCES questions_forum (id) ON DELETE CASCADE,
    CONSTRAINT fk_reponses_forum_auteur FOREIGN KEY (auteur_id) REFERENCES users (id)
);
