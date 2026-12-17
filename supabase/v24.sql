-- =====================================================================
--  Wisselwerk 2.4 – meldingen, deellinks (rapport + agenda), geplande herinnering
-- =====================================================================

-- Pushabonnementen: ieder beheert alleen zijn eigen apparaten
create table if not exists public.push_subs (
  endpoint   text not null check (char_length(endpoint) between 10 and 1000),
  team_id    uuid not null references public.teams(id) on delete cascade,
  email      text not null,
  p256dh     text not null check (char_length(p256dh) < 200),
  auth       text not null check (char_length(auth) < 100),
  created_at timestamptz not null default now(),
  primary key (endpoint, team_id)
);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon;
drop policy if exists push_sel on public.push_subs;
create policy push_sel on public.push_subs for select to authenticated using (email = private.my_email());
drop policy if exists push_ins on public.push_subs;
create policy push_ins on public.push_subs for insert to authenticated with check (email = private.my_email() and private.is_member(team_id));
drop policy if exists push_upd on public.push_subs;
create policy push_upd on public.push_subs for update to authenticated using (email = private.my_email()) with check (email = private.my_email() and private.is_member(team_id));
drop policy if exists push_del on public.push_subs;
create policy push_del on public.push_subs for delete to authenticated using (email = private.my_email());

-- Deellink per team (seizoensrapport + agenda-abonnement). Alleen trainers maken of vernieuwen hem.
create table if not exists public.team_links (
  team_id    uuid primary key references public.teams(id) on delete cascade,
  token      text not null unique,
  created_at timestamptz not null default now()
);
alter table public.team_links enable row level security;
revoke all on public.team_links from anon;
drop policy if exists links_sel on public.team_links;
create policy links_sel on public.team_links for select to authenticated using (private.can_edit(team_id));

create or replace function public.team_link(t uuid, renew boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if not private.can_edit(t) then raise exception 'Alleen trainers'; end if;
  tok := encode(extensions.gen_random_bytes(18), 'hex');
  insert into team_links(team_id, token) values (t, tok)
    on conflict (team_id) do update set token = case when renew then excluded.token else team_links.token end,
                                       created_at = case when renew then now() else team_links.created_at end;
  return (select token from team_links where team_id = t);
end $$;
revoke execute on function public.team_link(uuid, boolean) from public, anon;
grant execute on function public.team_link(uuid, boolean) to authenticated;

-- Openbaar rapport via link: alleen selectie, aanwezigheid en instellingen (geen boetes, geen e-mailadressen)
create or replace function public.team_report(tok text) returns json
language sql stable security definer set search_path = public as $$
  -- Alleen wat het rapport nodig heeft: geen boetes, mails, eigenschappen of trainersnotities.
  select json_build_object('team', t.name, 'club', c.name,
    'players', (select coalesce(json_agg(json_build_object('id', p->>'id', 'name', p->>'name', 'num', p->'num', 'pos', p->>'pos')), '[]'::json)
                  from team_docs d, json_array_elements(d.v::json) p where d.team_id = t.id and d.key = 'players'),
    'weeks',   (select coalesce(json_object_agg(w.key, json_build_object('att', w.value->'att', 'minutes', w.value->'minutes', 'off', w.value->'off',
                  'opp', w.value#>'{game,opp}', 'ha', w.value#>'{game,ha}')), '{}'::json)
                  from team_docs d, json_each(d.v::json) w where d.team_id = t.id and d.key = 'att'),
    'settings',(select json_build_object('sport', s.v::json->'sport', 'policy', s.v::json->'policy')
                  from team_docs s where s.team_id = t.id and s.key = 'settings'))
  from team_links l join teams t on t.id = l.team_id join clubs c on c.id = t.club_id
  where char_length(tok) >= 32 and l.token = tok
$$;
revoke execute on function public.team_report(text) from public;
grant execute on function public.team_report(text) to anon, authenticated;

-- Geheimen voor de serverfuncties (VAPID-sleutels, cron-sleutel). Alleen service_role.
create table if not exists private.app_secrets (name text primary key, value text not null, created_at timestamptz not null default now());
revoke all on private.app_secrets from public, anon, authenticated;
create or replace function public.ww_secret(n text, newval text default null) returns text
language plpgsql security definer set search_path = private, public as $$
begin
  if newval is not null then insert into private.app_secrets(name, value) values (n, newval) on conflict (name) do nothing; end if;
  return (select value from private.app_secrets where name = n);
end $$;
revoke execute on function public.ww_secret(text, text) from public, anon, authenticated;
grant execute on function public.ww_secret(text, text) to service_role;

-- Spamrem: hoeveel meldingen een team per soort mag sturen
create table if not exists private.push_log (team_id uuid not null, kind text not null, at timestamptz not null default now());
create index if not exists push_log_idx on private.push_log(team_id, kind, at);
revoke all on private.push_log from public, anon, authenticated;
create or replace function public.ww_push_gate(t uuid, k text, per_hour int) returns boolean
language plpgsql security definer set search_path = private, public as $$
begin
  delete from private.push_log where at < now() - interval '2 days';
  if (select count(*) from private.push_log where team_id = t and kind = k and at > now() - interval '1 hour') >= per_hour then return false; end if;
  insert into private.push_log(team_id, kind) values (t, k);
  return true;
end $$;
revoke execute on function public.ww_push_gate(uuid, text, int) from public, anon, authenticated;
grant execute on function public.ww_push_gate(uuid, text, int) to service_role;

-- Geplande herinnering: donderdag 18:00 (wintertijd) aan spelers die nog niet hebben gereageerd
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
insert into private.app_secrets(name, value) values ('cron_secret', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (name) do nothing;
select cron.unschedule(jobid) from cron.job where jobname = 'ww-herinnering';
select cron.schedule('ww-herinnering', '0 17 * * 4', $cron$
  select net.http_post(
    url := 'https://yihlqyhhnfrkkoovjfgl.supabase.co/functions/v1/ww-cron',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from private.app_secrets where name = 'cron_secret')),
    body := '{"action":"remind"}'::jsonb)
$cron$);
