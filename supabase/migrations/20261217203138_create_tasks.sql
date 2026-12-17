create type public.task_status as enum ('todo', 'completed');
create type public.task_priority as enum ('low', 'medium', 'high');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  -- Filled in by the database from the caller's token, never by the client.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  -- A calendar day, not a moment in time, so it has no timezone.
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Serves the main query: one user's tasks, newest first.
create index tasks_user_id_created_at_idx on public.tasks (user_id, created_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Access has two layers. Grants decide which operations and columns a role can
-- touch; the policies below decide which rows.
revoke all on public.tasks from anon, authenticated;
grant select, delete on public.tasks to authenticated;
grant insert (title, description, status, priority, deadline) on public.tasks to authenticated;
grant update (title, description, status, priority, deadline) on public.tasks to authenticated;

alter table public.tasks enable row level security;

-- (select auth.uid()) is evaluated once per query instead of once per row.
create policy "Users can view their own tasks"
  on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
  on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
  on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
  on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);
