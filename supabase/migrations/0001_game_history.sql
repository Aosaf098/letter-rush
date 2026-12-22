-- Letter Rush: saved games (Milestone 5).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
--
-- One row per signed-in player per finished game. A row holds the game's
-- date, settings and final standings (nicknames only), plus that player's own
-- rounds: letter, answers with their status, and points.
--
-- Only the game server writes rows (with the secret key, which bypasses
-- row-level security). Players can read only their own rows. Deleting an
-- account deletes its rows (on delete cascade).

create table public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  room_code text not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  settings jsonb not null,
  standings jsonb not null,
  my_seat_id text not null,
  my_place int not null,
  my_total int not null,
  rounds jsonb not null,
  -- Saving the same game twice for a player is harmless.
  unique (user_id, room_code, started_at)
);

-- History lists a player's games newest first.
create index game_history_user_ended on public.game_history (user_id, ended_at desc);

alter table public.game_history enable row level security;

-- Signed-in players read their own games. There are deliberately no insert,
-- update or delete policies: nobody but the server can write.
create policy "read own games" on public.game_history
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- The publishable (anon) key and signed-in players may only read.
revoke insert, update, delete on public.game_history from anon, authenticated;
