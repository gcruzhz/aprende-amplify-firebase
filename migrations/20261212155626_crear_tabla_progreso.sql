-- crear tabla progreso: avance de cada usuario, solo visible para su dueño
create table public.progreso (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  leccion_id text not null,
  xp int not null default 0,
  completada boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (owner_id, leccion_id)
);
create index progreso_owner_id_idx on public.progreso (owner_id);
alter table public.progreso enable row level security;
create policy "progreso_select_own" on public.progreso for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "progreso_insert_own" on public.progreso for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "progreso_update_own" on public.progreso for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "progreso_delete_own" on public.progreso for delete
  to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.progreso to authenticated;
