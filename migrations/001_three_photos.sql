-- Mantiene ocho tablas; agrega una lista de claves a analyses.
-- Ejecutar una sola vez después de schema.sql.
BEGIN;
ALTER TABLE analyses ADD COLUMN image_s3_keys jsonb;
ALTER TABLE analyses ADD CONSTRAINT analyses_image_s3_keys_array_check
  CHECK (image_s3_keys IS NULL OR (jsonb_typeof(image_s3_keys) = 'array' AND jsonb_array_length(image_s3_keys) BETWEEN 1 AND 5));
COMMIT;
