-- ==================================================================
-- Casa AgriSchool — Migration V5 : Identifiant public non devinable (code_public)
-- Compatible MySQL 8, TiDB Cloud et H2 (MODE=MySQL)
-- ==================================================================

ALTER TABLE formations ADD COLUMN code_public VARCHAR(80);

CREATE UNIQUE INDEX uk_formations_code_public ON formations (code_public);
