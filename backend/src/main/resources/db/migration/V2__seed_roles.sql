-- ==================================================================
-- Casa AgriSchool — Migration V2 : Rôles de base (idempotent)
-- Compatible MySQL 8, TiDB Cloud et H2 (MODE=MySQL)
-- ==================================================================

INSERT INTO roles (nom, description)
SELECT 'ROLE_MARAICHER', 'Maraîcher / Agriculteur'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE nom = 'ROLE_MARAICHER');

INSERT INTO roles (nom, description)
SELECT 'ROLE_EXPERT', 'Expert Agricole Vérifié'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE nom = 'ROLE_EXPERT');

INSERT INTO roles (nom, description)
SELECT 'ROLE_ADMIN', 'Administrateur Système'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE nom = 'ROLE_ADMIN');
