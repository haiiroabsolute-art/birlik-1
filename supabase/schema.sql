-- Birlik: таблицы, триггер и RLS. Запустить целиком в Supabase → SQL Editor.
create table public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text,
  role text not null default 'student' check (role in ('student','parent')),
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now());

create table public.applications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  club_name text not null, student_name text not null, parent_phone text not null, comment text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now());
create unique index applications_unique on public.applications(user_id, club_name, student_name);

-- Профиль создаётся автоматически при регистрации
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,full_name,role,phone) values(
    new.id, new.email, new.raw_user_meta_data->>'full_name',
    case when new.raw_user_meta_data->>'role'='parent' then 'parent' else 'student' end,
    new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql security definer stable set search_path=public as $$
  select coalesce((select is_admin from public.profiles where id=auth.uid()), false) $$;

-- Статус меняет только админ; владельца заявки менять нельзя
create function public.guard_application() returns trigger
language plpgsql as $$
begin
  new.user_id:=old.user_id; new.created_at:=old.created_at;
  if new.status is distinct from old.status and not public.is_admin() then
    raise exception 'Статус может менять только администратор';
  end if;
  return new;
end $$;
create trigger guard_application before update on public.applications
  for each row execute function public.guard_application();

-- Права: is_admin пользователь изменить не может (нет права на колонку)
revoke all on public.profiles, public.applications from anon, authenticated;
grant select on public.profiles to authenticated;
grant update(full_name, role, phone) on public.profiles to authenticated;
grant select, insert, delete on public.applications to authenticated;
grant update(club_name, student_name, parent_phone, comment, status) on public.applications to authenticated;

alter table public.profiles enable row level security;
alter table public.applications enable row level security;

create policy "profiles: свой" on public.profiles for select using (id=auth.uid());
create policy "profiles: админ видит все" on public.profiles for select using (public.is_admin());
create policy "profiles: правка своего" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid());

create policy "apps: свои" on public.applications for select using (user_id=auth.uid());
create policy "apps: админ видит все" on public.applications for select using (public.is_admin());
create policy "apps: создать свою" on public.applications for insert with check (user_id=auth.uid() and status='pending');
create policy "apps: правка своей" on public.applications for update using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "apps: админ меняет статус" on public.applications for update using (public.is_admin()) with check (public.is_admin());
create policy "apps: удалить свою" on public.applications for delete using (user_id=auth.uid());
