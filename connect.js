/* Wisselwerk 2.4: meldingen (stap 2), koppelingen (stap 4) en club (stap 5).
   Wordt na app.js geladen en gebruikt de gedeelde app-functies (state, changed, ensureWeek, ...). */
(() => {
const sb = WW.sb, CFG = window.WW_CONFIG;
const $c = s => document.querySelector(s);
const isTrainer = () => WW.role === 'trainer' || WW.role === 'admin';

/* ===================== Stap 2: pushmeldingen ===================== */
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const r = atob(s + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const u2b = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const Push = window.WWPush = {
  supported: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  needsInstall: () => ios && !standalone,
  async sub(){ if(!Push.supported()) return null; const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; },
  async state(){
    if(Push.needsInstall()) return 'install';
    if(!Push.supported()) return 'unsupported';
    if(Notification.permission === 'denied') return 'denied';
    const s = await Push.sub(); if(!s) return 'off';
    const { data } = await sb.from('push_subs').select('endpoint').eq('endpoint', s.endpoint).eq('team_id', WW.team.id).maybeSingle();
    return data ? 'on' : 'off';
  },
  async enable(){
    if(Push.needsInstall()) throw new Error('Zet Wisselwerk eerst op je beginscherm (Deel → Zet op beginscherm) en open de app van daaruit.');
    if(!Push.supported()) throw new Error('Deze browser ondersteunt geen meldingen.');
    const perm = await Notification.requestPermission();
    if(perm !== 'granted') throw new Error('Je hebt meldingen niet toegestaan. Zet ze aan in de instellingen van je telefoon.');
    const reg = await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if(!s){
      const { data, error } = await sb.functions.invoke('ww-push', { body: { action: 'key' } });
      if(error || !data || !data.key) throw new Error('Server niet bereikbaar, probeer het zo opnieuw.');
      s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(data.key) });
    }
    const { error } = await sb.from('push_subs').upsert({ endpoint: s.endpoint, team_id: WW.team.id, email: WW.email,
      p256dh: u2b(s.getKey('p256dh')), auth: u2b(s.getKey('auth')) }, { onConflict: 'endpoint,team_id' });
    if(error) throw new Error('Opslaan lukte niet.');
    return true;
  },
  async disable(){
    const s = await Push.sub(); if(!s) return;
    await sb.from('push_subs').delete().eq('endpoint', s.endpoint).eq('team_id', WW.team.id);
  },
  async send(kind, extra = {}){
    const { data, error } = await sb.functions.invoke('ww-push', { body: { team_id: WW.team.id, kind, week: viewWeek, ...extra } });
    if(error){ let m = ''; try{ m = (await error.context.json()).error; }catch(_){} throw new Error(m || 'Versturen lukte niet'); }
    return data || {};
  }
};

// Knop in het account-paneel en een zachte uitnodiging op het startscherm/kaartje
async function pushRow(){
  const st = await Push.state().catch(() => 'off');
  const txt = { on: '🔔 Meldingen staan aan', off: '🔕 Meldingen aanzetten', denied: '🔕 Meldingen geblokkeerd in je telefoon', install: '📲 Eerst op beginscherm zetten', unsupported: 'Meldingen niet beschikbaar' }[st];
  return { st, html: `<button type="button" class="btn ${st === 'on' ? 'ghost' : ''}" id="acPush" data-st="${st}" ${st === 'unsupported' ? 'disabled' : ''}>${txt}</button>` };
}
window.WWPushRow = pushRow;
document.addEventListener('click', async e => {
  const b = e.target.closest('#acPush, .push-cta'); if(!b) return;
  const st = b.dataset.st || await Push.state();
  if(st === 'install') return toast('Zet Wisselwerk op je beginscherm: Deel → Zet op beginscherm. Open de app daarna van daaruit.');
  if(st === 'denied') return toast('Meldingen staan uit in je telefooninstellingen voor deze app.');
  b.disabled = true;
  try{
    if(st === 'on'){ await Push.disable(); toast('Meldingen uitgezet'); }
    else { await Push.enable(); toast('Meldingen staan aan 🔔'); lsSet('ww-push-ask', '1'); }
  }catch(err){ toast(err.message || 'Lukte niet'); }
  b.disabled = false;
  const r = await pushRow(); if(b.id === 'acPush'){ b.outerHTML = r.html; } else b.closest('.push-ask')?.remove();
});
function lsSet(k, v){ try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} }
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }

// Spelers krijgen eenmalig een uitnodiging onder "Kom je zondag?"
async function askPush(){
  if(lsGet('ww-push-ask') || !$c('#availCard') || $c('.push-ask')) return;
  const st = await Push.state().catch(() => 'unsupported');
  if(st !== 'off' && st !== 'install') return;
  const d = document.createElement('div'); d.className = 'push-ask';
  d.innerHTML = `<span>🔔 Krijg een seintje als de opstelling klaar is${isTrainer() ? ' of iemand zich afmeldt' : ''}.</span><button type="button" class="push-cta" data-st="${st}">${st === 'install' ? 'Hoe?' : 'Aanzetten'}</button><button type="button" class="push-x" aria-label="Sluiten">✕</button>`;
  $c('#availCard').after(d);
}
document.addEventListener('click', e => { if(e.target.closest('.push-x')){ lsSet('ww-push-ask', '1'); e.target.closest('.push-ask').remove(); } });
setTimeout(askPush, 2500);

// Trainer: opstelling of herinnering naar het team sturen (in Aanwezig, bij de wedstrijd)
function notifyBar(){
  const box = $c('#matchCard'); if(!box || !isTrainer() || $c('#nbar')) return;
  const d = document.createElement('div'); d.id = 'nbar'; d.className = 'nbar';
  d.innerHTML = `<button type="button" class="btn" data-n="lineup">📣 Opstelling naar team</button><button type="button" class="btn ghost" data-n="remind">⏰ Herinnering sturen</button>`;
  box.after(d);
}
document.addEventListener('click', e => {
  const b = e.target.closest('#nbar [data-n]'); if(!b) return;
  const k = b.dataset.n;
  confirmBox({ icon: k === 'lineup' ? '📣' : '⏰', title: k === 'lineup' ? 'Opstelling versturen?' : 'Herinnering sturen?',
    text: k === 'lineup' ? 'Iedereen met meldingen aan krijgt een seintje dat de opstelling klaarstaat.' : 'Spelers die nog niet hebben laten weten of ze zondag kunnen, krijgen een herinnering.', ok: 'Versturen' },
    async () => { b.disabled = true;
      try{ const r = await Push.send(k); toast(r.sent ? `Verstuurd naar ${r.sent} ${r.sent === 1 ? 'telefoon' : "telefoons"}` : 'Verstuurd. Nog niemand heeft meldingen aan, deel de app-link.'); }
      catch(err){ toast(err.message); }
      b.disabled = false; });
});
new MutationObserver(() => notifyBar()).observe(document.body, { childList: true, subtree: true });
notifyBar();

/* ===================== Stap 4: koppelingen ===================== */
async function teamToken(renew){
  const { data, error } = await sb.rpc('team_link', { t: WW.team.id, renew: !!renew });
  if(error || !data) throw new Error('Link maken lukte niet');
  return data;
}
const icsUrl = tok => `${CFG.url}/functions/v1/ww-ics?t=${tok}`;
const reportUrl = tok => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}report.html#${tok}`;

function openConnect(){
  openModal('connect', '🔗', 'Koppelingen');
  const sl = state.sportlink || '';
  $c('#mdBody').innerHTML = `
    <div class="sgroup"><h4>📅 Agenda van het team</h4>
      <p class="mini">Alle wedstrijden automatisch in Google Agenda, Apple of Outlook, met een herinnering voor de verzameltijd. Wijzig je hier iets, dan past de agenda zich vanzelf aan.</p>
      <div class="nbar"><button type="button" class="btn" id="cnIcs">Agenda-link maken</button></div><div id="cnIcsOut"></div></div>
    <div class="sgroup"><h4>⬆️ Aanwezigheid importeren</h4>
      <p class="mini">Uit Spond, Excel of een eigen lijst. Sla het bestand op als <b>CSV</b>. Wisselwerk herkent namen en data zelf: dinsdag telt als training 1, donderdag als training 2.</p>
      <input type="file" id="cnCsv" accept=".csv,text/csv,text/plain"><div id="cnCsvOut"></div></div>
    <div class="sgroup"><h4>🏟️ Wedstrijden uit Sportlink</h4>
      <p class="mini">Vul de client-ID van je club in (staat bij de clubsecretaris, onder Sportlink Club → Koppelingen). Daarna haalt Wisselwerk het programma op.</p>
      <div class="nbar"><input id="cnSl" placeholder="Sportlink client-ID" value="${esc(sl)}" ${isLocked() ? 'disabled' : ''} autocomplete="off"><button type="button" class="btn" id="cnSlGo" ${isLocked() ? 'disabled' : ''}>Ophalen</button></div><div id="cnSlOut"></div></div>`;
}

// --- Agenda
document.addEventListener('click', async e => {
  if(e.target.id === 'cnIcs'){
    try{ const tok = await teamToken(false), u = icsUrl(tok);
      $c('#cnIcsOut').innerHTML = `<input readonly value="${esc(u)}" class="cn-url"><div class="nbar">
        <a class="btn" href="${esc(u.replace(/^https:/, 'webcal:'))}">Toevoegen aan agenda</a><button type="button" class="btn ghost" data-copy="${esc(u)}">Kopiëren</button></div>
        <p class="mini">Google Agenda: Andere agenda's → Via URL → plak de link.</p>`;
    }catch(err){ toast(err.message); }
  }
  const cp = e.target.closest('[data-copy]');
  if(cp){ try{ await navigator.clipboard.writeText(cp.dataset.copy); toast('Gekopieerd'); }catch(_){ toast('Kopiëren lukte niet, houd de link ingedrukt'); } }
});

// --- CSV-import (Spond-export, Excel als CSV, eigen lijst)
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b){ const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for(let j = 1; j <= b.length; j++) d[0][j] = j;
  for(let i = 1; i <= a.length; i++) for(let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)); return d[a.length][b.length]; }
function matchName(raw){
  const n = norm(raw); if(!n) return null;
  let best = null;
  for(const p of state.players){
    const pn = norm(p.name), [f] = pn.split(' '), [rf] = n.split(' ');
    let sc = pn === n ? 100 : n.startsWith(pn + ' ') || pn.startsWith(n + ' ') ? 90 : f === rf && f.length > 2 ? 70 : 0;
    if(!sc){ const dd = lev(pn, n); if(dd <= 2 && pn.length > 4) sc = 60 - dd * 10; }
    if(sc && (!best || sc > best.sc)) best = { p, sc };
  }
  return best && best.sc >= 50 ? best.p : null;
}
function parseCSV(txt){
  const first = txt.split(/\r?\n/)[0] || '', sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.includes('\t') ? '\t' : ',');
  const rows = []; let row = [], cell = '', q = false;
  for(let i = 0; i < txt.length; i++){ const c = txt[i];
    if(q){ if(c === '"' && txt[i+1] === '"'){ cell += '"'; i++; } else if(c === '"') q = false; else cell += c; }
    else if(c === '"') q = true; else if(c === sep){ row.push(cell); cell = ''; }
    else if(c === '\n' || c === '\r'){ if(c === '\r' && txt[i+1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c; }
  if(cell || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function parseDate(s){
  s = String(s || '').trim(); let m;
  if((m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(+m[1], m[2]-1, +m[3]);
  if((m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2]-1, +m[1]);
  const MN = {jan:0,feb:1,mrt:2,mar:2,apr:3,mei:4,may:4,jun:5,jul:6,aug:7,sep:8,okt:9,oct:9,nov:10,dec:11};
  if((m = s.toLowerCase().match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s*(\d{4})?/)) && MN[m[2]] != null) return new Date(m[3] ? +m[3] : new Date().getFullYear(), MN[m[2]], +m[1]);
  return null;
}
const YES = /^(ja|yes|aanwezig|attending|attended|accepted|present|x|v|✓|✔|1|true|geweest)$/i;
const NO = /^(nee|no|afwezig|declined|absent|0|false|niet)$/i;
let pending = null;
function planImport(rows){
  // Vorm A: per speler een rij, per training een kolom met datum (Spond-export)
  const head = rows[0], dateCols = head.map((h, i) => ({ i, d: parseDate(h) })).filter(x => x.d);
  const changes = [], unknown = new Set(); let skipped = 0;
  const put = (p, d, v) => { const wd = d.getDay(); const slot = wd === 2 ? 'di' : wd === 4 ? 'do' : null; if(!slot){ skipped++; return; } changes.push({ p, wk: isoKey(d), slot, v }); };
  if(dateCols.length){
    for(const r of rows.slice(1)){ const p = matchName(r[0] || r[1]); if(!p){ if((r[0] || '').trim()) unknown.add(r[0].trim()); continue; }
      for(const { i, d } of dateCols){ const v = String(r[i] || '').trim(); if(YES.test(v)) put(p, d, true); else if(NO.test(v)) put(p, d, false); } }
  } else {
    // Vorm B: één rij per aanwezigheid (naam, datum, [status])
    for(const r of rows){ const di = r.findIndex(c => parseDate(c)); if(di < 0) continue; const d = parseDate(r[di]);
      const ni = r.findIndex((c, k) => k !== di && /[a-z]/i.test(c) && !YES.test(c.trim()) && !NO.test(c.trim())); const p = ni >= 0 ? matchName(r[ni]) : null;
      if(!p){ if(ni >= 0) unknown.add(r[ni].trim()); continue; }
      const st = r.find((c, k) => k !== di && k !== ni && (YES.test(c.trim()) || NO.test(c.trim())));
      put(p, d, st ? YES.test(st.trim()) : true); }
  }
  return { changes, unknown: [...unknown], skipped };
}
document.addEventListener('change', async e => {
  if(e.target.id !== 'cnCsv' || !e.target.files[0]) return;
  if(isLocked()) return toast('Alleen trainers kunnen importeren');
  const f = e.target.files[0]; if(f.size > 2e6) return toast('Bestand is te groot');
  if(/\.xlsx?$/i.test(f.name)) return toast('Sla het Excel-bestand eerst op als CSV (Bestand → Opslaan als → CSV)');
  pending = planImport(parseCSV(await f.text()));
  const weeks = new Set(pending.changes.map(c => c.wk)), people = new Set(pending.changes.map(c => c.p.id));
  $c('#cnCsvOut').innerHTML = pending.changes.length
    ? `<p class="mini"><b>${pending.changes.length} trainingen</b> gevonden voor <b>${people.size} spelers</b> in ${weeks.size} weken.${pending.unknown.length ? `<br>Niet herkend: ${pending.unknown.slice(0, 8).map(esc).join(', ')}${pending.unknown.length > 8 ? ' …' : ''}` : ''}${pending.skipped ? `<br>${pending.skipped} regels op andere dagen dan di/do overgeslagen.` : ''}</p>
       <div class="nbar"><button type="button" class="btn" id="cnCsvGo">Importeren</button></div>`
    : `<p class="mini">Geen trainingen herkend. Zorg voor een kolom met namen en kolommen met data (bijv. 12-11-2026) met ja/nee.</p>`;
});
document.addEventListener('click', e => {
  if(e.target.id !== 'cnCsvGo' || !pending) return;
  for(const c of pending.changes){ const w = ensureWeek(c.wk); const a = w.att[c.p.id] || (w.att[c.p.id] = { di: false, do: false }); a[c.slot] = c.v; }
  changed('att'); rerender(); toast(`${pending.changes.length} trainingen geïmporteerd`); pending = null; $c('#cnCsvOut').innerHTML = '<p class="mini">✅ Klaar.</p>';
});

// --- Sportlink
let slMatches = [];
document.addEventListener('click', async e => {
  if(e.target.id === 'cnSlGo'){
    const cid = $c('#cnSl').value.trim(); if(!cid) return toast('Vul de client-ID in');
    e.target.disabled = true; $c('#cnSlOut').innerHTML = '<p class="mini">Ophalen…</p>';
    const { data, error } = await sb.functions.invoke('ww-sportlink', { body: { team_id: WW.team.id, client_id: cid } });
    e.target.disabled = false;
    if(error || !data || data.error){ $c('#cnSlOut').innerHTML = `<p class="mini">${esc((data && data.error) || 'Ophalen lukte niet. Klopt de client-ID?')}</p>`; return; }
    if(state.sportlink !== cid){ state.sportlink = cid; changed('settings'); }
    const teams = [...new Set(data.matches.flatMap(m => [m.home, m.away]))].sort();
    slMatches = data.matches;
    $c('#cnSlOut').innerHTML = data.matches.length ? `<label class="ac-lbl" for="cnSlTeam">Welk team zijn jullie?</label>
      <select id="cnSlTeam">${teams.map(t => `<option ${norm(t).includes(norm(WW.team.name).split(' ')[0]) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <div class="nbar"><button type="button" class="btn" id="cnSlApply">Programma overnemen</button></div>` : '<p class="mini">Geen wedstrijden gevonden in de komende 120 dagen.</p>';
  }
  if(e.target.id === 'cnSlApply'){
    const me = $c('#cnSlTeam').value; let n = 0;
    for(const m of slMatches.filter(m => m.home === me || m.away === me)){
      const d = parseDate(m.date); if(!d) continue; const w = ensureWeek(isoKey(d)); const home = m.home === me;
      Object.assign(w.game, { opp: home ? m.away : m.home, ha: home ? 'thuis' : 'uit', time: m.time || w.game.time, loc: m.loc || w.game.loc || '' }); n++;
    }
    changed('att'); rerender(); toast(`${n} wedstrijden overgenomen`); $c('#cnSlOut').innerHTML = `<p class="mini">✅ ${n} wedstrijden staan in Wisselwerk en in de team-agenda.</p>`;
  }
});

/* ===================== Stap 5: seizoensrapport en club ===================== */
function openReport(){
  openModal('report', '📊', 'Seizoensrapport');
  $c('#mdBody').innerHTML = `<p class="mini" style="margin-top:0">Een nette pagina met opkomst, speeltijd en hoe eerlijk die verdeeld is, per speler en over het seizoen. Handig voor ouders, het bestuur of je eigen evaluatie. Alleen wie de link heeft kan meekijken; vernieuwen maakt de oude link ongeldig.</p>
    <div class="nbar"><button type="button" class="btn" id="rpMake">Rapportlink maken</button></div><div id="rpOut"></div>
    <p class="mini">Op het rapport staan alleen voornamen, rugnummers, opkomst en minuten. Geen e-mails, boetes of notities.</p>`;
}
document.addEventListener('click', async e => {
  if(e.target.id === 'rpMake' || e.target.id === 'rpNew'){
    if(e.target.id === 'rpNew' && !confirm('Oude rapport- en agendalinks werken daarna niet meer. Doorgaan?')) return;
    try{ const tok = await teamToken(e.target.id === 'rpNew'), u = reportUrl(tok);
      $c('#rpOut').innerHTML = `<input readonly value="${esc(u)}" class="cn-url"><div class="nbar"><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Openen</a>
        <button type="button" class="btn ghost" data-share="${esc(u)}">Delen</button><button type="button" class="btn ghost" id="rpNew">Nieuwe link</button></div>`;
    }catch(err){ toast(err.message); }
  }
  const sh = e.target.closest('[data-share]');
  if(sh){ const u = sh.dataset.share; if(navigator.share){ try{ await navigator.share({ title: 'Seizoensrapport ' + WW.team.name, url: u }); }catch(_){} } else { try{ await navigator.clipboard.writeText(u); toast('Link gekopieerd'); }catch(_){} } }
});

// Club-overzicht: alle teams van de club naast elkaar (voor clubbeheerders)
async function openClub(){
  openModal('club', '🏛️', 'Club ' + WW.team.club);
  const body = $c('#mdBody'); body.innerHTML = '<p class="mini">Teams laden…</p>';
  const teams = WW.teams.filter(t => t.club_id === WW.team.club_id);
  const ids = teams.map(t => t.team_id);
  const { data, error } = await sb.from('team_docs').select('team_id,key,v').in('team_id', ids).in('key', ['players', 'att', 'settings']);
  if(error){ body.innerHTML = '<p class="mini">Laden lukte niet.</p>'; return; }
  const by = {}; for(const d of data){ try{ (by[d.team_id] = by[d.team_id] || {})[d.key] = JSON.parse(d.v); }catch(_){} }
  const rows = teams.map(t => {
    const D = by[t.team_id] || {}, ps = D.players || [], wks = Object.entries(D.att || {}).filter(([k]) => k <= THISWEEK).slice(-8);
    let tr = 0, poss = 0; const min = {}; let games = 0;
    for(const [, w] of Object.entries(D.att || {})){ if(w.minutes && Object.keys(w.minutes).length){ games++; for(const [id, m] of Object.entries(w.minutes)) min[id] = (min[id] || 0) + m; } }
    for(const [, w] of wks){ for(const p of ps){ const a = (w.att || {})[p.id]; poss += 2; if(a){ tr += (a.di ? 1 : 0) + (a.do ? 1 : 0); } } }
    const mins = ps.map(p => min[p.id] || 0), avg = mins.reduce((n, m) => n + m, 0) / Math.max(1, mins.length);
    const low = games ? mins.filter(m => m < avg * 0.7).length : 0;
    const fair = games && avg ? Math.round(100 * (1 - mins.reduce((n, m) => n + Math.abs(m - avg), 0) / mins.length / avg)) : null;
    const S = SPORTS[(D.settings || {}).sport] || SPORTS.voetbal11, P = POLICIES[((D.settings || {}).policy || {}).mode] || POLICIES.opkomst;
    return { t, n: ps.length, opk: poss ? Math.round(100 * tr / poss) : null, games, fair, low, S, P };
  });
  const cell = (v, suf, warn) => v == null ? '<span class="mini">–</span>' : `<b class="${warn ? 'bad' : ''}">${v}${suf}</b>`;
  body.innerHTML = `<p class="mini" style="margin-top:0">${teams.length} ${teams.length === 1 ? 'team' : 'teams'}. Opkomst over de laatste 8 weken; eerlijkheid = hoe gelijk de speeltijd verdeeld is (100 = iedereen precies even veel).</p>
    <div class="clubt">${rows.map(r => `<div class="ct-row" data-team="${esc(r.t.team_id)}">
      <div class="ct-h"><span>${r.S.icon}</span><b>${esc(r.t.team_name)}</b><small>${esc(r.S.name)} · ${esc(r.P.short)}</small></div>
      <div class="ct-k"><span>Spelers</span>${cell(r.n, '')}</div><div class="ct-k"><span>Opkomst</span>${cell(r.opk, '%', r.opk != null && r.opk < 60)}</div>
      <div class="ct-k"><span>Eerlijk</span>${cell(r.fair, '', r.fair != null && r.fair < 75)}</div><div class="ct-k"><span>Te weinig</span>${cell(r.games ? r.low : null, '', r.low > 0)}</div></div>`).join('')}</div>
    <div class="sgroup" style="margin-top:14px"><h4>💶 Wisselwerk voor clubs</h4>
      <p class="mini">Indicatie, nog niet actief: <b>Team</b> gratis (1 team, alle basisfuncties) · <b>Team Pro</b> € 3 per maand (meldingen, koppelingen, rapporten) · <b>Club</b> € 1 per team per maand (club-overzicht, beheer en ondersteuning). Betalen kan nog niet; alles is nu gratis.</p></div>`;
}
document.addEventListener('click', e => { const r = e.target.closest('.ct-row'); if(r && r.dataset.team !== WW.team.id){ lsSet('ww-team', r.dataset.team); location.reload(); } });

// Ingang in het Meer-menu
window.WWConnect = { openConnect, openReport, openClub, isClub: () => WW.role === 'admin' };
})();
