/*
# Smart Fridge: create fridge_items and fridge_reminders tables

1. New Tables
- `fridge_items` — every product currently in the fridge.
  - `id` (uuid, primary key) — unique item.
  - `name` (text, not null) — display name, e.g. "Greek Yogurt".
  - `category` (text, not null) — one of the fixed categories: fruits, veggies,
    packed_items, greens, drinks, chocolates, ice_cream, meat, cooked.
  - `quantity` (numeric, default 1) — how many / how much.
  - `unit` (text, default 'pcs') — pcs, g, ml, pack...
  - `expiry_date` (date, nullable) — best-before / expiry date shown to the user.
  - `added_at` (timestamptz, default now()) — when the item was put in.
  - `cooked_at` (timestamptz, nullable) — set only for cooked food; the app warns
    after SAFE_HOURS (default 48h) and shows remaining safe time.
  - `note` (text, nullable) — user note ("leftover pasta with sauce").
  - `reminder_at` (timestamptz, nullable) — when the user wants to be reminded.
  - `created_at`, `updated_at` (timestamptz).
- `fridge_reminders` — reminders tied to an item (nullable item) so they can be
  listed and dismissed independently of the item row.
  - `id` (uuid, primary key).
  - `item_id` (uuid, nullable FK to fridge_items, ON DELETE CASCADE).
  - `title` (text, not null) — reminder text, e.g. "Use leftover rice tonight".
  - `due_at` (timestamptz, not null) — when it should fire.
  - `done` (boolean, default false) — dismissed/completed.
  - `created_at` (timestamptz).

2. Security
- Single-tenant app (no sign-in), data intentionally shared across the household.
- RLS enabled on both tables; policies `TO anon, authenticated` allow full CRUD
  with `USING/WITH CHECK (true)` — documented as intentionally public data.
- Explicit GRANTs for anon + authenticated (SELECT/INSERT/UPDATE/DELETE), matching
  the policies, so the Data API can reach the tables.
- Index on `fridge_items(category)` and `fridge_reminders(due_at)` for list queries.
*/

CREATE TABLE IF NOT EXISTS fridge_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  quantity numeric NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'pcs',
  expiry_date date,
  added_at timestamptz NOT NULL DEFAULT now(),
  cooked_at timestamptz,
  note text,
  reminder_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fridge_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid REFERENCES fridge_items(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_at timestamptz NOT NULL,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fridge_items_category ON fridge_items(category);
CREATE INDEX IF NOT EXISTS idx_fridge_reminders_due_at ON fridge_reminders(due_at);

ALTER TABLE fridge_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE fridge_reminders ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON fridge_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON fridge_reminders TO anon, authenticated;

DROP POLICY IF EXISTS "fridge_items_select" ON fridge_items;
CREATE POLICY "fridge_items_select" ON fridge_items
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "fridge_items_insert" ON fridge_items;
CREATE POLICY "fridge_items_insert" ON fridge_items
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "fridge_items_update" ON fridge_items;
CREATE POLICY "fridge_items_update" ON fridge_items
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "fridge_items_delete" ON fridge_items;
CREATE POLICY "fridge_items_delete" ON fridge_items
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "fridge_reminders_select" ON fridge_reminders;
CREATE POLICY "fridge_reminders_select" ON fridge_reminders
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "fridge_reminders_insert" ON fridge_reminders;
CREATE POLICY "fridge_reminders_insert" ON fridge_reminders
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "fridge_reminders_update" ON fridge_reminders;
CREATE POLICY "fridge_reminders_update" ON fridge_reminders
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "fridge_reminders_delete" ON fridge_reminders;
CREATE POLICY "fridge_reminders_delete" ON fridge_reminders
FOR DELETE TO anon, authenticated USING (true);
