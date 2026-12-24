import { World } from './world.js';
import { WIDE, TALL } from './plan.js';
import * as E from './engine.js';
import { N, CROPS, SOURCES, WHY } from './numbers.js';
import { line } from './line.js';
import { stormStart, HIT, LAST } from './storm.js';
import { sound, hear, thunk } from './sound.js';

const $ = q => document.querySelector(q), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, q = new URLSearchParams(location.search), TEST = q.has('test'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const w = new World($('#c')), deck = $('#deck'), pins = $('#pins'), acts = $('#acts'); let phone, s, ch = null, demo = null, over = false, lost = 0;

// ---------- words on the sky ----------
let said = ''; function say(h, p = '', buttons = []) { const a = $('#say h1'); if (said !== h) { said = h; a.textContent = h; a.classList.remove('in'); void a.offsetWidth; a.classList.add('in'); } $('#say p').textContent = p; acts.replaceChildren(...buttons.map(([t, f, k]) => { const b = el(`<button class="pill ${k || ''}" data-touch>${t}</button>`); b.onclick = f; return b; })); }
const BODY = [[s => s.thirst > .5, 'Thirsty'], [s => s.home.T > 33.5, 'Heat stroke'], [s => s.home.T > 27, 'Too hot'], [s => s.ppo < 11, 'Blacking out'], [s => s.ppo < 15.5, 'Dizzy'], [s => s.ppc > 5, 'Passing out'], [s => s.ppc > 2, 'Panting'], [s => s.ppc > .75, 'Headaches'], [s => s.home.T < -3, 'Freezing'], [s => s.home.T < 13, 'Shivering'], [s => fat(s) < .35, 'Too weak to work'], [s => fat(s) < .8, 'Losing weight']];
const fat = s => { let a = 0, n = 0; for (const p of s.crew) if (p.alive) { a += p.reserve / p.full; n++; } return n ? a / n : 1; };
const span = d => d < 2 ? `${Math.round(d * N.solHours)} hours` : `${Math.round(d)} days`;

// ---------- looking ahead, on another thread ----------
const worker = new Worker(new URL('./forecast.js', import.meta.url), { type: 'module' }), waiting = new Map(); let wid = 0;
worker.onmessage = ({ data }) => { waiting.get(data.id)?.(data); waiting.delete(data.id); };
const ahead = (st, days, rules, cut) => new Promise(ok => { const id = ++wid; waiting.set(id, ok); worker.postMessage({ id, s: { ...st, log: [] }, days, rules, cut }); });

// ---------- layout ----------
function layout() {
  const was = phone; phone = innerWidth < 760 || innerWidth / innerHeight < .8; if (was !== phone) w.build(phone ? TALL : WIDE);
  const h = deck.offsetHeight || 150, up = innerHeight - deck.getBoundingClientRect().bottom + Math.max(h, phone ? 150 : 158); document.documentElement.style.setProperty('--deck', up + 'px'); w.size(innerWidth, innerHeight, { t: 0, l: 0, r: 0, b: up + (phone ? 40 : 6) }); ch?.draw?.();
}
let queued = 0; const relayout = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; layout(); }); };
addEventListener('resize', relayout); new ResizeObserver(relayout).observe(deck); document.fonts?.ready.then(relayout);

// ---------- chapter 1: pull a plug ----------
const PLUGS = [['cooling', 'Cooling', '#f3f0e8'], ['scrubber', 'Scrubber', '#8fcbdc'], ['oxygen', 'Oxygen', '#8fcbdc'], ['recycler', 'Recycler', '#2f86b8'], ['well', 'Ice well', '#2f86b8'], ['lamps', 'Lamps', '#7fae4c'], ['burner', 'Burner', '#a2554a'], ['reactor', 'Reactors', '#eabf3c'], ['solar', 'Solar', '#eabf3c']];
const NAME = Object.fromEntries(PLUGS), COLOR = Object.fromEntries(PLUGS.map(p => [p[0], p[2]]));
const BECAUSE = {
  cooling: 'Under all that soil, heat has nowhere to go. Their own lamps cook them.', scrubber: 'There was plenty of oxygen left. Their own breath did it.', oxygen: 'The tank is big. It buys five weeks to fix the machine.',
  'recycler+well': 'Tanks look full until nobody refills them.', lamps: 'The pantry held 50 days. After that, bodies burned themselves.', 'reactor+solar': 'First the lamps went, then the batteries, then the warmth.', solar: 'The farm went half dark. Hunger took months to arrive.',
  recycler: 'The ice well can carry everyone on its own.', well: 'The recycler gives back 98 of every 100 litres.', burner: 'Waste piles up, and the crops use Mars’s own air instead.', reactor: 'Sunlight and batteries hold on, until the pantry thins out.',
};
const LOG0 = .5, LOG1 = 365, logx = d => clamp(Math.log(d / LOG0) / Math.log(LOG1 / LOG0), 0, 1) * (phone ? 83 : 91), NEVER = () => phone ? 95 : 97;
let base; const fresh = () => { if (!base) { base = E.create({ calm: true }); for (let i = 0; i < 132; i++) E.step(base); base.log = []; } return E.clone(base); };
const found = (() => { try { return JSON.parse(localStorage.arcadia || '{}'); } catch { return {}; } })(), keep = () => { try { localStorage.arcadia = JSON.stringify(found); } catch { } };
const plugArt = c => `<svg viewBox="0 0 58 58" aria-hidden="true"><rect x="7" y="16" width="44" height="40" rx="11" fill="#fff" stroke="#cfc7b6" stroke-width="1.5"/><rect x="19" y="29" width="5" height="14" rx="2.5" fill="#2b2c30"/><rect x="34" y="29" width="5" height="14" rx="2.5" fill="#2b2c30"/><g class="p"><path d="M29 18C29 8 29 2 29-6" fill="none" stroke="#2b2c30" stroke-width="5" stroke-linecap="round"/><g class="g"><rect x="19.5" y="42" width="4" height="13" rx="1.5" fill="#9a8a5a"/><rect x="34.5" y="42" width="4" height="13" rx="1.5" fill="#9a8a5a"/></g><path d="M22 17h14l9 9v16a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V26z" fill="${c}" stroke="#2b2c30" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 33h18M20 38h18" stroke="#2b2c30" stroke-width="2" opacity=".45" stroke-linecap="round"/></g></svg>`;
const plug = {
  name: 'Pull a plug', words: ['Pull a plug.', 'Then see how long 100 people last.'],
  enter() {
    s = fresh(); this.run = null; deck.append(this.log = el(`<div class="log"><div class="bar"></div><div class="run off"></div>${[[1, '1 day'], [7, 'a week'], [30, 'a month'], [100, '100 days'], [365, 'a year']].map(([d, t]) => `<i class="${d === 100 ? 'h' : ''}" style="left:${logx(d)}%">${t}</i>`).join('')}<i style="left:${NEVER()}%">never</i></div>`), this.strip = el('<div class="strip"></div>'));
    PLUGS.forEach(([k, n, c], i) => { const b = el(`<button class="plug" aria-pressed="false" data-k="${k}" aria-label="Unplug ${n}">${plugArt(c)}${n}</button>`); this.strip.append(b); this.pull(b, k); });
    this.log.onclick = e => { const r = this.log.getBoundingClientRect(), f = clamp((e.clientX - r.left) / r.width * 100, 0, 100); if (this.run && this.run.done) return; this.guess = f; this.marks(); if (!this.run) say('Now pull it.', 'Your flag is up. Which plug did you mean?'); };
    this.guess = null; this.marks(); say(...this.words); this.hintAt = 1.6;
  },
  pull(b, k) { // drag the plug out of its socket, or just tap it
    let y0 = null, moved = 0; b.addEventListener('pointerdown', e => { y0 = e.clientY; moved = 0; w.point = k; });
    b.addEventListener('pointermove', e => { if (y0 === null || b.getAttribute('aria-pressed') === 'true') return; const d = clamp(e.clientY - y0, -60, 0); if (d < -3 && e.pointerType !== 'touch') { moved = 1; b.classList.add('drag'); b.style.setProperty('--dy', d * (d > -26 ? .28 : 1) + 'px'); if (d < -34) { y0 = null; b.classList.remove('drag'); this.toggle(k); moved = 2; } } });
    const up = () => { y0 = null; b.classList.remove('drag'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', () => { if (w.point === k) w.point = null; }); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') w.point = k; });
    b.addEventListener('click', () => { if (moved === 2) { moved = 0; return; } this.toggle(k); });
  },
  set(k, on) { const b = this.strip.querySelector(`[data-k=${k}]`); s.on[k] = on; b.setAttribute('aria-pressed', String(!on)); b.setAttribute('aria-label', (on ? 'Unplug ' : 'Plug in ') + NAME[k]); thunk(!on); },
  async toggle(k) {
    const r = this.run; if (r?.done && s.on[k]) { this.reset(); }
    this.set(k, s.on[k] ? 0 : 1); const off = PLUGS.map(p => p[0]).filter(k => !s.on[k]); if (!off.length) return this.reset();
    const run = this.run = this.run && !this.run.done ? this.run : { t0: E.sol(s), e: .05, T: null }; run.key = off.slice().sort().join('+'); run.off = off; run.T = null; this.log.querySelector('.run').classList.remove('off');
    const n = off.map(k => NAME[k].toLowerCase()).join(' and '); say(`No ${n}.`, this.guess === null ? 'When does the first person die? Tap the line to guess.' : 'Let’s see.');
    const key = run.key, f = await ahead(s, LOG1); if (this.run !== run || run.key !== key) return; const T = f.first ? f.first.day - run.t0 : null; run.T = T; run.goal = T === null ? LOG1 : T + .06; run.rate = Math.log(run.goal / run.e) / clamp(5 + Math.log(run.goal + 1), 5.5, 10.5); run.last = f;
  },
  reset() { const lostSome = s.living < 100; s = fresh(); this.run = null; this.guess = null; w.home(); for (const b of this.strip.children) { b.setAttribute('aria-pressed', 'false'); } this.log.querySelector('.run').classList.add('off'); this.log.querySelector('.run').style.width = 0; this.marks(); const n = Object.keys(found).length; say(n && lostSome ? 'Back in time.' : 'Pull a plug.', n > 3 ? 'Now try two at once.' : 'Everyone is fine again. Try another one.'); thunk(false); },
  tick(dt) {
    const r = this.run; if (!r || r.done || r.T === null && !r.goal) { if (!r) steps(dt * .02); else if (!r.done) this.to(r.e += r.e * .5 * dt); return; }
    r.e = Math.min(r.goal, r.e * Math.exp(r.rate * dt)); this.to(r.e); this.log.querySelector('.run').style.width = logx(E.sol(s) - r.t0) + '%';
    if (!r.on && (s.living < 100 || r.e >= r.goal && r.T === null)) this.result(); else if (r.on && r.e >= r.goal) { r.done = true; const n = s.living; say(n ? `${n} of 100 left.` : 'Nobody left.', `${span(E.sol(s) - r.t0)} without ${r.off.map(k => NAME[k].toLowerCase()).join(' and ')}.`, [['Plug it back', () => this.reset(), 'dark']]); }
  },
  to(e) { const t = this.run.t0 + e; const t0 = performance.now(); while (E.sol(s) < t) { E.step(s); if (!this.run.on && s.living < 100) break; if (!TEST && !(s.step & 15) && performance.now() - t0 > 9) { this.run.e = E.sol(s) - this.run.t0; break; } } },
  result() {
    const r = this.run, dead = s.log.find(e => e.type === 'death'), d = dead ? dead.day - r.t0 : null; r.done = true; found[r.key] = d; keep(); this.fresh = r.key; this.marks();
    const why = BECAUSE[r.key] || (d === null ? 'Something else in the colony covers for it.' : { heat: 'Heat got there first.', cold: 'The cold got there first.', 'bad air': 'Their own breath got there first.', 'no oxygen': 'The oxygen ran out first.', thirst: 'Thirst got there first.', hunger: 'Hunger got there first.' }[dead.why]);
    const close = this.guess !== null && Math.abs(this.guess - (d === null ? NEVER() : logx(d))) < 7 ? 'Great guess. ' : '';
    if (d === null) say('Nobody dies.', close + 'Not in a whole year. ' + why, [['Plug it back', () => this.reset(), 'dark']]);
    else say(`${span(d)}.`, `${close}${s.crew[dead.id].name.split(' ')[0]} dies first. ${why}`, [['Plug it back', () => this.reset(), 'dark'], ['Keep watching', () => { r.on = true; r.done = false; const days = LOG1; let end = r.t0 + r.goal; const p = r.last.path; for (const a of p) if (a.n !== r.last.living) end = a.d + 1; r.goal = clamp(end - r.t0, r.e * 1.15, days); r.rate = Math.log(r.goal / r.e) / 7; say('And then…', '', []); }]]);
  },
  marks() { // everything found so far stands on one line, from hours to never
    this.log.querySelectorAll('u,.flag').forEach(n => n.remove()); const list = Object.entries(found).filter(([k]) => k.split('+').every(p => NAME[p])).map(([k, d]) => ({ k, d, x: d === null ? NEVER() : logx(d) })).sort((a, b) => a.x - b.x), never = list.filter(m => m.d === null), some = list.filter(m => m.d !== null); let lastx = -99, up = false; const near = phone ? 19 : 8;
    for (const m of some) { up = m.x - lastx < near ? !up : false; lastx = m.x; const t = m.k.split('+').map(k => NAME[k]).join(' + '); this.log.append(el(`<u class="${up ? 'up' : ''} ${m.k === this.fresh ? 'new' : ''}" style="left:${m.x}%" title="${t}: ${span(m.d)}"><span>${phone && t.length > 11 ? m.k.split('+').length + ' plugs' : t}</span></u>`)); }
    if (never.length) this.log.append(el(`<u style="left:${NEVER()}%" title="${never.map(m => m.k.split('+').map(k => NAME[k]).join(' + ')).join(', ')}"><span>${never.length > 1 ? never.length + ' plugs' : NAME[never[0].k] || '1'}</span></u>`));
    if (this.guess !== null && this.guess !== undefined) this.log.append(el(`<div class="flag ${this.guess > 85 ? 'r' : ''}" style="left:${this.guess}%"><span>Your guess</span></div>`));
  },
  when() { const r = this.run; return r ? span(Math.max(.04, E.sol(s) - r.t0)) + (phone ? '' : ' later') : ''; },
};

// ---------- chapter 2: close the loop ----------
const LOOP = { water: ['Water', 2305, '#2f86b8'], food: ['Food', 186, '#6c9a3c'], air: ['Air', 161, '#6fb4c8'] };
const loop = {
  name: 'Close a loop', shut: {},
  enter() {
    s = fresh(); this.shut = {}; const row = el('<div class="loops"></div>'); deck.append(row);
    for (const k in LOOP) { const [n, t, c] = LOOP[k], b = el(`<button class="loop" aria-pressed="false" data-touch><svg viewBox="0 0 92 92" aria-hidden="true"><g class="turn"><circle class="ring" cx="46" cy="46" r="35" stroke="${c}" stroke-dasharray="120 100" transform="rotate(-60 46 46)"/><path class="tip" d="M0-10L15 0L0 10z" fill="${c}"/></g></svg><div><b>${n}</b><span></span></div></button>`); row.append(b);
      const show = () => { const on = !!this.shut[k]; b.setAttribute('aria-pressed', String(on)); b.querySelector('.ring').style.strokeDasharray = on ? '196 24' : '120 100'; const a = ((on ? 196 : 120) / 35) - Math.PI / 3; b.querySelector('.tip').setAttribute('transform', `translate(${46 + 35 * Math.cos(a)} ${46 + 35 * Math.sin(a)}) rotate(${a * 180 / Math.PI + 90}) scale(1.35)`); b.querySelector('span').textContent = on ? { water: '98% comes back', food: 'grown below', air: 'plants and pumps' }[k] : `${Math.max(1, Math.round(t / 100))} ship${t > 150 ? 's' : ''} of it`; };
      b.onclick = () => { this.shut[k] = !this.shut[k]; thunk(!this.shut[k]); show(); this.count(); }; b.show = show; show(); }
    this.count();
  },
  count() { let t = 0, n = 0; for (const k in LOOP) if (!this.shut[k]) t += LOOP[k][1]; else n++; const ships = Math.ceil(t / 100) + 1; w.ships(ships); this.n = ships;
    say(ships === 1 ? '1 ship.' : `${ships} ships.`, n === 0 ? 'What 100 people need from Earth every two years. Now close a loop.' : n === 3 ? 'Every two years, just spare parts. That is why a colony has to be a circle.' : this.shut.water ? 'Water was almost all of it. Nobody can haul that.' : 'Better. But look at what is still on the ground.'); },
  tick(dt) { steps(dt * .02); }, leave() { w.ships(1); },
};

// ---------- chapter 3: feed one person ----------
export const AREA = { air: 22, food: 42, kw: .14, max: 60 };
const field = {
  name: 'Feed one', m: 4,
  enter() {
    s = fresh(); w.goTo('farm0', phone ? 1 : .8); this.m = 4; const f = this.box = el('<div class="field"><canvas></canvas><button class="grip hint" role="slider" aria-label="Size of the field in square metres" aria-valuemin="0" aria-valuemax="60"></button></div>'); deck.append(f); this.grip = f.querySelector('.grip');
    const move = e => { const r = f.getBoundingClientRect(); this.set((e.clientX - r.left - 8) / (r.width - 16) * AREA.max); }; f.onpointerdown = e => { f.setPointerCapture(e.pointerId); this.grip.classList.remove('hint'); this.on = 1; if (e.target !== this.grip) move(e); }; f.onpointermove = e => { if (this.on) move(e); }; f.onpointerup = f.onpointercancel = () => { this.on = 0; };
    this.grip.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); this.set(this.m + d); } }; this.all = false; this.set(4);
  },
  set(m) { this.m = clamp(m, 0, AREA.max); const v = Math.round(this.m); this.grip.setAttribute('aria-valuenow', v); w.field = this.all ? null : this.m / AREA.max; this.draw(); if (this.all) return;
    if (v >= AREA.food) say(`${v} m² feeds one.`, `It also makes more oxygen than they breathe. The lamps pull ${(v * AREA.kw).toFixed(1)} kilowatts.`, [['Now feed 100', () => { this.all = true; w.field = null; w.home(); say(`${(AREA.food * 100).toLocaleString('en')} m² of leaves.`, `Three quarters of the colony’s power goes into these lamps. On Mars, dinner is electricity.`, [['One person again', () => { this.all = false; w.goTo('farm0', phone ? 1 : .8); this.set(this.m); }]]); }, 'dark']]);
    else if (v >= AREA.air) say(`${v} m². They can breathe.`, 'But they are still hungry. Keep dragging.'); else say('Feed one person.', 'Drag the field. How much does one human need?'); },
  draw() {
    const cv = this.box?.querySelector('canvas'); if (!cv?.clientWidth) return; const r = Math.min(devicePixelRatio, 2), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * r; cv.height = H * r; const g = cv.getContext('2d'); g.scale(r, r); const x0 = 8, FW = W - 16, x = m => x0 + m / AREA.max * FW, cols = 20, t = FW / cols, top = 32, h = 62, th = h / 3; this.grip.style.left = x(this.m) + 'px';
    g.fillStyle = 'rgba(92,50,30,.9)'; g.beginPath(); g.roundRect(x0 - 5, top - 5, FW + 10, h + 10, 12); g.fill();
    for (let c = 0; c < cols; c++) for (let j = 0; j < 3; j++) { const m = c * 3 + 1.5, px = x0 + c * t, py = top + j * th, on = clamp((this.m - c * 3) / 3, 0, 1); g.fillStyle = '#7a4a30'; g.fillRect(px + 1, py + 1, t - 2, th - 2); if (on > 0) { g.fillStyle = m < AREA.air ? '#8cc152' : '#d3ab42'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k % 3 + .5) / 3; if (a > on) continue; const cx = px + a * t, cy = py + (k < 3 ? .3 : .72) * th; g.moveTo(cx + 4.4, cy); g.arc(cx, cy, Math.min(4.4, th * .2 + .4), 0, 7); } g.fill(); } }
    const flag = (m, label, on, right) => { g.font = '740 15px Mona,sans-serif'; g.fillStyle = '#10303f'; g.fillRect(x(m) - 1.2, top - 14, 2.4, h + 20); const tw = g.measureText(label).width + 20, px = right ? x(m) - tw : x(m); g.fillStyle = on ? '#10303f' : '#fbf8f1'; g.beginPath(); g.roundRect(px, 0, tw, 24, 12); g.fill(); g.fillStyle = on ? '#fff' : '#10303f'; g.fillText(label, px + 10, 17); }; flag(AREA.air, phone ? 'Air' : 'Enough air', this.m >= AREA.air, true); flag(AREA.food, phone ? 'Food' : 'Enough food', this.m >= AREA.food, phone);
    g.font = '650 13.500px Mona,sans-serif'; g.fillStyle = '#10303f'; for (const m of [0, 20, 40, 60]) { g.textAlign = m ? m === 60 ? 'right' : 'center' : 'left'; g.fillText(m + (m === 60 ? ' m²' : ''), x(m), H - 4); } },
  tick(dt) { steps(dt * .02); }, leave() { w.field = null; w.home(); },
};

// ---------- chapter 4: the long dust ----------
let runs = null; const getRuns = async () => runs ||= await (await fetch(new URL('./storm-runs.json', import.meta.url))).json();
const near = c => runs.runs.reduce((a, b) => Math.abs(b.c - c) < Math.abs(a.c - c) ? b : a), pair = a => a.map((v, i) => [runs.from + i * runs.every, v]);
const dust = {
  name: 'The long dust', cut: 330,
  async enter() {
    s = stormStart(); this.go = false; this.cut = 330; const f = this.box = el('<div class="line"><canvas></canvas><button class="knife" role="slider" aria-label="Day you cut the plates" aria-valuemin="200" aria-valuemax="400"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#fbf8f1"/><circle cx="22" cy="22" r="13" fill="none" stroke="#b01030" stroke-width="2"/><path d="M22 22V9a13 13 0 0 1 11.3 19.500z" fill="#b01030"/></svg></button></div>'); deck.append(f); this.k = f.querySelector('.knife');
    this.plays = el('<div class="dials"></div>'); deck.prepend(this.plays); const b = el('<button class="dial on" data-touch><svg viewBox="0 0 32 32"><path d="M11 8l13 8-13 8z" fill="currentColor"/></svg>Play it out</button>'); this.b = b; b.onclick = () => this.play(); this.plays.append(b);
    let on = 0; const move = e => { const r = f.getBoundingClientRect(); this.at(HIT + (e.clientX - r.left) / r.width * (LAST - HIT) - 0); }; f.onpointerdown = e => { if (this.go) return; f.setPointerCapture(e.pointerId); on = 1; move(e); }; f.onpointermove = e => { if (on && !this.go) move(e); }; f.onpointerup = f.onpointercancel = () => on = 0; this.k.onkeydown = e => { const d = { ArrowRight: 10, ArrowLeft: -10 }[e.key]; if (d && !this.go) { e.preventDefault(); this.at(this.cut + d); } };
    say('The long dust.', 'The panels are dusty and the sun is about to go out. Drag the plate: when do you eat less?'); await getRuns(); if (ch === this) this.at(330, true);
  },
  at(c, quiet) { this.cut = clamp(Math.round(c / 10) * 10, 200, 400); this.k.setAttribute('aria-valuenow', this.cut); this.k.style.left = (this.cut - HIT) / (LAST - HIT) * 100 + '%'; const r = this.r = near(this.cut); this.draw(); if (quiet) return; const n = this.cut - HIT;
    say(`${r.living} live.`, r.living === 100 ? n >= 30 ? 'The store still looks full on that day. That is the hard part.' : 'Eat less while the store still looks full, and everyone makes it.' : `You cut ${n} days into the storm. The first dies on day ${r.first}, long after the sky clears.`); },
  draw() { if (!runs || !this.box) return; const r = this.r || near(this.cut), now = E.sol(s), all = pair(r.n), fd = pair(r.food).map(p => [p[0], p[1] * 1000]), tau = this.tau ||= all.map(([d]) => { const t = d - HIT; return [d, t < 0 ? .5 : t < 6 ? .5 + 9 * t / 6 : .5 + 9 * Math.exp(-Math.max(0, t - 14) / 43)]; }), g = this.go; line(this.box.querySelector('canvas'), { from: HIT, to: LAST, now: g ? now : 0, people: g ? all.filter(p => p[0] <= now) : [], ahead: all, ghost: g ? null : pair(near(999).n), food: g ? fd.filter(p => p[0] <= now) : [], foodAhead: fd, foodMax: 6200, tau }); },
  play() { if (this.go) { s = stormStart(); this.go = false; this.k.hidden = false; this.b.lastChild.textContent = 'Play it out'; w.home(); return this.at(this.cut); } s = stormStart(); this.go = true; this.k.hidden = true; this.b.lastChild.textContent = 'Stop'; this.said = 0; say('Here it comes.', ''); },
  tick(dt) {
    if (!this.go) { this.idle = (this.idle || 0) + dt; return; } const t = E.sol(s); if (t >= LAST) { return; } const v = t < HIT + 10 ? 2.4 : 17; steps(dt * v, () => E.rationing(s, { day: this.cut, to: .6 })); this.draw();
    const A = [[HIT + 6, 'Dark.', 'Barely any light reaches the ground.'], [this.cut, 'Smaller plates.', 'Six tenths each, from today.'], [this.cut > HIT + 100 ? HIT + 70 : 9e9, 'It looks fine.', 'The harvest planted before the storm is still coming in.'], [HIT + 125, 'The sky clears.', this.r.living < 100 ? 'But the plants that should be ripe now never grew.' : 'The store dips, and holds.'], [this.r.first ? this.r.first : 9e9, 'Hunger.', 'It took this long to arrive.']].filter(a => a[0] <= t && a[0] > this.said).sort((a, b) => a[0] - b[0]).pop(); if (A) { this.said = A[0]; say(A[1], A[2]); }
    if (E.sol(s) >= LAST - .1) { this.go = 'done'; this.b.lastChild.textContent = 'Try another day'; say(`${s.living} live.`, s.living === 100 ? 'You cut early enough. Nobody will ever know how close it was.' : 'The storm lasted four months. It killed people half a year after it began.'); }
  },
  when() { return this.go ? `Day ${Math.floor(E.sol(s))}` : `Day ${HIT}`; },
};

// ---------- chapter 5: 759 days ----------
const CROPC = { wheat: '#d9b04c', potato: '#a8713c', soy: '#5c9a48', lettuce: '#a3dd62' }, PLATES = [1, .85, .7, .6], LAMPS = [1, .75, .5, 0], SPEED = [['Slow', 1.2], ['Fast', 4], ['Rush', 12]];
const I = { plate: f => `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#fff" stroke="#10303f" stroke-width="2"/><path d="M16 16V6a10 10 0 1 1-.01 0z" fill="none"/><circle cx="16" cy="16" r="5" fill="none" stroke="#c98f35" stroke-width="10" stroke-dasharray="${31.4 * f} 40" transform="rotate(-90 16 16)"/></svg>`, lamp: f => `<svg viewBox="0 0 32 32"><path d="M16 3a9 9 0 0 1 5 16.500V23H11v-3.500A9 9 0 0 1 16 3z" fill="${f ? '#ffcf4a' : '#d8d4c8'}" fill-opacity="${.35 + .65 * f}" stroke="#10303f" stroke-width="2"/><path d="M12 27h8" stroke="#10303f" stroke-width="2.5" stroke-linecap="round"/></svg>`, tap: f => `<svg viewBox="0 0 32 32"><path d="M16 4c5 7 8 10.5 8 15a8 8 0 0 1-16 0c0-4.5 3-8 8-15z" fill="${f ? '#4ba3d3' : '#fff'}" stroke="#10303f" stroke-width="2"/></svg>`, door: f => `<svg viewBox="0 0 32 32"><rect x="7" y="4" width="18" height="24" rx="3" fill="${f ? '#bfe0a0' : '#fff'}" stroke="#10303f" stroke-width="2"/><path d="${f ? 'M7 4l10 4v22L7 28z' : 'M20 16h.1'}" fill="#fff" stroke="#10303f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`, broom: `<svg viewBox="0 0 32 32"><path d="M21 4l-7 14M9 17l10 5-3 7H5z" fill="#eabf3c" stroke="#10303f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`, run: p => `<svg viewBox="0 0 32 32"><path d="${p ? 'M10 7l14 9-14 9z' : 'M11 8v16M21 8v16'}" fill="currentColor" stroke="currentColor" stroke-width="${p ? 1 : 4}" stroke-linecap="round"/></svg>`, fast: `<svg viewBox="0 0 32 32"><path d="M5 9l10 7-10 7zM16 9l10 7-10 7z" fill="currentColor"/></svg>`, help: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 9v7l5 4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>` };
const BROKE = { scrubber: 'Scrubber', oxygen: 'Oxygen maker', recycler: 'Recycler', well: 'Ice well', cooling: 'Cooling pump', solar: 'Solar field', reactor: 'Reactors', lamps: 'Lamps', burner: 'Burner' };
const mission = {
  name: '759 days', seed: null,
  enter() {
    this.seed = this.want ?? (Math.random() * 9000 + 1000 | 0); this.want = null; s = E.create({ seed: this.seed }); this.paused = false; this.sp = 1; this.auto = false; this.slow = 0; this.past = [[0, 100]]; this.pf = [[0, s.food]]; this.pt = [[0, .5]]; this.fc = null; this.busy = false; this.seen = 0; this.day = 0; this.stale = 0; this.over = false; this.ups = 0;
    const D = this.dials = el('<div class="dials"></div>'); this.box = el('<div class="line"><canvas></canvas></div>'); deck.append(D, this.box); this.d = {}; const add = (k, f) => { const b = el('<button class="dial" data-touch></button>'); b.onclick = () => { f(); this.show(); this.look(); }; D.append(b); this.d[k] = b; };
    add('pause', () => this.paused = !this.paused); add('speed', () => { this.sp = (this.sp + 1) % 3; this.paused = false; }); add('plates', () => s.ration = PLATES[(PLATES.indexOf(s.ration) + 1) % 4] || 1); add('sweep', () => E.send(s, 'sweep')); add('lamps', () => s.light = LAMPS[(LAMPS.indexOf(s.light) + 1) % 4]); add('wash', () => s.washing = s.washing === 1 ? .15 : 1); add('door', () => s.door = s.door ? 0 : 1); add('auto', () => this.auto = !this.auto);
    say('759 days.', 'The next ship is that far away. Fix what breaks. Watch the food.'); this.show(); this.look();
  },
  show() { const h = (k, i, a, b, on) => { const t = `${i}<span>${b ? `<small>${a}</small>${b}` : a}</span>`; if (this.d[k].k !== t) { this.d[k].innerHTML = t; this.d[k].k = t; } this.d[k].classList.toggle('on', !!on); }, pc = v => Math.round(v * 100) + '%';
    h('pause', I.run(this.paused), this.paused ? 'Go' : 'Pause'); h('speed', I.fast, 'Speed', SPEED[this.sp][0]); h('plates', I.plate(s.ration), 'Plates', pc(s.ration)); h('lamps', I.lamp(s.light), 'Lamps', pc(s.light)); h('wash', I.tap(s.washing === 1), 'Showers', s.washing === 1 ? 'On' : 'Off'); h('door', I.door(s.door), 'Farm door', s.door ? 'Open' : 'Shut'); h('sweep', I.broom, 'Dust', pc(s.dust)); h('auto', I.help, 'Helper', this.auto ? 'On' : 'Off', this.auto); this.d.sweep.disabled = s.dust < .08 || s.tasks.some(t => t.type === 'sweep') || s.tasks.length > 1; },
  async look() { this.stale = 0; if (this.busy) { this.again = true; return; } this.busy = true; const me = s, left = N.missionSols - E.sol(s); if (left > 1) { const f = await ahead(s, left, this.auto); if (me === s) { this.fc = f; this.draw(); } } this.busy = false; if (this.again && ch === this) { this.again = false; this.look(); } },
  draw() { if (!this.box) return; const now = E.sol(s), a = this.fc?.path.filter(p => p.d >= now) || []; line(this.box.querySelector('canvas'), { from: 0, to: N.missionSols, now: now || .01, people: this.past, ahead: [[now, s.living], ...a.map(p => [p.d, p.n])], food: this.pf, foodAhead: [[now, s.food], ...a.map(p => [p.d, p.food])], foodMax: 9000, tau: [...this.pt, ...a.map(p => [p.d, p.tau])] }); },
  tick(dt) {
    if (this.over) return; this.pins(); if (this.paused) return; const f = this.slow > 0 ? .12 : 1; this.slow -= dt; steps(dt * SPEED[this.sp][1] * f, () => { if (this.auto) E.autopilot(s); }, N.missionSols);
    const d = Math.floor(E.sol(s)); if (d > this.day) { this.day = d; this.past.push([E.sol(s), s.living]); this.pf.push([E.sol(s), s.food]); this.pt.push([E.sol(s), s.tau]); this.draw(); }
    if ((this.ups += dt) > .25) { this.ups = 0; this.show(); } if ((this.stale += dt) > 1.6) this.look();
    for (; this.seen < s.log.length; this.seen++) this.news(s.log[this.seen]); if (!s.living || E.sol(s) >= N.missionSols - .02) { this.over = true; setTimeout(() => ch === this && finish(this), demo ? 0 : 1500); }
  },
  news(e) { const T = { storm: ['Dust storm.', 'The whole planet goes dark for months. Hunger comes later.'], break: [`${BROKE[e.what]} down.`, this.auto ? 'A team is on its way.' : 'Tap it to send a team.'], blight: ['Blight.', 'One whole farm room had to be pulled up.'], hole: ['Air leak.', this.auto ? 'A team is on its way.' : 'Tap it to send a team.'], clear: ['The sky clears.', 'Sweep the panels. And watch the food.'], cropdead: ['Crops died.', 'They sat in the dark too long.'] }[e.type]; if (e.type === 'death') { if (!this.mourned) { this.mourned = 1; say(`${s.crew[e.id].name}.`, { hunger: 'The first to die. Hunger.', heat: 'The first to die. Heat.', cold: 'The first to die. Cold.', thirst: 'The first to die. Thirst.', 'bad air': 'The first to die. Stale air.', 'no oxygen': 'The first to die. No oxygen.' }[e.why]); this.slow = 1.5; } return; } if (T) { say(...T); this.slow = this.auto ? .8 : 2.2; if (e.type !== 'cropdead') this.look(); } },
  pins() { const want = {}; for (const k in s.ok) if (!s.ok[k]) want[k] = BROKE[k]; if (s.hole) want.hole = 'Leak';
    for (const k in want) { let b = pins.querySelector(`[data-k=${k}]`); if (!b) { b = el(`<button data-k="${k}" data-touch><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="rgba(255,255,255,.18)"/><path d="M20 8a5 5 0 0 0-6.5 6l-6 6 2.5 2.5 6-6a5 5 0 0 0 6-6.500l-3 3-2.5-.5-.5-2.500z" fill="#fff"/><circle class="ring" cx="15" cy="15" r="13" stroke-dasharray="0 90" transform="rotate(-90 15 15)"/></svg><span>${want[k]}</span></button>`); b.onclick = () => { if (!(k === 'hole' ? E.send(s, 'patch') : E.send(s, 'repair', k))) say(s.tasks.length > 1 ? 'Both teams are out.' : s.spares < 1 ? 'No spare parts left.' : 'On it.', s.tasks.length > 1 ? 'Wait for one to come back.' : ''); else thunk(false); this.look(); }; pins.append(b); }
      const a = k === 'hole' ? { x: w.plan.rooms.commons.x, y: w.plan.rooms.commons.y + 4 } : w.anchors[k] || w.anchors.solar, [x, y] = w.screen(a.x, a.y), W = b.offsetWidth; b.style.transform = `translate(${clamp(x - W / 2, 8, innerWidth - W - (phone && y < 220 ? 62 : 8))}px,${clamp(y - 46, 120, innerHeight - 240)}px)`; const t = s.tasks.find(t => k === 'hole' ? t.type === 'patch' : t.what === k); b.classList.toggle('busy', !!t); b.querySelector('.ring').setAttribute('stroke-dasharray', `${t ? (1 - t.left / t.of) * 81.7 : 0} 90`); }
    for (const b of [...pins.children]) if (!want[b.dataset.k]) b.remove(); },
  tapRoom(id) { if (!id?.startsWith('farm')) return false; const i = +id[4]; closePick(); const box = el('<div id="pick"></div>'); for (const c in CROPS) { const b = el(`<button aria-pressed="${s.bays[i].crop === c}" data-touch><i style="background:${CROPC[c]}"></i>${CROPS[c].name}</button>`); b.onclick = () => { if (s.bays[i].crop !== c) { E.plant(s, i, c); say(`${CROPS[c].name} it is.`, `First harvest in ${CROPS[c].tM} days.`); this.look(); } closePick(); }; box.append(b); } document.body.append(box); const r = w.plan.rooms[id], [x, y] = w.screen(r.x, r.y + r.h); box.style.left = clamp(x - box.offsetWidth / 2, 8, innerWidth - box.offsetWidth - 8) + 'px'; box.style.top = Math.max(70, y - box.offsetHeight - 6) + 'px'; return true; },
  when() { return `Day ${Math.floor(E.sol(s))} of ${N.missionSols}`; }, leave() { pins.replaceChildren(); closePick(); },
};
const closePick = () => $('#pick')?.remove();

// ---------- the ending ----------
const FACTS = '<now-you-know><p>Heat kills first. A buried town can’t cool itself.</p><p>Your own breath gets you long before the oxygen runs out.</p><p>A dust storm kills with hunger, months after the sky clears.</p></now-you-know>';
const MAN = '<path d="M10 1.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 9h10v9h-2.500v10h-5V18H5z"/>';
function finish(m, title) {
  const e = $('#end'), n = s.living; over = true; e.hidden = false; e.scrollTop = 0; const dead = s.crew.filter(p => !p.alive).length;
  e.innerHTML = `<h2 class="big">${title || (n === 100 ? 'All 100 meet the ship.' : n ? `${n} of 100 meet the ship.` : 'The ship finds nobody.')}</h2>${m ? `<div class="crowd" role="img" aria-label="${n} alive, ${dead} dead">${s.crew.map((p, i) => `<svg viewBox="0 0 20 29" class="${i < n ? '' : 'x'}">${MAN}</svg>`).join('')}</div><p class="sub">${n === 100 ? 'Two years, one storm, a dozen broken machines, and nobody lost.' : [...s.crew.filter(p => !p.alive).reduce((a, p) => a.set(p.why, (a.get(p.why) || 0) + 1), new Map())].map(([k, v]) => `${v} by ${k}`).join(', ') + '.'}</p>` : ''}<div class="row"></div>${FACTS}`;
  const b = (t, f, k) => { const x = el(`<button class="pill ${k || ''}" data-touch>${t}</button>`); x.onclick = f; e.querySelector('.row').append(x); }; const seed = mission.seed; b(m ? 'Try the same two years again' : 'Run it yourself', () => { mission.want = m ? seed : null; go('mission', true); }, 'dark'); if (m) { b('New bad luck', () => go('mission', true)); b('Copy this mission', async ev => { const u = new URL('play.html#mission=' + seed, location.href).href, t = ev.currentTarget; try { await navigator.clipboard.writeText(u); t.textContent = 'Link copied'; } catch { t.textContent = 'play.html#mission=' + seed; } }); } b('Pull a plug', () => go('plug', true)); window.Amogh?.tuck(false); window.Amogh?.refresh?.();
}
const close = () => { over = false; $('#end').hidden = true; };

// ---------- watch: the whole story in a bit over a minute ----------
class Halt extends Error { } let clock = 0; const sleepers = [];
const nap = t => new Promise((ok, no) => sleepers.push({ at: clock + t, ok, no })), cap = t => { $('#cap').replaceChildren(...(t ? [el(`<span>${t}</span>`)] : [])); };
const until = async (f, max = 20) => { const t = clock; while (!f() && clock - t < max) await nap(.1); };
async function watch() {
  if (demo) return halt(); demo = {}; const me = demo, b = $('#watch'); b.lastChild.textContent = 'Stop'; b.setAttribute('aria-label', 'Stop'); document.body.classList.add('demo');
  try {
    go('plug'); say('100 people.', ''); cap('Everything they breathe, drink and eat goes round in circles.'); await nap(3.6); w.goTo('water'); cap('Water comes back.'); await nap(2.6); w.goTo('air'); cap('Air comes back.'); await nap(2.4); w.goTo('farm1'); cap('Dinner comes back.'); await nap(2.8); w.home(); cap('Now unplug the cooling.'); await nap(2.2);
    plug.toggle('cooling'); await nap(1.2); cap('They still have air, water and food.'); await until(() => plug.run?.done, 14); cap(''); await nap(3.4); cap('Rewind. This time, no scrubber.'); plug.reset(); await nap(1.8); plug.toggle('scrubber'); await until(() => plug.run?.e > 9, 14); cap('The room fills with their own breath.'); await until(() => plug.run?.done, 14); cap(''); await nap(3.2);
    go('dust'); cap('Now the slow killer. A storm that covers the planet.'); await getRuns(); await nap(2.6); dust.at(999, true); dust.cut = 999; dust.r = near(999); dust.play(); cap('Nobody changes anything.'); await nap(5); cap('The store still looks fine.'); await until(() => E.sol(s) > 330, 14); cap('The sky is clear again. Then this happens.'); await until(() => E.sol(s) > 440, 14); cap(`${s.living} left.`); await nap(2.8);
    dust.play(); dust.at(230, true); dust.k.hidden = true; await nap(.4); cap('Same storm. Smaller plates from day 30.'); await nap(1.6); dust.play(); await until(() => dust.go === 'done', 40); cap('Everyone lives.'); await nap(3); cap(''); stop(me); finish(null, '100 people, one circle.');
  } catch (e) { if (!(e instanceof Halt)) throw e; }
}
function stop() { demo = null; cap(''); const b = $('#watch'); b.lastChild.textContent = 'Watch'; b.removeAttribute('aria-label'); document.body.classList.remove('demo'); }
function halt() { if (!demo) return; stop(); for (const z of sleepers.splice(0)) z.no(new Halt()); if (ch) go(Object.keys(WAYS).find(k => WAYS[k] === ch), true); }

// ---------- moving between chapters ----------
const WAYS = { plug, loop, field, dust, mission }, ways = $('#ways');
for (const k in WAYS) { const b = el(`<button data-k="${k}">${WAYS[k].name}</button>`); b.onclick = () => { if (demo) { stop(); for (const z of sleepers.splice(0)) z.no(new Halt()); } go(k, true); }; ways.append(b); }
function go(k, mark) { close(); closePick(); ch?.leave?.(); deck.replaceChildren(); pins.replaceChildren(); acts.replaceChildren(); w.home(); w.point = null; ch = WAYS[k]; for (const b of ways.children) { const on = b.dataset.k === k; b.setAttribute('aria-current', String(on)); if (on && phone) ways.scrollTo({ left: b.offsetLeft - 90, behavior: 'smooth' }); } ch.enter(); if (mark) history.replaceState(null, '', '#' + k + (k === 'mission' ? '=' + ch.seed : '')); window.Amogh?.tuck(true); relayout(); }
function steps(sols, each, end = 1e9) { lost += sols * E.PER_SOL; const t0 = performance.now(); while (lost >= 1 && s.step < end * E.PER_SOL) { each?.(); E.step(s); lost--; if (!TEST && !(s.step & 15) && performance.now() - t0 > 11) { lost = 0; break; } } if (lost > 4000) lost = 0; }

// ---------- fingers and mice on the picture ----------
{ const c = $('#c'), P = new Map(); let d0 = 0, moved = 0; const per = () => { const a = w.at(0, 0), b = w.at(100, 0); return (b[0] - a[0]) / 100; };
  const lim = () => { const v = w.view, p = w.plan; v.tz = clamp(v.tz, .13, 1); v.tx = clamp(v.tx, -p.half, p.half); v.ty = clamp(v.ty, p.bottom, 10); if (v.tz > .97) w.home(); };
  c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; c.setPointerCapture(e.pointerId); closePick(); if (P.size === 2) { const [a, b] = [...P.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  c.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; if (P.size === 1) { moved += Math.hypot(dx, dy); if (w.view.tz < .97 && moved > 6) { const k = per(); w.view.tx -= dx * k; w.view.ty += dy * k; w.view.x = w.view.tx; w.view.y = w.view.ty; } } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { moved = 99; const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); zoom(d0 / d, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); d0 = d; } });
  const zoom = (f, x, y) => { const v = w.view, [wx, wy] = w.at(x, y); if (v.tz > .97 && f < 1) { v.tx = wx * .5; v.ty = wy * .5 - 5; } const z = clamp(v.tz * f, .13, 1), k = 1 - z / v.tz; v.tx += (wx - v.tx) * k; v.ty += (wy - v.ty) * k; v.tz = z; lim(); };
  const up = e => { if (!P.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 9 && !P.size) { if (w.view.tz < .97) return w.home(); const id = w.roomAt(e.clientX, e.clientY); if (ch.tapRoom?.(id)) return; if (id && id !== 'out') w.goTo(id); } else lim(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * .006), e.clientX, e.clientY); }, { passive: false }); c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !P.size) w.swayTo = (e.clientX / innerWidth - .5); }); }
addEventListener('keydown', e => { if (e.target.closest?.('dialog')) return; if (e.key === 'Escape') { if (demo) halt(); else { closePick(); w.home(); } } if (ch === plug && /^[1-9]$/.test(e.key) && !over) plug.toggle(PLUGS[e.key - 1][0]); if (e.key === ' ' && ch === mission && !e.target.closest('button') && !over) { e.preventDefault(); mission.paused = !mission.paused; mission.show(); } });
$('#watch').onclick = watch; $('#snd').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); sound(on); };
$('#nums').onclick = () => { const d = $('#sheet'); if (!d.firstChild) d.innerHTML = `<button class="pill x" data-touch>Close</button><h2>The numbers</h2><dl>${WHY.map(([a, b, k]) => `<dt>${a}</dt><dd>${SOURCES[k][1] ? `<a href="${encodeURI(decodeURI(SOURCES[k][1]))}" target="_blank" rel="noopener">${b}</a>` : b}</dd>`).join('')}</dl><h3>How it works</h3><p>Every half hour, for each person and each planting, the colony works out who breathes what. Every atom of carbon, hydrogen, oxygen and nitrogen is counted, and the totals match. The lines that look ahead are the same colony, run faster.</p><h3>What it leaves out</h3><ul><li>Food is one average substance. Vitamins, taste and boredom are missing.</li><li>No radiation, illness, pregnancy or arguments.</li><li>Leaks, tank sizes, repair times and the heat in the walls are our own estimates.</li><li>The storm always comes. On the real Mars it is about one year in four.</li><li>Ships carry 100 tonnes. The one that still lands with every loop closed is a guess.</li><li>The hills are the real skyline of Erebus Montes, drawn three times taller. The farm is drawn smaller than it is.</li></ul>`; d.querySelector('.x').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.showModal(); };

// ---------- every frame ----------
let last = 0, slowness = 0, looks = 0, inked = null, cordT = 0; const cords = $('#cords'); for (const [k, , c] of PLUGS) cords.append(document.createElementNS('http://www.w3.org/2000/svg', 'path')), cords.lastChild.setAttribute('stroke', c), cords.lastChild.dataset.k = k;
function hud(dt) {
  const n = $('#tally b'); if (n.textContent !== String(s.living)) n.textContent = s.living; const t = ch.when?.() || ''; if ($('#when').textContent !== t) $('#when').textContent = t;
  if ((looks -= dt) < 0) { looks = .3; const f = s.living ? BODY.find(b => b[0](s)) : null, e = $('#feel'), m = f ? f[1] : ''; if (e.textContent !== m) e.textContent = m; e.className = m ? 'bad' : ''; const zoomed = w.view.z < .93, dark = w.day > .52 && !(zoomed && w.at(200, 60)[1] < 1); document.body.classList.toggle('zoom', w.view.tz < .95); if (dark !== inked) { inked = dark; document.body.classList.toggle('light', !dark); } }
  if (ch === plug) for (const p of cords.children) { const k = p.dataset.k, cut = !s.on[k], on = cut || w.point === k; p.classList.toggle('on', on); p.classList.toggle('cut', cut); if (on) { const b = plug.strip.querySelector(`[data-k=${k}]`).getBoundingClientRect(), a = w.anchors[k], x0 = b.left + b.width / 2, y0 = b.top + 6 - (cut ? 22 : 0); if (a) { const [x1, y1] = w.screen(a.x, a.y - 1.2), m = (y0 - y1) * .45; if (isFinite(x1 + y1)) p.setAttribute('d', `M${x0} ${y0}C${x0} ${y0 - m} ${x1} ${y1 + m} ${x1} ${y1}`); } } } else if (cordT !== ch) for (const p of cords.children) p.classList.remove('on'); cordT = ch;
}
function tick(dt, draw = true) {
  clock += dt; for (let i = sleepers.length - 1; i >= 0; i--) if (sleepers[i].at <= clock) sleepers.splice(i, 1)[0].ok(); if (over && !demo) { if (draw && !$('#end').hidden && $('#end').getAnimations().some(a => a.playState === 'running')) w.frame(s, dt, { pace: .02 }); return; }
  ch.tick(dt); hud(dt); w.sway = (w.sway || 0) + ((w.swayTo || 0) - (w.sway || 0)) * Math.min(1, dt * 3); const g = s.power.got, h = g ? g.hotel / Math.max(1, s.power.wantOf.hotel) : 1; hear(s.living ? h * (s.on.cooling ? 1 : .55) : .1, clamp((s.tau - 1.5) / 6, 0, 1), clock); if (draw) w.frame(s, dt, { pace: ch === mission && !mission.paused || ch === dust && dust.go || plug.run && !plug.run.done ? .034 : .02 });
}
let px = Math.min(devicePixelRatio || 1, 2);
function loopFrame(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); if (last && !document.hidden) { slowness += ((t - last) - slowness) * .04; if (slowness > 25 && px > .8 && clock > 2) { px = Math.max(.75, px * .8); slowness = 14; w.r.setPixelRatio(px); relayout(); } } last = t; tick(dt); requestAnimationFrame(loopFrame); }
phone = undefined; { const [k, v] = location.hash.slice(1).split('='); s = fresh(); layout(); if (k === 'mission' && v) mission.want = +v || 1; go(WAYS[k] ? k : 'plug'); layout(); if (k === 'watch') setTimeout(watch, 900); }
addEventListener('hashchange', () => { const [k, v] = location.hash.slice(1).split('='); if (WAYS[k]) { if (k === 'mission' && v) mission.want = +v || 1; go(k); } });
if (TEST) window.arc = { w, tick, go, plug, loop, field, dust, mission, watch, E, get s() { return s; }, set s(v) { s = v; }, get ch() { return ch; }, run(n, dt = .05) { for (let i = 0; i < n; i++) tick(dt, false); }, shot() { for (let i = 0; i < 12; i++) w.people.frame(s, .05, w.clock, { pace: .02 }); w.frame(s, .05, { pace: 0 }); w.frame(s, .3, { pace: 0 }); } }; else requestAnimationFrame(loopFrame);
