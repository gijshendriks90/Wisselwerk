/* =====================================================================
   Wisselwerk – inloggen, teamkeuze, opslag (Supabase) en ledenbeheer.
   Laadt app.js pas als duidelijk is wie er inlogt en in welk team.
   ===================================================================== */
(() => {
'use strict';
const CFG = window.WW_CONFIG;
const sb = window.supabase.createClient(CFG.url, CFG.key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'ww-auth' }
});
const WW = window.WW = { sb, email: '', team: null, role: null, player_id: null, myName: '', canEdit: false, teams: [] };

const $g = s => document.querySelector(s);
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch(e) { return d; } };
const lsSet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch(e) {} };
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_NL = { admin: 'Clubbeheerder', trainer: 'Trainer', speler: 'Speler' };

/* ---------- weeknummers (zelfde als in de app) ---------- */
function isoWeek(d){ const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day); const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y,0,1)) / 864e5 + 1) / 7);
  return y + '-W' + String(w).padStart(2, '0'); }

/* =====================================================================
   Scherm vóór de app: laden, inloggen, code, geen team
   ===================================================================== */
const gateBody = $g('#g-body');
function screen(html){
  document.body.classList.add('gated');
  gateBody.innerHTML = html;
  const f = gateBody.querySelector('[data-focus]');
  if(f && !('ontouchstart' in window)) setTimeout(() => f.focus(), 30);
}
const SPLASH = `<div class="g-spin" aria-label="Laden"></div>`;
function errText(e){
  const m = String((e && (e.message || e.error_description)) || e || '');
  if(/not authori[sz]ed/i.test(m)) return 'Dit adres kan nog geen inlogmail krijgen. De e-mail van de app is nog niet ingesteld (zie de handleiding).';
  if(/rate limit|too many|security purposes/i.test(m)) return 'Er zijn net te veel mails verstuurd. Wacht een minuut en probeer het opnieuw.';
  if(/invalid login credentials/i.test(m)) return 'E-mailadres of wachtwoord klopt niet. Nog geen wachtwoord? Log in met een code en stel er daarna een in.';
  if(/weak|password should|at least/i.test(m)) return 'Kies een sterker wachtwoord: minstens 8 tekens.';
  if(/different from the old/i.test(m)) return 'Dit is al je wachtwoord.';
  if(/expired|invalid|otp/i.test(m)) return 'Deze code klopt niet of is verlopen. Vraag een nieuwe aan.';
  if(/fetch|network|failed to/i.test(m)) return 'Geen verbinding. Controleer je internet en probeer het opnieuw.';
  return 'Dat ging mis: ' + m;
}
function fail(form, msg){
  const err = form.querySelector('.g-err'); if(err) err.textContent = msg;
  form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
  const b = form.querySelector('button'); if(b) b.disabled = false;
}
function busy(form){ const b = form.querySelector('button'); if(b) b.disabled = true; const err = form.querySelector('.g-err'); if(err) err.textContent = ''; }

function showLogin(msg, mode){
  mode = mode || (lsGet('ww-has-pw', '') === '1' ? 'pw' : 'code');
  const pw = mode === 'pw';
  screen(`<p class="g-sub">${pw ? 'Log in met je e-mailadres en wachtwoord.' : 'Log in met je e-mailadres. Je krijgt een mail met een inlogcode.'}</p>
    <form id="g-login" data-mode="${mode}" novalidate>
      <label for="g-email">E-mailadres</label>
      <input id="g-email" type="email" autocomplete="${pw ? 'username' : 'email'}" inputmode="email" autocapitalize="off" spellcheck="false" value="${escH(lsGet('ww-last-email',''))}" ${pw && lsGet('ww-last-email','') ? '' : 'data-focus'} required>
      ${pw ? `<label for="g-pw">Wachtwoord</label>
      <input id="g-pw" type="password" autocomplete="current-password" ${lsGet('ww-last-email','') ? 'data-focus' : ''} required>` : ''}
      <p class="g-err" role="alert">${escH(msg || '')}</p>
      <button class="g-btn" type="submit">${pw ? 'Inloggen' : 'Stuur inlogcode'}</button>
    </form>
    <button type="button" class="g-link" id="g-mode" data-to="${pw ? 'code' : 'pw'}">${pw ? 'Wachtwoord vergeten of nog geen wachtwoord? Log in met een code' : 'Ik heb een wachtwoord'}</button>
    <p class="g-fine">Trainer of speler? Je trainer zet je e-mailadres in het team. Nieuwe club? Log in en maak hem aan.</p>`);
}
function showCode(email){
  screen(`<p class="g-sub">We hebben een mail gestuurd naar<br><b>${escH(email)}</b></p>
    <form id="g-code" novalidate>
      <label for="g-otp">Inlogcode uit de mail</label>
      <input id="g-otp" class="g-otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" data-focus required>
      <p class="g-err" role="alert"></p>
      <button class="g-btn" type="submit">Inloggen</button>
    </form>
    <p class="g-fine">Vul de code hier in. Tik niet op de link als je Wisselwerk vanaf je beginscherm gebruikt: die opent de browser in plaats van de app.</p>
    <div class="g-row"><button type="button" class="g-link" id="g-back">Ander e-mailadres</button><button type="button" class="g-link" id="g-resend">Stuur opnieuw</button></div>`);
  gateBody.dataset.email = email;
}
function showNoTeam(){
  screen(`<p class="g-sub">Ingelogd als <b>${escH(WW.email)}</b></p>
    <div class="g-box"><b>Je zit nog in geen enkel team</b><span>Vraag je trainer om dit e-mailadres toe te voegen in Wisselwerk. Daarna tik je op “Opnieuw kijken”.</span></div>
    <button class="g-btn" type="button" id="g-retry">Opnieuw kijken</button>
    <details class="g-new"><summary>Nieuwe club beginnen</summary>
      <form id="g-club" novalidate>
        <label for="g-cn">Naam van de club</label><input id="g-cn" maxlength="80" placeholder="Bijv. AFC IJburg" required>
        <label for="g-tn">Eerste team</label><input id="g-tn" maxlength="60" placeholder="Bijv. O19-1 zondag" required>
        <p class="g-err" role="alert"></p>
        <button class="g-btn ghost" type="submit">Club aanmaken</button>
      </form>
    </details>
    <button type="button" class="g-link" id="g-out">Uitloggen</button>`);
}
function showOffline(){
  screen(`<div class="g-box"><b>Geen verbinding</b><span>De eerste keer heeft Wisselwerk internet nodig. Daarna werkt de app ook zonder.</span></div>
    <button class="g-btn" type="button" id="g-retry">Opnieuw proberen</button>`);
}

async function sendCode(email, form){
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
  if(error) throw error;
  lsSet('ww-last-email', email);
}

gateBody.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if(f.id === 'g-login'){
    const email = $g('#g-email').value.trim().toLowerCase();
    if(!EMAIL_RX.test(email)) return fail(f, 'Vul een geldig e-mailadres in.');
    if(f.dataset.mode === 'pw'){
      const password = $g('#g-pw').value;
      if(!password) return fail(f, 'Vul je wachtwoord in.');
      busy(f);
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if(error) return fail(f, errText(error));
      lsSet('ww-last-email', email); lsSet('ww-has-pw', '1');
      return enter(data.session);
    }
    busy(f);
    try { await sendCode(email); showCode(email); } catch(err) { fail(f, errText(err)); }
  }
  if(f.id === 'g-code'){
    const token = $g('#g-otp').value.replace(/\D/g, '');
    if(token.length < 6) return fail(f, 'De code heeft minstens 6 cijfers.');
    busy(f);
    const { data, error } = await sb.auth.verifyOtp({ email: gateBody.dataset.email, token, type: 'email' });
    if(error) return fail(f, errText(error));
    WW.viaCode = true;
    enter(data.session);
  }
  if(f.id === 'g-club'){
    const cn = $g('#g-cn').value.trim(), tn = $g('#g-tn').value.trim();
    if(cn.length < 2 || !tn) return fail(f, 'Vul de naam van de club en het team in.');
    busy(f);
    const { data, error } = await sb.rpc('create_club', { club_name: cn, team_name: tn });
    if(error) return fail(f, errText(error));
    lsSet('ww-team', data);
    enter((await sb.auth.getSession()).data.session);
  }
});
gateBody.addEventListener('click', async e => {
  const id = e.target.id;
  if(id === 'g-back') showLogin('', 'code');
  if(id === 'g-mode'){ const em = ($g('#g-email') || {}).value; if(em) lsSet('ww-last-email', em.trim().toLowerCase()); showLogin('', e.target.dataset.to); }
  if(id === 'g-resend'){
    const email = gateBody.dataset.email; e.target.disabled = true;
    try { await sendCode(email); e.target.textContent = 'Verstuurd ✓'; } catch(err) { e.target.textContent = 'Lukt niet, wacht even'; }
    setTimeout(() => { e.target.disabled = false; e.target.textContent = 'Stuur opnieuw'; }, 30000);
  }
  if(id === 'g-retry'){ const s = (await sb.auth.getSession()).data.session; s ? enter(s) : showLogin(''); }
  if(id === 'g-out') signOut();
});

/* =====================================================================
   Na het inloggen: teams ophalen en de app starten
   ===================================================================== */
let entering = false, started = false;
async function enter(session){
  if(!session || entering || started) return;
  entering = true;
  WW.email = String(session.user.email || '').toLowerCase();
  screen(SPLASH);
  let teams = null;
  try {
    await sb.rpc('claim_team').then(() => {}, () => {});
    const { data, error } = await sb.rpc('my_teams');
    if(error) throw error;
    teams = data || [];
    lsSet('ww-teams:' + WW.email, JSON.stringify(teams));
  } catch(err) {
    try { teams = JSON.parse(lsGet('ww-teams:' + WW.email, 'null')); } catch(_) { teams = null; }
  }
  entering = false;
  if(!teams) return showOffline();
  WW.teams = teams;
  if(!teams.length) return showNoTeam();
  const want = lsGet('ww-team', '');
  startApp(teams.find(t => t.team_id === want) || teams[0]);
}

function startApp(t){
  started = true;
  WW.team = { id: t.team_id, name: t.team_name, club_id: t.club_id, club: t.club_name };
  WW.role = t.role; WW.player_id = t.player_id || null; WW.myName = t.my_name || '';
  WW.canEdit = t.role === 'admin' || t.role === 'trainer';
  lsSet('ww-team', t.team_id);
  window.WWDB = makeDB(t.team_id);
  window.WWAV = makeAvail(t.team_id);
  $g('#teamKicker').textContent = t.team_name;
  $g('#acctIni').textContent = (WW.myName || WW.email || '?').trim().charAt(0).toUpperCase();
  $g('#acctBtn').title = WW.email + ' · ' + (ROLE_NL[WW.role] || '');
  document.title = 'Wisselwerk · ' + t.team_name;
  const s = document.createElement('script');
  s.src = 'app.js?v=' + encodeURIComponent(CFG.version);
  s.onload = () => { document.body.classList.remove('gated'); WWAV.start();
    const w = document.createElement('script'); w.src = 'welcome.js?v=' + encodeURIComponent(CFG.version); document.body.appendChild(w);
    const c = document.createElement('script'); c.src = 'connect.js?v=' + encodeURIComponent(CFG.version); document.body.appendChild(c);
    if(WW.viaCode && lsGet('ww-has-pw', '') !== '1' && lsGet('ww-tour:' + WW.email, '') === '1') setTimeout(() => { try { toast('Tip: stel een wachtwoord in via het rondje rechtsboven'); } catch(e) {} }, 1500); };
  s.onerror = () => showOffline();
  document.body.appendChild(s);
}

async function signOut(){
  try { await sb.auth.signOut(); } catch(e) {}
  try { Object.keys(localStorage).filter(k => k.startsWith('ww-state-') || k.startsWith('ww-teams:') || k === 'ww-team').forEach(k => localStorage.removeItem(k)); } catch(e) {}
  location.replace(location.pathname);
}
WW.signOut = signOut;

sb.auth.onAuthStateChange((ev, session) => {
  if(ev === 'SIGNED_IN' && session && !started) setTimeout(() => enter(session), 0);
  if(ev === 'SIGNED_OUT' && started) location.replace(location.pathname);
});

/* =====================================================================
   Opslag: zelfde vorm als de oude app (doc(path).set / onSnapshot),
   maar dan in de tabel team_docs, met live updates.
   ===================================================================== */
function makeDB(teamId){
  const listeners = {};          // key -> [[cb, err], ...]
  let rows = null;               // key -> {v, t, updated_at}
  const mine = {};               // key -> updated_at van onze laatste schrijfactie
  let fetching = null, started = false;
  const snap = key => { const r = rows && rows[key];
    return { exists: !!r, data: () => r ? { v: r.v, t: r.t } : undefined, metadata: { fromCache: false, hasPendingWrites: false } }; };
  const emit = key => (listeners[key] || []).forEach(([cb]) => { try { cb(snap(key)); } catch(e) { console.error(e); } });
  const ts = x => { const n = Date.parse(x); return isNaN(n) ? null : n; };
  const newer = (key, r) => { const a = ts(mine[key]), b = ts(r.updated_at); return a === null || b === null || b >= a; };
  function fetchAll(){
    if(fetching) return fetching;
    fetching = (async () => {
      const { data, error } = await sb.from('team_docs').select('key,v,t,updated_at').eq('team_id', teamId);
      if(error) throw error;
      const next = {};
      data.forEach(r => { next[r.key] = (rows && rows[r.key] && !newer(r.key, r)) ? rows[r.key] : r; });
      if(rows) Object.keys(rows).forEach(k => { if(!next[k] && mine[k]) next[k] = rows[k]; });
      rows = next;
      Object.keys(listeners).forEach(emit);
    })().finally(() => { fetching = null; });
    return fetching;
  }
  const refresh = () => fetchAll().catch(() => {});
  function start(){
    if(started) return; started = true;
    fetchAll().catch(e => Object.values(listeners).forEach(ls => ls.forEach(([, er]) => er && er(e))));
    sb.channel('docs-' + teamId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_docs', filter: 'team_id=eq.' + teamId }, p => {
        const r = p.new; if(!r || !r.key) return;
        if(!newer(r.key, r)) return;
        rows = rows || {}; rows[r.key] = r; emit(r.key);
      })
      .subscribe(status => { if(status === 'SUBSCRIBED' && rows) refresh(); });
    document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') refresh(); });
    window.addEventListener('online', refresh);
  }
  return {
    doc(path){
      const key = String(path).split('/').pop();
      return {
        async set(d){
          const { data, error } = await sb.from('team_docs').upsert({ team_id: teamId, key, v: d.v, t: d.t }).select('updated_at').single();
          if(error){
            const e = new Error(error.message);
            e.code = (error.code === '42501' || /row-level security|permission/i.test(error.message)) ? 'invalid_argument' : 'other';
            throw e;
          }
          mine[key] = data.updated_at;
          rows = rows || {}; rows[key] = { key, v: d.v, t: d.t, updated_at: data.updated_at };
        },
        onSnapshot(cb, err){
          (listeners[key] = listeners[key] || []).push([cb, err]);
          start();
          if(rows) setTimeout(() => cb(snap(key)), 0);
          return () => { listeners[key] = (listeners[key] || []).filter(x => x[0] !== cb); };
        }
      };
    },
    refresh
  };
}

/* =====================================================================
   "Kom je zondag?" – antwoorden van spelers (tabel availability)
   ===================================================================== */
function makeAvail(teamId){
  const data = {}; let started = false;
  const minWeek = (() => { const d = new Date(); d.setDate(d.getDate() - 7 * 10); return isoWeek(d); })();
  const put = r => { (data[r.week] = data[r.week] || {})[r.player_id] = r.status; };
  const redraw = () => { if(typeof rerender === 'function') try { rerender(); } catch(e) { console.error(e); } };
  async function load(){
    const { data: rs, error } = await sb.from('availability').select('week,player_id,status').eq('team_id', teamId).gte('week', minWeek);
    if(error) throw error;
    Object.keys(data).forEach(k => delete data[k]);
    rs.forEach(put); redraw();
  }
  return {
    get: (wk, id) => (data[wk] || {})[id] || '',
    async set(wk, id, status){
      const before = (data[wk] || {})[id];
      put({ week: wk, player_id: id, status }); redraw();
      const { error } = await sb.from('availability').upsert({ team_id: teamId, week: wk, player_id: id, status });
      if(error){ if(before) put({ week: wk, player_id: id, status: before }); else delete data[wk][id]; redraw(); throw error; }
    },
    start(){
      if(started) return; started = true;
      load().catch(() => {});
      sb.channel('av-' + teamId)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'availability', filter: 'team_id=eq.' + teamId }, p => {
          if(p.new && p.new.week){ put(p.new); redraw(); } })
        .subscribe();
      document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') load().catch(() => {}); });
    }
  };
}

/* =====================================================================
   Account & team: leden, staf, selectie, teams, uitloggen
   (gebruikt de modal, toast en state van app.js)
   ===================================================================== */
let members = null;
const mk = () => (typeof modalKind === 'undefined' ? null : modalKind);
const POS_OPTS = [['K','Keeper'],['V','Verdediger'],['M','Middenvelder'],['A','Aanvaller']];
const playerName = id => { const p = (state.players || []).find(x => x.id === id); return p ? p.name + ' (' + p.num + ')' : ''; };

async function loadMembers(){
  const { data, error } = await sb.from('members').select('id,email,role,name,player_id').eq('team_id', WW.team.id).order('role').order('name');
  members = error ? [] : data;
  if(mk() === 'acct') renderAccount();
}
function openAccount(){
  openModal('acct', '👥', WW.team.name);
  members = WW.canEdit ? null : [];
  renderAccount();
  if(WW.canEdit) loadMembers();
}
function renderAccount(){
  const others = WW.teams.filter(t => t.team_id !== WW.team.id);
  const linkUrl = location.origin + location.pathname;
  const plOpts = [...state.players].sort(byNum).map(p => `<option value="${escH(p.id)}">${escH(p.num + ' · ' + p.name)}</option>`).join('');
  let h = `<div class="ac-me"><span class="ac-av">${escH((WW.myName || WW.email).charAt(0).toUpperCase())}</span>
      <span class="ac-who"><b>${escH(WW.myName || WW.email)}</b><span>${escH(ROLE_NL[WW.role] || '')} · ${escH(WW.team.club)} ${escH(WW.team.name)}${WW.player_id ? ' · ' + escH(playerName(WW.player_id)) : ''}</span></span></div>`;
  if(others.length) h += `<label class="ac-lbl" for="acTeam">Ander team openen</label>
      <select id="acTeam"><option value="">${escH(WW.team.club + ' · ' + WW.team.name)}</option>${others.map(t => `<option value="${escH(t.team_id)}">${escH(t.club_name + ' · ' + t.team_name)} (${escH(ROLE_NL[t.role] || '')})</option>`).join('')}</select>`;
  if(WW.canEdit){
    h += `<div class="subh">Leden</div>
      <p class="mini" style="margin-top:0">Wie hier staat, logt in met dit e-mailadres via <b>${escH(linkUrl.replace(/^https?:\/\//, ''))}</b>. Spelers zien de opstelling en melden zich af; alleen trainers passen aan.</p>
      <ul class="ac-list">${members === null ? '<li class="ac-empty">Laden…</li>' : members.length ? members.map(m => `
        <li><span class="ac-r ${m.role}">${m.role === 'trainer' ? 'Trainer' : 'Speler'}</span>
          <span class="ac-n"><b>${escH(m.name || m.email.split('@')[0])}</b><small>${escH(m.email)}${m.player_id ? ' · ' + escH(playerName(m.player_id) || 'speler verwijderd') : ''}</small></span>
          ${m.email === WW.email ? '<span class="ac-you">jij</span>' : `<button type="button" class="ac-x" data-delm="${escH(m.id)}" aria-label="Verwijder ${escH(m.email)}">✕</button>`}</li>`).join('')
        : '<li class="ac-empty">Nog geen leden</li>'}</ul>
      <details class="ac-det" ${members && members.length <= 1 ? 'open' : ''}><summary>+ Lid toevoegen</summary>
      <form id="acAdd" class="ac-form" novalidate>
        <input id="acEmail" type="email" inputmode="email" autocapitalize="off" placeholder="E-mailadres" required>
        <input id="acName" maxlength="40" placeholder="Naam (bijv. Michel)">
        <div class="ac-two"><select id="acRole"><option value="speler">Speler</option><option value="trainer">Trainer</option></select>
          <select id="acPid"><option value="">Welke speler?</option>${plOpts}</select></div>
        <p class="md-err" id="acErr"></p>
        <button class="btn" type="submit">Lid toevoegen</button>
      </form></details>
      <details class="ac-det"><summary>Staf beheren <small>${(state.staff||[]).length} trainers</small></summary>
      <div class="ac-chips">${(state.staff || []).map((n, i) => `<span class="ac-chip">${escH(n)}<button type="button" data-delstaff="${i}" aria-label="Verwijder ${escH(n)}">✕</button></span>`).join('') || '<span class="mini">Nog niemand</span>'}</div>
      <form id="acStaff" class="ac-inline" novalidate><input id="acStaffN" maxlength="30" placeholder="Naam trainer"><button class="btn ghost" type="submit">Toevoegen</button></form></details>
      <details class="ac-det" ${state.players.length ? '' : 'open'}><summary>Selectie beheren <small>${state.players.length} spelers</small></summary>
      <form id="acPl" class="ac-form" novalidate>
        <div class="ac-two"><input id="acPlName" maxlength="24" placeholder="Voornaam" required><input id="acPlNum" type="number" inputmode="numeric" min="1" max="99" placeholder="Nr" required></div>
        <div class="ac-two"><select id="acPlPos">${POS_OPTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
          <select id="acPlPos2"><option value="">Geen 2e positie</option>${POS_OPTS.map(([v, l]) => `<option value="${v}">2e: ${l}</option>`).join('')}</select></div>
        <p class="md-err" id="acPlErr"></p>
        <button class="btn ghost" type="submit">Speler toevoegen</button>
      </form>
      <ul class="ac-list ac-pl">${[...state.players].sort(byNum).map(p => `<li><span class="num">${escH(p.num)}</span><span class="ac-n"><b>${escH(p.name)}</b></span><button type="button" class="ac-x" data-delp="${escH(p.id)}" aria-label="Verwijder ${escH(p.name)}">✕</button></li>`).join('')}</ul></details>`;
  }
  if(WW.role === 'admin') h += `<div class="subh">Club ${escH(WW.team.club)}</div>
      <form id="acNewTeam" class="ac-inline" novalidate><input id="acNewTeamN" maxlength="60" placeholder="Nieuw team, bijv. O17-1"><button class="btn ghost" type="submit">Maak team</button></form>`;
  h += `<div class="subh">App</div>
      ${WW.canEdit ? `<form id="acMe" class="ac-inline" novalidate><input id="acMeN" maxlength="40" autocomplete="given-name" value="${escH(WW.myName && WW.myName.toLowerCase() !== WW.email.split('@')[0] ? WW.myName : '')}" placeholder="Je naam (bijv. Gijs)"><button class="btn ghost" type="submit">Opslaan</button></form>` : ''}
      <label class="ac-check"><input type="checkbox" id="acHome" ${lsGet('ww-home-off', '') === '1' ? '' : 'checked'}> Beginscherm tonen bij openen</label>
      <div class="ac-two"><button type="button" class="btn ghost" id="acView">Weergave</button><button type="button" class="btn ghost" id="acTour">Rondleiding</button></div>
      <div id="acPushBox" style="margin-top:8px"></div>`;
  h += `<div class="subh">Wachtwoord</div>
      <p class="mini" style="margin-top:0">Met een wachtwoord log je direct in, ook in de app op je beginscherm. Zonder mail.</p>
      <form id="acPw" class="ac-form" novalidate>
        <input type="email" autocomplete="username" value="${escH(WW.email)}" hidden>
        <input id="acPw1" type="password" autocomplete="new-password" minlength="8" placeholder="${lsGet('ww-has-pw','') === '1' ? 'Nieuw wachtwoord' : 'Kies een wachtwoord'} (min. 8 tekens)">
        <p class="md-err" id="acPwErr"></p>
        <button class="btn ghost" type="submit">Wachtwoord opslaan</button>
      </form>`;
  h += `<button type="button" class="btn ghost ac-out" id="acOut">Uitloggen</button>`;
  $g('#mdBody').innerHTML = h;
  if(window.WWPushRow) WWPushRow().then(r => { const b = $g('#acPushBox'); if(b) b.innerHTML = r.html; });
  syncPidVis();
}
function syncPidVis(){ const r = $g('#acRole'), p = $g('#acPid'); if(r && p) p.hidden = r.value !== 'speler'; }

document.addEventListener('click', e => { if(e.target.closest('#acctBtn')) openAccount(); });
document.addEventListener('change', e => {
  if(mk() !== 'acct') return;
  if(e.target.id === 'acRole') syncPidVis();
  if(e.target.id === 'acHome') lsSet('ww-home-off', e.target.checked ? null : '1');
  if(e.target.id === 'acTeam' && e.target.value){ lsSet('ww-team', e.target.value); location.reload(); }
});
document.addEventListener('click', async e => {
  if(mk() !== 'acct') return;
  const t = e.target.closest('button'); if(!t) return;
  if(t.id === 'acTour' && window.WWTour) return WWTour.start();
  if(t.id === 'acView'){ closeModal(); return setTimeout(() => $g('#setBtn').click(), 80); }
  if(t.id === 'acOut') return confirmBox({ icon: '👋', title: 'Uitloggen?', text: 'Je teamgegevens worden van dit apparaat gewist. Ze blijven online bewaard.', ok: 'Uitloggen' }, signOut);
  if(t.dataset.delm){
    const m = members.find(x => x.id === t.dataset.delm); if(!m) return;
    return confirmBox({ icon: '👥', title: 'Lid verwijderen?', text: `${m.name || m.email} kan daarna niet meer inloggen bij ${WW.team.name}.`, ok: 'Verwijderen' }, async () => {
      const { error } = await sb.from('members').delete().eq('id', m.id);
      toast(error ? 'Verwijderen lukte niet' : 'Lid verwijderd'); openAccount();
    });
  }
  if(t.dataset.delstaff !== undefined){
    const i = +t.dataset.delstaff; const n = state.staff[i];
    state.staff.splice(i, 1); syncStaff(); changed('settings'); rerender(); renderAccount(); toast(`${n} uit de staf`);
  }
  if(t.dataset.delp){
    const p = byId(t.dataset.delp); if(!p) return;
    return confirmBox({ icon: '🗑️', title: `${p.name} verwijderen?`, text: 'De speler verdwijnt uit de selectie. Aanwezigheid van vorige weken blijft bewaard.', ok: 'Verwijderen' }, () => {
      state.players = state.players.filter(x => x.id !== p.id); changed('players'); rerender(); openAccount(); toast(`${p.name} verwijderd`);
    });
  }
});
document.addEventListener('submit', async e => {
  if(mk() !== 'acct') return;
  const f = e.target; e.preventDefault();
  const err = (id, msg) => { const el = $g(id); if(el) el.textContent = msg; };
  if(f.id === 'acMe'){
    const n = $g('#acMeN').value.trim().slice(0, 40); if(!n) return;
    const { error } = await sb.from('members').update({ name: n }).eq('team_id', WW.team.id).eq('email', WW.email);
    if(error) return toast('Opslaan lukte niet');
    WW.myName = n; $g('#acctIni').textContent = n.charAt(0).toUpperCase();
    renderAccount(); toast('Naam opgeslagen');
  }
  if(f.id === 'acPw'){
    const pw = $g('#acPw1').value;
    if(pw.length < 8) return err('#acPwErr', 'Minstens 8 tekens.');
    f.querySelector('button').disabled = true;
    const { error } = await sb.auth.updateUser({ password: pw });
    f.querySelector('button').disabled = false;
    if(error) return err('#acPwErr', errText(error));
    lsSet('ww-has-pw', '1'); $g('#acPw1').value = ''; err('#acPwErr', '');
    toast('Wachtwoord opgeslagen. Voortaan log je in zonder mail.');
  }
  if(f.id === 'acAdd'){
    const email = $g('#acEmail').value.trim().toLowerCase(), name = $g('#acName').value.trim(), role = $g('#acRole').value;
    const pid = role === 'speler' ? $g('#acPid').value || null : null;
    if(!EMAIL_RX.test(email)) return err('#acErr', 'Vul een geldig e-mailadres in.');
    if(role === 'speler' && !pid) return err('#acErr', 'Kies welke speler dit is.');
    f.querySelector('button').disabled = true;
    const { error } = await sb.from('members').insert({ team_id: WW.team.id, email, role, name: name || (pid ? (byId(pid) || {}).name : null) || null, player_id: pid });
    if(error){ f.querySelector('button').disabled = false; return err('#acErr', error.code === '23505' ? 'Dit e-mailadres staat al in het team.' : 'Toevoegen lukte niet.'); }
    if(role === 'trainer' && name && !state.staff.some(n => n.toLowerCase() === name.toLowerCase())){ state.staff.push(name); syncStaff(); changed('settings'); rerender(); }
    toast('Toegevoegd. Stuur ' + (name || email) + ' de link van de app.');
    loadMembers();
  }
  if(f.id === 'acStaff'){
    const n = $g('#acStaffN').value.trim(); if(!n) return;
    if(!state.staff.some(x => x.toLowerCase() === n.toLowerCase())){ state.staff.push(n); syncStaff(); changed('settings'); rerender(); }
    renderAccount();
  }
  if(f.id === 'acPl'){
    const name = $g('#acPlName').value.trim(), num = parseInt($g('#acPlNum').value, 10), pos = $g('#acPlPos').value, pos2 = $g('#acPlPos2').value;
    if(!name) return err('#acPlErr', 'Vul een naam in.');
    if(!(num >= 1 && num <= 99)) return err('#acPlErr', 'Kies een rugnummer van 1 tot 99.');
    if(state.players.some(p => p.num === num)) return err('#acPlErr', `Nummer ${num} is al van ${state.players.find(p => p.num === num).name}.`);
    const id = 'p' + Date.now().toString(36);
    state.players.push({ id, name, num, pos, pos2: pos2 === pos ? '' : pos2, foot: '', traits: [] });
    changed('players'); rerender(); renderAccount(); toast(`${name} toegevoegd`);
  }
  if(f.id === 'acNewTeam'){
    const n = $g('#acNewTeamN').value.trim(); if(!n) return;
    const { data, error } = await sb.from('teams').insert({ club_id: WW.team.club_id, name: n }).select('id').single();
    if(error) return toast('Team maken lukte niet');
    lsSet('ww-team', data.id); location.reload();
  }
});

/* =====================================================================
   Start
   ===================================================================== */
if('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
(async () => {
  screen(SPLASH);
  const hp = new URLSearchParams(location.hash.slice(1)), qp = new URLSearchParams(location.search);
  const linkErr = hp.get('error_description') || qp.get('error_description');
  if(linkErr) history.replaceState(null, '', location.pathname);
  let session = null;
  try { session = (await sb.auth.getSession()).data.session; } catch(e) {}
  if(session) return enter(session);
  if(!started) showLogin(linkErr ? 'De inloglink is verlopen of al gebruikt. Vraag een nieuwe code aan.' : '');
})();
})();
