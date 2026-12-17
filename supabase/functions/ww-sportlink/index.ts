// Wedstrijdprogramma ophalen uit Sportlink (KNVB Club.Dataservice) met de client-ID van de club. Alleen trainers.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { URL_, ANON, cors, json } from './team.ts';

const pick = (o: any, ks: string[]) => { for (const k of ks) if (o && o[k] != null && o[k] !== '') return String(o[k]); return ''; };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } }, auth: { persistSession: false } });
    const { data: teams } = await user.rpc('my_teams');
    const t = (teams || []).find((x: any) => x.team_id === body.team_id);
    if (!t || !(t.role === 'admin' || t.role === 'trainer')) return json({ error: 'alleen trainers' }, 403);
    const cid = String(body.client_id || '').trim();
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(cid)) return json({ error: 'Vul een geldige Sportlink client-ID in' }, 400);
    const u = new URL('https://data.sportlink.com/programma');
    u.searchParams.set('client_id', cid); u.searchParams.set('aantaldagen', '120'); u.searchParams.set('eigenwedstrijden', 'JA');
    u.searchParams.set('gebruiklokaleteamgegevens', 'NEE'); u.searchParams.set('sorteervolgorde', 'datum-team-tijd');
    const r = await fetch(u, { headers: { Accept: 'application/json' } });
    if (!r.ok) return json({ error: `Sportlink gaf foutcode ${r.status}. Klopt de client-ID?` }, 502);
    const raw = await r.json();
    const list = (Array.isArray(raw) ? raw : raw.items || raw.wedstrijden || []).map((m: any) => {
      const dt = pick(m, ['wedstrijddatum', 'datumopgemaakt', 'datum']);
      const iso = /^\d{4}-\d{2}-\d{2}/.test(dt) ? dt.slice(0, 10) : '';
      const time = pick(m, ['aanvangstijd', 'tijd']) || (/T(\d{2}:\d{2})/.exec(dt)?.[1] || '');
      return { date: iso, time: time.slice(0, 5), home: pick(m, ['thuisteam', 'thuisteamclubnaam']), away: pick(m, ['uitteam', 'uitteamclubnaam']),
        team: pick(m, ['teamnaam', 'eigenteam', 'teamomschrijving']), loc: [pick(m, ['accommodatie', 'veld']), pick(m, ['plaats'])].filter(Boolean).join(', '),
        code: pick(m, ['wedstrijdcode', 'wedstrijdnummer']) };
    }).filter((m: any) => m.date);
    return json({ matches: list });
  } catch (e) { return json({ error: 'Ophalen lukte niet: ' + String(e) }, 500); }
});
