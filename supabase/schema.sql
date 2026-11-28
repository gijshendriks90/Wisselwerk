-- =====================================================================
--  Wisselwerk – database en beveiligingsregels
--  Plak dit in Supabase → SQL Editor → New query → Run.
--  Je kunt het veilig opnieuw draaien: bestaande data blijft staan.
-- =====================================================================


-- ---------- Tabellen ----------
create table if not exists public.clubs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 80),
  created_at  timestamptz not null default now()
);

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  club_id     uuid not null references public.clubs(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  claim_open  boolean not null default false,   -- alleen voor de eerste import: wie als eerste inlogt wordt beheerder
  created_at  timestamptz not null default now()
);

-- clubbeheerders: mogen teams aanmaken en zijn trainer van elk team in de club
create table if not exists public.club_admins (
  club_id     uuid not null references public.clubs(id) on delete cascade,
  email       text not null check (email = lower(email) and position('@' in email) > 1),
  created_at  timestamptz not null default now(),
  primary key (club_id, email)
);

-- leden van een team: trainers en spelers. Inloggen gaat met dit e-mailadres.
create table if not exists public.members (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams(id) on delete cascade,
  email       text not null check (email = lower(email) and position('@' in email) > 1),
  role        text not null check (role in ('trainer','speler')),
  name        text check (char_length(name) <= 40),
  player_id   text check (char_length(player_id) <= 20),   -- koppelt een speler-account aan een speler uit de selectie
  created_at  timestamptz not null default now(),
  unique (team_id, email)
);

-- de teamgegevens zelf (selectie, aanwezigheid, keepers, instellingen, boetes) als JSON-documenten
create table if not exists public.team_docs (
  team_id     uuid not null references public.teams(id) on delete cascade,
  key         text not null check (key in ('players','att','kept','settings','fines')),
  v           text not null check (octet_length(v) < 2000000),
  t           bigint,
  updated_at  timestamptz not null default now(),
  updated_by  text,
  primary key (team_id, key)
);

-- "Kom je zondag?" – antwoorden van spelers zelf
create table if not exists public.availability (
  team_id     uuid not null references public.teams(id) on delete cascade,
  week        text not null check (week ~ '^\d{4}-W\d{2}$'),
  player_id   text not null check (char_length(player_id) <= 20),
  status      text not null check (status in ('ja','nee')),
  updated_at  timestamptz not null default now(),
  updated_by  text,
  primary key (team_id, week, player_id)
);

create index if not exists members_email_idx on public.members(email);
create index if not exists club_admins_email_idx on public.club_admins(email);

-- ---------- Hulpfuncties (gebruikt door de beveiligingsregels) ----------
-- In een apart schema 'private', zodat ze niet via de API aan te roepen zijn.
create schema if not exists private;
grant usage on schema private to authenticated;
create or replace function private.my_email() returns text
language sql stable set search_path = public as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

-- rol van de ingelogde gebruiker in een team: 'admin', 'trainer', 'speler' of null
create or replace function private.team_role(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select 'admin' from teams tm join club_admins a on a.club_id = tm.club_id
       where tm.id = t and a.email = private.my_email() and private.my_email() <> '' limit 1),
    (select m.role from members m
       where m.team_id = t and m.email = private.my_email() and private.my_email() <> '' limit 1)
  )
$$;

create or replace function private.can_edit(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(private.team_role(t) in ('admin','trainer'), false)
$$;

create or replace function private.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select private.team_role(t) is not null
$$;

create or replace function private.is_club_admin(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from club_admins where club_id = c and email = private.my_email() and private.my_email() <> '')
$$;

create or replace function private.my_player(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select player_id from members
   where team_id = t and email = private.my_email() and role = 'speler' and private.my_email() <> '' limit 1
$$;

create or replace function private.touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := private.my_email();
  return new;
end $$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

drop trigger if exists team_docs_touch on public.team_docs;
create trigger team_docs_touch before insert or update on public.team_docs
  for each row execute function private.touch();
drop trigger if exists availability_touch on public.availability;
create trigger availability_touch before insert or update on public.availability
  for each row execute function private.touch();

-- ---------- Beveiligingsregels (Row Level Security) ----------
alter table public.clubs        enable row level security;
alter table public.teams        enable row level security;
alter table public.club_admins  enable row level security;
alter table public.members      enable row level security;
alter table public.team_docs    enable row level security;
alter table public.availability enable row level security;

revoke all on public.clubs, public.teams, public.club_admins, public.members, public.team_docs, public.availability from anon;

-- clubs: zichtbaar voor beheerders en teamleden; aanmaken alleen via create_club()
drop policy if exists clubs_select on public.clubs;
create policy clubs_select on public.clubs for select to authenticated
  using (private.is_club_admin(id) or exists(select 1 from teams t where t.club_id = clubs.id and private.is_member(t.id)));
drop policy if exists clubs_update on public.clubs;
create policy clubs_update on public.clubs for update to authenticated
  using (private.is_club_admin(id)) with check (private.is_club_admin(id));

-- teams: leden zien hun team, clubbeheerders beheren de teams van hun club
drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams for select to authenticated
  using (private.is_member(id) or private.is_club_admin(club_id));
drop policy if exists teams_insert on public.teams;
create policy teams_insert on public.teams for insert to authenticated
  with check (private.is_club_admin(club_id) and claim_open = false);
drop policy if exists teams_update on public.teams;
create policy teams_update on public.teams for update to authenticated
  using (private.is_club_admin(club_id)) with check (private.is_club_admin(club_id) and claim_open = false);
drop policy if exists teams_delete on public.teams;
create policy teams_delete on public.teams for delete to authenticated
  using (private.is_club_admin(club_id));

-- clubbeheerders: alleen beheerders zien en wijzigen elkaar
drop policy if exists admins_select on public.club_admins;
create policy admins_select on public.club_admins for select to authenticated
  using (private.is_club_admin(club_id));
drop policy if exists admins_insert on public.club_admins;
create policy admins_insert on public.club_admins for insert to authenticated
  with check (private.is_club_admin(club_id));
drop policy if exists admins_delete on public.club_admins;
create policy admins_delete on public.club_admins for delete to authenticated
  using (private.is_club_admin(club_id) and email <> private.my_email());   -- jezelf verwijderen kan niet

-- leden: trainers beheren hun team; een speler ziet alleen zijn eigen regel (geen e-mailadressen van anderen)
drop policy if exists members_select on public.members;
create policy members_select on public.members for select to authenticated
  using (private.can_edit(team_id) or email = private.my_email());
drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated
  with check (private.can_edit(team_id));
drop policy if exists members_update on public.members;
create policy members_update on public.members for update to authenticated
  using (private.can_edit(team_id)) with check (private.can_edit(team_id));
drop policy if exists members_delete on public.members;
create policy members_delete on public.members for delete to authenticated
  using (private.can_edit(team_id));

-- teamgegevens: iedereen in het team leest mee (behalve de boetepot), alleen trainers schrijven
drop policy if exists docs_select on public.team_docs;
create policy docs_select on public.team_docs for select to authenticated
  using (private.can_edit(team_id) or (private.is_member(team_id) and key <> 'fines'));
drop policy if exists docs_insert on public.team_docs;
create policy docs_insert on public.team_docs for insert to authenticated
  with check (private.can_edit(team_id));
drop policy if exists docs_update on public.team_docs;
create policy docs_update on public.team_docs for update to authenticated
  using (private.can_edit(team_id)) with check (private.can_edit(team_id));

-- afmeldingen: trainers zien en wijzigen alles, een speler alleen zijn eigen antwoord
drop policy if exists avail_select on public.availability;
create policy avail_select on public.availability for select to authenticated
  using (private.can_edit(team_id) or player_id = private.my_player(team_id));
drop policy if exists avail_insert on public.availability;
create policy avail_insert on public.availability for insert to authenticated
  with check (private.can_edit(team_id) or player_id = private.my_player(team_id));
drop policy if exists avail_update on public.availability;
create policy avail_update on public.availability for update to authenticated
  using (private.can_edit(team_id) or player_id = private.my_player(team_id))
  with check (private.can_edit(team_id) or player_id = private.my_player(team_id));

-- ---------- Functies die de app aanroept ----------
-- alle teams van de ingelogde gebruiker, met zijn rol
create or replace function public.my_teams()
returns table(team_id uuid, team_name text, club_id uuid, club_name text, role text, player_id text, my_name text)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, c.id, c.name, private.team_role(t.id), m.player_id, m.name
    from teams t
    join clubs c on c.id = t.club_id
    left join members m on m.team_id = t.id and m.email = private.my_email()
   where private.my_email() <> ''
     and (m.id is not null or exists(select 1 from club_admins a where a.club_id = t.club_id and a.email = private.my_email()))
   order by c.name, t.name
$$;

-- nieuwe club + eerste team; de maker wordt clubbeheerder en trainer
create or replace function public.create_club(club_name text, team_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare e text := private.my_email(); c uuid; t uuid;
begin
  if e = '' then raise exception 'Niet ingelogd'; end if;
  if (select count(*) from club_admins where email = e) >= 3 then
    raise exception 'Je beheert al 3 clubs';
  end if;
  insert into clubs(name) values (trim(club_name)) returning id into c;
  insert into club_admins(club_id, email) values (c, e);
  insert into teams(club_id, name) values (c, trim(team_name)) returning id into t;
  insert into members(team_id, email, role, name) values (t, e, 'trainer', split_part(e, '@', 1));
  return t;
end $$;

-- eenmalig: de eerste die inlogt na de import wordt beheerder van het geïmporteerde team
create or replace function public.claim_team() returns int
language plpgsql security definer set search_path = public as $$
declare e text := private.my_email(); n int := 0; r record;
begin
  if e = '' then return 0; end if;
  for r in select id, club_id from teams where claim_open for update loop
    insert into club_admins(club_id, email) values (r.club_id, e) on conflict do nothing;
    insert into members(team_id, email, role, name) values (r.id, e, 'trainer', split_part(e, '@', 1))
      on conflict (team_id, email) do nothing;
    update teams set claim_open = false where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public.my_teams(), public.create_club(text, text), public.claim_team() from public, anon;
grant  execute on function public.my_teams(), public.create_club(text, text), public.claim_team() to authenticated;

-- ---------- Live bijwerken (realtime) ----------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'team_docs') then
    alter publication supabase_realtime add table public.team_docs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'availability') then
    alter publication supabase_realtime add table public.availability;
  end if;
end $$;
