/* Openbaar seizoensrapport: alleen te openen met de geheime link van de trainer (#token). */
(async () => {
  const el = document.getElementById('rp'), CFG = window.WW_CONFIG;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fail = t => { el.innerHTML = `<p class="msg">${esc(t)}</p>`; };
  const tok = location.hash.slice(1);
  if(!/^[A-Za-z0-9_-]{32,}$/.test(tok)) return fail('Deze link is niet compleet. Vraag de trainer om een nieuwe link.');
  history.replaceState(null, '', location.pathname + location.hash);
  let J;
  try{
    const r = await fetch(`${CFG.url}/rest/v1/rpc/team_report`, { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ tok }) });
    J = await r.json();
  }catch(e){ return fail('Geen verbinding. Probeer het later opnieuw.'); }
  if(!J || !J.team) return fail('Deze link werkt niet (meer). Vraag de trainer om een nieuwe link.');

  const SP = { voetbal11: ['⚽', 'Voetbal'], voetbal8: ['⚽', 'Voetbal 8x8'], voetbal6: ['⚽', 'Voetbal 6x6'], zaal: ['🥅', 'Zaalvoetbal'], hockey: ['🏑', 'Hockey'], handbal: ['🤾', 'Handbal'], basketbal: ['🏀', 'Basketbal'], korfbal: ['🧺', 'Korfbal'] };
  const POL = { opkomst: 'Wie traint, speelt', seizoen: 'Eerlijk over het seizoen', gelijk: 'Iedereen evenveel' };
  const st = J.settings || {}, sp = SP[st.sport] || SP.voetbal11, pol = st.policy || {};
  const nowKey = (() => { const d = new Date(), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return `${y}-W${String(w).padStart(2, '0')}`; })();
  const weeks = Object.entries(J.weeks || {}).filter(([k]) => k <= nowKey).sort(([a], [b]) => a < b ? -1 : 1);
  const players = (J.players || []).filter(p => p && p.id);
  const short = n => { const parts = String(n || '').trim().split(/\s+/); return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]; };

  const trWeeks = weeks.filter(([, w]) => w.att && Object.values(w.att).some(a => a && (a.di || a.do)));
  const games = weeks.filter(([, w]) => w.minutes && Object.keys(w.minutes).length);
  const rows = players.map(p => {
    let tr = 0; for(const [, w] of trWeeks){ const a = (w.att || {})[p.id]; if(a) tr += (a.di ? 1 : 0) + (a.do ? 1 : 0); }
    let min = 0, gp = 0; for(const [, w] of games){ const m = (w.minutes || {})[p.id] || 0; min += m; if(m > 0) gp++; }
    return { p, tr, trPct: trWeeks.length ? Math.round(100 * tr / (2 * trWeeks.length)) : null, min: Math.round(min), gp };
  });
  const avgMin = rows.reduce((n, r) => n + r.min, 0) / Math.max(1, rows.length);
  const fair = games.length && avgMin ? Math.max(0, Math.round(100 * (1 - rows.reduce((n, r) => n + Math.abs(r.min - avgMin), 0) / rows.length / avgMin))) : null;
  const opk = trWeeks.length ? Math.round(rows.reduce((n, r) => n + (r.trPct || 0), 0) / Math.max(1, rows.length)) : null;
  const low = games.length ? rows.filter(r => r.min < avgMin * 0.7).length : 0;
  const maxMin = Math.max(1, ...rows.map(r => r.min));
  rows.sort((a, b) => (+a.p.num || 99) - (+b.p.num || 99));

  const perWeek = trWeeks.slice(-12).map(([k, w]) => ({ k: k.split('-W')[1], v: Math.round(100 * players.reduce((n, p) => { const a = (w.att || {})[p.id]; return n + (a ? (a.di ? 1 : 0) + (a.do ? 1 : 0) : 0); }, 0) / Math.max(1, 2 * players.length)) }));
  const kpi = (v, l) => `<div class="kpi"><b>${v == null ? '–' : v}</b><span>${l}</span></div>`;

  document.title = `Seizoensrapport ${J.club} ${J.team}`;
  el.innerHTML = `
    <div class="brand"><img src="icons/icon.svg" alt="">Wisselwerk · seizoensrapport</div>
    <h1>${esc(J.club)} ${esc(J.team)}</h1>
    <p class="sub">${sp[0]} ${esc(sp[1])} · speeltijdregel: ${esc(POL[pol.mode] || POL.opkomst)}${pol.minPct ? `, minimaal ${+pol.minPct}% per wedstrijd` : ''} · bijgewerkt ${new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    <div class="kpis">${kpi(games.length, 'wedstrijden bijgehouden')}${kpi(opk == null ? null : opk + '%', 'gemiddelde trainingsopkomst')}${kpi(fair, 'eerlijkheidsscore (100 = iedereen evenveel)')}${kpi(games.length ? low : null, 'spelers met duidelijk minder speeltijd')}</div>
    ${perWeek.length > 1 ? `<div class="card"><h2>Trainingsopkomst per week</h2><p class="mini">Percentage van de selectie dat trainde (weeknummer).</p>
      <div class="chart">${perWeek.map(w => `<div style="height:${Math.max(2, w.v)}%" title="Week ${esc(w.k)}: ${w.v}%"><span>${esc(w.k)}</span></div>`).join('')}</div><div style="height:18px"></div></div>` : ''}
    <div class="card"><h2>Per speler</h2><p class="mini">Gemiddeld ${Math.round(avgMin)} minuten speeltijd per speler.${low ? ' Rood: minder dan 70% van het gemiddelde.' : ''}</p>
      <table><thead><tr><th></th><th>Speler</th><th class="hide-s">Training</th><th class="r">Opkomst</th><th class="hide-s">Speeltijd</th><th class="r">Minuten</th><th class="r">Wedstr.</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td class="num">${esc(r.p.num || '')}</td><td>${esc(short(r.p.name))}</td>
        <td class="hide-s"><div class="bar"><i style="width:${r.trPct || 0}%"></i></div></td><td class="r">${r.trPct == null ? '–' : r.trPct + '%'}</td>
        <td class="hide-s"><div class="bar min"><i style="width:${Math.round(100 * r.min / maxMin)}%"></i></div></td>
        <td class="r ${games.length && r.min < avgMin * 0.7 ? 'low' : ''}">${games.length ? r.min + "'" : '–'}</td><td class="r">${games.length ? r.gp : '–'}</td></tr>`).join('')}
      </tbody></table></div>
    <footer>Gemaakt met Wisselwerk: eerlijke opstellingen en speeltijd voor amateurteams. Alleen voornamen; geen contactgegevens of notities. Klopt er iets niet? Laat het de trainer weten.</footer>`;
})();
