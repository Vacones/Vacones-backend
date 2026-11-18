-- Vacones: esquema inicial de 8 tablas para PostgreSQL 15+.
-- Basado en el diagrama simplificado del equipo.
-- Ejecutar primero en una base de datos de desarrollo vacia.
-- Las fotos y los archivos del modelo se guardan en S3; aqui se guardan sus referencias.

BEGIN;

-- 1. Usuarios de la aplicacion.
-- El backend debe guardar en password_hash un hash seguro, nunca la contrasena original.
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_name_not_empty CHECK (btrim(full_name) <> ''),
    CONSTRAINT users_email_not_empty CHECK (btrim(email) <> ''),
    CONSTRAINT users_password_hash_not_empty CHECK (btrim(password_hash) <> '')
);
CREATE UNIQUE INDEX users_email_unique ON users (lower(btrim(email)));

-- 2. Ranchos.
CREATE TABLE ranches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    timezone text NOT NULL DEFAULT 'America/Mexico_City',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ranches_name_not_empty CHECK (btrim(name) <> '')
);

-- 3. Relacion entre usuarios y ranchos.
CREATE TABLE ranches_membership (
    ranch_id uuid NOT NULL REFERENCES ranches(id) ON DELETE RESTRICT,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    role text NOT NULL,
    status text NOT NULL DEFAULT 'active',
    joined_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ranch_id, user_id),
    CONSTRAINT membership_role_check CHECK (role IN ('owner', 'manager', 'worker', 'viewer')),
    CONSTRAINT membership_status_check CHECK (status IN ('active', 'disabled'))
);
CREATE INDEX membership_user_idx ON ranches_membership (user_id);

-- 4. Corrales del rancho.
CREATE TABLE corrals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ranch_id uuid NOT NULL REFERENCES ranches(id) ON DELETE RESTRICT,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (ranch_id, id),
    CONSTRAINT corrals_name_not_empty CHECK (btrim(name) <> '')
);
CREATE UNIQUE INDEX corrals_name_per_ranch_unique
    ON corrals (ranch_id, lower(btrim(name)));

-- 5. Vacas. El usuario selecciona esta vaca antes de tomar la foto.
CREATE TABLE cows (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text,
    ear_tag text NOT NULL,
    breed text,
    status text NOT NULL DEFAULT 'active',
    created_at timestamptz NOT NULL DEFAULT now(),
    notes text,
    ranch_id uuid NOT NULL REFERENCES ranches(id) ON DELETE RESTRICT,
    corral_id uuid,
    UNIQUE (ranch_id, id),
    FOREIGN KEY (ranch_id, corral_id)
        REFERENCES corrals(ranch_id, id) ON DELETE RESTRICT,
    CONSTRAINT cows_ear_tag_not_empty CHECK (btrim(ear_tag) <> ''),
    CONSTRAINT cows_status_check CHECK (status IN ('active', 'archived'))
);
CREATE UNIQUE INDEX cows_ear_tag_per_ranch_unique
    ON cows (ranch_id, lower(btrim(ear_tag)));
CREATE INDEX cows_ranch_corral_idx ON cows (ranch_id, corral_id);

-- 6. Lactancias. ended_on NULL significa que sigue abierta.
CREATE TABLE lactations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    calving_date date NOT NULL,
    ended_on date,
    created_at timestamptz NOT NULL DEFAULT now(),
    ranch_id uuid NOT NULL,
    cow_id uuid NOT NULL,
    FOREIGN KEY (ranch_id, cow_id)
        REFERENCES cows(ranch_id, id) ON DELETE RESTRICT,
    CONSTRAINT lactations_dates_check
        CHECK (ended_on IS NULL OR ended_on >= calving_date)
);
CREATE UNIQUE INDEX lactations_one_open_per_cow_unique
    ON lactations (cow_id) WHERE ended_on IS NULL;
CREATE INDEX lactations_cow_date_idx
    ON lactations (cow_id, calving_date DESC);

-- 7. Todos los intentos de analisis, incluidos fallos y abstenciones.
-- predicted_bcs es la salida ORIGINAL del modelo, antes de que el usuario la guarde.
CREATE TABLE analyses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    requested_by uuid NOT NULL,
    client_request_id uuid NOT NULL,
    capture_source text NOT NULL,
    image_s3_key text,
    status text NOT NULL DEFAULT 'created',
    predicted_bcs numeric(3,2),
    model_version text,
    abstention_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    completed_at timestamptz,
    error_code text,
    ranch_id uuid NOT NULL,
    cow_id uuid NOT NULL,
    UNIQUE (ranch_id, id),
    UNIQUE (ranch_id, id, cow_id),
    UNIQUE (ranch_id, client_request_id),
    UNIQUE (image_s3_key),
    FOREIGN KEY (ranch_id, cow_id)
        REFERENCES cows(ranch_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (ranch_id, requested_by)
        REFERENCES ranches_membership(ranch_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT analyses_capture_source_check
        CHECK (capture_source IN ('camera', 'gallery')),
    CONSTRAINT analyses_status_check
        CHECK (status IN ('created', 'uploaded', 'processing', 'completed', 'not_evaluable', 'failed')),
    CONSTRAINT analyses_predicted_bcs_range
        CHECK (predicted_bcs IS NULL OR predicted_bcs BETWEEN 1.00 AND 5.00),
    CONSTRAINT analyses_completed_score_check
        CHECK (status <> 'completed' OR predicted_bcs IS NOT NULL),
    CONSTRAINT analyses_completed_model_check
        CHECK (status <> 'completed' OR model_version IS NOT NULL),
    CONSTRAINT analyses_no_score_on_failure_check
        CHECK (status NOT IN ('not_evaluable', 'failed') OR predicted_bcs IS NULL),
    CONSTRAINT analyses_abstention_reason_check
        CHECK (status <> 'not_evaluable' OR abstention_reason IS NOT NULL),
    CONSTRAINT analyses_image_after_upload_check
        CHECK (status IN ('created', 'failed') OR image_s3_key IS NOT NULL)
);
CREATE INDEX analyses_cow_date_idx
    ON analyses (ranch_id, cow_id, created_at DESC);
CREATE INDEX analyses_ranch_status_idx
    ON analyses (ranch_id, status, created_at DESC);

-- 8. BCS FINAL confirmado al pulsar "Guardar en ficha".
-- No se crea una fila aqui si el analisis fallo o no fue guardado.
CREATE TABLE bcs_assessments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    bcs numeric(3,2) NOT NULL,
    assessed_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    notes text,
    ranch_id uuid NOT NULL,
    cow_id uuid NOT NULL,
    analysis_id uuid NOT NULL UNIQUE,
    reviewed_by uuid NOT NULL,
    FOREIGN KEY (ranch_id, cow_id)
        REFERENCES cows(ranch_id, id) ON DELETE RESTRICT,
    FOREIGN KEY (ranch_id, analysis_id, cow_id)
        REFERENCES analyses(ranch_id, id, cow_id) ON DELETE RESTRICT,
    FOREIGN KEY (ranch_id, reviewed_by)
        REFERENCES ranches_membership(ranch_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT bcs_assessments_bcs_range CHECK (bcs BETWEEN 1.00 AND 5.00)
);
CREATE INDEX bcs_assessments_cow_date_idx
    ON bcs_assessments (ranch_id, cow_id, assessed_at DESC);

-- Protege la regla: solo se guarda un BCS de un analisis completado.
CREATE FUNCTION require_completed_analysis() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM analyses a
        WHERE a.id = NEW.analysis_id
          AND a.ranch_id = NEW.ranch_id
          AND a.cow_id = NEW.cow_id
          AND a.status = 'completed'
    ) THEN
        RAISE EXCEPTION 'Solo se puede guardar el BCS de un analisis completado';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER bcs_assessments_completed_analysis
    BEFORE INSERT OR UPDATE
    ON bcs_assessments
    FOR EACH ROW EXECUTE FUNCTION require_completed_analysis();

COMMIT;
