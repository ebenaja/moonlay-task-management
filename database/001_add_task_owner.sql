-- Add per-account task ownership while preserving all existing task rows.
-- In the current verified dataset, existing tasks belong to Account A (user id 1).
-- Review the pre-migration SELECT below before executing this script.

-- PRE-CHECK (run separately first):
-- SELECT id, title, assignee_id FROM tasks ORDER BY id;
-- SELECT id, full_name FROM users ORDER BY id;

BEGIN;

ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS owner_id INTEGER;

-- Existing rows were created in the original single-account workspace.
-- Assign them to the original owner, Eben Manurung (users.id = 1).
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM tasks WHERE owner_id IS NULL)
       AND NOT EXISTS (SELECT 1 FROM users WHERE id = 1) THEN
        RAISE EXCEPTION
            'Cannot migrate existing tasks: expected original owner users.id = 1 was not found.';
    END IF;
END $$;

UPDATE tasks
SET owner_id = 1
WHERE owner_id IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_tasks_owner_id_users'
          AND conrelid = 'tasks'::regclass
    ) THEN
        ALTER TABLE tasks
            ADD CONSTRAINT fk_tasks_owner_id_users
            FOREIGN KEY (owner_id)
            REFERENCES users(id)
            ON DELETE RESTRICT;
    END IF;
END $$;

ALTER TABLE tasks
    ALTER COLUMN owner_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS ix_tasks_owner_id ON tasks(owner_id);

COMMIT;

-- POST-CHECK:
-- SELECT id, owner_id, assignee_id, title FROM tasks ORDER BY id;
