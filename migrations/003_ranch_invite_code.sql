-- Mantiene ocho tablas; agrega a ranches el código con el que otros usuarios se unen.
-- Ejecutar una sola vez después de 002_cow_measurements.sql.
BEGIN;
ALTER TABLE ranches ADD COLUMN invite_code text;
ALTER TABLE ranches ADD CONSTRAINT ranches_invite_code_format CHECK (invite_code IS NULL OR invite_code ~ '^[A-Z2-9]{8}$');
CREATE UNIQUE INDEX ranches_invite_code_unique ON ranches (invite_code) WHERE invite_code IS NOT NULL;
COMMIT;
