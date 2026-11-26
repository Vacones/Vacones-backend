BEGIN;
SELECT pg_advisory_xact_lock(hashtext('vacones-ranch-invitations-v1'));

CREATE TABLE IF NOT EXISTS ranch_invitations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ranch_id uuid NOT NULL REFERENCES ranches(id) ON DELETE RESTRICT,
    invited_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    invited_by uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('manager', 'worker', 'viewer')),
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at timestamptz NOT NULL DEFAULT now(),
    responded_at timestamptz,
    FOREIGN KEY (ranch_id, invited_by)
        REFERENCES ranches_membership(ranch_id, user_id) ON DELETE RESTRICT,
    CONSTRAINT invitation_response_time CHECK (
        (status = 'pending' AND responded_at IS NULL) OR
        (status <> 'pending' AND responded_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS ranch_invitations_one_pending_per_user
    ON ranch_invitations (ranch_id, invited_user_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS ranch_invitations_inbox
    ON ranch_invitations (invited_user_id, created_at DESC) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS ranch_invitations_ranch
    ON ranch_invitations (ranch_id, created_at DESC);

COMMIT;
