create table public.explanations (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  text text not null,
  saved_at timestamptz not null default now(),
  revision integer not null default 1,
  primary key (user_id, lesson_id)
);

alter table public.explanations enable row level security;
revoke all on public.explanations from anon;
grant select, insert, update on public.explanations to authenticated;

create policy "Users can read their explanations"
  on public.explanations for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can insert their explanations"
  on public.explanations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their explanations"
  on public.explanations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
