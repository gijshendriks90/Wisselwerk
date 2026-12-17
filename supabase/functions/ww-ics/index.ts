// Agenda-abonnement (iCal) via de deellink van het team. Werkt in Apple Agenda, Google Agenda en Outlook.
import { admin, sundayOf } from './team.ts';

const esc = (s: string) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const pad = (n: number) => String(n).padStart(2, '0');
const VTZ = ['BEGIN:VTIMEZONE', 'TZID:Europe/Amsterdam',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];

Deno.serve(async (req) => {
  const tok = new URL(req.url).searchParams.get('t') || '';
  const { data } = await admin.rpc('team_report', { tok });
  if (!data) return new Response('Link ongeldig of vernieuwd', { status: 404 });
  let att: Record<string, any> = {}; try { att = JSON.parse(data.att || '{}'); } catch { /* */ }
  const now = new Date(); const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wisselwerk//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(data.team + ' · ' + data.club)}`, 'X-WR-TIMEZONE:Europe/Amsterdam', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', ...VTZ];
  for (const [week, w] of Object.entries(att)) {
    const g = (w as any)?.game; if (!g || !g.opp || !/^\d{1,2}:\d{2}$/.test(g.time || '')) continue;
    const d = sundayOf(week); const [h, m] = g.time.split(':').map(Number);
    const ds = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
    const endH = h + 2;
    lines.push('BEGIN:VEVENT', `UID:${week}-${tok.slice(0, 8)}@wisselwerk`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Amsterdam:${ds}T${pad(h)}${pad(m)}00`, `DTEND;TZID=Europe/Amsterdam:${ds}T${pad(Math.min(endH, 23))}${pad(m)}00`,
      `SUMMARY:${esc(`${data.team}: ${g.ha === 'uit' ? 'uit bij' : 'thuis tegen'} ${g.opp}`)}`,
      g.loc ? `LOCATION:${esc(g.loc)}` : '', `DESCRIPTION:${esc((g.meet ? 'Verzamelen ' + g.meet + '. ' : '') + 'Opstelling in Wisselwerk: https://wissel-werk.vercel.app')}`,
      ...(g.meet && /^\d{1,2}:\d{2}$/.test(g.meet) ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Verzamelen', 'TRIGGER:-PT1H', 'END:VALARM'] : []),
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.filter(Boolean).join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'max-age=900', 'Access-Control-Allow-Origin': '*' } });
});
