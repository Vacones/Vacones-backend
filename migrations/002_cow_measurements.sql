BEGIN;
ALTER TABLE cows
    ADD COLUMN birth_date date,
    ADD COLUMN weight_kg double precision,
    ADD COLUMN weight_measured_on date,
    ADD CONSTRAINT cows_weight_positive_finite CHECK (weight_kg > 0 AND weight_kg < 'Infinity'::float8),
    ADD CONSTRAINT cows_weight_date_requires_weight CHECK (weight_measured_on IS NULL OR weight_kg IS NOT NULL);
COMMIT;
