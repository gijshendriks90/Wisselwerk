// Geplande herinnering (pg_cron, donderdag): "Kom je zondag?" naar spelers die nog niet reageerden.
import { admin, json, notifyTeam } from './team.ts';

Deno.serve(async (req) => {
  const secret = (await admin.rpc('ww_secret', { n: 'cron_secret' })).data;
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ error: 'nee' }, 401);
  const { data: teams } = await admin.from('teams').select('id');
  const out: any[] = [];
  for (const t of teams || []) out.push({ team: t.id, ...(await notifyTeam(t.id, 'remind', {})) });
  return json({ ok: true, teams: out.length, sent: out.reduce((n, x) => n + (x.sent || 0), 0) });
});
