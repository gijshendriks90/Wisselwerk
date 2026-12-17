// Meldingen: publieke sleutel ophalen en berichten naar het team sturen. Alleen voor ingelogde teamleden.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { URL_, ANON, admin, cors, json, notifyTeam, vapid } from './team.ts';

const LIMIT: Record<string, number> = { lineup: 6, remind: 3, afmelding: 60 };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'key') return json({ key: (await vapid()).publicKey });
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } }, auth: { persistSession: false } });
    const { data: teams, error } = await user.rpc('my_teams');
    if (error) return json({ error: 'niet ingelogd' }, 401);
    const t = (teams || []).find((x: any) => x.team_id === body.team_id);
    if (!t) return json({ error: 'geen lid van dit team' }, 403);
    const trainer = t.role === 'admin' || t.role === 'trainer';
    const kind = String(body.kind || '');
    if (!(kind in LIMIT)) return json({ error: 'onbekende melding' }, 400);
    if ((kind === 'lineup' || kind === 'remind') && !trainer) return json({ error: 'alleen trainers' }, 403);
    let playerId: string | undefined;
    if (kind === 'afmelding') playerId = trainer ? String(body.player_id || '') : t.player_id;
    if (kind === 'afmelding' && !playerId) return json({ error: 'geen speler' }, 400);
    const { data: allowed } = await admin.rpc('ww_push_gate', { t: body.team_id, k: kind, per_hour: LIMIT[kind] });
    if (!allowed) return json({ error: 'te veel meldingen, probeer het later opnieuw' }, 429);
    const { data: { user: u } } = await user.auth.getUser();
    const week = /^\d{4}-W\d{2}$/.test(body.week || '') ? body.week : undefined;
    return json(await notifyTeam(body.team_id, kind, { week, playerId, except: u?.email?.toLowerCase() }));
  } catch (e) { return json({ error: String(e) }, 500); }
});
