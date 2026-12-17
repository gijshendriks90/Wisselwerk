// Gedeelde logica: wie krijgt welke melding, en het versturen zelf.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { sendPush, generateVapidKeys } from './webpush.ts';

export const URL_ = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
export const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
export const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
export const APP = 'https://wissel-werk.vercel.app';
export const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
export const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear();
  return y + '-W' + String(Math.ceil(((+t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0');
}
export function sundayOf(week: string) {
  const [y, w] = week.split('-W').map(Number);
  const jan4 = new Date(Date.UTC(y, 0, 4)); const mon = new Date(jan4); mon.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (w - 1) * 7);
  const sun = new Date(mon); sun.setUTCDate(mon.getUTCDate() + 6); return sun;
}
const MAAND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export const fmtDay = (d: Date) => `${d.getUTCDate()} ${MAAND[d.getUTCMonth()]}`;

export async function vapid() {
  let pub = (await admin.rpc('ww_secret', { n: 'vapid_public' })).data as string | null;
  let prv = (await admin.rpc('ww_secret', { n: 'vapid_private' })).data as string | null;
  if (!pub || !prv) {
    const k = await generateVapidKeys();
    await admin.rpc('ww_secret', { n: 'vapid_private', newval: k.privateJwk });
    await admin.rpc('ww_secret', { n: 'vapid_public', newval: k.publicKey });
    pub = (await admin.rpc('ww_secret', { n: 'vapid_public' })).data; prv = (await admin.rpc('ww_secret', { n: 'vapid_private' })).data;
  }
  return { publicKey: pub!, privateJwk: prv!, subject: APP };
}

async function docs(teamId: string) {
  const { data } = await admin.from('team_docs').select('key,v').eq('team_id', teamId).in('key', ['players', 'att']);
  const o: Record<string, any> = {}; (data || []).forEach((r: any) => { try { o[r.key] = JSON.parse(r.v); } catch { /* */ } });
  return { players: (o.players || []) as any[], att: (o.att || {}) as Record<string, any> };
}

// kind: lineup (iedereen), afmelding (trainers), remind (spelers zonder antwoord), match (iedereen)
export async function notifyTeam(teamId: string, kind: string, opts: { week?: string; playerId?: string; except?: string }) {
  const week = opts.week || isoWeek();
  const { data: team } = await admin.from('teams').select('id,name,club_id').eq('id', teamId).single();
  if (!team) return { sent: 0, reason: 'geen team' };
  const [{ data: mem }, { data: adm }, d] = await Promise.all([
    admin.from('members').select('email,role,player_id').eq('team_id', teamId),
    admin.from('club_admins').select('email').eq('club_id', team.club_id),
    docs(teamId),
  ]);
  const members = (mem || []) as any[];
  const trainers = new Set([...members.filter(m => m.role === 'trainer').map(m => m.email), ...(adm || []).map((a: any) => a.email)]);
  const w = d.att[week] || {}; const g = w.game || {};
  const when = `zo ${fmtDay(sundayOf(week))}`;
  const match = g.opp ? `${g.ha === 'uit' ? 'uit bij' : 'thuis tegen'} ${g.opp}` : '';
  let to: string[] = []; let msg: any;
  if (kind === 'lineup') {
    to = [...new Set([...members.map(m => m.email), ...trainers])];
    msg = { title: 'De opstelling staat klaar', body: [team.name, match, when, g.meet ? 'verzamelen ' + g.meet : ''].filter(Boolean).join(' · '), url: '/#opstelling', tag: 'lineup-' + week };
  } else if (kind === 'afmelding') {
    const p = d.players.find(x => x.id === opts.playerId);
    to = [...trainers];
    msg = { title: `${p ? p.name : 'Een speler'} kan ${when} niet`, body: `${team.name}${match ? ' · ' + match : ''} · afgemeld in Wisselwerk`, url: '/#aanwezigheid', tag: 'af-' + week + '-' + opts.playerId };
  } else if (kind === 'remind') {
    if (!g.opp) return { sent: 0, reason: 'geen wedstrijd deze week' };
    const { data: av } = await admin.from('availability').select('player_id').eq('team_id', teamId).eq('week', week);
    const answered = new Set((av || []).map((a: any) => a.player_id));
    const off = w.off || {};
    to = members.filter(m => m.role === 'speler' && m.player_id && !answered.has(m.player_id) && !off[m.player_id]).map(m => m.email);
    msg = { title: 'Kom je zondag?', body: `${team.name} · ${match} · ${when}${g.time ? ' om ' + g.time : ''}. Tik om te laten weten of je komt.`, url: '/', tag: 'remind-' + week };
  } else return { sent: 0, reason: 'onbekend' };
  to = to.filter(e => e && e !== opts.except);
  if (!to.length) return { sent: 0, reason: 'niemand om te melden' };
  const { data: subs } = await admin.from('push_subs').select('endpoint,p256dh,auth').eq('team_id', teamId).in('email', to);
  if (!subs || !subs.length) return { sent: 0, reason: 'nog niemand heeft meldingen aangezet', recipients: to.length };
  const v = await vapid();
  let sent = 0; const dead: string[] = [];
  await Promise.all(subs.map(async (s: any) => {
    try {
      const st = await sendPush(s, msg, v, kind === 'remind' ? 'normal' : 'high');
      if (st >= 200 && st < 300) sent++; else if (st === 404 || st === 410) dead.push(s.endpoint);
    } catch { /* netwerkfout: volgende keer opnieuw */ }
  }));
  if (dead.length) await admin.from('push_subs').delete().in('endpoint', dead);
  return { sent, devices: subs.length, removed: dead.length };
}
