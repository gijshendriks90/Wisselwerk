/* =====================================================================
   Wisselwerk – beginscherm bij het openen + rondleiding de eerste keer.
   Wordt geladen door boot.js nadat app.js klaar is.
   ===================================================================== */
(() => {
'use strict';
const ls = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch(e) { return d; } };
const lsSet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch(e) {} };
const H = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TOUR_KEY = () => 'ww-tour:' + WW.email;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const css = document.createElement('style');
css.textContent = `
  .wh{position:fixed;inset:0;z-index:900;overflow-y:auto;background:radial-gradient(120% 60% at 50% 0%,#17442c 0%,#0c1f15 62%);
    padding:calc(20px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom));display:flex;justify-content:center;
    transition:opacity .28s ease, transform .28s ease}
  .wh.out{opacity:0;transform:scale(1.02);pointer-events:none}
  .wh-in{width:100%;max-width:420px;display:flex;flex-direction:column;gap:14px;margin:auto 0}
  .wh-top{display:flex;align-items:center;gap:10px;color:var(--muted);font:600 13px Inter,sans-serif;letter-spacing:.4px;text-transform:uppercase}
  .wh-top svg{width:30px;height:30px;border-radius:9px}
  .wh-hi{margin:14px 0 0;color:var(--muted);font-size:16px}
  .wh-team{margin:0;font:700 clamp(34px,10vw,46px)/1 Oswald,sans-serif;text-transform:uppercase;letter-spacing:.4px;color:var(--text)}
  .wh-club{margin:-6px 0 4px;color:var(--accent);font-weight:600;font-size:15px}
  .wh-card{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:18px;padding:16px 16px 14px;display:flex;flex-direction:column;gap:4px}
  .wh-card.today{border-color:var(--accent);background:linear-gradient(140deg,rgba(245,197,24,.12),rgba(255,255,255,.03))}
  .wh-lbl{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--muted)}
  .wh-card.today .wh-lbl{color:var(--accent)}
  .wh-opp{font:600 24px/1.15 Oswald,sans-serif;text-transform:uppercase;letter-spacing:.3px;color:var(--text);overflow-wrap:anywhere}
  .wh-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .wh-meta span{background:rgba(0,0,0,.28);border:1px solid var(--line);border-radius:999px;padding:5px 10px;font-size:13px;white-space:nowrap}
  .wh-meta span b{color:var(--accent);font-weight:700}
  .wh-empty{color:var(--muted);font-size:14.5px}
  .wh-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .wh-stats div{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:14px;padding:12px 10px;display:flex;flex-direction:column;gap:2px}
  .wh-stats b{font:700 26px/1 Oswald,sans-serif;color:var(--text)}
  .wh-stats span{font-size:12px;color:var(--muted);line-height:1.3}
  .wh-av{display:flex;gap:8px}
  .wh-av button{flex:1;min-height:48px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--text);font:600 15px Inter,sans-serif;cursor:pointer}
  .wh-av button[aria-pressed="true"].ja{background:#1d5a36;border-color:#3fa267;color:#eafff1}
  .wh-av button[aria-pressed="true"].nee{background:#5a1d18;border-color:#a2473f;color:#ffe9e6}
  .wh-act{display:flex;flex-direction:column;gap:8px;margin-top:4px}
  .wh-go{width:100%;min-height:54px;border-radius:14px;border:0;background:var(--accent);color:var(--accent-ink);font:700 16.5px Inter,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
  .wh-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .wh-two button{min-height:48px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--text);font:600 14.5px Inter,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}
  .wh-foot{text-align:center;color:var(--muted);font-size:12.5px;margin-top:2px}
  body.light .wh{background:radial-gradient(120% 60% at 50% 0%,#dff0e4 0%,#f4f7f2 62%)}
  body.light .wh-card,body.light .wh-stats div{background:#fff}

  .wt{position:fixed;inset:0;z-index:950}
  .wt-hole{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(3,10,6,.72);outline:2px solid var(--accent);outline-offset:2px;
    transition:top .3s ease,left .3s ease,width .3s ease,height .3s ease;pointer-events:none}
  .wt-pop{position:fixed;width:min(330px,calc(100vw - 24px));background:#13291d;border:1px solid var(--accent);border-radius:16px;padding:16px;
    box-shadow:0 18px 50px rgba(0,0,0,.5);transition:top .3s ease,left .3s ease,opacity .2s;color:var(--text)}
  .wt-pop small{color:var(--accent);font-weight:700;font-size:12px;letter-spacing:.5px;text-transform:uppercase}
  .wt-pop h3{margin:4px 0 6px;font:600 21px/1.15 Oswald,sans-serif;text-transform:uppercase;letter-spacing:.3px}
  .wt-pop p{margin:0;color:var(--text);opacity:.88;font-size:14.5px;line-height:1.5}
  .wt-dots{display:flex;gap:5px;margin:14px 0 0}
  .wt-dots i{width:7px;height:7px;border-radius:50%;background:var(--line)}
  .wt-dots i.on{background:var(--accent);width:18px;border-radius:4px}
  .wt-btns{display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:8px}
  .wt-btns .skip{background:none;border:0;color:var(--muted);font:600 14px Inter,sans-serif;padding:10px 4px;cursor:pointer}
  .wt-btns .next{min-height:44px;padding:0 20px;border-radius:12px;border:0;background:var(--accent);color:var(--accent-ink);font:700 15px Inter,sans-serif;cursor:pointer}
  body.light .wt-pop{background:#fff}
  @media (prefers-reduced-motion: reduce){.wh,.wt-hole,.wt-pop{transition:none}}
`;
document.head.appendChild(css);

/* ---------------- Beginscherm ---------------- */
const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#123724"/><path d="M17 34a15 15 0 0 1 25.6-12.2" fill="none" stroke="#f5c518" stroke-width="5.5" stroke-linecap="round"/><path d="M46.5 14.5l-1.2 11.4-10.6-4.2z" fill="#f5c518"/><path d="M47 30a15 15 0 0 1-25.6 12.2" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M17.5 49.5l1.2-11.4 10.6 4.2z" fill="#fff"/></svg>`;
let homeEl = null, homeTimer = null, lastHtml = '';

function firstName(){
  if(WW.role === 'speler'){ const p = WW.player_id && byId(WW.player_id); return p ? p.name : ''; }
  const n = (WW.myName || '').trim();
  return n && n.toLowerCase() !== WW.email.split('@')[0] ? n.split(' ')[0] : '';
}
function greeting(){
  const h = new Date().getHours();
  return h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond';
}
function homeHtml(){
  const wk = THISWEEK, w = ensureWeek(wk), g = w.game || {}, wi = weekInfo(wk);
  const today = new Date(); const isSunday = today.getDay() === 0;
  const name = firstName();
  const trainer = WW.canEdit;
  let card;
  if(g.opp){
    const meta = [
      `<span>${g.ha === 'uit' ? 'Uit' : 'Thuis'}</span>`,
      g.time ? `<span>Aftrap <b>${H(g.time)}</b></span>` : '',
      g.meet ? `<span>Verzamelen <b>${H(g.meet)}</b></span>` : '',
      g.loc ? `<span>📍 ${H(g.loc)}</span>` : ''
    ].join('');
    card = `<div class="wh-card ${isSunday ? 'today' : ''}"><span class="wh-lbl">${isSunday ? 'Vandaag' : 'Zondag ' + fmtD(wi.zo)}</span>
      <b class="wh-opp">${H(g.opp)}</b><div class="wh-meta">${meta}</div></div>`;
  } else {
    card = `<div class="wh-card"><span class="wh-lbl">Zondag ${fmtD(wi.zo)}</span>
      <span class="wh-empty">${trainer ? 'Nog geen tegenstander ingevuld. Dat doe je bij Aanwezig.' : 'Nog geen wedstrijd bekend.'}</span></div>`;
  }
  let extra = '';
  if(trainer){
    const ps = state.players;
    const di = ps.filter(p => (w.att[p.id] || {}).di).length, dO = ps.filter(p => (w.att[p.id] || {}).do).length;
    const off = ps.filter(p => isOff(p.id)).length;
    extra = `<div class="wh-stats"><div><b>${di}</b><span>op dinsdag</span></div><div><b>${dO}</b><span>op donderdag</span></div><div><b>${off}</b><span>afgemeld voor zondag</span></div></div>`;
  } else if(WW.player_id && byId(WW.player_id)){
    const s = availOf(wk, WW.player_id);
    extra = `<div class="wh-card"><span class="wh-lbl">${s === 'ja' ? 'Je komt zondag' : s === 'nee' ? 'Je bent afgemeld' : 'Kom je zondag?'}</span>
      <div class="wh-av" style="margin-top:8px"><button type="button" class="ja" data-av="ja" aria-pressed="${s === 'ja'}">✓ Ik kom</button>
      <button type="button" class="nee" data-av="nee" aria-pressed="${s === 'nee'}">✗ Kan niet</button></div></div>`;
  }
  const acts = trainer
    ? (isSunday
        ? `<button type="button" class="wh-go" data-go="live">⏱ Wedstrijdmodus</button>
           <div class="wh-two"><button type="button" data-go="opstelling">⚽ Opstelling</button><button type="button" data-go="aanwezigheid">✅ Aanwezig</button></div>`
        : `<button type="button" class="wh-go" data-go="opstelling">⚽ Naar de opstelling</button>
           <div class="wh-two"><button type="button" data-go="aanwezigheid">✅ Aanwezigheid</button><button type="button" data-go="live">⏱ Wedstrijd</button></div>`)
    : `<button type="button" class="wh-go" data-go="opstelling">⚽ Bekijk de opstelling</button>`;
  const firstTime = ls(TOUR_KEY(), '') !== '1';
  return `<div class="wh-in">
    <div class="wh-top">${LOGO}<span>Wisselwerk</span></div>
    <p class="wh-hi">${greeting()}${name ? ', ' + H(name) : ''}</p>
    <h1 class="wh-team">${H(WW.team.name)}</h1>
    <p class="wh-club">${H(WW.team.club)}</p>
    ${card}${extra}
    <div class="wh-act">${acts}</div>
    <p class="wh-foot">${firstTime ? 'Hierna krijg je een korte rondleiding.' : 'Week ' + wi.nr}</p>
  </div>`;
}
function paintHome(){
  if(!homeEl) return;
  const html = homeHtml();
  if(html !== lastHtml){ homeEl.innerHTML = html; lastHtml = html; }
}
function showHome(){
  if(homeEl) return;
  homeEl = document.createElement('div');
  homeEl.className = 'wh'; homeEl.id = 'wwHome';
  homeEl.setAttribute('role', 'dialog'); homeEl.setAttribute('aria-label', 'Beginscherm');
  document.body.appendChild(homeEl);
  paintHome();
  homeTimer = setInterval(paintHome, 700);       // data komt binnen terwijl het beginscherm openstaat
  homeEl.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if(!b) return;
    closeHome(b.dataset.go);
  });
}
function closeHome(go){
  if(!homeEl) return;
  clearInterval(homeTimer);
  const el = homeEl; homeEl = null; lastHtml = '';
  if(go === 'live'){ location.hash = '#opstelling'; setTimeout(() => { const b = document.getElementById('liveBtn'); if(b) b.click(); }, 60); }
  else location.hash = '#' + go;
  el.classList.add('out');
  setTimeout(() => el.remove(), reduce ? 0 : 300);
  if(ls(TOUR_KEY(), '') !== '1' && go !== 'live') setTimeout(() => startTour(), reduce ? 50 : 450);
}

/* ---------------- Rondleiding ---------------- */
const STEPS_TRAINER = [
  { sel: '#pitch', title: 'Je opstelling', text: 'Wie het vaakst traint, staat erin. Sleep een speler op een ander om ze te wisselen, ook met de wissels onder het veld.' },
  { sel: '#genBtn', title: 'Genereer', text: 'Maakt een nieuwe opstelling op basis van aanwezigheid, posities en pluspunten. De keeper van de 2e helft blijft staan.' },
  { sel: '#moreBtn', title: 'Meer', text: 'Hier start je de wedstrijdmodus (klok, wissels om de 22 minuten, speeltijd per speler), deel je de opstelling en kies je de formatie. Op zondag staat de wedstrijdknop er direct naast.' },
  { sel: 'nav.bottom a[data-tab="aanwezigheid"]', title: 'Aanwezigheid', text: 'Vink per training aan wie er was. De wedstrijd van zondag vul je hier ook in. Spelers die zich afmelden zie je meteen.' },
  { sel: 'nav.bottom a[data-tab="spelers"]', title: 'Team', text: 'Opkomst en speeltijd per speler. Je ziet meteen wie te weinig speelt. Tik op een speler voor zijn kaart en pluspunten.' },
  { sel: '#potBtn', title: 'Boetepot', text: 'Te laat is €3. Alleen trainers zien de boetepot.' },
  { sel: '#acctBtn', title: 'Jij en je team', text: 'Leden toevoegen, een wachtwoord instellen en van team wisselen. Hier start je deze rondleiding ook opnieuw.' }
];
const STEPS_SPELER = [
  { sel: '#availCard', title: 'Kom je zondag?', text: 'Laat met één tik weten of je komt. Je trainer ziet het meteen.' },
  { sel: '#pitch', title: 'De opstelling', text: 'Zo staat het team er nu voor. Alleen trainers kunnen hem aanpassen.' },
  { sel: 'nav.bottom a[data-tab="aanwezigheid"]', title: 'Aanwezigheid', text: 'Hier zie je wie er op training was.' },
  { sel: 'nav.bottom a[data-tab="spelers"]', title: 'Team', text: 'Opkomst en speeltijd van iedereen in het team.' },
  { sel: '#acctBtn', title: 'Jouw account', text: 'Stel hier een wachtwoord in. Dan log je voortaan in zonder mail.' }
];
let tour = null;
const visible = el => { if(!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };

function startTour(){
  if(tour) return;
  if(location.hash !== '#opstelling') location.hash = '#opstelling';
  if(document.body.classList.contains('matchmode')) return;
  setTimeout(() => {
    const steps = (WW.canEdit ? STEPS_TRAINER : STEPS_SPELER).filter(s => visible(document.querySelector(s.sel)));
    if(!steps.length) return;
    const root = document.createElement('div');
    root.className = 'wt'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Rondleiding');
    root.innerHTML = `<div class="wt-hole"></div><div class="wt-pop" aria-live="polite"></div>`;
    document.body.appendChild(root);
    tour = { steps, i: 0, root, hole: root.querySelector('.wt-hole'), pop: root.querySelector('.wt-pop') };
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.tour === 'skip') endTour();
      if(b.dataset.tour === 'next') next();
    });
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', onKey);
    showStep();
  }, 120);
}
function onKey(e){ if(!tour) return; if(e.key === 'Escape') endTour(); if(e.key === 'ArrowRight' || e.key === 'Enter'){ e.preventDefault(); next(); } }
function next(){ if(!tour) return; if(tour.i >= tour.steps.length - 1) return endTour(); tour.i++; showStep(); }
function showStep(){
  const { steps, i, pop } = tour; const s = steps[i];
  const el = document.querySelector(s.sel);
  const fixed = el && el.closest('nav.bottom, header, .head');
  if(el && !fixed) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  const last = i === steps.length - 1;
  pop.innerHTML = `<small>${i + 1} van ${steps.length}</small><h3>${H(s.title)}</h3><p>${H(s.text)}</p>
    <div class="wt-dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="wt-btns"><button type="button" class="skip" data-tour="skip">${last ? '' : 'Overslaan'}</button>
      <button type="button" class="next" data-tour="next">${last ? 'Klaar' : 'Volgende'}</button></div>`;
  setTimeout(place, fixed ? 0 : 320); place();
  setTimeout(() => { const n = pop.querySelector('.next'); if(n) n.focus({ preventScroll: true }); }, 50);
}
function place(){
  if(!tour) return;
  const el = document.querySelector(tour.steps[tour.i].sel); if(!el) return;
  const r = el.getBoundingClientRect(), pad = 6, vw = innerWidth, vh = innerHeight;
  const hole = { top: Math.max(4, r.top - pad), left: Math.max(4, r.left - pad), w: Math.min(vw - 8, r.width + pad * 2), h: Math.min(vh - 8, r.height + pad * 2) };
  Object.assign(tour.hole.style, { top: hole.top + 'px', left: hole.left + 'px', width: hole.w + 'px', height: hole.h + 'px' });
  const pw = tour.pop.offsetWidth, ph = tour.pop.offsetHeight, gap = 12;
  let top = hole.top + hole.h + gap;
  if(top + ph > vh - 12) top = hole.top - ph - gap;                // past niet onder: erboven
  if(top < 12) top = Math.max(12, Math.min(vh - ph - 12, hole.top + 16)); // groot element: binnenin
  let left = r.left + r.width / 2 - pw / 2;
  left = Math.max(12, Math.min(vw - pw - 12, left));
  Object.assign(tour.pop.style, { top: top + 'px', left: left + 'px' });
}
function endTour(){
  if(!tour) return;
  lsSet(TOUR_KEY(), '1');
  window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
  document.removeEventListener('keydown', onKey);
  tour.root.remove(); tour = null;
  window.scrollTo(0, 0);
}

window.WWTour = { start: () => { if(typeof closeModal === 'function') closeModal(); setTimeout(startTour, 200); } };

/* ---------------- Start ---------------- */
const liveRunning = (() => { try { const l = typeof live === 'function' && live(); return !!(l && !l.done && (l.running || l.acc > 0)); } catch(e) { return false; } })();
if(ls('ww-home-off', '') !== '1' && !location.hash && !liveRunning) showHome();
else if(ls(TOUR_KEY(), '') !== '1' && !liveRunning) setTimeout(startTour, 600);
})();
