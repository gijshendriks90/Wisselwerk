/* Wisselwerk – de app zelf. Wordt geladen door boot.js na het inloggen. */
'use strict';
/* ================= Basisgegevens ================= */
const TRAINERS = [];   // komt uit state.staff (per team)
function syncStaff(){ TRAINERS.length = 0; (state.staff||[]).forEach(n => TRAINERS.push(n)); }
const POSNAME = {K:'Keeper',V:'Verdediger',M:'Middenvelder',A:'Aanvaller',X:'Veldspeler'};
const POSSHORT = {K:'K',V:'V',M:'M',A:'A',X:'VS'};
const FORMATIONS = {
  '4-3-3':  [['K',1],['V',4],['M',3],['A',3]],
  '4-4-2':  [['K',1],['V',4],['M',4],['A',2]],
  '4-2-3-1':[['K',1],['V',4],['M',2],['M',3],['A',1]],
  '3-5-2':  [['K',1],['V',3],['M',5],['A',2]],
  '5-3-2':  [['K',1],['V',5],['M',3],['A',2]],
  '3-4-3':  [['K',1],['V',3],['M',4],['A',3]],
  '4-1-4-1':[['K',1],['V',4],['M',1],['M',4],['A',1]],
  '4-4-2 ruit':[['K',1],['V',4],['M',1],['M',2,70],['M',1],['A',2]],
  '4-3-2-1':[['K',1],['V',4],['M',3],['A',2,40],['A',1]],
  '4-2-2-2':[['K',1],['V',4],['M',2,36],['M',2,72],['A',2]],
  '4-5-1':  [['K',1],['V',4],['M',5],['A',1]],
  '3-4-1-2':[['K',1],['V',3],['M',4],['M',1],['A',2]],
  '3-4-2-1':[['K',1],['V',3],['M',4],['A',2,44],['A',1]],
  '5-4-1':  [['K',1],['V',5],['M',4],['A',1]],
};
// volgorde in de formatiekiezer
const FORDER = ['4-3-3','4-4-2','4-4-2 ruit','4-2-3-1','4-1-4-1','4-3-2-1','4-2-2-2','4-5-1','3-5-2','3-4-3','3-4-1-2','3-4-2-1','5-3-2','5-4-1'];
const FDESC = {
  '4-3-3':'Aanvallend, breed spel met twee buitenspelers',
  '4-4-2':'Klassiek en in balans, twee spitsen',
  '4-2-3-1':'Stevig middenveld met een nummer 10',
  '3-5-2':'Druk middenveld, vleugelverdedigers',
  '5-3-2':'Verdedigend, compact achterin',
  '3-4-3':'Zeer aanvallend, veel druk vooruit',
  '4-1-4-1':'Controle met een controleur voor de defensie',
  '4-4-2 ruit':'Overtal centraal met een nummer 10',
  '4-3-2-1':'De kerstboom: twee schaduwspitsen',
  '4-2-2-2':'Vier aanvallers centraal, veel druk',
  '4-5-1':'Vol middenveld, compact en controle',
  '3-4-1-2':'Een 10 achter twee spitsen',
  '3-4-2-1':'Twee tienen achter één spits',
  '5-4-1':'Zeer verdedigend, laag blok',
};

/* ================= Sportmotor (stap 3): één app voor acht teamsporten =================
   Per sport: spelers in het veld, keeper ja/nee, speelduur, periodes, vaste wisselmomenten,
   formaties en het veld. Alles daaronder (eerlijke verdeling, live wissels, uitleg) is gedeeld. */
const FOOT = {forms:{...FORMATIONS}, order:[...FORDER], desc:{...FDESC}};
const PN_FOOT = {...POSNAME}, PS_FOOT = {...POSSHORT};
const SPORTS = {
  voetbal11:{name:'Voetbal', sub:'11 tegen 11', icon:'⚽', n:11, keeper:true, pmin:45, quarters:false, def:'4-3-3', field:'voetbal', ball:'⚽'},
  voetbal8: {name:'Voetbal 8x8', sub:'Jeugd onder 13', icon:'⚽', n:8, keeper:true, pmin:30, quarters:false, def:'3-3-1', field:'voetbal', ball:'⚽',
    forms:{'3-3-1':[['K',1],['V',3],['M',3],['A',1]], '2-3-2':[['K',1],['V',2],['M',3],['A',2]], '3-2-2':[['K',1],['V',3],['M',2],['A',2]], '2-4-1':[['K',1],['V',2],['M',4],['A',1]]},
    desc:{'3-3-1':'Standaard pupillenvorm, elke lijn bezet','2-3-2':'Aanvallend met twee spitsen','3-2-2':'Stevig achterin, twee spitsen','2-4-1':'Middenveld in overtal'}},
  voetbal6: {name:'Voetbal 6x6', sub:'Jeugd onder 10', icon:'⚽', n:6, keeper:true, pmin:20, quarters:false, def:'2-1-2', field:'voetbal', ball:'⚽',
    forms:{'2-1-2':[['K',1],['V',2],['M',1],['A',2]], '1-3-1':[['K',1],['V',1],['M',3],['A',1]], '2-2-1':[['K',1],['V',2],['M',2],['A',1]]},
    desc:{'2-1-2':'Ruit: breed en eenvoudig','1-3-1':'Controle op het middenveld','2-2-1':'Veilig achterin'}},
  zaal:     {name:'Zaalvoetbal', sub:'5 tegen 5', icon:'🥅', n:5, keeper:true, pmin:20, quarters:false, def:'1-2-1', field:'zaal', ball:'⚽',
    forms:{'1-2-1':[['K',1],['V',1],['M',2],['A',1]], '2-2':[['K',1],['V',2],['A',2]], '3-1':[['K',1],['V',1],['M',2],['A',1,30]]},
    desc:{'1-2-1':'Ruit, de basisvorm in de zaal','2-2':'Vierkant: rustig opbouwen','3-1':'Drie achter, één pivot'}},
  hockey:   {name:'Hockey', sub:'11 tegen 11', icon:'🏑', n:11, keeper:true, pmin:35, quarters:true, def:'4-3-3', field:'hockey', ball:'⚪',
    forms:{'4-3-3':[['K',1],['V',4],['M',3],['A',3]], '3-4-3':[['K',1],['V',3],['M',4],['A',3]], '4-4-2':[['K',1],['V',4],['M',4],['A',2]], '3-3-1-3':[['K',1],['V',3],['M',3],['M',1],['A',3]]},
    desc:{'4-3-3':'Klassieke hockeyopstelling','3-4-3':'Breed middenveld, veel druk','4-4-2':'Compact en in balans','3-3-1-3':'Met een spelverdeler achter de spitsen'}},
  handbal:  {name:'Handbal', sub:'7 tegen 7', icon:'🤾', n:7, keeper:true, pmin:30, quarters:false, def:'6-0', field:'handbal', ball:'🤾',
    forms:{'6-0':[['K',1],['V',2],['M',3],['A',1]], '5-1':[['K',1],['V',2],['M',2],['A',2]], '3-2-1':[['K',1],['V',3],['M',2],['A',1]]},
    desc:{'6-0':'Twee hoeken, drie opbouwers, één cirkel','5-1':'Met een vooruitgeschoven verdediger','3-2-1':'Aanvallend verdedigen'}},
  basketbal:{name:'Basketbal', sub:'5 tegen 5', icon:'🏀', n:5, keeper:false, pmin:20, quarters:true, def:'2-2-1', field:'basketbal', ball:'🏀',
    forms:{'2-2-1':[['V',2],['M',2],['A',1]], '1-2-2':[['V',1],['M',2],['A',2]], '2-1-2':[['V',2],['M',1],['A',2]]},
    desc:{'2-2-1':'Twee guards, twee forwards, één center','1-2-2':'Eén spelverdeler, twee bigs','2-1-2':'Zone-achtig, sterk onder de ring'}},
  korfbal:  {name:'Korfbal', sub:'8 tegen 8', icon:'🧺', n:8, keeper:false, pmin:30, quarters:false, def:'4-4', field:'korfbal', ball:'🟡',
    forms:{'4-4':[['V',4],['A',4]]}, desc:{'4-4':'Vier in het verdedigingsvak, vier in het aanvalsvak'}}
};
SPORTS.voetbal11.forms = FOOT.forms; SPORTS.voetbal11.desc = FOOT.desc; SPORTS.voetbal11.order = FOOT.order;
const POSLAB = {
  hockey:{V:'Verdediger', M:'Middenvelder', A:'Aanvaller'},
  handbal:{K:'Keeper', V:'Hoekspeler', M:'Opbouwer', A:'Cirkelspeler'},
  basketbal:{V:'Guard', M:'Forward', A:'Center', K:'Guard'},
  korfbal:{V:'Verdediger', A:'Aanvaller', M:'Allround', K:'Allround'},
  zaal:{V:'Laatste man', M:'Vleugel', A:'Pivot'}
};
const POSSH = {handbal:{V:'HK', M:'OB', A:'CS'}, basketbal:{V:'G', M:'F', A:'C', K:'G'}, korfbal:{V:'VD', A:'AV', M:'AR', K:'AR'}, zaal:{V:'LM', M:'VL', A:'PV'}};
const SPORT = () => SPORTS[state.sport] || SPORTS.voetbal11;
let HALF = 2700, HALFMIN = 45, MOMENTS = [];
function applySport(){
  const S = SPORT(), key = SPORTS[state.sport] ? state.sport : 'voetbal11';
  for(const k of Object.keys(FORMATIONS)) delete FORMATIONS[k]; Object.assign(FORMATIONS, S.forms);
  FORDER.splice(0, FORDER.length, ...(S.order || Object.keys(S.forms)));
  for(const k of Object.keys(FDESC)) delete FDESC[k]; Object.assign(FDESC, S.desc);
  Object.assign(POSNAME, PN_FOOT, POSLAB[S.field] || {}); Object.assign(POSSHORT, PS_FOOT, POSSH[S.field] || {});
  if(!FORMATIONS[state.formation]) state.formation = S.def;
  HALFMIN = S.pmin; HALF = S.pmin*60;
  // wisselmomenten: halverwege elke helft (of na elk kwart) en in de rust
  const mid = S.quarters ? HALF/2 : Math.round(HALF*0.49/60)*60, lab = m => `${m}'`;
  MOMENTS = S.quarters
    ? [{key:'m22', half:1, el:mid, label:'Na Q1'}, {key:'rust', half:2, el:0, label:'Rust'}, {key:'m67', half:2, el:mid, label:'Na Q3'}]
    : [{key:'m22', half:1, el:mid, label:lab(mid/60)}, {key:'rust', half:2, el:0, label:'Rust'}, {key:'m67', half:2, el:mid, label:lab(HALFMIN+mid/60)}];
  document.body.dataset.sport = S.field; document.body.classList.toggle('nokeeper', !S.keeper);
  document.querySelectorAll('svg.lines').forEach(svg => { if(!svg.dataset.foot) svg.dataset.foot = svg.innerHTML; svg.innerHTML = S.field==='voetbal' ? svg.dataset.foot : FIELDS[S.field]; });
}
const FIELDS = {
  zaal:`<rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="7"/><path d="M18 3 Q18 19 34 19 Q50 19 50 3"/><path d="M18 97 Q18 81 34 81 Q50 81 50 97"/><circle cx="34" cy="50" r=".8" fill="rgba(255,255,255,.75)"/>`,
  hockey:`<rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><line x1="3" y1="27" x2="65" y2="27"/><line x1="3" y1="73" x2="65" y2="73"/><path d="M12 3 Q12 25 34 25 Q56 25 56 3"/><path d="M12 97 Q12 75 34 75 Q56 75 56 97"/><path d="M8 3 Q8 30 34 30 Q60 30 60 3" stroke-dasharray="1.5 1.5"/><path d="M8 97 Q8 70 34 70 Q60 70 60 97" stroke-dasharray="1.5 1.5"/>`,
  handbal:`<rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><path d="M14 3 Q14 19 34 19 Q54 19 54 3"/><path d="M14 97 Q14 81 34 81 Q54 81 54 97"/><path d="M8 3 Q8 27 34 27 Q60 27 60 3" stroke-dasharray="2 1.5"/><path d="M8 97 Q8 73 34 73 Q60 73 60 97" stroke-dasharray="2 1.5"/><circle cx="34" cy="50" r="3"/>`,
  basketbal:`<rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="7"/><rect x="25" y="3" width="18" height="20"/><rect x="25" y="77" width="18" height="20"/><circle cx="34" cy="23" r="5"/><circle cx="34" cy="77" r="5"/><path d="M8 3 L8 10 Q8 34 34 34 Q60 34 60 10 L60 3"/><path d="M8 97 L8 90 Q8 66 34 66 Q60 66 60 90 L60 97"/><circle cx="34" cy="7" r="1.4"/><circle cx="34" cy="93" r="1.4"/>`,
  korfbal:`<rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50" stroke-width=".8"/><circle cx="34" cy="18" r="1.8"/><circle cx="34" cy="82" r="1.8"/><circle cx="34" cy="18" r="9" stroke-dasharray="1.5 1.5"/><circle cx="34" cy="82" r="9" stroke-dasharray="1.5 1.5"/><text x="5" y="47" font-size="3" fill="rgba(255,255,255,.6)" stroke="none">AANVALSVAK</text><text x="5" y="55.5" font-size="3" fill="rgba(255,255,255,.6)" stroke="none">VERDEDIGINGSVAK</text>`
};
const TRAITS = [
  {key:'con', label:'Conditie', icon:'🫁', short:'C', items:[
    ['con_uit','Uithoudingsvermogen'],['con_tempo','Hoog werktempo'],['con_druk','Blijft druk zetten'],
    ['con_herstel','Snel herstel na sprint'],['con_eind','Fris tot het eind'],['con_terug','Loopt altijd terug']]},
  {key:'kr', label:'Kracht', icon:'💪', short:'K', items:[
    ['kr_duel','Sterk in duels'],['kr_kop','Kopsterk'],['kr_trap','Harde trap'],
    ['kr_afscherm','Bal afschermen'],['kr_sprong','Sprongkracht'],['kr_tackle','Goede sliding / tackle']]},
  {key:'sn', label:'Snelheid', icon:'⚡', short:'S', items:[
    ['sn_start','Explosieve start'],['sn_top','Topsnelheid'],['sn_wend','Wendbaar'],
    ['sn_om','Snel omschakelen'],['sn_bal','Snel met de bal'],['sn_denk','Snel van begrip']]},
  {key:'te', label:'Techniek', icon:'🎯', short:'T', items:[
    ['te_aanname','Goede aanname'],['te_pass','Korte pass'],['te_lang','Lange bal'],['te_dribbel','Dribbel / 1-tegen-1'],
    ['te_afwerk','Afwerken'],['te_voorzet','Voorzetten'],['te_overzicht','Overzicht / spelinzicht'],['te_twee','Tweebenig balvaardig']]},
];
const TRAITNAME = {}; TRAITS.forEach(g => g.items.forEach(([k,l]) => TRAITNAME[k]=l));

// [rugnummer, naam, positie, 2e positie]
const POSVERSION = 3;

function rowY(ri, n){ if(typeof SPORT==='function' && !SPORT().keeper) return n===2 ? (ri===0 ? 76 : 26) : 84 - ri*(66/Math.max(1,n-1)); return ri===0 ? 88 : 70 - (ri-1)*(56/Math.max(1,n-2)); }
function rowX(j, k, wo){ const w = wo ?? ({1:0,2:36,3:70,4:76,5:80}[k] ?? 80); return k===1 ? 50 : 50 - w/2 + j*(w/(k-1)); }

/* ================= State ================= */
function freshState(){
  return {players:[], weeks:{}, kept:{}, coach:'', formation:'4-3-3', posVersion:POSVERSION, staff:[], swaps:[], fines:[]};
}
const KEY = 'ww-state-' + WW.team.id;
function saveLocal(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }
function loadLocal(){ try{ const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; }catch(e){ return null; } }

let state = loadLocal() || freshState();

/* ---- Weken: aanwezigheid, trainers en staf zondag worden per week bewaard ---- */
function isoKey(d){ const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay()||7;
  t.setUTCDate(t.getUTCDate()+4-day); const y = t.getUTCFullYear(); const w = Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7); return y+'-W'+String(w).padStart(2,'0'); }
function mondayOf(key){ const [y,w] = key.split('-W').map(Number); const j4 = new Date(Date.UTC(y,0,4)); const dd = j4.getUTCDay()||7;
  const m = new Date(Date.UTC(y,0,4-dd+1+(w-1)*7)); return new Date(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate()); }
function shiftWeek(key, n){ const m = mondayOf(key); m.setDate(m.getDate()+7*n); return isoKey(m); }
const MND = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
const fmtD = d => d.getDate()+' '+MND[d.getMonth()];
function weekInfo(key){ const m = mondayOf(key); const add = n => { const d = new Date(m); d.setDate(m.getDate()+n); return d; };
  return {nr:+key.split('-W')[1], di:add(1), do:add(3), zo:add(6)}; }
const THISWEEK = isoKey(new Date());
let viewWeek = THISWEEK;
const isWeekKey = k => /^\d{4}-W\d{2}$/.test(k);
function ensureWeek(key){
  if(!state.weeks[key]){
    const prev = Object.keys(state.weeks).filter(k=>k<key).sort().pop();
    const t = prev && state.weeks[prev].trainer ? state.weeks[prev].trainer : {di:TRAINERS[0]||'',di2:'',do:TRAINERS[1]||TRAINERS[0]||''};
    state.weeks[key] = {att:{}, trainer:{...t}, match:{}};
  }
  const w = state.weeks[key];
  if(!w.att) w.att = {}; if(!w.trainer) w.trainer = {di:TRAINERS[0]||'',di2:'',do:TRAINERS[1]||TRAINERS[0]||''};
  if(w.trainer.di2===undefined) w.trainer.di2 = ''; if(!w.match) w.match = {};
  if(!w.off) w.off = {}; if(!w.game) w.game = {opp:'', ha:'thuis', time:'', meet:''};
  return w;
}
// oude gegevens (één week) overzetten naar deze week; daarna wijzen state.att/trainer/match naar de gekozen week
function migrateOld(){
  const own = k => { const pd = Object.getOwnPropertyDescriptor(state,k); return pd && 'value' in pd ? pd.value : undefined; };
  const a = own('att'), t = own('trainer'), m = own('match');
  if(a!==undefined || t!==undefined || m!==undefined){
    const w = ensureWeek(THISWEEK);
    if(a && Object.keys(a).length && !Object.keys(w.att).length) w.att = a;
    if(t) w.trainer = {di2:'', ...t};
    if(m && Object.keys(m).length) w.match = m;
    delete state.att; delete state.trainer; delete state.match;
  }
  ['att','trainer','match'].forEach(k => { if(!Object.getOwnPropertyDescriptor(state,k))
    Object.defineProperty(state, k, {configurable:true, enumerable:false, get:()=>ensureWeek(viewWeek)[k], set:v=>{ ensureWeek(viewWeek)[k] = v; }}); });
}
function seasonTotals(id){
  let pres = 0, abs = 0;
  for(const w of Object.values(state.weeks)){
    const vals = Object.values(w.att||{}); const a = (w.att||{})[id] || {};
    for(const d of ['di','do']) if(vals.some(x=>x && x[d])) { a[d] ? pres++ : abs++; }
  }
  return {pres, abs, pct: pres+abs ? Math.round(pres/(pres+abs)*100) : null};
}

function normalize(){
  if(!state.policy || typeof state.policy !== 'object') state.policy = {mode:'opkomst', minPct:0};
  if(!['opkomst','seizoen','gelijk'].includes(state.policy.mode)) state.policy.mode = 'opkomst';
  if(!SPORTS[state.sport]) state.sport = 'voetbal11';
  applySport();
  if(!state.kept) state.kept = {};
  if(!Array.isArray(state.swaps)) state.swaps = [];
  if(!Array.isArray(state.fines)) state.fines = [];
  if(!state.lock || typeof state.lock!=='object') state.lock = {h:'', s:''};
  if(!state.weeks || typeof state.weeks!=='object') state.weeks = {};
  if(!Array.isArray(state.staff)) state.staff = [];
  syncStaff();
  migrateOld();
  if(state.posVersion !== POSVERSION){
    state.posVersion = POSVERSION;
  }
  state.players.forEach(p => { if(!Array.isArray(p.traits)) p.traits = []; if(typeof p.foot!=='string') p.foot = ''; if(p.pos2===undefined) p.pos2=''; });
}
normalize();
let seed = 1;

/* ================= Gedeelde opslag (db) =================
   Vier documenten zodat twee trainers tegelijk verschillende dingen kunnen aanpassen:
   team/players, team/att, team/kept, team/settings — elk { v: "<json>", t: tijdstip } */
const SECTIONS = {
  players:  { get:()=>state.players, set:v=>{ state.players = v; } },
  att:      { get:()=>state.weeks, set:v=>{
                if(v && Object.keys(v).length && !Object.keys(v).every(isWeekKey)) ensureWeek(THISWEEK).att = v;   // oud formaat
                else state.weeks = v || {}; } },
  kept:     { get:()=>state.kept, set:v=>{ state.kept = v; } },
  fines:    { get:()=>state.fines, set:v=>{ state.fines = Array.isArray(v) ? v : []; } },
  settings: { get:()=>({coach:state.coach, formation:state.formation, posVersion:state.posVersion, swaps:state.swaps, staff:state.staff, policy:state.policy, sport:state.sport, sportlink:state.sportlink}),
              set:v=>{ const {trainer, match, ...rest} = v; Object.assign(state, rest);
                       const w = ensureWeek(THISWEEK); if(match && !Object.keys(w.match).length) w.match = match; } },
};
let db = null, readOnly = false;
const pending = {}, writing = {}, again = {}, lastSent = {};
const syncEl = document.getElementById('sync');
function setSync(cls, txt){ const was = syncEl.className; syncEl.className = 'sync '+cls; syncEl.textContent = txt;
  if(cls==='ok' && was.includes('busy')){ void syncEl.offsetWidth; syncEl.classList.add('flash'); } }

function changed(section){
  if(isLocked()){ nudgeLock(); return; }
  saveLocal();
  if(!db || readOnly) return;
  setSync('busy','Opslaan…');
  clearTimeout(pending[section]);
  pending[section] = setTimeout(()=>{ pending[section]=null; writeSection(section); }, 600);
}
async function writeSection(section){
  if(writing[section]){ again[section] = true; return; }
  writing[section] = true;
  const v = JSON.stringify(SECTIONS[section].get());
  try{
    if(v !== lastSent[section]){ await db.doc('team/'+section).set({v, t:Date.now()}); lastSent[section] = v; }
    if(!Object.values(pending).some(Boolean) && Object.values(writing).filter(Boolean).length<=1 && !again[section]) setSync('ok','Opgeslagen');
  }catch(e){
    if(e && e.code==='invalid_argument'){ readOnly = true; setSync('off','Alleen bekijken'); }
    else if(e && e.code==='quota_exceeded'){ setSync('off','Opslag vol'); }
    else setSync('off','Niet opgeslagen');
  }
  writing[section] = false;
  if(again[section]){ again[section] = false; writeSection(section); }
  else if(syncEl.classList.contains('busy') && !Object.values(pending).some(Boolean) && !Object.values(writing).some(Boolean)) setSync('ok','Opgeslagen');
}
function startSync(){
  let gotFirst = false;
  const timer = setTimeout(()=>{ if(!gotFirst) setSync('off','Offline'); }, 10000);
  Object.keys(SECTIONS).forEach(section => {
    db.doc('team/'+section).onSnapshot(snap => {
      if(!snap.metadata.fromCache){ gotFirst = true; clearTimeout(timer); if(!syncEl.classList.contains('busy') && !syncEl.classList.contains('off')) setSync('ok', readOnly ? 'Live' : 'Opgeslagen'); }
      if(snap.metadata.hasPendingWrites || pending[section] || writing[section]) return;
      if(!snap.exists){
        // nog niets bewaard: zet de gegevens van dit apparaat erin (eenmalig)
        if(!snap.metadata.fromCache && !readOnly) writeSection(section);
        return;
      }
      const d = snap.data(); if(!d || typeof d.v !== 'string') return;
      if(d.v === JSON.stringify(SECTIONS[section].get())){ lastSent[section] = d.v; return; }
      try{ SECTIONS[section].set(JSON.parse(d.v)); lastSent[section] = d.v; normalize(); saveLocal(); rerender(); }catch(e){}
    }, err => { clearTimeout(timer); setSync('off','Offline'); });
  });
}
(async () => {
  db = window.WWDB || null; readOnly = !WW.canEdit;
  if(db) startSync(); else setSync('off','Offline');
})();

/* ================= Helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const att = id => state.att[id] || (state.att[id] = {di:false,do:false});
const score = id => (att(id).di?1:0) + (att(id).do?1:0);
/* ---- Speeltijdregels (stap 1): per team in te stellen, de app houdt zich eraan en legt het uit ---- */
const POLICIES = {
  opkomst: {name:'Wie traint, speelt', short:'Opkomst telt', desc:'Spelers die beide trainingen waren gaan voor in de basis en krijgen iets meer minuten. Wie niet trainde, speelt niet.', needTraining:true, wAtt:1.15, season:0.25},
  seizoen: {name:'Eerlijk over het seizoen', short:'Seizoensbalans', desc:'Wie dit seizoen minder speelde, start eerder en krijgt meer minuten. Trainen blijft nodig om mee te doen.', needTraining:true, wAtt:1.05, season:1},
  gelijk:  {name:'Iedereen evenveel', short:'Gelijke speeltijd', desc:'Iedereen die zondag kan, speelt evenveel, ook zonder training. Over het seizoen trekt de app verschillen recht.', needTraining:false, wAtt:1, season:1}
};
const MINPCT = [[0,'Geen minimum'],[50,'Minimaal 50% per wedstrijd'],[75,'Minimaal 75% per wedstrijd']];
const pol = () => POLICIES[(state.policy||{}).mode] || POLICIES.opkomst;
const eligible = id => !isOff(id) && (!pol().needTraining || score(id) > 0);
const byNum = (a,b) => (a.num||99) - (b.num||99);
const byId = id => state.players.find(p=>p.id===id);
const has = (p,t) => p.traits.includes(t);
const tcount = (p,g) => p.traits.filter(t=>t.startsWith(g+'_')).length;
const nm = p => `${p.name} (${p.num})`;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),1700); }

function footSVG(side){
  const g = `<path d="M12 30.5c-4.6 0-6-4.3-5.6-9.2.4-4.6-.9-7.7 1-10.4 2-2.6 7.6-2.7 9-.1 1.6 3 .2 6.8.7 10.6.6 5-1 9.1-5.1 9.1z"/>
    <circle cx="8.3" cy="5.6" r="2.5"/><circle cx="11.8" cy="4.1" r="1.6"/><circle cx="14.4" cy="4.8" r="1.4"/><circle cx="16.5" cy="6.4" r="1.2"/><circle cx="18" cy="8.5" r="1"/>`;
  return `<svg viewBox="0 0 24 32" aria-hidden="true">${side==='L' ? `<g transform="translate(24 0) scale(-1 1)">${g}</g>` : g}</svg>`;
}
function footBtns(p, big){
  return ['L','R'].map(s => `<button type="button" class="foot ${big?'big':''} ${p.foot.includes(s)?'on':''}" data-foot="${s}" data-id="${p.id}"
    aria-pressed="${p.foot.includes(s)}" aria-label="${s==='L'?'Links':'Rechts'}benig">${footSVG(s)}<small>${big?(s==='L'?'Links':'Rechts'):s}</small></button>`).join('');
}
function toggleFoot(id, s){
  const p = byId(id); const set = new Set(p.foot.split('').filter(Boolean));
  set.has(s) ? set.delete(s) : set.add(s);
  p.foot = ['L','R'].filter(x=>set.has(x)).join('');
  changed('players');
  toast(`${p.name}: ${p.foot==='LR'?'tweebenig':p.foot==='L'?'linksbenig':p.foot==='R'?'rechtsbenig':'voet onbekend'}`);
}
const footName = f => f==='LR'?'tweebenig':f==='L'?'links':f==='R'?'rechts':'';

/* ================= Routing ================= */
const TABS = ['opstelling','spelers','aanwezigheid','formatie','kennis'];
let currentTab = 'opstelling';
function route(){
  const h = location.hash.slice(1);
  currentTab = TABS.includes(h) ? h : 'opstelling';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('show', s.id==='tab-'+currentTab));
  document.querySelectorAll('nav.bottom a').forEach(a => a.classList.toggle('active', a.dataset.tab===currentTab || (currentTab==='formatie' && a.dataset.tab==='kennis')));
  window.scrollTo(0,0);
  rerender(); applyOpTab();
}
function rerender(){
  renderAvailCard(); syncToolbar(); renderMatchSummary();
  if(currentTab==='opstelling') setTimeout(renderLive, 0);
  renderPot(); applyLock();
  if(modalKind==='fines') renderFines();
  if(currentTab==='spelers') renderPlayers();
  if(currentTab==='aanwezigheid') renderAtt();
  if(currentTab==='formatie') renderFormations();
  if(currentTab==='opstelling') renderLineup();
  if(currentTab==='kennis') renderKennis();
  if($('#overlay').classList.contains('show') && sheetId) renderSheet();
}
window.addEventListener('hashchange', route);

/* ================= Spelers ================= */
/* ---- Spelerskaart in FIFA-stijl: zes cijfers (50-95) uit de pluspunten ---- */
const FSTATS = [
  ['SNE','Snelheid', ['sn_start','sn_top','sn_om','sn_bal']],
  ['SCH','Schieten', ['te_afwerk','kr_trap']],
  ['PAS','Passen',   ['te_pass','te_lang','te_voorzet','te_overzicht']],
  ['DRI','Dribbelen',['te_dribbel','te_aanname','sn_wend','te_twee']],
  ['VER','Verdedigen',['kr_duel','kr_tackle','kr_kop','con_terug']],
  ['FYS','Fysiek',   ['con_uit','con_tempo','con_druk','con_herstel','con_eind','kr_afscherm','kr_sprong']],
];
function fifaStats(p){ return FSTATS.map(([k,l,ts]) => [k, l, 50 + Math.round(45 * ts.filter(t=>has(p,t)).length / ts.length)]); }
const ROLEABBR = {gk:'K', cv:'CV', '6':'CVM', '8':'CM', '10':'CAM', spits:'SP', diep:'SP', target:'SP'};
function cardPos(p, LL){
  const e = LL && LL.lines.flatMap(l=>l.players).find(x=>x && x.p===p);
  if(e){ if(ROLEABBR[e.type]) return ROLEABBR[e.type];
    const side = e.side==='L' ? 'L' : e.side==='R' ? 'R' : 'C';
    if(e.type==='back') return side==='L'?'LB':'RB';
    if(e.type==='wb') return side==='L'?'LVB':'RVB';
    if(e.type==='buiten') return side==='L'?'LM':'RM';
    if(e.type==='vleugel') return side==='L'?'LW':'RW'; }
  return {K:'K',V:'CV',M:'CM',A:'SP',X:'VS'}[p.pos];
}
function fifaCard(p, LL, big){
  const t = seasonTotals(p.id), st = fifaStats(p);
  return `<div class="fcardx ${big?'big':''}" ${big?'':`data-open="${p.id}" role="button" tabindex="0"`} aria-label="${esc(p.name)}, nummer ${p.num}">
    <div class="fx-top"><div class="fx-pos"><b>${cardPos(p, LL)}</b><span>${POSNAME[p.pos].slice(0,4)}${p.pos2?' / '+POSNAME[p.pos2].slice(0,4):''}</span></div>
      <div class="fx-club">IJB</div></div>
    <div class="fx-num">${p.num}</div>
    <div class="fx-name">${esc(p.name)}</div>
    <div class="fx-stats">${st.map(([k,l,v]) => `<div class="fx-s" title="${l}"><b data-k="${k}">${v}</b><span>${k}</span></div>`).join('')}</div>
    <div class="fx-foot">${big ? `<span class="fx-tag">${p.foot==='LR'?'Tweebenig':p.foot==='L'?'Linksbenig':p.foot==='R'?'Rechtsbenig':'Voet ?'}</span>` : `<div class="feet">${footBtns(p,false)}</div>`}
      <span class="fx-tag">${t.pct===null?'Opkomst –':'Opkomst '+t.pct+'%'}</span></div>
  </div>`;
}
let sheetPrev = null;
const seasonMin = id => Object.values(state.weeks).reduce((n,w)=>n+((w.minutes||{})[id]||0),0);
const gamesPlayed = () => Object.values(state.weeks).filter(w => w.minutes && Object.keys(w.minutes).length).length;
let teamView = (()=>{ try{ return localStorage.getItem('ww-teamview') || 'lijst'; }catch(e){ return 'lijst'; } })();
let teamSort = 'num';
function fairHtml(ps){
  const g = gamesPlayed();
  if(!g) return `<div class="fair empty"><b>Eerlijke speeltijd</b><span>Speel een wedstrijd in de wedstrijdmodus. Daarna zie je hier hoeveel minuten iedereen kreeg, en wie te weinig speelt.</span></div>`;
  const mins = ps.map(p => ({p, m: seasonMin(p.id)}));
  const avg = Math.round(mins.reduce((n,x)=>n+x.m,0) / Math.max(1, mins.length));
  const low = mins.filter(x => x.m < avg*0.7).sort((a,b)=>a.m-b.m);
  const max = Math.max(...mins.map(x=>x.m)), min = Math.min(...mins.map(x=>x.m));
  return `<div class="fair ${low.length?'warn':'ok'}"><b>${low.length ? `${low.length} speler${low.length>1?'s':''} ${low.length>1?'spelen':'speelt'} te weinig` : 'Speeltijd is eerlijk verdeeld'}</b>
    <span>${g} wedstrijd${g>1?'en':''} · gemiddeld ${avg}' per speler · verschil ${max-min}'</span>
    ${low.length ? `<span class="fair-low">${low.slice(0,4).map(x=>`${esc(x.p.name)} <em>${x.m}'</em>`).join(' · ')}</span>` : ''}</div>`;
}
function renderPlayers(){
  const ps = [...state.players].sort(byNum);
  $('#playerCount').textContent = `Spelers (${ps.length})`;
  let tools = document.getElementById('teamTools');
  if(!tools){ tools = document.createElement('div'); tools.id = 'teamTools'; tools.className = 'teamtools'; $('#playerCount').parentNode.appendChild(tools); }
  tools.innerHTML = `<div class="seg2" role="group" aria-label="Weergave">${[['lijst','Lijst'],['kaarten','Kaarten']].map(([k,l])=>`<button type="button" data-tv="${k}" aria-pressed="${teamView===k}">${l}</button>`).join('')}</div>`;
  let fb = document.getElementById('fairBox');
  if(!fb){ fb = document.createElement('div'); fb.id = 'fairBox'; $('#playerList').parentNode.insertBefore(fb, $('#playerList').previousElementSibling); }
  fb.innerHTML = fairHtml(ps);
  const pl = $('#playerList');
  if(teamView === 'kaarten'){
    const LL = L || buildLineup();
    pl.className = 'pcards'; pl.innerHTML = ps.map(p => fifaCard(p, LL)).join(''); return;
  }
  const rows = ps.map(p => ({p, t: seasonTotals(p.id), m: seasonMin(p.id)}));
  if(teamSort === 'opkomst') rows.sort((a,b) => (b.t.pct??-1) - (a.t.pct??-1));
  if(teamSort === 'speeltijd') rows.sort((a,b) => a.m - b.m);
  const maxM = Math.max(1, ...rows.map(r=>r.m)), avgM = rows.reduce((n,r)=>n+r.m,0)/Math.max(1,rows.length), g = gamesPlayed();
  pl.className = 'tlist' + (g ? '' : ' nog');
  pl.innerHTML = `<div class="tsort" role="group" aria-label="Sorteer">${(g ? [['num','Nummer'],['opkomst','Opkomst'],['speeltijd','Minste speeltijd']] : [['num','Nummer'],['opkomst','Opkomst']]).map(([k,l])=>`<button type="button" data-ts="${k}" aria-pressed="${teamSort===k}">${l}</button>`).join('')}</div>`
    + rows.map(({p,t,m}) => `<button type="button" class="trow" data-open="${p.id}">
      <span class="num">${p.num}</span>
      <span class="tn"><b>${esc(p.name)}</b><small>${POSNAME[p.pos]}${p.pos2?' / '+POSNAME[p.pos2]:''}</small></span>
      <span class="tm"><span class="tbar"><i style="width:${t.pct??0}%"></i></span><small>${t.pct===null?'–':t.pct+'%'} opkomst</small></span>
      <span class="tmin ${g && m < avgM*0.7 ? 'low':''}"><b>${m}'</b><small>gespeeld</small></span></button>`).join('');
}
document.addEventListener('click', e => {
  const tv = e.target.closest('[data-tv]'); if(tv){ teamView = tv.dataset.tv; try{ localStorage.setItem('ww-teamview', teamView); }catch(_){}; renderPlayers(); return; }
  const ts = e.target.closest('[data-ts]'); if(ts){ teamSort = ts.dataset.ts; renderPlayers(); }
});
$('#playerList').addEventListener('keydown', e => { if(e.key==='Enter' && e.target.matches('.fcardx')) openSheet(e.target.dataset.open); });
$('#playerList').addEventListener('click', e => {
  const f = e.target.closest('.foot');
  if(f){ e.stopPropagation(); toggleFoot(f.dataset.id, f.dataset.foot); renderPlayers(); return; }
  const r = e.target.closest('[data-open]'); if(r) openSheet(r.dataset.open);
});

/* Spelersprofiel (groot keuzemenu) */
let sheetId = null;
function openSheet(id){ sheetId = id; renderSheet(); $('#overlay').classList.add('show'); document.body.style.overflow='hidden'; }
function closeSheet(){ $('#overlay').classList.remove('show'); document.body.style.overflow=''; sheetId=null; if(currentTab==='spelers') renderPlayers(); }
function renderSheet(){
  const p = byId(sheetId); if(!p) return;
  $('#shNum').textContent = p.num; $('#shName').textContent = p.name;
  const body = $('#shBody'); const st = body.scrollTop;
  const stNow = Object.fromEntries(fifaStats(p).map(([k,,v])=>[k,v]));
  body.innerHTML = `<div class="sgroup why-g"><h4>⚖️ Waarom speelt ${esc(p.name)} (niet)?</h4>${whyHtml(p.id)}</div><div class="fx-wrap">${fifaCard(p, L || buildLineup(), true)}</div>
    ${(()=>{ const t = seasonTotals(p.id); return `<div class="sgroup"><h4>📅 Trainingen (alle weken)</h4>
      <div class="astats"><div><b style="color:var(--green)">${t.pres}</b><span>aanwezig</span></div><div><b style="color:var(--red)">${t.abs}</b><span>afwezig</span></div>
      <div><b>${t.pct===null?'–':t.pct+'%'}</b><span>opkomst</span></div>
      <div><b>${Object.values(state.weeks).reduce((n,w)=>n+((w.minutes||{})[p.id]||0),0)}'</b><span>speeltijd</span></div></div></div>`; })()}
    <div class="sgroup"><h4>Positie</h4>
      <div class="two-col lk">
        <div><label>Hoofdpositie</label><select data-f="pos">${['K','V','M','A','X'].map(k=>`<option value="${k}" ${p.pos===k?'selected':''}>${POSNAME[k]}</option>`).join('')}</select></div>
        <div><label>2e positie</label><select data-f="pos2"><option value="">Geen</option>${['V','M','A'].map(k=>`<option value="${k}" ${p.pos2===k?'selected':''}>${POSNAME[k]}</option>`).join('')}</select></div>
      </div></div>
    <div class="sgroup"><h4>👟 Voorkeursvoet</h4>
      <div class="footpick">${footBtns(p,true)}<span class="lbl">${p.foot==='LR'?'Tweebenig':p.foot==='L'?'Linksbenig':p.foot==='R'?'Rechtsbenig':'Nog niet ingevuld'}</span></div></div>
    ${TRAITS.map(g=>`
      <div class="sgroup g-${g.key}"><h4>${g.icon} ${g.label}<span class="cnt">${tcount(p,g.key)} gekozen</span></h4>
        <div class="tchips">${g.items.map(([k,l])=>`<button type="button" class="tchip ${has(p,k)?'on':''}" data-t="${k}" aria-pressed="${has(p,k)}">${l}</button>`).join('')}</div>
      </div>`).join('')}`;
  body.scrollTop = st;
  if(sheetPrev && sheetPrev.id===p.id) Object.entries(stNow).forEach(([k,v]) => { if(v!==sheetPrev.st[k]){ const el = body.querySelector(`.fx-s b[data-k="${k}"]`); if(el){ el.classList.add(v>sheetPrev.st[k]?'up':'down'); } } });
  sheetPrev = {id:p.id, st:stNow};
}
$('#shBody').addEventListener('click', e => {
  const p = byId(sheetId); if(!p) return;
  const f = e.target.closest('.foot'); if(f){ toggleFoot(p.id, f.dataset.foot); renderSheet(); return; }
  const c = e.target.closest('.tchip'); if(!c) return;
  const k = c.dataset.t;
  p.traits = has(p,k) ? p.traits.filter(t=>t!==k) : [...p.traits, k];
  changed('players'); renderSheet();
});
$('#shBody').addEventListener('change', e => {
  const s = e.target.closest('select[data-f]'); if(!s) return;
  const p = byId(sheetId); p[s.dataset.f] = s.value; changed('players');
  toast(`${p.name}: ${POSNAME[p.pos]}${p.pos2?' / '+POSNAME[p.pos2]:''}`);
});
$('#shClose').addEventListener('click', closeSheet);
$('#shDone').addEventListener('click', closeSheet);
$('#overlay').addEventListener('click', e => { if(e.target.id==='overlay') closeSheet(); });
document.addEventListener('keydown', e => { if(e.key==='Escape' && sheetId) closeSheet(); });

/* ================= Aanwezigheid ================= */
function fillTrainerSelect(sel, val){ sel.innerHTML = TRAINERS.map(t=>`<option ${t===val?'selected':''}>${t}</option>`).join(''); }
function weekBar(){
  const i = weekInfo(viewWeek), cur = viewWeek===THISWEEK;
  return `<div class="weekbar"><button type="button" class="wk" data-wk="-1" aria-label="Vorige week">‹</button>
    <div class="wkt"><b>Week ${i.nr}${cur?' <em>nu</em>':''}</b><span>di ${fmtD(i.di)} · do ${fmtD(i.do)} · zo ${fmtD(i.zo)}${cur?'':' · <button type="button" class="wknow">↩ deze week</button>'}</span></div>
    <button type="button" class="wk" data-wk="1" aria-label="Volgende week">›</button></div>`;
}
function renderWeekBars(){ document.querySelectorAll('.wbar-slot').forEach(el => el.innerHTML = weekBar()); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wk]'); const n = e.target.closest('.wknow');
  if(!b && !n) return;
  const dir = n ? (viewWeek < THISWEEK ? 1 : -1) : +b.dataset.wk;
  viewWeek = n ? THISWEEK : shiftWeek(viewWeek, dir);
  requestAnimationFrame(() => document.querySelectorAll('.wkt').forEach(el => el.classList.add(dir>0 ? 'from-r' : 'from-l')));
  state.swaps.length && (state.swaps = []);
  animateNext = true; rerender();
});
function zoBtn(p){
  const off = isOff(p.id), self = availOf(viewWeek, p.id);
  const t = self==='nee' ? 'Heeft zichzelf afgemeld. Tik als hij toch komt' : off ? 'Afgemeld voor zondag' : self==='ja' ? 'Komt zondag (zelf bevestigd)' : 'Tik om af te melden voor zondag';
  return `<button class="tg zo ${off?'off':''} ${self?'self self-'+self:''}" data-zo="${p.id}" aria-pressed="${off}" title="${t}" aria-label="${esc(p.name)}: ${t}">${off?'✗':self==='ja'?'✓':'Zo'}</button>`;
}
function renderAtt(){
  renderWeekBars();
  const wi0 = weekInfo(viewWeek);
  $('#dayStart').innerHTML = [['di','Dinsdag',wi0.di],['do','Donderdag',wi0.do]].filter(([d]) => !state.players.some(p=>att(p.id)[d]))
    .map(([d,l,dt]) => `<div class="daystart lk"><span><b>${l} ${fmtD(dt)}</b> nog niet ingevuld</span><button type="button" class="tbtn main" data-allon="${d}">✓ Iedereen aanwezig</button></div>`).join('');
  $('#matchTitle').textContent = `🏟️ Wedstrijd zo ${fmtD(weekInfo(viewWeek).zo)}`;
  const g = ensureWeek(viewWeek).game;
  [['#gOpp','opp'],['#gTime','time'],['#gMeet','meet'],['#gLoc','loc']].forEach(([sel,k]) => { const el = $(sel); if(document.activeElement!==el) el.value = g[k]||''; });
  document.querySelectorAll('.segb').forEach(b => b.classList.toggle('on', b.dataset.ha===g.ha));
  fillTrainerSelect($('#trDi'), state.trainer.di);
  $('#trDi2').innerHTML = `<option value="" ${!state.trainer.di2?'selected':''}>+ 2e trainer</option>` +
    TRAINERS.filter(t=>t!==state.trainer.di).map(t=>`<option ${t===state.trainer.di2?'selected':''}>${t}</option>`).join('');
  const m = state.match;
  $('#matchList').innerHTML = TRAINERS.map(t => `
    <li class="row"><span class="num" style="font-size:13px">${t[0]}</span><span class="name">${t}</span>
      <div class="toggles">
        <button class="tg yes ${m[t]==='ja'?'on':''}" data-mt="${t}" data-v="ja" aria-pressed="${m[t]==='ja'}">✓ Ja</button>
        <button class="tg no ${m[t]==='nee'?'on':''}" data-mt="${t}" data-v="nee" aria-pressed="${m[t]==='nee'}">✗ Nee</button>
      </div></li>`).join('');
  const ja = TRAINERS.filter(t=>m[t]==='ja'), open = TRAINERS.filter(t=>!m[t]);
  $('#matchSum').textContent = `${ja.length} erbij${open.length?' · '+open.length+' nog onbekend':''}`;
  fillTrainerSelect($('#trDo'), state.trainer.do);
  const ps = [...state.players].sort(byNum);
  const n = ps.length;
  $('#cntDi').innerHTML = `${ps.filter(p=>att(p.id).di).length}<small>/${n}</small>`;
  $('#cntDo').innerHTML = `${ps.filter(p=>att(p.id).do).length}<small>/${n}</small>`;
  $('#attList').innerHTML = ps.map(p => { const a = att(p.id), t = seasonTotals(p.id); return `
    <li class="row">
      <span class="num">${p.num}</span>
      <span class="name">${esc(p.name)}<small class="seas">${t.pct===null ? 'nog geen trainingen' : `✓ ${t.pres} · ✗ ${t.abs} · ${t.pct}%`}</small></span>
      <div class="toggles">
        <button class="tg ${a.di?'on':''}" data-t="di" data-id="${p.id}" aria-pressed="${a.di}">${a.di?'✓':'Di'}</button>
        <button class="tg ${a.do?'on':''}" data-t="do" data-id="${p.id}" aria-pressed="${a.do}">${a.do?'✓':'Do'}</button>
        ${zoBtn(p)}
      </div>
      <span class="score">${score(p.id)}/2</span>
    </li>`}).join('');
}
$('#attList').addEventListener('click', e => {
  const z = e.target.closest('[data-zo]');
  if(z){ const w = ensureWeek(viewWeek), id = z.dataset.zo, p = byId(id);
    if(availOf(viewWeek, id)==='nee' && !w.off[id]){ WWAV.set(viewWeek, id, 'ja').then(() => toast(`${p.name} komt toch zondag`), () => toast('Opslaan lukte niet')); return; }
    if(w.off[id]) delete w.off[id]; else w.off[id] = true;
    changed('att'); renderAtt(); toast(w.off[id] ? `${p.name} afgemeld voor zondag` : `${p.name} kan weer zondag`); return; }
  const b = e.target.closest('.tg'); if(!b) return;
  const a = att(b.dataset.id); a[b.dataset.t] = !a[b.dataset.t];
  changed('att'); renderAtt();
});
document.querySelectorAll('[data-all]').forEach(b => b.addEventListener('click', () => {
  const wk = viewWeek, before = JSON.stringify(state.att);
  state.players.forEach(p => att(p.id)[b.dataset.all] = true); changed('att'); renderAtt();
  showUndo(`Iedereen aangevinkt op ${b.dataset.all==='di'?'dinsdag':'donderdag'}`, () => { ensureWeek(wk).att = JSON.parse(before); changed('att'); rerender(); });
}));
$('#dayStart').addEventListener('click', e => {
  const b = e.target.closest('[data-allon]'); if(!b) return;
  const d = b.dataset.allon, wk = viewWeek, before = JSON.stringify(state.att);
  state.players.forEach(p => att(p.id)[d] = true); changed('att'); renderAtt();
  toast(`Iedereen staat op aanwezig. Tik nu wie er níet was`);
  showUndo(`${d==='di'?'Dinsdag':'Donderdag'}: iedereen aanwezig`, () => { ensureWeek(wk).att = JSON.parse(before); changed('att'); rerender(); });
});
$('#resetAtt').addEventListener('click', () => {
  const wk = viewWeek, nr = weekInfo(wk).nr;
  confirmBox({icon:'🗑️', title:`Week ${nr} wissen?`, text:`Alle aanwezigheid van week ${nr} (dinsdag en donderdag) wordt leeggemaakt.`, ok:'Wissen', danger:true}, () => {
    const before = JSON.stringify(ensureWeek(wk).att);
    ensureWeek(wk).att = {}; changed('att'); renderAtt();
    showUndo(`Week ${nr} gewist`, () => { ensureWeek(wk).att = JSON.parse(before); changed('att'); rerender(); });
  });
});
$('#trDi').addEventListener('change', e => { state.trainer.di = e.target.value; if(state.trainer.di2===e.target.value) state.trainer.di2=''; changed('att'); renderAtt(); });
[['#gOpp','opp'],['#gTime','time'],['#gMeet','meet'],['#gLoc','loc']].forEach(([sel,k]) => $(sel).addEventListener('input', e => {
  if(isLocked()){ nudgeLock(); renderAtt(); return; }
  const g = ensureWeek(viewWeek); g.game[k] = e.target.value;
  // verzamelen = 45 minuten voor de aftrap, tenzij iemand zelf een andere tijd heeft ingevuld
  if(k==='time' && /^\d{2}:\d{2}$/.test(e.target.value) && (!g.game.meet || g.game.meetAuto)){
    const [h,m] = e.target.value.split(':').map(Number); const x = (h*60+m-45+1440)%1440;
    g.game.meet = String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0'); g.game.meetAuto = true; $('#gMeet').value = g.game.meet;
  }
  if(k==='meet') g.game.meetAuto = false;
  changed('att');
}));
document.querySelectorAll('.segb').forEach(b => b.addEventListener('click', () => {
  ensureWeek(viewWeek).game.ha = b.dataset.ha; changed('att'); renderAtt();
}));
$('#trDi2').addEventListener('change', e => { state.trainer.di2 = e.target.value; changed('att'); });
$('#matchList').addEventListener('click', e => {
  const b = e.target.closest('[data-mt]'); if(!b) return;
  const t = b.dataset.mt, v = b.dataset.v;
  state.match = {...state.match, [t]: state.match[t]===v ? '' : v};
  changed('att'); renderAtt();
  toast(state.match[t]==='ja' ? `${t} is erbij zondag ✓` : state.match[t]==='nee' ? `${t} is er zondag niet` : `${t}: nog onbekend`);
});
$('#trDo').addEventListener('change', e => { state.trainer.do = e.target.value; changed('att'); });

/* ================= Formaties ================= */
function miniPitch(f){
  const rows = FORMATIONS[f];
  const dots = rows.map(([pos,c,w],ri) => Array.from({length:c},(_,j)=>
    `<circle cx="${rowX(j,c,w)*0.68}" cy="${rowY(ri,rows.length)}" r="3.4" fill="${pos==='K'?'#f5c518':'#fff'}" stroke="#0c1f15" stroke-width=".6"/>`).join('')).join('');
  return `<svg viewBox="0 0 68 100"><rect width="68" height="100" fill="#2f8a4a"/>
    <g fill="none" stroke="rgba(255,255,255,.6)" stroke-width=".6"><rect x="3" y="3" width="62" height="94"/><line x1="3" y1="50" x2="65" y2="50"/><circle cx="34" cy="50" r="8"/><rect x="15" y="3" width="38" height="15"/><rect x="15" y="82" width="38" height="15"/></g>${dots}</svg>`;
}
function renderFormations(){
  $('#fgrid').innerHTML = FORDER.map(f => `
    <div class="fcard ${f===state.formation?'sel':''}" data-f="${f}" role="button" tabindex="0">
      ${miniPitch(f)}<div class="fn">${f}</div><div class="fd">${FDESC[f]}</div><span class="badge">Gekozen</span></div>`).join('');
}
function chooseFormation(f){ animateNext = true; state.formation = f; state.swaps = []; changed('settings'); toast('Formatie '+f+' gekozen'); location.hash = 'opstelling'; }
$('#fgrid').addEventListener('click', e => { const c = e.target.closest('.fcard'); if(c) chooseFormation(c.dataset.f); });
$('#fgrid').addEventListener('keydown', e => { if(e.key==='Enter') e.target.closest('.fcard')?.click(); });

/* ================= Opstelling ================= */
let rs = 1;
function rand(){ rs = (rs*16807) % 2147483647; return rs/2147483647; }
/* ---- Rollen per plek in de formatie ---- */
const ROLE = {
  gk:     {name:'keeper', w:{}},
  back:   {name:'back', wide:true, w:{sn_top:1,con_uit:1,te_voorzet:.8,con_terug:.8,sn_start:.7,kr_tackle:.5}},
  cv:     {name:'centrale verdediger', w:{kr_kop:1,kr_duel:1,kr_tackle:.8,sn_denk:.6,kr_sprong:.5,te_lang:.5,te_pass:.3}},
  wb:     {name:'vleugelverdediger', wide:true, w:{con_uit:1.2,con_tempo:1,sn_top:.8,te_voorzet:.8,con_terug:.6}},
  '6':    {name:'controleur', w:{te_overzicht:1,te_pass:1,kr_duel:.8,con_terug:.8,sn_denk:.7,te_lang:.5,kr_tackle:.5}},
  '8':    {name:'middenvelder', w:{con_uit:1,con_tempo:1,te_pass:.8,sn_om:.7,kr_duel:.5,te_aanname:.5,con_druk:.5}},
  '10':   {name:'aanvallende middenvelder', w:{te_overzicht:1,te_dribbel:.8,te_afwerk:.8,te_pass:.8,sn_denk:.7,te_aanname:.6}},
  buiten: {name:'buitenmiddenvelder', wide:true, w:{sn_top:1,te_voorzet:.9,con_uit:.8,te_dribbel:.6,con_terug:.5}},
  vleugel:{name:'buitenspeler', wide:true, w:{sn_top:1,te_dribbel:1,sn_start:.8,sn_bal:.8,te_voorzet:.6,te_afwerk:.4}},
  spits:  {name:'spits', w:{te_afwerk:1.2,kr_afscherm:.8,sn_start:.7,kr_kop:.6,kr_trap:.6}},
  diep:   {name:'diepe spits', w:{sn_top:1,sn_start:1,te_afwerk:1,sn_om:.5}},
  target: {name:'targetspits', w:{kr_kop:1,kr_afscherm:1,kr_duel:.8,te_afwerk:.6,kr_sprong:.4}},
};
function slotTypes(rows){
  if(SPORT().field !== 'voetbal') return rows.map(([pos,k]) => Array(k).fill(pos==='K' ? 'gk' : pos==='V' ? 'cv' : pos==='M' ? '8' : 'spits'));
  const mRows = rows.map((r,i)=>r[0]==='M'?i:-1).filter(i=>i>=0);
  const aRows = rows.map((r,i)=>r[0]==='A'?i:-1).filter(i=>i>=0);
  const vCount = (rows.find(r=>r[0]==='V')||[0,4])[1];
  return rows.map(([pos,k],ri) => {
    if(pos==='K') return ['gk'];
    if(pos==='V') return k===4?['back','cv','cv','back'] : k===5?['wb','cv','cv','cv','wb'] : Array(k).fill('cv');
    if(pos==='M'){
      const above = mRows.some(i=>i>ri), below = mRows.some(i=>i<ri);
      if(k===1) return [above?'6':'10'];
      if(k===2) return above&&below?['8','8'] : above?['6','6'] : below?['10','10'] : ['8','8'];
      if(k===3) return below?['vleugel','10','vleugel'] : ['8','6','8'];
      if(k===4) return vCount===3?['wb','8','8','wb'] : ['buiten','8','8','buiten'];
      return vCount===3?['wb','8','6','8','wb'] : ['buiten','8','6','8','buiten'];
    }
    const above = aRows.some(i=>i>ri);
    if(k===3) return ['vleugel','spits','vleugel'];
    if(k===2) return above?['10','10'] : ['diep','target'];
    return Array(k).fill('spits');
  });
}
function posFit(p, pos){ return p.pos===pos ? 2 : p.pos2===pos ? 1.6 : p.pos==='X' ? 1 : 0; }
function footFit(p, s){
  if(s.side==='C' || !p.foot) return 0;
  const wide = ROLE[s.type].wide;
  if(p.foot==='LR') return wide ? 1 : .2;
  if(p.foot===s.side) return wide ? 1.2 : .3;
  return wide ? -.3 : 0;
}
function slotScore(p, s){ const w = ROLE[s.type].w; return p.traits.reduce((n,t)=>n+(w[t]||0),0) + footFit(p,s); }
/* Selectie: wie het vaakst trainde staat er altijd eerst in.
   1. Keeper: de keeper met de meeste trainingen (anders de beste veldspeler).
   2. Per aanwezigheidsniveau (2/2, dan 1/2) worden spelers op de plek gezet waar ze het best passen:
      eerst de juiste positie (1e, dan 2e), daarna pluspunten die bij die rol horen en de voorkeursvoet.
      Past een niveau niet helemaal, dan spelen de spelers die het best in de formatie passen.
   3. Daarna wisselen spelers nog van plek als twee samen beter passen (bv. snelle + kopsterke spits). */
function buildLineup(){
  const rows = FORMATIONS[state.formation];
  rs = (state.weeks[viewWeek] && state.weeks[viewWeek].seed) || seed;
  const tie = {}; state.players.forEach(p => tie[p.id] = rand());
  const rank = (a,b) => score(b.id)-score(a.id) || tie[a.id]-tie[b.id];
  let pool = state.players.filter(p => eligible(p.id)).sort(rank);

  const hasK = SPORT().keeper;
  let gk = hasK ? pool.find(p=>p.pos==='K') : null;
  const gkOop = hasK && !gk; if(hasK && !gk) gk = pool.find(p=>true);
  if(gk) pool = pool.filter(p=>p!==gk);

  const types = slotTypes(rows);
  const slots = [];
  rows.forEach(([pos,k],ri) => { if(pos==='K') return;
    for(let j=0;j<k;j++) slots.push({ri, j, pos, type:types[ri][j], side: k>=2 && j===0 ? 'L' : k>=2 && j===k-1 ? 'R' : 'C'}); });
  const value = (p,s) => posFit(p,s.pos)*10 + slotScore(p,s);
  const at = new Array(slots.length).fill(null);
  const open = new Set(slots.map((_,i)=>i));
  function fill(cands){
    const left = [...cands];
    while(open.size && left.length){
      let best = null;
      for(const p of left) for(const i of open){ const v = value(p,slots[i]) + tie[p.id]*0.01; if(!best || v>best.v) best = {p,i,v}; }
      at[best.i] = best.p; open.delete(best.i); left.splice(left.indexOf(best.p),1);
    }
  }
  if(pol().needTraining && state.policy.mode === 'opkomst') for(const tier of [2,1]) fill(pool.filter(p=>score(p.id)===tier && p.pos!=='K'));
  else {
    const field = pool.filter(p=>p.pos!=='K'), mins = field.map(p=>seasonMin(p.id)).sort((a,b)=>a-b);
    const med = mins.length ? mins[Math.floor(mins.length/2)] : 0;
    fill(field.filter(p=>seasonMin(p.id) < med)); fill(field.filter(p=>!at.includes(p)));
  }
  fill(pool.filter(p=>!at.includes(p)));          // reservekeepers alleen als er niemand anders is
  // plekken ruilen als dat samen beter past
  for(let round=0, improved=true; improved && round<40; round++){
    improved = false;
    for(let a=0;a<slots.length;a++) for(let b=a+1;b<slots.length;b++){
      const pa = at[a], pb = at[b]; if(!pa || !pb) continue;
      if(value(pa,slots[b]) + value(pb,slots[a]) > value(pa,slots[a]) + value(pb,slots[b]) + 1e-6){ at[a]=pb; at[b]=pa; improved = true; }
    }
  }
  const starters = at.filter(Boolean);
  pool = pool.filter(p=>!starters.includes(p));
  const lines = rows.map(([pos,k],ri) => {
    if(pos==='K') return {pos, players:[gk ? {p:gk, oop:gkOop, type:'gk', side:'C'} : null]};
    const w = rows[ri][2];
    const ps = slots.map((s,i)=>({s,i})).filter(x=>x.s.ri===ri).sort((a,b)=>a.s.j-b.s.j)
      .map(({s,i}) => at[i] ? {p:at[i], oop: posFit(at[i],pos)===0 && at[i].pos!=='X', type:s.type, side:s.side, ri} : null);
    return {pos, w, players: ps};
  });
  const benchArr = pool.sort(rank);
  const entries = lines.flatMap(l => l.players.map(e => e ? Object.assign(e,{line:l}) : null)).filter(Boolean);
  // keeper 2e helft staat per week vast: staat hij na opnieuw genereren op de bank, dan komt hij terug in de basis
  const wk = ensureWeek(viewWeek);
  let fixedGk2 = wk.gk2 && SPORT().keeper ? byId(wk.gk2) : null;
  if(fixedGk2 && !eligible(fixedGk2.id)) fixedGk2 = null;
  const bi = fixedGk2 ? benchArr.indexOf(fixedGk2) : -1;
  if(bi>=0){
    const cands = entries.filter(e=>e.line.pos!=='K' && score(e.p.id) <= score(fixedGk2.id));
    const val = e => value(fixedGk2, {pos:e.line.pos, type:e.type, side:e.side});
    const tgt = cands.sort((a,b)=> score(a.p.id)-score(b.p.id) || val(b)-val(a))[0];
    if(tgt){ benchArr[bi] = tgt.p; tgt.p = fixedGk2; tgt.oop = posFit(fixedGk2,tgt.line.pos)===0 && fixedGk2.pos!=='X'; benchArr.sort(rank); }
  }
  // handmatige wissels (slepen of tikken) toepassen
  const findE = id => entries.find(e=>e.p.id===id);
  const fixOop = e => { e.oop = e.line.pos==='K' ? e.p.pos!=='K' : (posFit(e.p,e.line.pos)===0 && e.p.pos!=='X'); };
  for(const [a,b] of state.swaps){
    const ea = findE(a), eb = findE(b), ba = benchArr.findIndex(p=>p.id===a), bb = benchArr.findIndex(p=>p.id===b);
    if(ea && eb){ const t = ea.p; ea.p = eb.p; eb.p = t; fixOop(ea); fixOop(eb); }
    else if(ea && bb>=0){ const t = ea.p; ea.p = benchArr[bb]; benchArr[bb] = t; fixOop(ea); }
    else if(eb && ba>=0){ const t = eb.p; eb.p = benchArr[ba]; benchArr[ba] = t; fixOop(eb); }
  }
  const field = entries.filter(e=>e.line.pos!=='K').map(e=>e.p);
  const gk2 = fixedGk2 || gk2Candidates(field)[0] || null;
  return {lines, gk2, gk2Store: !!gk2 && wk.gk2 !== gk2.id, field, bench: benchArr, swapped: state.swaps.length>0, absent: state.players.filter(p=>!eligible(p.id)).sort(byNum)};
}

/* keuze keeper 2e helft: minste keeperbeurten, dan meeste trainingen; vaste volgorde per week (niet willekeurig) */
function gk2Candidates(field){
  const kc = id => state.kept[id]||0;
  const h = id => { let x = 7; for(const c of viewWeek+id) x = (x*31 + c.charCodeAt(0))|0; return x; };
  return [...field].filter(p => !(p.num===1 && p.pos==='K')).sort((a,b)=> kc(a.id)-kc(b.id) || score(b.id)-score(a.id) || h(a.id)-h(b.id));
}
/* ---- Wie past bij wie ---- */
function reasons(p, type, side){
  const w = ROLE[type].w;
  const r = p.traits.filter(t=>w[t]).sort((a,b)=>w[b]-w[a]).slice(0,2).map(t=>TRAITNAME[t].toLowerCase());
  if(ROLE[type].wide && side!=='C' && (p.foot===side || p.foot==='LR')) r.push(p.foot==='LR'?'tweebenig':side==='L'?'linksbenig':'rechtsbenig');
  return r;
}
function renderMatches(){
  const all = L.lines.slice(1).flatMap(l=>l.players).filter(Boolean);
  const any = all.some(e=>e.p.traits.length || e.p.foot);
  const groups = [
    ['⬅️ Linkerflank', all.filter(e=>ROLE[e.type].wide && e.side==='L')],
    ['➡️ Rechterflank', all.filter(e=>ROLE[e.type].wide && e.side==='R')],
    ['🛡️ Centrale as', all.filter(e=>e.type==='cv' || e.type==='6')],
    ['🔁 Middenveld', all.filter(e=>e.type==='8')],
    ['🎯 Voorin', all.filter(e=>['10','spits','diep','target'].includes(e.type))],
  ].filter(g=>g[1].length);
  const ent = e => { const r = reasons(e.p, e.type, e.side);
    return `<span><b>${esc(e.p.name)} · ${e.p.num}</b><em>${ROLE[e.type].name}${r.length?' — '+r.join(', '):''}</em></span>`; };
  $('#matches').innerHTML = (any ? '' : `<p class="mini" style="margin-top:0">Vul pluspunten en voorkeursvoet in op de Spelers-pagina, dan worden de spelers hier slimmer gecombineerd.</p>`) +
    groups.map(([t,es]) => `<div class="mrow"><div class="mt">${t}</div><div class="keyp">${es.sort((a,b)=>a.ri-b.ri).map(ent).join('<i class="plus">+</i>')}</div></div>`).join('');
}

let L = null, tacticShown = false, tacticVariant = 0, animateNext = true;
function renderLineup(){
  $('#curForm').textContent = state.formation + ' ✎';
  renderWeekBars();
  fillTrainerSelect($('#coach'), state.coach);
  L = buildLineup();
  if(L.gk2Store){ ensureWeek(viewWeek).gk2 = L.gk2.id; changed('att'); }
  const {lines, gk2, bench, absent} = L;
  const gk1 = lines[0].pos==='K' ? lines[0].players[0]?.p : null;
  const present = state.players.length - absent.length;
  $('#warn').innerHTML = present < SPORT().n ? `<div class="note">Er zijn in week ${weekInfo(viewWeek).nr} maar ${present} spelers beschikbaar — er blijven ${SPORT().n-present} plek(ken) open.</div>` : '';

  const html = [];
  lines.forEach((line, ri) => {
    const y = rowY(ri, lines.length), k = line.players.length;
    line.players.forEach((s, j) => {
      const ox = rowX(j, k, line.w), oy = y, delay = (ri*4+j)*35;
      const fp = s && moveMode && freePos[s.p.id]; const x = fp ? fp.x : ox; const yy = fp ? fp.y : oy;
      if(!s){ html.push(`<div class="pl open" style="left:${x}%;top:${yy}%;animation-delay:${delay}ms"><div class="shirt">?</div><div class="nm">Open</div></div>`); return; }
      const a = att(s.p.id);
      html.push(`<div class="pl drag ${line.pos==='K'?'gk':''} ${pickId===s.p.id?'picked':''}" data-pid="${s.p.id}" data-ox="${ox}" data-oy="${oy}" style="left:${x}%;top:${yy}%;animation-delay:${delay}ms">
        <div class="shirt">${s.p.num}${s.oop?`<i class="oopdot" title="Speelt buiten zijn positie: ${POSNAME[s.p.pos]} → ${POSNAME[line.pos]}"></i>`:''}</div>
        <div class="nm">${esc(s.p.name)}</div>
        ${line.pos==='K'?`<div class="half">🧤 1e helft</div>`:''}
        ${gk2 && s.p===gk2?`<div class="half">🧤 2e helft</div>`:''}
      </div>`);
    });
  });
  $('#players').classList.toggle('noanim', !animateNext); animateNext = false;
  if(moveMode){ const b = freePos.ball || {x:50, y:53};
    html.push(`<div class="pl drag ballt" data-pid="ball" data-ox="50" data-oy="53" style="left:${b.x}%;top:${b.y}%"><span>⚽</span></div>`); }
  $('#players').innerHTML = html.join('');
  $('.benchbox').classList.toggle('off', moveMode);
  $('#moveNote').innerHTML = moveMode ? `<div class="note movenote"><span>✋ <b>Bewegingsmodus aan:</b> sleep spelers en de bal vrij over het veld.</span> <button type="button" id="moveReset">Terugzetten</button></div>` : '';

  const item = p => `<li class="row"><span class="num">${p.num}</span><span class="name">${esc(p.name)}</span>${isOff(p.id) ? '<span class="tagoff">afgemeld</span>' : `<span class="pos ${p.pos}">${POSSHORT[p.pos]}${p.pos2?'/'+POSSHORT[p.pos2]:''}</span><span class="score">${score(p.id)}/2</span>`}</li>`;
  const gm = ensureWeek(viewWeek).game, wi = weekInfo(viewWeek);
  const avail = state.players.length - absent.length, jaN = TRAINERS.filter(t=>state.match[t]==='ja').length;
  const hasGame = !!(gm.opp || gm.time);
  $('#gameBanner').innerHTML = `<div class="dash ${hasGame?'':'empty'}">
    <a class="dash-match" href="#aanwezigheid">
      <span class="dm-ic">${gm.ha==='uit' ? '🚌' : '🏟️'}</span>
      <span class="dm-t"><span class="dk">Wedstrijd · zo ${fmtD(wi.zo)}</span>
        <b>${hasGame ? (gm.ha==='uit' ? 'Uit bij ' : 'Thuis tegen ')+esc(gm.opp||'?') : 'Nog geen wedstrijd ingevuld'}</b>
        <span class="dl">${hasGame ? [gm.time?'aftrap '+gm.time:'', gm.loc?esc(gm.loc):''].filter(Boolean).join(' · ') : 'Tik om tegenstander en tijden in te vullen'}</span></span>
      <span class="dm-go">›</span></a>
    <div class="dstats">
      <a href="#aanwezigheid" class="ds" title="Verzamelen${gm.time?' · aftrap '+gm.time:''}"><span>Verzamelen</span><b>${gm.meet||'–'}</b></a>
      <a href="#aanwezigheid" class="ds" title="${absent.filter(p=>isOff(p.id)).length} afgemeld"><span>Spelers</span><b>${avail}<small>/${state.players.length}</small></b></a>
      ${SPORT().keeper ? `<button type="button" class="ds" data-goop="keepers"><span>Keeper 2e</span><b class="tname">${gk2?esc(gk2.name):'–'}</b></button>` : `<div class="ds"><span>Wissels</span><b>${bench.length}</b></div>`}
      <a href="#aanwezigheid" class="ds"><span>Trainers</span><b>${jaN}<small>/${TRAINERS.length}</small></b></a>
    </div></div>`;
  $('#bench').innerHTML = bench.length ? bench.map(p => { const a = att(p.id); return `
    <div class="bt drag ${pickId===p.id?'picked':''}" data-pid="${p.id}"><div class="shirt">${p.num}</div><div class="nm">${esc(p.name)}</div></div>`; }).join('') : `<span class="mini">Geen wissels</span>`;
  $('#swapNote').innerHTML = L.swapped ? `Aangepast door wissels · <button type="button" id="undoSwaps">Herstel</button>` : 'Sleep om te wisselen';
  $('#absent').innerHTML = absent.length ? absent.map(item).join('') : `<li class="empty">Iedereen was er 💪</li>`;
  $('#benchCnt').textContent = bench.length ? '('+bench.length+')' : ''; $('#absCnt').textContent = absent.length;

  $('#gk2').innerHTML = gk2 && gk1 ? `
    <div class="swap"><span class="num">${gk1.num}</span><b>${esc(gk1.name)}</b>&nbsp;keept de 1e helft</div>
    <div class="swap"><span class="num">${gk2.num}</span><b>${esc(gk2.name)}</b>&nbsp;keept de 2e helft</div>
    <p class="mini">In de rust ruilen ze: ${esc(gk1.name)} neemt de veldplek van ${esc(gk2.name)} over.</p>
    <p class="mini" style="margin-top:-4px">🔒 Staat vast voor week ${weekInfo(viewWeek).nr}, ook als je opnieuw genereert.</p>
    <div style="display:flex;gap:8px"><button class="btn small" id="saveGk" style="flex:1">✓ Keeperbeurt opslaan</button><button class="btn ghost small" id="otherGk" type="button">↻ Andere keeper</button></div>` : `<p class="mini">Te weinig spelers voor een keeperwissel.</p>`;
  const others = [...state.players].filter(p=>!(p.num===1 && p.pos==='K')).sort(byNum);
  $('#rotaCnt').textContent = `${others.filter(p=>(state.kept[p.id]||0)>0).length}/${others.length}`;
  $('#rota').innerHTML = others.map(p => { const k = (state.kept[p.id]||0)>0;
    return `<button type="button" class="kchip ${k?'done':''} ${gk2&&p===gk2?'next':''}" data-kid="${p.id}" aria-pressed="${k}" title="${k?'Tik om het vinkje weg te halen':'Tik als hij al gekeept heeft'}">${p.num} ${esc(p.name)}${k?' ✓':''}</button>`; }).join('');
  const jaT = TRAINERS.filter(t=>state.match[t]==='ja');
  $('#sig').innerHTML = jaT.length ? `Zondag: <b>${jaT.join(', ')}</b>` : `<a href="#aanwezigheid">Wie is er zondag?</a>`;
  renderMatches();
  if(tacticShown) renderTactic();
}
/* ---- Wisselen: slepen met je vinger, of tik op twee spelers ---- */
let pickId = null, drag = null;
function doSwap(a, b){
  if(!a || !b || a===b) return;
  if(liveView && live()){
    const lv = live(), on = onFieldIds(lv);
    if(on.includes(a) && on.includes(b)){ const sa = lv.slots.find(x=>x.pid===a), sb = lv.slots.find(x=>x.pid===b); sa.pid = b; sb.pid = a; liveSave(); toast(`🔁 ${byId(a).name} ⇄ ${byId(b).name}`); }
    else if(on.includes(a) || on.includes(b)){ const o = on.includes(a)?a:b, i = o===a?b:a; liveSub(o, i); toast(`🔁 ${byId(i).name} erin, ${byId(o).name} eruit`); }
    return;
  }
  const pa = byId(a), pb = byId(b);
  const onBench = id => L.bench.some(p=>p.id===id);
  if(onBench(a) && onBench(b)) return;
  state.swaps = [...state.swaps, [a,b]]; pickId = null; changed('settings'); renderLineup();
  toast(onBench(a)||onBench(b) ? `🔁 ${onBench(a)?pa.name:pb.name} erin, ${onBench(a)?pb.name:pa.name} eruit` : `🔁 ${pa.name} ⇄ ${pb.name}`);
}
const lineupEl = document.getElementById('tab-opstelling');
lineupEl.addEventListener('pointerdown', e => {
  const t = e.target.closest('.drag'); if(!t || e.button>0) return;
  if(moveMode && !t.closest('#players')) return;
  drag = {id:t.dataset.pid, x:e.clientX, y:e.clientY, el:t, ghost:null, over:null, pointer:e.pointerId, free:moveMode};
  if(moveMode) e.preventDefault();
});
window.addEventListener('pointermove', e => {
  if(!drag || e.pointerId!==drag.pointer) return;
  if(drag.free){
    e.preventDefault();
    const r = $('#pitch').getBoundingClientRect();
    const x = Math.max(3, Math.min(97, (e.clientX-r.left)/r.width*100)), y = Math.max(2, Math.min(98, (e.clientY-r.top)/r.height*100));
    drag.el.classList.remove('snap'); drag.el.classList.add('moving');
    drag.el.style.left = x+'%'; drag.el.style.top = y+'%'; freePos[drag.id] = {x, y};
    return;
  }
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x, e.clientY-drag.y) < 8) return;
    const p = byId(drag.id);
    drag.ghost = document.createElement('div'); drag.ghost.className = 'dragghost';
    drag.ghost.innerHTML = `<div class="shirt">${p.num}</div><div class="nm">${esc(p.name)}</div>`;
    document.body.appendChild(drag.ghost); drag.el.style.opacity = '.35';
  }
  e.preventDefault();
  drag.ghost.style.left = e.clientX+'px'; drag.ghost.style.top = e.clientY+'px';
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.drag');
  if(drag.over && drag.over!==under) drag.over.classList.remove('over');
  drag.over = under && under!==drag.el ? under : null;
  if(drag.over) drag.over.classList.add('over');
}, {passive:false});
function endDrag(e){
  if(!drag || (e && e.pointerId!==drag.pointer)) return;
  const d = drag; drag = null;
  if(d.free){ d.el.classList.remove('moving'); return; }
  if(d.ghost){
    d.ghost.remove(); d.el.style.opacity = '';
    if(d.over){ d.over.classList.remove('over'); doSwap(d.id, d.over.dataset.pid); }
    return;
  }
  // tikken: in de wedstrijdmodus opent een menu, anders: eerste tik selecteert, tweede tik wisselt
  if(e && e.type==='pointerup' && d.el.closest('#liveView')){ liveMenu(d.id); return; }
  if(e && e.type==='pointerup'){
    if(!pickId){ pickId = d.id; renderLineup(); toast('Tik op een speler om mee te wisselen'); }
    else if(pickId===d.id){ pickId = null; renderLineup(); }
    else doSwap(pickId, d.id);
  }
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', e => { if(drag && drag.ghost){ drag.ghost.remove(); drag.el.style.opacity=''; if(drag.over) drag.over.classList.remove('over'); } drag = null; });
/* ---- Wie past bij wie: in- en uitklappen (onthouden op dit apparaat) ---- */
let matchesOpen = false; try{ matchesOpen = localStorage.getItem('ui-matches')==='1'; }catch(e){}
function applyMatches(){ $('#matchesBody').hidden = !matchesOpen; $('#matchToggle').setAttribute('aria-expanded', String(matchesOpen)); }
$('#matchToggle').addEventListener('click', () => { matchesOpen = !matchesOpen; try{ localStorage.setItem('ui-matches', matchesOpen?'1':'0'); }catch(e){} applyMatches(); });
applyMatches();

/* ---- Bewegingsmodus ---- */
let moveMode = false, freePos = {};
function snapBack(then){
  document.querySelectorAll('#players .pl[data-ox]').forEach(el => { el.classList.add('snap'); el.style.left = el.dataset.ox+'%'; el.style.top = el.dataset.oy+'%'; });
  setTimeout(() => { freePos = {}; then && then(); renderLineup(); }, 480);
}
$('#moveBtn').addEventListener('click', () => {
  if(liveView) return;
  const on = !moveMode;
  if(on){ moveMode = true; pickId = null; freePos = {}; renderLineup(); toast('Sleep spelers vrij over het veld'); }
  else { const b = document.querySelector('#players .ballt'); if(b) b.classList.add('fade'); snapBack(() => { moveMode = false; }); }
  $('#moveBtn').classList.toggle('on', on);
  $('#moveBtn').setAttribute('aria-pressed', String(on));
  $('#moveBtn').title = on ? 'Bewegingsmodus uitzetten' : 'Bewegingsmodus';
});
lineupEl.addEventListener('click', e => { if(e.target.id==='moveReset') snapBack(); });
lineupEl.addEventListener('click', e => { if(e.target.id==='undoSwaps'){ const before = state.swaps; state.swaps = []; pickId = null; changed('settings'); renderLineup();
  showUndo('Wissels teruggezet', () => { state.swaps = before; changed('settings'); rerender(); }); } });

$('#gk2').addEventListener('click', e => {
  if(e.target.closest('#otherGk') && L){
    const list = gk2Candidates(L.field); if(list.length<2) return;
    const i = list.indexOf(L.gk2); const next = list[(i+1) % list.length];
    ensureWeek(viewWeek).gk2 = next.id; changed('att'); renderLineup(); toast(next.name+' keept de 2e helft'); return;
  }
  if(!e.target.closest('#saveGk') || !L || !L.gk2) return;
  const p = L.gk2; state.kept[p.id] = (state.kept[p.id]||0)+1; changed('kept');
  toast(p.name+' heeft gekeept ✓'); renderLineup();
});
$('#rota').addEventListener('click', e => {
  const c = e.target.closest('[data-kid]'); if(!c) return;
  const p = byId(c.dataset.kid);
  if((state.kept[p.id]||0)>0) delete state.kept[p.id]; else state.kept[p.id] = 1;
  changed('kept'); renderLineup();
  toast((state.kept[p.id] ? p.name+' heeft al gekeept ✓' : p.name+' nog niet gekeept'));
});
$('#resetRota').addEventListener('click', () => {
  confirmBox({icon:'🧤', title:'Keeperrooster wissen?', text:'Alle vinkjes van wie al gekeept heeft worden weggehaald.', ok:'Wissen', danger:true}, () => {
    const before = JSON.stringify(state.kept);
    state.kept = {}; changed('kept'); renderLineup();
    showUndo('Keeperrooster gewist', () => { state.kept = JSON.parse(before); changed('kept'); rerender(); });
  });
});
$('#coach').addEventListener('change', e => { state.coach = e.target.value; changed('settings'); renderLineup(); });
$('#genBtn').addEventListener('click', () => {
  const g = $('#genBtn'); g.classList.remove('spinning'); void g.offsetWidth; g.classList.add('spinning'); animateNext = true; freePos = {}; seed = Math.floor(Math.random()*1e6)+1; if(!isLocked()){ ensureWeek(viewWeek).seed = seed; changed('att'); } if(state.swaps.length){ const before = state.swaps; state.swaps = []; if(!isLocked()){ changed('settings'); setTimeout(()=>showUndo('Nieuwe opstelling, je wissels zijn weg', () => { state.swaps = before; changed('settings'); rerender(); }), 50); } } renderLineup(); toast('Nieuwe opstelling'); });

/* ================= Tactiekgenerator ================= */
const STYLES = {
  press:  {name:'Hoog druk zetten', desc:'Vooruit verdedigen: zet de tegenstander direct vast op zijn eigen helft en verover de bal dicht bij hun doel.'},
  counter:{name:'Omschakelen & counteren', desc:'Laat de tegenstander komen, sta compact en sla bij balverovering snel toe in de ruimte achter hun verdediging.'},
  poss:   {name:'Positiespel & combineren', desc:'Houd de bal in de ploeg met korte passes en driehoekjes, en wacht geduldig op de opening.'},
  wings:  {name:'Via de vleugels', desc:'Maak het veld breed, zoek de 1-tegen-1 op de flank en breng de bal met voorzetten in de zestien.'},
  solid:  {name:'Compact & sterk verdedigen', desc:'Linies dicht bij elkaar, het centrum dicht en duels winnen. Vanuit een stevige basis komen de kansen.'},
  direct: {name:'Direct spel & tweede bal', desc:'Snel de lange bal naar voren op de sterke spitsen en daarna fel jagen op de tweede bal.'},
};
function analyse(){
  const lines = L.lines;
  const role = {}; lines.forEach(l => l.players.forEach(s => { if(s) role[s.p.id] = l.pos; }));
  const xi = lines.flatMap(l=>l.players).filter(Boolean).map(s=>s.p);
  const field = xi.filter(p=>role[p.id]!=='K');
  const of = (pos) => field.filter(p=>role[p.id]===pos);
  const with_ = (list, ...ts) => list.filter(p => ts.some(t=>has(p,t)));
  const sum = (list, ...ts) => list.reduce((n,p)=> n + ts.filter(t=>has(p,t)).length, 0);
  const def = of('V'), mid = of('M'), atk = of('A');
  const cat = {}; TRAITS.forEach(g => cat[g.key] = field.reduce((n,p)=>n+tcount(p,g.key),0));
  const totalTraits = Object.values(cat).reduce((a,b)=>a+b,0);
  const f = state.formation;
  const sc = {
    press:  sum(field,'con_uit','con_tempo','con_druk')*1.1 + sum(atk,'sn_start','sn_om')*0.6 + (['4-3-3','3-4-3','4-4-2 ruit','4-2-2-2','3-4-2-1'].includes(f)?1:0),
    counter:sum(atk,'sn_top','sn_start','sn_bal')*1.3 + sum(def,'kr_duel','kr_tackle')*0.6 + sum(field,'te_lang','sn_om')*0.5 + (['5-3-2','4-1-4-1','5-4-1','4-5-1'].includes(f)?1:0),
    poss:   sum(mid,'te_pass','te_aanname','te_overzicht','te_twee')*1.3 + sum(field,'te_pass')*0.5 + (['4-2-3-1','4-3-3','3-5-2','4-3-2-1','4-4-2 ruit','3-4-2-1'].includes(f)?.8:0),
    wings:  sum(field,'te_voorzet')*1.4 + sum(field,'kr_kop')*0.7 + sum(atk,'te_dribbel')*0.6 + (['4-3-3','3-4-3','4-4-2','4-5-1'].includes(f)?1:0),
    solid:  sum(def,'kr_duel','kr_kop','kr_tackle','con_terug')*1.1 + sum(mid,'con_terug','kr_duel')*0.5 + (['5-3-2','4-1-4-1','5-4-1','4-5-1'].includes(f)?1.5:0),
    direct: sum(field,'te_lang')*1.2 + sum(atk,'kr_kop','kr_afscherm','kr_duel')*1 + sum(field,'kr_sprong')*0.4 + (['4-4-2','3-5-2','5-3-2','4-2-2-2','3-4-1-2'].includes(f)?.6:0),
  };
  const order = Object.keys(sc).sort((a,b)=>sc[b]-sc[a]);
  const best = (list, ...ts) => [...list].sort((a,b)=> sum([b],...ts)-sum([a],...ts) || tcount(b,'te')-tcount(a,'te'))[0];
  const bestWith = (list, ...ts) => { const l = with_(list,...ts); return l.length ? best(l,...ts) : null; };
  return {xi, field, def, mid, atk, role, cat, totalTraits, sc, order, sum, with_, best, bestWith, f};
}
function renderTactic(){
  if(!L){ return; }
  const A = analyse();
  const out = $('#tactic');
  const key = customTac ? customTac.keys[0] : A.order[tacticVariant % 3];
  const S = STYLES[key];
  const fieldN = Math.max(1, A.field.length);
  const maxPer = {con:6,kr:6,sn:6,te:8};
  const bars = TRAITS.map(g => {
    const pct = Math.min(100, Math.round(A.cat[g.key] / (fieldN*maxPer[g.key]*0.45) * 100));
    return `<div class="bar">${g.icon} ${g.label}<div class="tr"><i style="width:${pct}%;background:var(--c-${g.key})"></i></div></div>`;
  }).join('');
  const P = p => p ? `<b>${esc(p.name)}</b> (${p.num})` : '';
  const att_ = [], dfn = [], set = [], keys = [], warn = [];

  const fastAtk = A.bestWith(A.atk.concat(A.mid),'sn_top','sn_start','sn_bal');
  const creator = A.bestWith(A.mid.concat(A.atk),'te_overzicht','te_pass','te_lang');
  const dribbler = A.bestWith(A.atk,'te_dribbel','sn_bal','sn_wend');
  const finisher = A.bestWith(A.atk,'te_afwerk','kr_trap');
  const crosser = A.bestWith(A.field,'te_voorzet');
  const longb = A.bestWith(A.field,'te_lang');
  const header = A.with_(A.field,'kr_kop');
  const presser = A.bestWith(A.atk.concat(A.mid),'con_druk','con_tempo','sn_start');
  const stopper = A.bestWith(A.def,'kr_duel','kr_tackle','kr_kop');
  const shooter = A.bestWith(A.field,'kr_trap') || A.bestWith(A.field,'te_afwerk');
  const leftF = A.field.filter(p=>p.foot.includes('L'));

  if(A.totalTraits === 0){
    out.innerHTML = `<div class="style"><div class="kick">${customTac?`Jouw tactiek · “${esc(customTac.text)}”`:'Nog geen pluspunten'}</div><div class="sname">${customTac?S.name:state.formation+': algemene tactiek'}</div>
      ${customTac?`<p>${S.desc}</p><br>`:''}
      <p>Vul op de Spelers-pagina de pluspunten en voorkeursvoet in. Dan wordt de tactiek afgestemd op deze ${SPORT().n} spelers.</p></div>
      <div class="tsec"><h4>Basisafspraken voor ${state.formation}</h4><ul>${(KFORM[state.formation] ? [...KFORM[state.formation].met, ...KFORM[state.formation].zonder] : []).map(t=>`<li>${t}</li>`).join('')}</ul></div>`;
    return;
  }

  // Speelplan per stijl
  if(key==='press'){
    att_.push(`Na balwinst direct de diepte zoeken${fastAtk?`, ${P(fastAtk)} loopt in de ruimte`:''}.`);
    dfn.push(`Druk zetten begint voorin${presser?` bij ${P(presser)}`:''}: drukken zodra hun verdediger de bal krijgt of terugspeelt.`);
    dfn.push(`Middenvelders schuiven mee naar voren, maximaal 10 meter tussen de linies. Verdedigers staan op de middenlijn.`);
    dfn.push(`Bij balverlies 5 seconden fel terugjagen, lukt het niet dan iedereen achter de bal.`);
  }
  if(key==='counter'){
    dfn.push(`Zak in als blok rond de eigen helft${stopper?`, ${P(stopper)} stuurt de achterhoede aan en wint de duels`:''}.`);
    att_.push(`Bij balverovering binnen 3 passes naar voren${longb?`: ${P(longb)} speelt de bal over de verdediging`:''}.`);
    if(fastAtk) att_.push(`${P(fastAtk)} blijft hoog staan en loopt bij balwinst direct in de ruimte achter hun laatste man.`);
    att_.push(`Sprint met minimaal 3 spelers mee in de counter, de rest dekt af.`);
  }
  if(key==='poss'){
    att_.push(`Opbouwen van achteruit met korte passes${creator?`, ${P(creator)} is het aanspeelpunt op het middenveld`:''}.`);
    att_.push(`Altijd twee opties voor de balbezitter: vorm driehoekjes en blijf bewegen.`);
    att_.push(`Geduld: als het vooruit dicht zit, terug en via de andere kant opnieuw.`);
    dfn.push(`Bij balverlies direct druk op de bal, dichtbij elkaar staan helpt om hem snel terug te winnen.`);
  }
  if(key==='wings'){
    att_.push(`Buitenspelers staan breed tegen de zijlijn, zo trek je hun verdediging uit elkaar.`);
    if(dribbler) att_.push(`Zoek ${P(dribbler)} op in de 1-tegen-1 op de flank.`);
    if(crosser) att_.push(`${P(crosser)} brengt de voorzetten: eerste paal laag of tweede paal hoog.`);
    if(header.length) att_.push(`In de zestien: ${header.slice(0,2).map(P).join(' en ')} op de koppers, één speler aan de rand voor de terugleg.`);
    dfn.push(`Bij balverlies op de flank: dichtstbijzijnde speler drukt, de rest sluit naar binnen.`);
  }
  if(key==='solid'){
    dfn.push(`Twee compacte linies, het centrum dicht en de tegenstander naar de zijkant dwingen.`);
    if(stopper) dfn.push(`${P(stopper)} pakt de sterkste spits van de tegenstander op.`);
    dfn.push(`Geen onnodige risico's achterin: twijfel = weg ermee.`);
    att_.push(`Na balwinst rustig de bal in de ploeg houden en via de vrije man naar voren${fastAtk?`, of de snelheid van ${P(fastAtk)} gebruiken`:''}.`);
  }
  if(key==='direct'){
    att_.push(`Lange bal op de spits${longb?` (${P(longb)} trapt de ballen)`:''}, die kaatst of legt terug.`);
    const target = A.bestWith(A.atk,'kr_kop','kr_afscherm','kr_duel');
    if(target) att_.push(`${P(target)} is het aanspeelpunt voorin en wint de kopduels.`);
    att_.push(`Middenvelders staan dichtbij de spits om de tweede bal op te pakken.`);
    dfn.push(`Na balverlies snel terug in positie. Bij hun lange ballen de kopduels winnen en de tweede bal pakken.`);
  }
  if(finisher && !att_.some(t=>t.includes(`(${finisher.num})`))) att_.push(`Afronden: zorg dat ${P(finisher)} in de zestien komt, hij werkt het best af.`);

  // Spelhervattingen
  const lc = A.bestWith(A.field.filter(p=>p.foot.includes('L')),'te_voorzet','te_lang');
  const rc = A.bestWith(A.field.filter(p=>p.foot.includes('R')),'te_voorzet','te_lang');
  if(lc || rc){
    set.push(`Corners: ${rc?`van links ${P(rc)} (rechtsbenig, draait in)`:''}${rc&&lc?' en ':''}${lc?`van rechts ${P(lc)} (linksbenig, draait in)`:''}.`);
  } else if(crosser) set.push(`Corners en vrije trappen vanaf de zijkant: ${P(crosser)}.`);
  if(header.length) set.push(`Koppers bij corners: ${header.slice(0,3).map(P).join(', ')}. Eén op de eerste paal, de rest naar de tweede.`);
  if(shooter) set.push(`Vrije trappen op schietafstand: ${P(shooter)} (${has(shooter,'kr_trap')?'harde trap':'beste afwerker'}).`);
  set.push(`Bij hun corners: kopsterke spelers op de gevaarlijkste tegenstanders, één speler aan de eerste paal.`);

  // Sleutelspelers
  const addKey = (p, why) => { if(p && !keys.some(k=>k.p===p)) keys.push({p, why}); };
  addKey(creator,'spelmaker'); addKey(fastAtk,'snelheid'); addKey(stopper,'duels achterin'); addKey(finisher,'afwerken'); addKey(presser,'druk zetten');

  // Aandachtspunten
  const low = TRAITS.map(g=>({g, v:A.cat[g.key]})).sort((a,b)=>a.v-b.v)[0];
  const tips = {con:'Weinig conditiepunten in de basis: wissel tijdig (rond 15–20 min. per helft) en spaar energie door compact te blijven.',
    kr:'Weinig kracht in de basis: vermijd lange ballen en kopduels, houd de bal liever laag en snel.',
    sn:'Weinig snelheid: speel niet te hoog met de verdediging, zodat er geen ruimte in de rug ontstaat.',
    te:'Techniek is het minst sterk: houd het simpel, speel 1 of 2 keer raak en kies de veilige pass.'};
  warn.push(tips[low.g.key]);
  // voetverdeling
  const lineup = L.lines.slice(1);
  const wrongSide = [];
  lineup.forEach(l => { const k=l.players.length; if(k<2) return; l.players.forEach((s,j)=>{ if(!s) return;
    if(j===0 && s.p.foot==='R') wrongSide.push(s.p); if(j===k-1 && s.p.foot==='L') wrongSide.push(s.p); }); });
  if(!leftF.length && A.field.some(p=>p.foot)) warn.push('Geen linksbenige speler in de basis: de linkerflank wordt vaak via binnendoor gespeeld. Laat de linksback bewust overlappen.');
  if(wrongSide.length) warn.push(`Speelt op zijn “verkeerde” kant: ${wrongSide.map(P).join(', ')}. Een rechtsbenige links kan naar binnen snijden om te schieten.`);
  const unknownFoot = A.field.filter(p=>!p.foot).length;
  if(unknownFoot) warn.push(`Van ${unknownFoot} speler(s) in de basis is de voorkeursvoet nog niet ingevuld.`);

  // eigen tactiek: kant/centrum, combinatie, past het bij de spelers en wie van de bank past erbij
  const extra = [];
  if(customTac){
    const ents = L.lines.slice(1).flatMap(l=>l.players).filter(Boolean);
    if(customTac.side){
      const side = customTac.side;
      const sideP = side==='C' ? ents.filter(e=>e.side==='C' || ['6','10','spits','diep','target','cv'].includes(e.type)).map(e=>e.p)
                               : ents.filter(e=>e.side===side).sort((a,b)=>a.ri-b.ri).map(e=>e.p);
      const lbl = side==='L' ? 'via links' : side==='R' ? 'via rechts' : 'door het midden';
      if(sideP.length) att_.unshift(`Aanvallen ${lbl}: ${sideP.slice(0,4).map(P).join(', ')}. ${side!=='C' ? 'De andere flank houdt breedte om ruimte te maken.' : 'Kort combineren met kaatsballen; de buitenspelers komen naar binnen.'}`);
      if(side!=='C'){ const wf = ents.filter(e=>e.side===side && ROLE[e.type].wide && e.p.foot && !e.p.foot.includes(side)).map(e=>e.p);
        if(wf.length) warn.unshift(`${wf.map(P).join(', ')} staat ${lbl.replace('via ','')} maar is niet ${side==='L'?'links':'rechts'}benig: hij snijdt eerder naar binnen dan dat hij voorzet.`); }
    }
    if(customTac.keys[1]){ const S2 = STYLES[customTac.keys[1]]; extra.push(`<div class="tsec"><h4>➕ Gecombineerd met: ${S2.name}</h4><ul><li>${S2.desc}</li></ul></div>`); }
    const ST = STYLE_TRAITS[key];
    const xiCount = A.sum(A.field, ...ST), max = Math.max(...Object.values(A.sc)), fit = max ? A.sc[key]/max : 0;
    const fitTxt = fit>.85 ? '✅ Past goed bij deze spelers' : fit>.5 ? '🟡 Past redelijk bij deze spelers' : '🔴 Past minder goed bij deze spelers';
    const bestAlt = STYLES[A.order[0]].name;
    extra.unshift(`<p class="fitline">${fitTxt} <span>(${xiCount} passende pluspunten in de basis${fit<=.85 && A.order[0]!==key ? ` · beste match is ${bestAlt}`:''})</span></p>`);
    const benchFit = L.bench.map(p=>({p, n:ST.filter(t=>has(p,t)).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,3);
    if(benchFit.length) extra.push(`<div class="tsec"><h4>🔁 Wissels die bij deze tactiek passen</h4><ul>${benchFit.map(x=>`<li>${P(x.p)}: ${ST.filter(t=>has(x.p,t)).map(t=>TRAITNAME[t].toLowerCase()).join(', ')}</li>`).join('')}</ul></div>`);
  }
  const why = { press:`conditie ${A.cat.con}, snelheid ${A.cat.sn}`, counter:`snelheid ${A.cat.sn}, kracht ${A.cat.kr}`, poss:`techniek ${A.cat.te}`,
    wings:`voorzetten/koppen`, solid:`kracht ${A.cat.kr}`, direct:`kracht ${A.cat.kr}, lange ballen` };
  out.innerHTML = `
    <div class="style"><div class="kick">${customTac ? `Jouw tactiek · “${esc(customTac.text)}”` : (tacticVariant%3===0?'Beste match':'Alternatief '+(tacticVariant%3))} · ${state.formation}</div>
      <div class="sname">${S.name}</div><p>${S.desc}</p></div>
    ${customTac ? extra.shift() : ''}
    <div class="bars">${bars}</div>
    ${customTac ? '' : `<p class="mini" style="margin:4px 0 0">Gekozen op basis van de pluspunten in de basis (${why[key]}).</p>`}
    <div class="tsec"><h4>⚔️ Aanvallen</h4><ul>${att_.map(t=>`<li>${t}</li>`).join('')}</ul></div>
    <div class="tsec"><h4>🛡️ Verdedigen</h4><ul>${dfn.map(t=>`<li>${t}</li>`).join('')}</ul></div>
    <div class="tsec"><h4>🚩 Spelhervattingen</h4><ul>${set.map(t=>`<li>${t}</li>`).join('')}</ul></div>
    ${keys.length?`<div class="tsec"><h4>⭐ Sleutelspelers</h4><div class="keyp">${keys.map(k=>`<span><b>${esc(k.p.name)} · ${k.p.num}</b><em>${k.why}${k.p.foot?' · '+footName(k.p.foot):''}</em></span>`).join('')}</div></div>`:''}
    ${extra.join('')}
    <div class="tsec"><h4>⚠️ Aandachtspunten</h4><ul>${warn.map(t=>`<li>${t}</li>`).join('')}</ul></div>`;
}
/* eigen tactiek: herken stijl en kant uit de getypte tekst */
let customTac = null;
const STYLE_TRAITS = {
  press:['con_druk','con_tempo','con_uit','sn_start','sn_om'], counter:['sn_top','sn_start','sn_om','te_lang','sn_bal'],
  poss:['te_pass','te_aanname','te_overzicht','te_twee'], wings:['te_voorzet','te_dribbel','sn_top','kr_kop'],
  solid:['kr_duel','kr_tackle','kr_kop','con_terug'], direct:['te_lang','kr_kop','kr_afscherm','kr_duel','kr_sprong'] };
const STYLE_WORDS = {
  press:['druk','pressing','press','jagen','vastzet','agressief','hoog verdedig','opjagen','storen'],
  counter:['counter','omschakel','diepte','ruimte achter','snel naar voren','snelheid','uitbraak','loeren'],
  poss:['balbezit','combin','kort','positiespel','rustig','opbouw','geduld','tiki','passes','overspel','bal houden'],
  wings:['vleugel','flank','breed','voorzet','kruis','buitenkant','zijkant','overlap'],
  solid:['verdedig','compact','laag','defensief','bus','achterin','dicht','stevig','blok','nul houden'],
  direct:['lang','direct','tweede bal','kopbal','koppen','over de top','hoge bal','target'] };
function parseTactic(text){
  const t = text.toLowerCase();
  const hits = Object.keys(STYLE_WORDS).map(k => ({k, n: STYLE_WORDS[k].filter(w=>t.includes(w)).length, i: Math.min(...STYLE_WORDS[k].map(w=>{const x=t.indexOf(w);return x<0?1e9:x;}))}))
    .filter(h=>h.n>0).sort((a,b)=> b.n-a.n || a.i-b.i);
  const side = /\blinks|linker/.test(t) ? 'L' : /\brechts|rechter/.test(t) ? 'R' : /midden|centraal|centrum|door het hart/.test(t) ? 'C' : '';
  let keys = hits.map(h=>h.k).slice(0,2);
  if(!keys.length && side) keys = [side==='C' ? 'poss' : 'wings'];
  return {text, keys, side};
}
$('#tacForm').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('#tacInput').value.trim(); if(!text) return;
  const pt = parseTactic(text);
  if(!pt.keys.length){ const A = analyse(); pt.keys = [A.order[0]]; toast('Geen vaste stijl herkend, gekozen wat het best past'); }
  customTac = pt; tacticShown = true; renderTactic();
  $('#tacBtn').textContent = 'Genereer tactiek';
});
$('#tacBtn').addEventListener('click', () => {
  if(customTac){ customTac = null; tacticVariant = -1; }
  if(tacticShown) tacticVariant++;
  tacticShown = true; renderTactic();
  $('#tacBtn').textContent = 'Andere variant';
});

/* ================= Kennisbank ================= */
const KFORM = {
  '4-3-3': {idee:'Breed aanvallen met twee buitenspelers en één spits.',
    rollen:['<b>Backs:</b> schuiven op als de buitenspeler naar binnen gaat','<b>Controleur (6):</b> blijft voor de verdediging en verdeelt het spel','<b>Twee 8-en:</b> verbinden middenveld en aanval, lopen mee de zestien in','<b>Buitenspelers:</b> breed en diep, zoeken de 1-tegen-1','<b>Spits:</b> aanspeelpunt, bindt de centrale verdedigers'],
    met:['Op elke flank een driehoek: back, 8 en buitenspeler','De spits blijft hoog, zo ontstaat ruimte tussen de linies'],
    zonder:['De drie aanvallers zetten hun opbouw vast','De buitenspelers zakken terug: het wordt een 4-5-1'],
    sterk:'Veel breedte en aanvalsopties, makkelijk om hoog druk te zetten.', zwak:'Ruimte achter opkomende backs, en de buitenspelers moeten veel terugverdedigen.',
    past:'Snelle buitenspelers en een sterke controleur.'},
  '4-4-2': {idee:'Twee linies van vier en twee spitsen: eenvoudig en in balans.',
    rollen:['<b>Centrale verdedigers:</b> één dekt, de ander dekt af','<b>Centrale middenvelders:</b> één gaat mee, één blijft','<b>Buitenmiddenvelders:</b> geven breedte, mee terug bij balverlies','<b>Spitsen:</b> één loopt diep, de ander komt kaatsen'],
    met:['Snel naar de spitsen, middenvelders sluiten aan','Backs overlappen de buitenmiddenvelder'],
    zonder:['Twee compacte linies van vier, max. 10–15 m ertussen','De spitsen sturen hun opbouw naar één kant'],
    sterk:'Duidelijke taken en compact.', zwak:'Op het middenveld sta je 2 tegen 3 als de tegenstander drie centrale middenvelders heeft.',
    past:'Hardwerkende middenvelders en een spitsenduo.'},
  '4-4-2 ruit': {idee:'Vier middenvelders in een ruit: overtal in het centrum, met twee spitsen.',
    rollen:['<b>Controleur (6):</b> onderkant van de ruit, beschermt de verdediging','<b>Twee 8-en:</b> links en rechts in de ruit, veel loopwerk','<b>Nummer 10:</b> bovenkant, speelt achter de spitsen','<b>Backs:</b> zorgen voor alle breedte'],
    met:['Combineren door het centrum via de 10','De backs komen hoog op voor de breedte'],
    zonder:['De ruit schuift mee naar de balkant','De spitsen en de 10 zetten druk op hun middenveld'],
    sterk:'Overtal centraal en korte afstanden tussen spelers.', zwak:'Weinig breedte, de backs moeten heel veel lopen.',
    past:'Technische middenvelders en backs met veel conditie.'},
  '4-2-3-1':{idee:'Twee controleurs, een 10 en twee buitenspelers achter één spits.',
    rollen:['<b>Twee controleurs:</b> samen de as, nooit allebei vooruit','<b>Nummer 10:</b> vrij tussen de linies, geeft de laatste pass','<b>Buitenspelers:</b> snijden naar binnen of gaan buitenom','<b>Spits:</b> houdt de bal vast tot er steun komt'],
    met:['Opbouw via de controleurs, de 10 zoekt de vrije ruimte','Backs overlappen als de buitenspeler naar binnen gaat'],
    zonder:['Terug naar 4-4-1-1, de 10 blijft bij hun controleur','De controleurs schermen de verdediging af'],
    sterk:'Veel balans en controle.', zwak:'De spits kan geïsoleerd raken.',
    past:'Een creatieve 10 en een sterke, balvaste spits.'},
  '4-1-4-1':{idee:'Een vaste controleur met vier middenvelders ervoor en één spits.',
    rollen:['<b>Controleur:</b> blijft centraal en sluit de gaten','<b>Twee centrale middenvelders:</b> gaan mee de aanval in','<b>Buitenmiddenvelders:</b> breedte en terugverdedigen','<b>Spits:</b> staat alleen voorin, kaatst en loopt diep'],
    met:['Twee middenvelders sluiten aan bij de spits','De controleur blijft altijd achter de bal'],
    zonder:['Twee linies met de controleur ertussen: zeer compact','Druk zetten vanaf de middenlijn'],
    sterk:'Compact en lastig te bespelen.', zwak:'Weinig steun voor de spits.',
    past:'Een sterke controleur en middenvelders met conditie.'},
  '4-3-2-1':{idee:'De "kerstboom": drie middenvelders en twee schaduwspitsen achter één spits.',
    rollen:['<b>Drie middenvelders:</b> werken hard en dekken de breedte af','<b>Twee schaduwspitsen:</b> tussen de linies, schieten ook van afstand','<b>Spits:</b> trekt verdedigers mee en legt af'],
    met:['Combineren door het centrum met kaatsballen','De backs leveren de breedte'],
    zonder:['De schaduwspitsen zakken naar het middenveld','Het centrum dicht, de tegenstander naar de flank dwingen'],
    sterk:'Centraal sterk, veel opties tussen de linies.', zwak:'Smal: zonder opkomende backs is er geen breedte.',
    past:'Technische aanvallers die graag tussen de linies spelen.'},
  '4-2-2-2':{idee:'Twee controleurs, twee aanvallende middenvelders en twee spitsen: een "box" in het midden.',
    rollen:['<b>Controleurs:</b> winnen de bal en spelen snel vooruit','<b>Aanvallende middenvelders:</b> in de half-ruimtes, steunen de spitsen','<b>Spitsen:</b> een duo met veel diepgang'],
    met:['Snel en direct naar voren, met vier spelers aanvallen','De backs geven breedte'],
    zonder:['Direct tegendruk met de vier voorste spelers','De controleurs vangen de counter af'],
    sterk:'Veel spelers centraal en voorin, goed om druk te zetten.', zwak:'De flanken liggen open bij balverlies.',
    past:'Een energiek team met snelle backs.'},
  '4-5-1': {idee:'Een vol middenveld met één spits, gericht op controle en compactheid.',
    rollen:['<b>Vijf middenvelders:</b> overtal centraal, de buitenste verdedigen mee','<b>Spits:</b> loopt veel en houdt de bal vast tot er steun komt'],
    met:['De buitenmiddenvelders sluiten aan, dan wordt het 4-3-3','Veel balbezit via het middenveld'],
    zonder:['Vijf op een rij: weinig ruimte tussen de linies','Rustig blijven, geen onnodige druk zetten'],
    sterk:'Zeer compact, moeilijk te overspelen.', zwak:'Weinig doelgevaar.',
    past:'Tegen een sterkere ploeg of bij een voorsprong.'},
  '3-5-2': {idee:'Drie centrale verdedigers, twee vleugelverdedigers, drie centrale middenvelders en twee spitsen.',
    rollen:['<b>Drie centrale verdedigers:</b> de middelste coacht en dekt af','<b>Vleugelverdedigers:</b> de hele flank, aanvallen én verdedigen','<b>Middenveld:</b> één controleur en twee lopers','<b>Twee spitsen:</b> werken samen voorin'],
    met:['Vleugelverdedigers hoog, als buitenspelers','Het overtal op het middenveld uitspelen'],
    zonder:['De vleugelverdedigers zakken terug: het wordt een 5-3-2','De drie verdedigers schuiven naar de balkant'],
    sterk:'Overtal op het middenveld en twee spitsen.', zwak:'De vleugelverdedigers moeten enorm veel lopen.',
    past:'Snelle vleugelverdedigers met veel conditie.'},
  '3-4-3': {idee:'Zeer aanvallend: drie verdedigers, vier middenvelders en drie aanvallers.',
    rollen:['<b>Drie verdedigers:</b> staan breed in de opbouw','<b>Twee centrale middenvelders:</b> één blijft altijd staan','<b>Vleugelmiddenvelders:</b> geven breedte','<b>Drie aanvallers:</b> druk en diepte'],
    met:['Vijf of zes spelers bij de aanval','De buitenste aanvallers gaan naar binnen, de vleugels overlappen'],
    zonder:['Direct terugjagen voorin','De vleugelmiddenvelders zakken terug: het wordt een 5-4-1'],
    sterk:'Zeer aanvallend, met veel druk.', zwak:'Kwetsbaar voor de counter.',
    past:'Als je vaak de bal hebt en snelle verdedigers achterin.'},
  '3-4-1-2':{idee:'Drie verdedigers, vier middenvelders, een 10 en twee spitsen.',
    rollen:['<b>Vleugelmiddenvelders:</b> de enige breedte in het team','<b>Nummer 10:</b> spelmaker achter de spitsen','<b>Twee spitsen:</b> dicht bij elkaar voor kaatsballen'],
    met:['Via de 10 de spitsen vinden','De vleugels staan hoog en breed'],
    zonder:['De vleugels terug: 5-3-2, met de 10 bij hun controleur','De spitsen sluiten het centrum af'],
    sterk:'Veel spelers centraal en voorin.', zwak:'Weinig breedte als de vleugelspelers moe worden.',
    past:'Een creatieve 10 en een spitsenduo.'},
  '3-4-2-1':{idee:'Drie verdedigers, vier middenvelders en twee "tienen" achter één spits.',
    rollen:['<b>Twee aanvallende middenvelders:</b> in de half-ruimtes, veel doelgevaar','<b>Vleugelmiddenvelders:</b> geven breedte','<b>Spits:</b> aanspeelpunt voorin'],
    met:['Overtal tussen hun linies met de twee tienen','De vleugels rekken het veld op'],
    zonder:['Het wordt een compacte 5-4-1','De tienen zetten druk op hun backs'],
    sterk:'Lastig te dekken tussen de linies.', zwak:'De spits staat vaak alleen.',
    past:'Technische aanvallende middenvelders.'},
  '5-3-2': {idee:'Vijf verdedigers, een compact middenveld en twee spitsen voor de counter.',
    rollen:['<b>Vijf verdedigers:</b> drie centraal en twee vleugelverdedigers','<b>Drie middenvelders:</b> compact, winnen de tweede ballen','<b>Twee spitsen:</b> klaar voor de counter'],
    met:['Snel naar de spitsen spelen','Eén vleugelverdediger kiest het moment om op te komen'],
    zonder:['Een laag en compact blok','Geduld, wachten op de fout van de tegenstander'],
    sterk:'Moeilijk te bespelen en goed voor de counter.', zwak:'Weinig aanvallers, je geeft het initiatief weg.',
    past:'Een voorsprong verdedigen of tegen een sterkere ploeg.'},
  '5-4-1': {idee:'De meest verdedigende opstelling: linies van vijf en vier met één spits.',
    rollen:['<b>Vijf verdedigers:</b> alles dicht in en rond de zestien','<b>Vier middenvelders:</b> een blok voor de verdediging','<b>Spits:</b> houdt de bal vast, zodat de rest kan opschuiven'],
    met:['De bal naar de spits, de middenvelders sluiten aan','Counteren via een snelle buitenspeler'],
    zonder:['Laag blok, geen ruimte achter de verdediging','Duels winnen, de bal weg uit de gevarenzone'],
    sterk:'Zeer moeilijk om doorheen te spelen.', zwak:'Bijna geen doelgevaar en veel druk op het eigen doel.',
    past:'De slotfase met een voorsprong, of tegen een veel sterkere tegenstander.'},
};
const KENNIS = [];
Object.keys(KFORM).forEach(f => { const k = KFORM[f]; const ul = a => `<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  KENNIS.push({cat:'Formaties', icon:'📋', title:f, sub:FDESC[f], form:f,
  body:`<p>${k.idee}</p><h5>Rollen</h5>${ul(k.rollen)}<h5>Met de bal</h5>${ul(k.met)}<h5>Zonder de bal</h5>${ul(k.zonder)}
  <h5>Sterk / zwak</h5><p><b>+</b> ${k.sterk}<br><b>−</b> ${k.zwak}</p><h5>Past bij</h5><p>${k.past}</p>`}); });
KENNIS.push(
  {cat:'Tactiek', icon:'🔄', title:'Omschakelen', sub:'De eerste 5 seconden na balwinst of balverlies',
   body:`<p>Veel doelpunten vallen direct na een wisseling van balbezit, als de tegenstander nog niet georganiseerd is.</p><h5>Balwinst</h5><ul><li>Kijk eerst vooruit: kan de bal direct in de diepte?</li><li>Spelers voorin lopen meteen weg van hun man.</li></ul><h5>Balverlies</h5><ul><li>Dichtste speler zet direct druk (tegendruk).</li><li>De rest sluit de passlijnen of zakt snel terug.</li></ul>`},
  {cat:'Tactiek', icon:'↔️', title:'Breedte & diepte', sub:'Groot maken met bal, klein maken zonder bal',
   body:`<ul><li><b>Balbezit:</b> buitenspelers breed tegen de zijlijn, spits tegen hun laatste man. Zo ontstaat ruimte in het midden.</li><li><b>Balverlies:</b> iedereen naar binnen en naar elkaar toe, ruimtes klein maken.</li><li>Niet met z'n tweeën op dezelfde plek staan.</li></ul>`},
  {cat:'Tactiek', icon:'🔥', title:'Druk zetten (pressing)', sub:'Samen vooruit verdedigen',
   body:`<h5>Signalen om druk te zetten</h5><ul><li>Een slechte aanname of een bal die stuitert.</li><li>Een terugspeelbal naar de keeper of verdediger.</li><li>De bal gaat naar een back bij de zijlijn (de lijn helpt je).</li></ul><h5>Coachpunten</h5><ul><li>De dichtste speler drukt, de rest schuift mee.</li><li>Kom niet recht op de speler af, maar boog: sluit een kant af.</li><li>Achteraan doorschuiven, anders ontstaat er een gat.</li></ul>`},
  {cat:'Tactiek', icon:'🧱', title:'Compact verdedigen', sub:'Linies dicht bij elkaar',
   body:`<ul><li>Maximaal 25–30 meter tussen spits en laatste verdediger.</li><li>Het hele blok schuift mee naar de kant van de bal.</li><li>Centrum dicht, de tegenstander naar buiten dwingen.</li><li>Communiceer: "ik heb hem", "druk", "door".</li></ul>`},
  {cat:'Tactiek', icon:'🔺', title:'Driehoekjes & vrijlopen', sub:'Altijd twee aanspeelopties',
   body:`<ul><li>Sta schuin achter of voor de balbezitter, niet op één lijn.</li><li>Uit de schaduw van je tegenstander lopen.</li><li>Na je pass doorbewegen: "geven en gaan".</li><li>De derde man: A speelt B, B kaatst op de opkomende C.</li></ul>`},
  {cat:'Tactiek', icon:'🚩', title:'Spelhervattingen', sub:'Corners, vrije trappen en ingooi',
   body:`<h5>Corners aanvallend</h5><ul><li>Één speler eerste paal, twee naar de tweede paal, één aan de rand van de zestien.</li><li>Indraaiende corner: rechtsbenige van links, linksbenige van rechts.</li></ul><h5>Corners verdedigend</h5><ul><li>Kopsterke spelers op de gevaarlijkste tegenstanders.</li><li>Één speler bij de eerste paal, de keeper roept "keeper!" als hij komt.</li></ul><h5>Ingooi</h5><ul><li>Snel uitvoeren, naar een vrije speler die de bal goed aanneemt.</li></ul>`},
  {cat:'Tactiek', icon:'🧯', title:'Restverdediging', sub:'Wie blijft er achter als je aanvalt?',
   body:`<ul><li>Bij een eigen aanval altijd twee of drie spelers achter de bal.</li><li>De controleur dekt de ruimte voor de verdediging.</li><li>Gaat een back mee, dan schuift de andere naar binnen.</li></ul>`},
  {cat:'Keepen', icon:'🧤', title:'Basis voor wisselkeepers', sub:'Iedereen keept een helft: dit moet je weten',
   body:`<p>Omdat iedereen een keer de 2e helft keept: de basis in een paar punten.</p><ul><li><b>Positie:</b> sta op de denkbeeldige lijn tussen bal en midden van je doel.</li><li><b>Basishouding:</b> voeten schouderbreedte, op de voorvoeten, handen voor het lichaam.</li><li><b>Hoge bal:</b> handen in een W-vorm achter de bal, daarna klemmen tegen de borst.</li><li><b>Lage bal:</b> door de knieën, handen als een schepje, bal tegen het lichaam.</li><li>Niet te vroeg duiken, wacht tot de schutter schiet.</li><li>Twijfel? Bal weg naar de zijkant, niet terug het midden in.</li><li>Coach je verdediging: jij ziet alles.</li></ul>`},
  {cat:'Keepen', icon:'🦵', title:'Uittrappen & opbouwen', sub:'De keeper als eerste aanvaller',
   body:`<ul><li>Kort uitgooien naar een vrije verdediger is vaak beter dan een lange trap.</li><li>Uitgooien: onderhands rollen voor korte afstand, bovenhands voor verder weg.</li><li>Snel hervatten als de tegenstander nog niet terug is.</li></ul>`},
  {cat:'Training', icon:'⭕', title:'Rondo (4 tegen 1 / 5 tegen 2)', sub:'Passen en aannemen onder druk',
   body:`<p>Spelers in een vierkant van ongeveer 10×10 meter houden de bal rond, één of twee spelers in het midden jagen.</p><ul><li>Maximaal twee keer raken.</li><li>Wie de bal verliest, gaat erin.</li><li>Coach op aanname en open lichaamshouding.</li></ul>`},
  {cat:'Training', icon:'🥅', title:'Partijvorm 4 tegen 4', sub:'Omschakelen en beslissingen nemen',
   body:`<p>Klein veld (25×20 m) met kleine doeltjes, zonder keeper.</p><ul><li>Veel balcontacten en veel omschakelmomenten.</li><li>Regel: na balwinst binnen 5 seconden scoren telt dubbel.</li></ul>`},
  {cat:'Training', icon:'⏱️', title:'Conditie met bal', sub:'Interval in plaats van rondjes lopen',
   body:`<ul><li>Korte partijtjes van 2–3 minuten op hoog tempo, 1 minuut rust.</li><li>Sprints van 20 meter eindigend met een schot of pass.</li><li>Zo train je conditie zoals het in de wedstrijd gaat.</li></ul>`}
);
const KCATS = ['Alle','Formaties','Tactiek','Keepen','Training'];
let kcat = 'Alle', kq = '';
function renderKennis(){
  $('#kcats').innerHTML = KCATS.map(c=>`<button type="button" class="kcat ${c===kcat?'on':''}" data-c="${c}">${c}</button>`).join('');
  const q = kq.trim().toLowerCase();
  const items = KENNIS.filter(k => (kcat==='Alle' || k.cat===kcat) && (!q || (k.title+' '+k.sub+' '+k.body+' '+k.cat).toLowerCase().includes(q)));
  $('#klist').innerHTML = items.length ? items.map((k,i) => `
    <details class="kitem">
      <summary><span class="kic">${k.icon}</span><span class="kt"><b>${k.title}</b><span>${k.sub}</span></span><span class="ktag">${k.cat}</span><span class="chev">›</span></summary>
      <div class="kbody">${k.form ? `<div class="kflex">${miniPitch(k.form)}<div>${k.body}<button class="btn small" data-useform="${k.form}" type="button">Gebruik ${k.form}</button></div></div>` : k.body}</div>
    </details>`).join('') : `<div class="empty">Niets gevonden voor “${esc(kq)}”.</div>`;
}
$('#kcats').addEventListener('click', e => { const b = e.target.closest('.kcat'); if(!b) return; kcat = b.dataset.c; renderKennis(); });
$('#ksearch').addEventListener('input', e => { kq = e.target.value; renderKennis(); });
$('#klist').addEventListener('click', e => { const b = e.target.closest('[data-useform]'); if(b) chooseFormation(b.dataset.useform); });

/* ---- Tabbladen op de Opstelling-pagina ---- */
let opTab = 'veld'; try{ opTab = localStorage.getItem('ui-optab') || 'veld'; }catch(e){}
const WIDE = window.matchMedia('(min-width:1180px)');
function applyOpTab(){
  const wide = WIDE.matches; const tab = wide && opTab==='tactiek' ? 'veld' : opTab;
  const vis = [...document.querySelectorAll('.optabs [data-op]')].filter(b => !(wide && b.dataset.op==='tactiek'));
  vis.forEach((b,i) => { const on = b.dataset.op===tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
    if(on){ const ind = $('.optab-ind'); ind.style.transform = `translateX(${i*100}%)`; } });
  const vb = document.querySelector('.optabs [data-op="veld"]'); if(vb) vb.textContent = wide ? '⚽ Veld & tactiek' : '⚽ Veld';
  document.querySelectorAll('.oppanel').forEach(p => p.classList.toggle('show', p.dataset.panel===tab || (wide && tab==='veld' && p.dataset.panel==='tactiek')));
}
WIDE.addEventListener ? WIDE.addEventListener('change', applyOpTab) : WIDE.addListener(applyOpTab);
function setOpTab(t){ opTab = t; try{ localStorage.setItem('ui-optab', t); }catch(e){} applyOpTab(); }
document.querySelector('.optabs').addEventListener('click', e => { const b = e.target.closest('[data-op]'); if(b) setOpTab(b.dataset.op); });
document.addEventListener('click', e => { const t = e.target.closest('[data-goop]'); if(t){ setOpTab(t.dataset.goop); $('.optabs').scrollIntoView({behavior:'smooth', block:'start'}); } });

/* ---- Weergave (per apparaat): shirts, realistisch veld, licht thema ---- */
const VIEW_OPTS = [
  {k:'shirts', icon:'👕', t:'Shirts op het veld', d:'Shirts in de clubkleuren in plaats van rondjes'},
  {k:'realpitch', icon:'🌱', t:'Realistisch veld', d:'Gras met maaibanen en schaduw'},
  {k:'light', icon:'☀️', t:'Licht thema', d:'Beter leesbaar buiten in de zon'},
  {k:'apple', icon:'', t:'Apple wit', d:'Strak wit ontwerp met blauwe accenten, om te testen'},
];
let view = {}; try{ view = JSON.parse(localStorage.getItem('ui-view')||'{}') || {}; }catch(e){ view = {}; }
function applyView(){ VIEW_OPTS.forEach(o => document.body.classList.toggle(o.k, !!view[o.k]));
  document.body.classList.toggle('light', !!(view.light || view.apple));   // Apple wit bouwt op het lichte thema
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = view.apple ? '#f5f5f7' : view.light ? '#f4f7f3' : '#0c1f15'; }
applyView();
function renderSettings(){
  openModal('settings','⚙️','Weergave');
  $('#mdBody').innerHTML = `<p class="md-p" style="margin-bottom:6px">Deze keuzes gelden alleen op dit apparaat.</p>
    ${VIEW_OPTS.map(o => `<label class="sw"><span class="sw-i">${o.icon || '◐'}</span><span class="sw-t"><b>${o.t}</b><span>${o.d}</span></span>
      <input type="checkbox" data-view="${o.k}" ${view[o.k]?'checked':''}><span class="sw-s" aria-hidden="true"></span></label>`).join('')}
    <div class="subh" style="margin-top:18px">📲 App op je beginscherm</div>
    <div class="howto"><b>iPhone (Safari)</b><span>Open de link in Safari → tik op het deelicoon <b>⬆︎</b> → <b>Zet op beginscherm</b>.</span></div>
    <div class="howto"><b>Android (Chrome)</b><span>Open de link in Chrome → tik op <b>⋮</b> rechtsboven → <b>Toevoegen aan startscherm</b>.</span></div>
    <p class="mini">De app opent dan met één tik vanaf je beginscherm en werkt ook zonder internet.</p>`;
}
$('#setBtn').addEventListener('click', renderSettings);
$('#mdBody').addEventListener('change', e => { const c = e.target.closest('[data-view]'); if(!c) return;
  view[c.dataset.view] = c.checked; try{ localStorage.setItem('ui-view', JSON.stringify(view)); }catch(_){} applyView(); });

/* ---- Bevestigen en ongedaan maken ---- */
function confirmBox(opts, onOk){
  openModal('confirm', opts.icon||'⚠️', opts.title);
  $('#mdBody').innerHTML = `<p class="md-p">${opts.text}</p><div class="md-row"><button type="button" class="btn ghost" id="cfNo" style="flex:1">Annuleren</button>
    <button type="button" class="btn ${opts.danger?'danger':''}" id="cfYes" style="flex:1">${opts.ok||'Ja'}</button></div>`;
  $('#cfNo').onclick = closeModal; $('#cfYes').onclick = () => { closeModal(); onOk(); };
}
let undoFn = null, undoT = 0;
function showUndo(msg, fn){
  undoFn = fn; $('#undoTxt').textContent = msg; const bar = $('#undoBar'); bar.classList.add('show');
  clearTimeout(undoT); undoT = setTimeout(() => { bar.classList.remove('show'); undoFn = null; }, 6500);
}
$('#undoBtn').addEventListener('click', () => { const f = undoFn; undoFn = null; $('#undoBar').classList.remove('show'); if(f){ f(); toast('↩ Teruggezet'); } });

/* ---- Vegen tussen weken ---- */
let sw0 = null;
document.addEventListener('touchstart', e => {
  if(e.touches.length!==1 || drag || modalKind || sheetId) { sw0 = null; return; }
  const t = e.target, onAtt = currentTab==='aanwezigheid' && !t.closest('input,select,textarea'), onTop = currentTab==='opstelling' && t.closest('.wbar-slot, #gameBanner');
  sw0 = (onAtt || onTop) ? {x:e.touches[0].clientX, y:e.touches[0].clientY, t:Date.now()} : null;
}, {passive:true});
document.addEventListener('touchend', e => {
  if(!sw0) return; const p = e.changedTouches[0], dx = p.clientX-sw0.x, dy = p.clientY-sw0.y, dt = Date.now()-sw0.t; sw0 = null;
  if(Math.abs(dx) > 70 && Math.abs(dy) < 45 && dt < 700){ const btn = document.querySelector(`section.show [data-wk="${dx<0?1:-1}"]`); if(btn) btn.click(); }
}, {passive:true});

/* ---- Afmelden ---- */
const availOf = (wk, id) => (window.WWAV ? WWAV.get(wk, id) : '');
function isOff(id){ const w = state.weeks[viewWeek]; return !!(w && w.off && w.off[id]) || availOf(viewWeek, id)==='nee'; }

/* ---- Venster (boetepot, wachtwoord, delen) ---- */
let modalKind = null;
function openModal(kind, icon, title){ modalKind = kind; $('#mdIcon').textContent = icon; $('#mdTitle').textContent = title; $('#modal').classList.add('show'); document.body.style.overflow='hidden'; }
function closeModal(){ $('#modal').classList.remove('show'); document.body.style.overflow=''; modalKind = null; }
$('#mdClose').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if(e.target.id==='modal') closeModal(); });
document.addEventListener('keydown', e => { if(e.key==='Escape' && modalKind) closeModal(); });

/* ---- Rechten: trainers wijzigen, spelers kijken mee (afgedwongen door de database) ---- */
function isLocked(){ return !WW.canEdit; }
function applyLock(){ document.body.classList.toggle('locked', isLocked()); document.body.classList.toggle('role-speler', WW.role==='speler'); }
let nudgeT = 0;
function nudgeLock(){ if(Date.now()-nudgeT > 1500){ toast('🔒 Alleen trainers kunnen dit aanpassen'); nudgeT = Date.now(); } }

// spelers: aanpassen blokkeren (kijken, weken bladeren, tactiek en bewegingsmodus mogen wel)
const EDIT_SEL = '.live-act, .tg, .foot, .tchip, .kchip, #saveGk, #otherGk, #resetRota, #resetAtt, [data-all], .fcard, [data-useform], #undoSwaps, .lk, .fine-act, #fineForm button, .segb';
['click','change'].forEach(type => document.addEventListener(type, e => {
  if(!isLocked() || e.target.closest('#modal')) return;
  if(e.target.closest(EDIT_SEL)){ e.preventDefault(); e.stopImmediatePropagation(); nudgeLock(); }
}, true));
document.addEventListener('pointerdown', e => {
  if(!isLocked() || moveMode) return;
  if(e.target.closest('#tab-opstelling .drag')){ e.stopImmediatePropagation(); }
}, true);
document.addEventListener('keydown', e => {
  if(isLocked() && e.target.closest('.gameform')){ e.preventDefault(); nudgeLock(); }
}, true);

/* ---- Boetepot ---- */
const FINE = 3;
const euro = n => '€'+n.toFixed(n%1 ? 2 : 0).replace('.', ',');
function potTotals(){ const all = state.fines.reduce((n,f)=>n+(f.amount||FINE),0), paid = state.fines.filter(f=>f.paid).reduce((n,f)=>n+(f.amount||FINE),0); return {all, paid, open:all-paid}; }
function renderPot(){ const t = potTotals(); $('#potSum').textContent = euro(t.all); }
function todayISO(){ const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function fmtISO(iso){ const [y,m,d] = (iso||'').split('-').map(Number); return y ? d+' '+MND[m-1] : ''; }
function renderFines(){
  const t = potTotals();
  const names = [...state.players].sort(byNum).map(p=>p.name).concat(TRAINERS);
  const per = {}; state.fines.forEach(f => { const k = f.name; per[k] = per[k] || {n:0, open:0}; per[k].n += (f.amount||FINE); if(!f.paid) per[k].open += (f.amount||FINE); });
  const list = [...state.fines].sort((a,b)=> (b.date||'').localeCompare(a.date||'') || (b.id>a.id?1:-1));
  const keepName = $('#fineName') ? $('#fineName').value : '';
  $('#mdBody').innerHTML = `
    <div class="rule">⏰ <b>Te laat = ${euro(FINE)}</b> in de boetepot.<br>🚫 Meer dan <b>10 minuten</b> te laat? Dan mag je niet meer meedoen.</div>
    <form class="fineform" id="fineForm" autocomplete="off">
      <input id="fineName" list="fineNames" placeholder="Naam van wie te laat is" maxlength="40" required value="${esc(keepName)}">
      <datalist id="fineNames">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
      <input id="fineDate" type="date" value="${todayISO()}" required>
      <button class="btn" type="submit">+ ${euro(FINE)}</button>
    </form>
    <div class="potsum"><div><b>${euro(t.all)}</b><span>totaal</span></div><div><b style="color:#8de6ad">${euro(t.paid)}</b><span>in de pot</span></div><div><b style="color:#ff8f86">${euro(t.open)}</b><span>nog te betalen</span></div></div>
    ${Object.keys(per).length ? `<div class="subh">Per persoon</div><div class="perp">${Object.entries(per).sort((a,b)=>b[1].n-a[1].n).map(([n,v])=>`<span>${esc(n)} · ${euro(v.n)}${v.open?` <b style="color:#ff8f86">(${euro(v.open)} open)</b>`:''}</span>`).join('')}</div>` : ''}
    <div class="subh">Geschiedenis</div>
    <ul class="list">${list.length ? list.map(f=>`
      <li class="fine"><div class="fn1"><b>${esc(f.name)}</b><span>Te laat · ${fmtISO(f.date)}</span></div><span class="eur">${euro(f.amount||FINE)}</span>
        <button type="button" class="paid fine-act ${f.paid?'on':''}" data-paid="${f.id}">${f.paid?'✓ Betaald':'Open'}</button>
        <button type="button" class="fdel fine-act" data-fdel="${f.id}" aria-label="Verwijder">✕</button></li>`).join('') : `<li class="empty">Nog niemand te laat geweest 👏</li>`}</ul>`;
}
$('#potBtn').addEventListener('click', () => { openModal('fines','💰','Boetepot'); renderFines(); });
$('#mdBody').addEventListener('submit', e => {
  if(e.target.id!=='fineForm') return;
  e.preventDefault();
  if(isLocked()){ nudgeLock(); return; }
  const name = $('#fineName').value.trim(); if(!name) return;
  const match = state.players.find(p=>p.name.toLowerCase()===name.toLowerCase()) ;
  const nm = match ? match.name : name;
  state.fines = [...state.fines, {id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), name:nm, date:$('#fineDate').value||todayISO(), amount:FINE, paid:false}];
  changed('fines'); $('#fineName').value = ''; renderFines(); renderPot();
  const pot = $('#potBtn'); pot.classList.remove('bump'); void pot.offsetWidth; pot.classList.add('bump');
  toast(`💰 ${nm}: ${euro(FINE)} in de boetepot`);
});
$('#mdBody').addEventListener('click', e => {
  const pd = e.target.closest('[data-paid]'), dl = e.target.closest('[data-fdel]');
  if(!pd && !dl) return;
  if(isLocked()){ nudgeLock(); return; }
  if(pd){ state.fines = state.fines.map(f => f.id===pd.dataset.paid ? {...f, paid:!f.paid} : f); }
  if(dl){ const f = state.fines.find(x=>x.id===dl.dataset.fdel); state.fines = state.fines.filter(x=>x.id!==dl.dataset.fdel);
    showUndo(`Boete van ${f.name} verwijderd`, () => { state.fines = [...state.fines, f]; changed('fines'); renderPot(); if(modalKind==='fines') renderFines(); }); }
  changed('fines'); renderFines(); renderPot();
});

/* ---- Opstelling delen ---- */
function shareText(){
  const wi = weekInfo(viewWeek), gm = ensureWeek(viewWeek).game;
  const names = arr => arr.filter(Boolean).map(e => `${e.p.num} ${e.p.name}`).join(', ');
  const byPos = pos => L.lines.filter(l=>l.pos===pos).slice().reverse().flatMap(l=>l.players);
  const gk1 = L.lines[0].pos==='K' ? L.lines[0].players[0]?.p : null;
  const jaT = TRAINERS.filter(t=>state.match[t]==='ja');
  const off = L.absent.filter(p=>isOff(p.id)), abs = L.absent.filter(p=>!isOff(p.id));
  const out = [];
  out.push(`⚽ *Opstelling zondag ${fmtD(wi.zo)}*`);
  if(gm.opp) out.push(`🏟️ ${gm.ha==='uit'?'Uit bij':'Thuis tegen'} ${gm.opp}`);
  if(gm.loc) out.push(`📍 ${gm.loc}`);
  if(gm.time || gm.meet) out.push(`⏰ ${gm.meet?'Verzamelen '+gm.meet:''}${gm.meet&&gm.time?' · ':''}${gm.time?'Aftrap '+gm.time:''}`);
  out.push(`📋 Formatie ${state.formation}`, '');
  out.push(`🧤 Keeper: ${gk1?gk1.num+' '+gk1.name:'?'} (1e helft)${L.gk2?` · ${L.gk2.num} ${L.gk2.name} (2e helft)`:''}`);
  out.push(`🛡️ Verdediging: ${names(L.lines.filter(l=>l.pos==='V').flatMap(l=>l.players))}`);
  const mids = L.lines.filter(l=>l.pos==='M').flatMap(l=>l.players); if(mids.length) out.push(`⚙️ Middenveld: ${names(mids)}`);
  const atts = L.lines.filter(l=>l.pos==='A').flatMap(l=>l.players); if(atts.length) out.push(`🎯 Aanval: ${names(atts)}`);
  if(L.bench.length) out.push(`🔁 Wissels: ${L.bench.map(p=>p.num+' '+p.name).join(', ')}`);
  if(off.length) out.push(`❌ Afgemeld: ${off.map(p=>p.name).join(', ')}`);
  if(jaT.length) out.push('', `👥 Trainers: ${jaT.join(', ')}`);
  out.push('', `⏰ Te laat = €3 in de boetepot. Meer dan 10 min te laat = niet meedoen.`);
  return out.join('\n');
}
$('#shareBtn').addEventListener('click', async () => {
  const text = shareText();
  try{ await navigator.clipboard.writeText(text); toast('📋 Gekopieerd, plak het in WhatsApp'); }
  catch(e){
    openModal('share','📋','Opstelling delen');
    $('#mdBody').innerHTML = `<p class="md-p">Kopieer de tekst hieronder en plak hem in de app-groep.</p><textarea class="sharebox" id="shareTxt" readonly>${esc(text)}</textarea>
      <button class="btn" id="copyAgain" style="width:100%;margin-top:10px">Kopieer</button>`;
    const ta = $('#shareTxt'); ta.focus(); ta.select();
  }
});
$('#mdBody').addEventListener('click', async e => {
  if(e.target.id!=='copyAgain') return;
  const ta = $('#shareTxt'); ta.select();
  try{ await navigator.clipboard.writeText(ta.value); toast('📋 Gekopieerd'); }
  catch(_){ try{ document.execCommand('copy'); toast('📋 Gekopieerd'); }catch(__){ toast('Selecteer de tekst en kopieer hem zelf'); } }
});

/* ================= Wedstrijdmodus =================
   Per week: week.live = { formation, slots:[{ri,j,pos,type,side,pid}], gk1, gk2, half, running, acc, t0, h1,
   log:[{p,i,o}], out:{id:'rood'|'blessure'}, plan:[{key,half,el,label,subs:[[uit,in]],st}], done }
   Tijdlijn voor speelminuten = gespeelde seconden (1e helft incl. blessuretijd + 2e helft). */
/* HALF, HALFMIN en MOMENTS komen uit de sportmotor (applySport) */
let liveView = false, liveTick = 0, liveDueBuzz = {};
const LW = () => ensureWeek(viewWeek);
const live = () => { const w = state.weeks[viewWeek]; return w && w.live && !w.live.done ? w.live : null; };
function slotVal(p, s){ return posFit(p, s.pos)*10 + slotScore(p, s); }
function liveEl(lv){ return lv.acc + (lv.running ? (Date.now()-lv.t0)/1000 : 0); }
function liveCum(lv){ return (lv.half===2 ? (lv.h1||HALF) : 0) + liveEl(lv); }
function liveClock(lv){
  const el = liveEl(lv), base = lv.half===2 ? HALFMIN : 0;
  if(el > HALF){ const extra = Math.floor((el-HALF)/60)+1; return `${base+HALFMIN}+${extra}`; }
  const m = Math.floor(el/60), s = Math.floor(el%60);
  return `${String(base+m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function liveMinutes(lv, id){
  const now = liveCum(lv);
  return lv.log.filter(r=>r.p===id).reduce((n,r)=>n + ((r.o==null ? now : r.o) - r.i), 0) / 60;
}
const onFieldIds = lv => lv.slots.filter(s=>s.pid).map(s=>s.pid);
function liveBench(lv){
  const on = new Set(onFieldIds(lv));
  return state.players.filter(p => eligible(p.id) && !on.has(p.id) && !lv.out[p.id]);
}
function logIn(lv, id){ lv.log.push({p:id, i:Math.round(liveCum(lv)), o:null}); }
function logOut(lv, id){ const r = [...lv.log].reverse().find(x=>x.p===id && x.o==null); if(r) r.o = Math.round(liveCum(lv)); }
function momentPassed(lv, m){
  if(m.half < lv.half) return true;
  if(m.half > lv.half) return false;
  return m.el===0 ? (lv.running || liveEl(lv) > 0) : liveEl(lv) >= m.el + 120;   // 2 min speling om alsnog te wisselen
}

/* --- Eerlijke speeltijd: plan voor de resterende wisselmomenten --- */
function planLive(lv){
  const done = lv.plan.filter(x=>x.st!=='open');
  const doneKeys = new Set(done.map(x=>x.key));
  const future = MOMENTS.filter(m => !doneKeys.has(m.key) && !momentPassed(lv, m));
  const locked = new Set([lv.gk1, lv.gk2].filter(Boolean));
  const rot = lv.slots.map((s,i)=>({s,i})).filter(x => x.s.pos!=='K' && x.s.pid && !locked.has(x.s.pid));
  const S = rot.length;
  const cur = rot.map(x=>x.s.pid);
  const pool = [...new Set([...cur, ...liveBench(lv).map(p=>p.id)])].filter(id => !locked.has(id));
  if(!future.length || pool.length <= S){ lv.plan = done.concat(future.map(m=>({...m, subs:[], st:'open'}))); return; }
  const P = pol(), GM = 2*HALFMIN;
  const w = id => score(id)===2 ? P.wAtt : 1;
  const played = Object.fromEntries(pool.map(id => [id, liveMinutes(lv, id)]));
  const total = S*GM;   // rotatieminuten over de hele wedstrijd
  const sw = pool.reduce((n,id)=>n+w(id),0);
  const target = Object.fromEntries(pool.map(id => [id, total*w(id)/sw]));
  // seizoensbalans: wie eerder minder speelde krijgt er nu wat bij (max. een kwart wedstrijd)
  const seas = Object.fromEntries(pool.map(id => [id, seasonMin(id)])), sAvg = pool.reduce((n,id)=>n+seas[id],0)/Math.max(1,pool.length);
  pool.forEach(id => { target[id] += Math.max(-GM/4, Math.min(GM/4, (sAvg - seas[id]) * 0.25 * P.season)); });
  // minimum per wedstrijd (bijv. 50%), daarna terugschalen naar de beschikbare minuten
  const minM = GM * ((state.policy||{}).minPct||0) / 100;
  if(minM) pool.forEach(id => { target[id] = Math.max(target[id], Math.min(minM, total/pool.length)); });
  const tsum = pool.reduce((n,id)=>n+Math.max(0,target[id]),0) || 1;
  pool.forEach(id => { target[id] = Math.max(0,target[id]) * total / tsum; });
  const nowPos = (lv.half-1)*HALFMIN + Math.min(liveEl(lv), HALF)/60;
  const pos = m => (m.half-1)*HALFMIN + m.el/60;
  const proj = {...played};
  let simSlots = rot.map(x => ({...x.s, idx:x.i}));
  // tot het eerste moment spelen de huidige spelers door
  const firstLen = Math.max(0, pos(future[0]) - nowPos);
  simSlots.forEach(s => proj[s.pid] += firstLen);
  const plans = [];
  future.forEach((m, k) => {
    const nextPos = k+1 < future.length ? pos(future[k+1]) : 2*HALFMIN;
    const len = Math.max(0, nextPos - pos(m));
    const curSet = new Set(simSlots.map(s=>s.pid));
    // wie al staat krijgt voorrang (minder wissels); per moment maximaal ongeveer de helft van de plekken wisselen
    const stick = 9, maxSubs = Math.max(1, Math.ceil(S/2));
    const need = id => (target[id]-proj[id]) + (curSet.has(id) ? stick : 0);
    let ranked = [...pool].sort((a,b) => need(b)-need(a) || score(b)-score(a));
    let top = ranked.slice(0, S);
    let insTmp = top.filter(id => !curSet.has(id));
    if(insTmp.length > maxSubs){
      const keepIns = insTmp.slice(0, maxSubs);
      const stay = [...curSet].sort((a,b)=>need(b)-need(a)).slice(0, S - maxSubs);
      top = [...stay, ...keepIns];
      ranked = [...top, ...ranked.filter(id=>!top.includes(id))];
    }
    const keep = new Set(ranked.slice(0, S));
    const outs = simSlots.filter(s => !keep.has(s.pid));
    const ins = [...keep].filter(id => !curSet.has(id));
    const subs = [];
    // koppel wie erin komt aan de vrijgekomen plek waar hij het best past
    const freeSlots = [...outs]; const left = [...ins];
    while(freeSlots.length && left.length){
      let best = null;
      for(const s of freeSlots) for(const id of left){ const v = slotVal(byId(id), s); if(!best || v>best.v) best = {s, id, v}; }
      subs.push([best.s.pid, best.id]);
      simSlots = simSlots.map(x => x===best.s ? {...x, pid:best.id} : x);
      freeSlots.splice(freeSlots.indexOf(best.s),1); left.splice(left.indexOf(best.id),1);
    }
    simSlots.forEach(s => proj[s.pid] += len);
    plans.push({...m, subs, st:'open'});
  });
  lv.plan = done.concat(plans);
}

/* --- Acties --- */
function liveSave(){ changed('att'); renderLive(); }
function startLive(){
  if(!L) renderLineup();
  const rows = FORMATIONS[state.formation];
  const slots = [];
  L.lines.forEach((l, ri) => l.players.forEach((e, j) => slots.push({ri, j, pos:l.pos, type:e ? e.type : (l.pos==='K'?'gk':'cv'), side:e ? e.side : 'C', pid:e ? e.p.id : null})));
  const lv = {v:1, formation:state.formation, slots, gk1:(L.lines[0].pos==='K' && L.lines[0].players[0]?.p.id) || null, gk2:L.gk2 ? L.gk2.id : null,
    half:1, running:false, acc:0, t0:0, h1:0, log:[], out:{}, plan:[], done:false, w:rows.map(r=>r[2]||null)};
  slots.filter(s=>s.pid).forEach(s => lv.log.push({p:s.pid, i:0, o:null}));
  planLive(lv);
  LW().live = lv; liveView = true; changed('att'); renderLive();
}
function liveToggleClock(){
  const lv = live(); if(!lv) return;
  if(lv.running){ lv.acc = liveEl(lv); lv.running = false; }
  else { lv.t0 = Date.now(); lv.running = true; }
  liveSave();
}
function liveHalftime(){
  const lv = live(); if(!lv || lv.half!==1) return;
  lv.h1 = Math.max(HALF, liveEl(lv)); lv.half = 2; lv.acc = 0; lv.running = false;
  // keeperwissel: keeper 2e helft gaat op doel, keeper 1e helft neemt zijn veldplek
  const g = lv.slots.find(s=>s.pos==='K'), f = lv.slots.find(s=>s.pid && s.pid===lv.gk2 && s.pos!=='K');
  if(g && f && g.pid===lv.gk1){ f.pid = lv.gk1; g.pid = lv.gk2; }
  planLive(lv); liveSave(); toast('Rust: keepers zijn gewisseld');
}
function liveEnd(){
  const lv = live(); if(!lv) return;
  confirmBox({icon:'🏁', title:'Wedstrijd afsluiten?', text:'De klok stopt en de speelminuten worden bij de spelers bewaard.', ok:'Afsluiten'}, () => {
    if(lv.running){ lv.acc = liveEl(lv); lv.running = false; }
    const end = Math.round(liveCum(lv));
    lv.log.forEach(r => { if(r.o==null) r.o = end; });
    const mins = {}; lv.log.forEach(r => mins[r.p] = (mins[r.p]||0) + (r.o - r.i)/60);
    Object.keys(mins).forEach(k => mins[k] = Math.round(mins[k]));
    lv.done = true; LW().minutes = mins; liveView = false; changed('att'); applyLiveView(); rerender();
    showMinutes(mins);
  });
}
function showMinutes(mins){
  openModal('mins','⏱','Speelminuten');
  const rows = Object.entries(mins).map(([id,m]) => [byId(id), m]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]);
  $('#mdBody').innerHTML = `<p class="md-p">Opgeslagen bij de spelers.</p><ul class="list">${rows.map(([p,m]) =>
    `<li class="row"><span class="num">${p.num}</span><span class="name">${esc(p.name)}</span><b style="font-family:Oswald">${m}'</b></li>`).join('')}</ul>`;
}
function liveSub(outId, inId, why){
  const lv = live(); if(!lv) return;
  const s = lv.slots.find(x=>x.pid===outId); if(!s) return;
  logOut(lv, outId); s.pid = inId; logIn(lv, inId);
  if(why) lv.out[outId] = why;
  if(outId===lv.gk1) lv.gk1 = (s.pos==='K' && lv.half===1) || why ? inId : lv.gk1;
  if(outId===lv.gk2) lv.gk2 = null;
  planLive(lv); liveSave();
}
function liveInjury(id){
  const lv = live(); if(!lv) return;
  const s = lv.slots.find(x=>x.pid===id); if(!s) return;
  const bench = liveBench(lv);
  if(!bench.length){ logOut(lv, id); lv.out[id] = 'blessure'; s.pid = null; planLive(lv); liveSave(); toast(`🤕 ${byId(id).name} eruit, geen wissel meer: verder met 10`); return; }
  const best = bench.sort((a,b)=> slotVal(b,s)-slotVal(a,s) || liveMinutes(lv,a.id)-liveMinutes(lv,b.id))[0];
  if(id===lv.gk1 && s.pos==='K') lv.gk1 = best.id;
  liveSub(id, best.id, 'blessure');
  toast(`🤕 ${byId(id).name} eruit, ${best.name} erin`);
}
function liveRed(id){
  const lv = live(); if(!lv) return;
  const s = lv.slots.find(x=>x.pid===id); if(!s) return;
  logOut(lv, id); lv.out[id] = 'rood'; s.pid = null;
  if(s.pos==='K'){   // keeper rood: andere keeper of beste veldspeler op doel
    const cand = (lv.half===1 && lv.gk2) ? lv.gk2 : null;
    const from = lv.slots.find(x=>x.pos!=='K' && x.pid && (cand ? x.pid===cand : true));
    if(from){ s.pid = from.pid; from.pid = null; }
    lv.gk1 = s.pid; lv.gk2 = null;
  }
  if(id===lv.gk2) lv.gk2 = null;
  planLive(lv); liveSave(); toast(`🟥 ${byId(id).name} eruit, verder met 10`);
}
function liveDoMoment(key){
  const lv = live(); if(!lv) return;
  const m = lv.plan.find(x=>x.key===key); if(!m) return;
  for(const [o,i] of m.subs){
    const s = lv.slots.find(x=>x.pid===o);
    if(s && !lv.out[i] && !onFieldIds(lv).includes(i)){ logOut(lv, o); s.pid = i; logIn(lv, i); }
  }
  m.st = 'done'; planLive(lv); liveSave(); toast(`🔁 ${m.label}: ${m.subs.length} wissel${m.subs.length===1?'':'s'} gedaan`);
}
function liveSkip(key){ const lv = live(); if(!lv) return; const m = lv.plan.find(x=>x.key===key); if(m){ m.st = 'skip'; planLive(lv); liveSave(); } }

/* --- Weergave --- */
function applyLiveView(){
  document.body.classList.toggle('matchmode', liveView && !!live());
  $('#liveView').hidden = !(liveView && live());
}
function renderLive(){
  applyLiveView();
  const lb = $('#liveBtn'), lv = live();
  if(lb){ lb.classList.toggle('on', !!lv); lb.innerHTML = lv ? `⏱ <small>${liveClock(lv)}</small>` : '⏱'; lb.title = lv ? 'Terug naar de wedstrijd' : 'Wedstrijdmodus starten'; }
  if(!liveView || !lv) return;
  const rows = FORMATIONS[lv.formation];
  $('#lClock').textContent = liveClock(lv);
  $('#lHalf').textContent = lv.half===1 ? '1e helft' : '2e helft';
  $('#lPlay').innerHTML = lv.running ? '⏸' : '▶';
  $('#lPlay').title = lv.running ? 'Pauzeer klok' : (liveEl(lv)===0 ? (lv.half===1?'Aftrap':'Start 2e helft') : 'Verder');
  $('#lStep').textContent = lv.half===1 ? 'Rust' : 'Einde';
  const html = lv.slots.map(s => {
    const k = rows[s.ri][1], x = rowX(s.j, k, rows[s.ri][2]), y = rowY(s.ri, rows.length);
    if(!s.pid) return `<div class="pl open red" style="left:${x}%;top:${y}%"><div class="shirt">✕</div><div class="nm">${lv.out && Object.values(lv.out).includes('rood') ? '10 man' : 'Leeg'}</div></div>`;
    const p = byId(s.pid), m = Math.floor(liveMinutes(lv, p.id));
    return `<div class="pl drag ${s.pos==='K'?'gk':''}" data-pid="${p.id}" style="left:${x}%;top:${y}%"><div class="shirt">${p.num}</div>
      <div class="nm">${esc(p.name)}</div><div class="lmin" data-min="${p.id}">${m}'</div></div>`;
  }).join('');
  $('#lPlayers').innerHTML = html;
  const bench = liveBench(lv).sort((a,b)=>liveMinutes(lv,a.id)-liveMinutes(lv,b.id));
  $('#lBench').innerHTML = bench.length ? bench.map(p => `<div class="bt drag" data-pid="${p.id}"><div class="shirt">${p.num}</div><div class="nm">${esc(p.name)}</div><div class="lmin" data-min="${p.id}">${Math.floor(liveMinutes(lv,p.id))}'</div></div>`).join('') : '<span class="mini">Geen wissels meer</span>';
  const outs = Object.entries(lv.out);
  $('#lOut').innerHTML = outs.length ? outs.map(([id,why]) => `<span class="lout">${why==='rood'?'🟥':'🤕'} ${esc(byId(id)?.name||'?')}</span>`).join('') : '';
  // volgende wissel
  const next = lv.plan.find(m => m.st==='open');
  const nm = $('#lNext');
  if(!next){ nm.innerHTML = `<div class="lnext quiet">Geen geplande wissels meer.</div>`; return; }
  const due = next.half===lv.half && (next.el===0 ? liveEl(lv)===0 : liveEl(lv) >= next.el) || (next.half===2 && lv.half===2 && next.el===0);
  const minsTo = next.half===lv.half ? Math.max(0, Math.ceil((next.el - liveEl(lv))/60)) : null;
  nm.innerHTML = `<div class="lnext ${due?'due':''}">
    <div class="ln-h"><b>${next.label==='Rust'?'Wissels in de rust':'Wissels op '+next.label}</b><span>${due ? 'Nu' : minsTo!=null ? 'over '+minsTo+' min' : 'na de rust'}</span></div>
    ${next.subs.length ? `<ul>${next.subs.map(([o,i]) => `<li><span class="in">▲ ${esc(byId(i).name)}</span><span class="out">▼ ${esc(byId(o).name)}</span></li>`).join('')}</ul>` : `<p class="mini" style="margin:6px 0 0">Geen wissel nodig: de speeltijd is al eerlijk verdeeld.</p>`}
    <div class="ln-b">${next.subs.length ? `<button type="button" class="tbtn main live-act" data-lmom="${next.key}">✓ Uitvoeren</button>` : ''}<button type="button" class="tbtn live-act" data-lskip="${next.key}">Overslaan</button></div></div>`;
  if(due && !liveDueBuzz[next.key]){ liveDueBuzz[next.key] = true; liveBeep(2); try{ navigator.vibrate && navigator.vibrate([200,100,200]); }catch(e){} }
  if(!due && minsTo===1 && lv.running && !liveDueBuzz[next.key+'-1']){ liveDueBuzz[next.key+'-1'] = true; liveBeep(1); toast(`Over 1 minuut: wissels${next.label==='Rust'?'':' op '+next.label}`); try{ navigator.vibrate && navigator.vibrate(120); }catch(e){} }
}
function liveTickFn(){
  const lv = live();
  const lb = $('#liveBtn'); if(lb && lv) lb.innerHTML = `⏱ <small>${liveClock(lv)}</small>`;
  if(!liveView || !lv) return;
  $('#lClock').textContent = liveClock(lv);
  document.querySelectorAll('#liveView [data-min]').forEach(el => el.textContent = Math.floor(liveMinutes(lv, el.dataset.min))+"'");
  if(lv.running && Math.floor(Date.now()/1000) % 10 === 0) renderLive();
}
setInterval(liveTickFn, 1000);

/* menu bij tikken op een speler */
function liveMenu(id){
  const lv = live(); if(!lv) return;
  const p = byId(id), onF = onFieldIds(lv).includes(id), m = Math.floor(liveMinutes(lv, id));
  openModal('live','⚽',`${p.name} · ${p.num}`);
  if(onF){
    const s = lv.slots.find(x=>x.pid===id);
    const opts = liveBench(lv).sort((a,b)=>slotVal(b,s)-slotVal(a,s));
    $('#mdBody').innerHTML = `<p class="md-p">${m} minuten gespeeld · ${ROLE[s.type]?.name||''}</p>
      <div class="md-row"><button type="button" class="btn ghost live-act" data-linj="${id}" style="flex:1">🤕 Blessure</button><button type="button" class="btn danger live-act" data-lred="${id}" style="flex:1">🟥 Rode kaart</button></div>
      <div class="subh" style="margin-top:14px">Wissel: wie komt erin?</div>
      <ul class="list">${opts.length ? opts.map(b => `<li class="row lpick live-act" data-lsub="${id}|${b.id}"><span class="num">${b.num}</span><span class="name">${esc(b.name)}</span><span class="mini" style="margin:0">${Math.floor(liveMinutes(lv,b.id))}'</span><span class="pos ${b.pos}">${POSSHORT[b.pos]}</span></li>`).join('') : '<li class="empty">Geen wissels beschikbaar</li>'}</ul>`;
  } else {
    const opts = lv.slots.filter(s=>s.pid && s.pos!=='K').sort((a,b)=>slotVal(p,b)-slotVal(p,a));
    $('#mdBody').innerHTML = `<p class="md-p">${m} minuten gespeeld · op de bank</p><div class="subh">Voor wie komt ${esc(p.name)} erin?</div>
      <ul class="list">${opts.map(s => { const o = byId(s.pid); return `<li class="row lpick live-act" data-lsub="${o.id}|${p.id}"><span class="num">${o.num}</span><span class="name">${esc(o.name)}</span><span class="mini" style="margin:0">${Math.floor(liveMinutes(lv,o.id))}'</span><span class="pos ${o.pos}">${ROLE[s.type]?.name.split(' ')[0]||''}</span></li>`; }).join('')}</ul>`;
  }
}
$('#mdBody').addEventListener('click', e => {
  if(modalKind!=='live') return;
  if(isLocked()){ nudgeLock(); return; }
  const inj = e.target.closest('[data-linj]'), red = e.target.closest('[data-lred]'), sub = e.target.closest('[data-lsub]');
  if(inj){ closeModal(); liveInjury(inj.dataset.linj); }
  else if(red){ const id = red.dataset.lred; confirmBox({icon:'🟥', title:`Rode kaart voor ${byId(id).name}?`, text:'Hij gaat eruit zonder vervanger. Jullie spelen verder met 10 en het wisselplan wordt aangepast.', ok:'Rode kaart', danger:true}, () => liveRed(id)); }
  else if(sub){ const [o,i] = sub.dataset.lsub.split('|'); closeModal(); liveSub(o, i); toast(`🔁 ${byId(i).name} erin, ${byId(o).name} eruit`); }
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-lmom],[data-lskip],#lPlay,#lStep,#lExit,#liveBtn,#lMore');
  if(!t) return;
  if(t.id==='liveBtn'){ if(live()){ liveView = true; renderLive(); window.scrollTo(0,0); } else if(isLocked()) nudgeLock(); else confirmBox({icon:'⏱', title:'Wedstrijd starten?', text:'De huidige opstelling wordt de basis. De app maakt een wisselplan voor 22\', de rust en 67\' met eerlijke speeltijd.', ok:'Start'}, () => { startLive(); window.scrollTo(0,0); }); return; }
  if(t.id==='lExit'){ liveView = false; applyLiveView(); rerender(); return; }
  if(isLocked()){ nudgeLock(); return; }
  if(t.dataset.lmom) liveDoMoment(t.dataset.lmom);
  else if(t.dataset.lskip) liveSkip(t.dataset.lskip);
  else if(t.id==='lPlay') liveToggleClock();
  else if(t.id==='lStep'){ const lv = live(); if(!lv) return; if(lv.half===1) confirmBox({icon:'⏸', title:'Naar de rust?', text:'De klok stopt. De keeper van de 2e helft gaat op doel en de rustwissels staan klaar.', ok:'Rust'}, liveHalftime); else liveEnd(); }
  else if(t.id==='lMore') confirmBox({icon:'↺', title:'Wedstrijd opnieuw beginnen?', text:'De klok, speelminuten en wissels van deze wedstrijd worden gewist.', ok:'Opnieuw', danger:true}, () => { delete LW().live; liveView = false; changed('att'); applyLiveView(); rerender(); });
});

/* aangetikte knop kort laten 'ploppen', ook als de lijst opnieuw getekend wordt */
const BUMP_ATTRS = ['data-t','data-id','data-foot','data-kid','data-mt','data-v','data-c','data-f','data-zo','data-paid','data-ha'];
document.addEventListener('click', e => {
  const b = e.target.closest('.tg, .tchip, .kchip, .foot, .kcat, .fcard, .segb, .paid, #saveGk, #otherGk, #moveBtn, #tacBtn, #shareBtn');
  if(isLocked() && b && b.closest(EDIT_SEL)) return;
  if(!b) return;
  const sel = b.id ? '#'+b.id : '.'+[...b.classList].filter(c=>!['on','done','next','bump','big'].includes(c))[0] +
    BUMP_ATTRS.filter(a=>b.hasAttribute(a)).map(a=>`[${a}="${CSS.escape(b.getAttribute(a))}"]`).join('');
  requestAnimationFrame(() => document.querySelectorAll(sel).forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }));
}, true);

route();

/* ---------- Wisselwerk iconen: emoji -> lijn-iconen ---------- */
{
const P={
ball:'<circle cx="12" cy="12" r="10"/><path d="m12 7 4.2 3-1.6 5H9.4L7.8 10z"/><path d="M12 7V2.5M16.2 10l4.3-1.4M14.6 15l2.6 3.7M9.4 15l-2.6 3.7M7.8 10 3.5 8.6"/>',
clip:'<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
lock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
unlock:'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
coins:'<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
cal:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
med:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 8v8M8 12h8"/>',
gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
shieldx:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4M12 16h.01"/>',
users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
check:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
dumbbell:'<path d="M14.4 14.4 9.6 9.6M18.66 21.51a2 2 0 1 1-2.83-2.82l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.37-6.37a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z"/>',
flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/>',
book:'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
pulse:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
zap:'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
feet:'<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4"/>',
trash:'<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
arrow:'<path d="M5 12h14M12 5l7 7-7 7"/>',
bus:'<path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
plus:'<path d="M5 12h14M12 5v14"/>',
swords:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',
star:'<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7a2 2 0 0 0 1.6 1.1l5.2.8a.5.5 0 0 1 .3.9l-3.8 3.7a2 2 0 0 0-.6 1.8l.9 5.2a.5.5 0 0 1-.8.6l-4.6-2.5a2 2 0 0 0-1.9 0l-4.6 2.5a.5.5 0 0 1-.8-.6l.9-5.2a2 2 0 0 0-.6-1.8L1.2 9.8a.5.5 0 0 1 .3-.9l5.2-.8a2 2 0 0 0 1.6-1.1z"/>',
repeat:'<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>',
refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
wall:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 9v6M16 15v6M16 3v6M3 15h18M3 9h18M8 15v6M8 3v6"/>',
tri:'<path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>',
goal:'<rect width="20" height="12" x="2" y="6" rx="1"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12M2 12h20"/>',
shirt:'<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
sprout:'<path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8zM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
phone:'<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
ban:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
thumb:'<path d="M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
pin:'<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
xc:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
red:'<rect x="7" y="3" width="10" height="16" rx="1.5" transform="rotate(10 12 11)" fill="#e5484d" stroke="none"/>',
yel:'<circle cx="12" cy="12" r="6" fill="#f5c518" stroke="none"/>',
reddot:'<circle cx="12" cy="12" r="6" fill="#e5484d" stroke="none"/>'
};
const MAP={'⚽':'ball','📋':'clip','⏱':'timer','🔒':'lock','🔐':'lock','🔓':'unlock','💰':'coins','🏟':'cal','📅':'cal','🤕':'med','⚙':'gear','🎯':'target','🛡':'shield','🧯':'shieldx','👥':'users','✅':'check','✋':'hand','🧤':'hand','🧠':'bulb','💪':'dumbbell','🚩':'flag','🏁':'flag','⚠':'alert','📚':'book','🤝':'link','🫁':'pulse','⚡':'zap','👟':'feet','🦵':'feet','🗑':'trash','➡':'arrow','🚌':'bus','➕':'plus','⚔':'swords','⭐':'star','🔁':'repeat','🔄':'refresh','🔥':'flame','🧱':'wall','🔺':'tri','🥅':'goal','👕':'shirt','🌱':'sprout','☀':'sun','📲':'phone','🚫':'ban','👏':'thumb','📍':'pin','❌':'xc','🟥':'red','🟡':'yel','🔴':'reddot'};
const RX=new RegExp('('+Object.keys(MAP).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\uFE0F?','gu');
window.icon=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[n]||''}</svg>`;
const SKIP='textarea,script,style,svg,input,.noico';
function fix(tn){
  const t=tn.nodeValue; if(!t) return; RX.lastIndex=0; if(!RX.test(t)) return;
  const par=tn.parentNode; if(!par||par.nodeType!==1) return;
  if(par.closest(SKIP)) return;
  if(par.closest('option,select,title')){ tn.nodeValue=t.replace(RX,'').replace(/^\s+/,''); return; }
  const tmp=document.createElement('span');
  tmp.innerHTML=t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(RX,(m,e)=>icon(MAP[e]));
  const frag=document.createDocumentFragment(); while(tmp.firstChild) frag.appendChild(tmp.firstChild);
  par.replaceChild(frag,tn);
}
function walk(root){
  if(root.nodeType===3){fix(root);return}
  if(root.nodeType!==1||root.closest&&root.closest(SKIP)) return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); const list=[]; let n; while(n=w.nextNode()) list.push(n); list.forEach(fix);
}
walk(document.body);
const iconObs=new MutationObserver(ms=>{for(const m of ms){ if(m.type==='characterData') fix(m.target); else m.addedNodes.forEach(walk); }});
iconObs.observe(document.body,{childList:true,subtree:true,characterData:true});

/* uitleg-tekst: na 'Begrepen' niet meer tonen op dit apparaat */
let seen={}; try{seen=JSON.parse(localStorage.getItem('ww-tips')||'{}')}catch(e){}
document.querySelectorAll('section > p.sub').forEach(p=>{
  const k=p.closest('section').id; p.classList.add('tip'); if(seen[k]){p.classList.add('gone');return}
  const b=document.createElement('button'); b.type='button'; b.className='tipx'; b.textContent='Begrepen';
  b.onclick=()=>{p.classList.add('gone'); seen[k]=1; try{localStorage.setItem('ww-tips',JSON.stringify(seen))}catch(e){}};
  p.appendChild(b);
});
}

/* ---------- Speler: Kom je zondag? ---------- */
function renderAvailCard(){
  const el = document.getElementById('availCard'); if(!el) return;
  if(WW.role !== 'speler' || viewWeek < THISWEEK){ el.innerHTML = ''; return; }
  if(!WW.player_id || !byId(WW.player_id)){ el.innerHTML = `<div class="avc"><div class="avc-t"><b>Nog niet gekoppeld</b><span>Je account hoort nog bij geen speler. Vraag je trainer om dat te regelen.</span></div></div>`; return; }
  const g = ensureWeek(viewWeek).game, wi = weekInfo(viewWeek), s = availOf(viewWeek, WW.player_id), offT = (ensureWeek(viewWeek).off||{})[WW.player_id];
  const info = [`zo ${fmtD(wi.zo)}`, g.opp ? esc(g.opp) : '', g.opp ? (g.ha==='uit'?'uit':'thuis') : '', g.meet ? `verzamelen ${esc(g.meet)}` : ''].filter(Boolean).join(' · ');
  const myT = seasonTotals(WW.player_id), myM = seasonMin(WW.player_id), gp = gamesPlayed();
  const teamAvg = gp ? Math.round(state.players.reduce((n,p)=>n+seasonMin(p.id),0)/Math.max(1,state.players.length)) : 0;
  const mine = `<div class="avc-me"><span><b>${myT.pct===null?'–':myT.pct+'%'}</b> opkomst</span>${gp?`<span><b>${myM}'</b> gespeeld <em>team gem. ${teamAvg}'</em></span>`:''}</div>`;
  el.innerHTML = `<div class="avc ${s?'answered '+s:''}">
    <div class="avc-t"><b>${s==='ja' ? 'Je komt zondag' : s==='nee' ? 'Je hebt je afgemeld' : offT ? 'Trainer heeft je afgemeld' : 'Kom je zondag?'}</b><span>${info}</span></div>
    <div class="avc-b"><button type="button" class="tbtn ${s==='ja'?'main':''}" data-av="ja" aria-pressed="${s==='ja'}">✓ Ik kom</button>
      <button type="button" class="tbtn ${s==='nee'?'no':''}" data-av="nee" aria-pressed="${s==='nee'}">✗ Kan niet</button></div>${mine}<details class="avc-why"><summary>Waarom sta ik (niet) in de basis?</summary>${whyHtml(WW.player_id)}</details></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-av]'); if(!b || WW.role!=='speler') return;
  const v = b.dataset.av, wk = viewWeek;
  WWAV.set(wk, WW.player_id, v).then(() => { toast(v==='ja' ? 'Top, tot zondag!' : 'Afgemeld. Je trainer krijgt een seintje.'); if(v==='nee' && window.WWPush) WWPush.send('afmelding', {week:wk, player_id:WW.player_id}).catch(()=>{}); }, () => toast('Opslaan lukte niet, probeer opnieuw'));
});
applyLock();

/* ---------- Meer-menu (bundelt de kleinere acties) ---------- */
function openMore(){
  openModal('more', '⋯', 'Meer');
  const lv = typeof live === 'function' && live();
  $('#mdBody').innerHTML = `<div class="morelist">
    <button type="button" data-more="live"><span class="mi">⏱</span><span><b>${lv ? 'Wedstrijdmodus openen' : 'Wedstrijd starten'}</b><small>Klok, wisselmomenten (${MOMENTS.map(m=>m.label).join(', ')}) en speeltijd per speler</small></span></button>
    <button type="button" data-more="share"><span class="mi">📲</span><span><b>Opstelling delen</b><small>Kopieer als bericht voor de teamapp of WhatsApp</small></span></button>
    <button type="button" data-more="move"><span class="mi">✋</span><span><b>${moveMode ? 'Vrij verplaatsen uitzetten' : 'Spelers vrij neerzetten'}</b><small>Om bewegingen en tactiek uit te leggen</small></span></button>
    <button type="button" data-more="sport"><span class="mi">${SPORT().icon}</span><span><b>Sport en speelvorm</b><small>Nu: ${esc(SPORT().name)} · ${SPORT().n} spelers · ${SPORT().quarters?'4×'+SPORT().pmin/2:'2×'+SPORT().pmin} min</small></span></button>
    <button type="button" data-more="policy"><span class="mi">⚖️</span><span><b>Speeltijdregels</b><small>Nu: ${esc(pol().name)}${(state.policy||{}).minPct ? ' · min. '+state.policy.minPct+'%' : ''}</small></span></button>
    <button type="button" data-more="connect"><span class="mi">🔗</span><span><b>Koppelingen</b><small>Agenda, Sportlink en aanwezigheid uit Spond of Excel</small></span></button>
    <button type="button" data-more="report"><span class="mi">📊</span><span><b>Seizoensrapport delen</b><small>Opkomst en eerlijke speeltijd, als link voor ouders of bestuur</small></span></button>
    ${WW.role==='admin' && WW.teams.filter(t=>t.club_id===WW.team.club_id).length ? `<button type="button" data-more="club"><span class="mi">🏛️</span><span><b>Club-overzicht</b><small>Alle teams van ${esc(WW.team.club)} naast elkaar</small></span></button>` : ''}
    <button type="button" data-more="form"><span class="mi">📋</span><span><b>Formatie kiezen</b><small>Nu: ${esc(state.formation)}</small></span></button>
  </div>`;
}
document.addEventListener('click', e => {
  if(e.target.closest('#moreBtn')) return openMore();
  const m = e.target.closest('[data-more]'); if(!m) return;
  const k = m.dataset.more; closeModal();
  setTimeout(() => {
    if(k === 'live') $('#liveBtn').click();
    if(k === 'share') $('#shareBtn').click();
    if(k === 'move') $('#moveBtn').click();
    if(k === 'form') location.hash = '#formatie';
    if(k === 'policy') openPolicy();
    if(k === 'sport') openSport();
    if(window.WWConnect){ if(k === 'connect') WWConnect.openConnect(); if(k === 'report') WWConnect.openReport(); if(k === 'club') WWConnect.openClub(); }
  }, 60);
});
function syncToolbar(){
  const lv = typeof live === 'function' && live();
  const sunday = new Date().getDay() === 0 && viewWeek === THISWEEK;
  const b = $('#liveBtn'); if(b) b.classList.toggle('hide', !(lv || (sunday && !isLocked())));
}

/* ---------- Wedstrijd-kaart in Aanwezig: samenvatting, uitklappen om te bewerken ---------- */
function renderMatchSummary(){
  const el = document.getElementById('matchSummary'); if(!el) return;
  const g = ensureWeek(viewWeek).game || {}, wi = weekInfo(viewWeek);
  el.innerHTML = g.opp ? `<b>${g.ha==='uit'?'Uit bij ':'Thuis tegen '}${esc(g.opp)}</b><small>zo ${fmtD(wi.zo)}${g.time?' · aftrap '+esc(g.time):''}${g.meet?' · verzamelen '+esc(g.meet):''}</small>`
    : `<b>Wedstrijd zo ${fmtD(wi.zo)}</b><small>${isLocked() ? 'Nog niet ingevuld' : 'Tik om tegenstander en tijden in te vullen'}</small>`;
}
document.addEventListener('click', e => {
  if(e.target.closest('.dash-match')) setTimeout(() => { const d = document.getElementById('matchCard'); if(d){ d.open = true; d.scrollIntoView({block:'start', behavior:'smooth'}); } }, 120);
});

/* ---------- Waarom speelt hij (niet)? Uitleg per speler voor trainer en speler ---------- */
function whyLines(id){
  const p = byId(id); if(!p) return [];
  const LL = L || buildLineup(), P = pol(), sc = score(id), out = [];
  const onField = LL.lines.flatMap(l => l.players.filter(Boolean).map(e => ({...e, pos:l.pos})));
  const me = onField.find(e => e.p.id === id), isGk2 = LL.gk2 && LL.gk2.id === id;
  const self = availOf(viewWeek, id), w = ensureWeek(viewWeek);
  const tr = `${sc} van 2 trainingen deze week`;
  if(isOff(id)) out.push(['out', self==='nee' ? 'Heeft zich afgemeld voor zondag.' : 'Afgemeld voor zondag door de trainer.']);
  else if(!eligible(id)) out.push(['out', `Geen training deze week. Bij “${P.name}” telt trainen mee om te spelen.`]);
  else if(me){
    out.push(['in', me.pos==='K' ? `Begint in het doel${LL.gk2 ? ' en speelt de 2e helft in het veld.' : '.'}` : `In de basis als ${POSNAME[me.pos].toLowerCase()}${me.oop ? ' (buiten zijn eigen positie, omdat het team daar iemand nodig heeft)' : ''}${isGk2 ? ', en keept de 2e helft' : ''}.`]);
  } else out.push(['bench', 'Begint als wissel en komt erin bij de geplande wisselmomenten.']);
  if(eligible(id) || score(id)===0) out.push(['i', tr + (P.needTraining && sc===2 && state.policy.mode==='opkomst' ? ': gaat daardoor voor.' : '.')]);
  const g = gamesPlayed();
  if(g){ const m = seasonMin(id), avg = Math.round(state.players.reduce((n,x)=>n+seasonMin(x.id),0)/Math.max(1,state.players.length));
    out.push(['i', `Dit seizoen ${m}' gespeeld, teamgemiddelde ${avg}'.${m < avg*0.8 && P.season>=1 ? ' Krijgt daarom voorrang op speeltijd.' : ''}`]); }
  const lv = typeof live==='function' && live();
  if(lv && lv.plan){ const mom = lv.plan.find(m => m.st==='open' && m.subs.some(x=>x[1]===id)); if(mom) out.push(['i', `Gepland erin bij ${mom.label}.`]); }
  out.push(['rule', `Regel van het team: ${P.name}${(state.policy||{}).minPct ? `, iedereen minimaal ${state.policy.minPct}% per wedstrijd` : ''}.`]);
  return out;
}
function whyHtml(id){
  const ic = {in:'✅', out:'🚫', bench:'🔁', i:'•', rule:'⚖️'};
  return `<ul class="why">${whyLines(id).map(([k,t]) => `<li class="w-${k}"><span>${ic[k]}</span><span>${esc(t)}</span></li>`).join('')}</ul>`;
}

/* ---------- Speeltijdregels kiezen (trainer) ---------- */
function openPolicy(){
  openModal('policy', '⚖️', 'Speeltijdregels');
  const cur = state.policy || {mode:'opkomst', minPct:0}, ro = isLocked();
  $('#mdBody').innerHTML = `<p class="mini" style="margin-top:0">Kies hoe jullie team speeltijd verdeelt. De opstelling, het wisselplan en de uitleg aan spelers volgen deze regel.</p>
    <div class="pol">${Object.entries(POLICIES).map(([k,P]) => `<label class="pol-o ${cur.mode===k?'on':''}"><input type="radio" name="polm" value="${k}" ${cur.mode===k?'checked':''} ${ro?'disabled':''}>
      <span><b>${P.name}</b><small>${P.desc}</small></span></label>`).join('')}</div>
    <label class="ac-lbl" for="polMin">Minimum per wedstrijd</label>
    <select id="polMin" ${ro?'disabled':''}>${MINPCT.map(([v,l]) => `<option value="${v}" ${(cur.minPct||0)==v?'selected':''}>${l}</option>`).join('')}</select>
    <p class="mini">Bekende regels: de Amerikaanse jeugdbond AYSO laat iedereen minimaal 50% spelen, veel clubs hanteren 75%. De KNVB pleit voor gelijke kansen, maar verplicht het niet.</p>`;
}
document.addEventListener('change', e => {
  if(modalKind !== 'policy' || isLocked()) return;
  if(e.target.name === 'polm'){ state.policy = {...(state.policy||{}), mode:e.target.value}; }
  else if(e.target.id === 'polMin'){ state.policy = {...(state.policy||{}), minPct:+e.target.value}; }
  else return;
  changed('settings'); animateNext = true; rerender(); openPolicy(); toast('Speeltijdregel opgeslagen');
});

/* ---------- Sport en speelvorm kiezen (trainer) ---------- */
function openSport(){
  openModal('sport', SPORT().icon, 'Sport en speelvorm');
  const ro = isLocked() || !!live();
  $('#mdBody').innerHTML = `<p class="mini" style="margin-top:0">Wisselwerk werkt voor elke teamsport. Kies je sport: aantal spelers, speelduur, wisselmomenten, formaties en het veld passen zich aan.${live() ? ' <b>Er loopt nu een wedstrijd; wissel van sport na afloop.</b>' : ''}</p>
    <div class="sgrid">${Object.entries(SPORTS).map(([k,S]) => `<button type="button" class="scard ${state.sport===k?'on':''}" data-sport="${k}" ${ro?'disabled':''}>
      <span class="si">${S.icon}</span><b>${S.name}</b><small>${S.sub} · ${S.quarters ? '4×'+(S.pmin/2) : '2×'+S.pmin} min${S.keeper?'':' · geen keeper'}</small></button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.scard'); if(!b || modalKind !== 'sport' || isLocked() || live()) return;
  const k = b.dataset.sport; if(k === state.sport) return;
  state.sport = k; state.formation = SPORTS[k].def; state.swaps = []; applySport();
  changed('settings'); animateNext = true; rerender(); renderFormations(); openSport(); toast(`${SPORTS[k].name} gekozen`);
});

/* Pieptoon bij wisselmomenten (werkt ook als het scherm aan blijft langs de lijn) */
let beepCtx = null;
function liveBeep(n){
  try{ beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
    for(let i=0;i<n;i++){ const o = beepCtx.createOscillator(), g = beepCtx.createGain(), t = beepCtx.currentTime + i*0.28;
      o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+0.2);
      o.connect(g).connect(beepCtx.destination); o.start(t); o.stop(t+0.22); } }catch(e){}
}
