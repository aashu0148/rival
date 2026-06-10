CREATE TYPE task_activity_action AS ENUM ('created', 'updated', 'deleted', 'status_changed');

CREATE TABLE task_activities (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id     UUID NOT NULL,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action      task_activity_action NOT NULL,
  changes     JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX task_activities_task_idx ON task_activities (task_id, created_at DESC);
