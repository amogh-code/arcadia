// The colony. Plain numbers in, plain numbers out: no drawing here, no randomness after the seed is dealt.
// Every kilogram of carbon, hydrogen, oxygen and nitrogen is either in a tank, a lung, a leaf or the ledger.
import { N, SUNTABLE, CROPS, cropPoly } from './numbers.js';

export const PER_SOL = 48, DT = N.solHours / PER_SOL;              // hours per step
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// Food, leaves, waste and body reserves are one substance: CH(x)O(y), chosen so burning it needs 1.10 O2 per carbon.
export const Y = 0.826, X = 0.4 + 2 * Y, MF = 12.011 + 1.008 * X + 15.999 * Y;
const MC = 12.011, MH = 1.008, MO = 15.999, CO2 = MC + 2 * MO, H2O = 2 * MH + MO, O2 = 2 * MO;
export const BURN = { o2: N.o2PerMol * O2 / MF, co2: CO2 / MF, h2o: X / 2 * H2O / MF };   // kg per kg burned
const GAS = { n2: 28.014, o2: O2, co2: CO2 };
export const kPa = (kg, gas, m3, T) => kg * 1000 / GAS[gas] * 8.314 * (T + 273.15) / m3 / 1000;
const kgAt = (p, gas, m3, T) => p * 1000 * m3 / 8.314 / (T + 273.15) * GAS[gas] / 1000;

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- Mars ----------
const ECC = 0.0934, LSP = 251, YEAR = N.solsPerYear;
const LS = (() => { // season angle by sol of the year, from Kepler
  const out = new Float32Array(670); const m0 = trueToMean(-LSP);
  for (let s = 0; s < 670; s++) { let M = (m0 + 360 * s / YEAR) * RAD, E = M; for (let i = 0; i < 6; i++) E -= (E - ECC * Math.sin(E) - M) / (1 - ECC * Math.cos(E)); out[s] = ((2 * Math.atan2(Math.sqrt(1 + ECC) * Math.sin(E / 2), Math.sqrt(1 - ECC) * Math.cos(E / 2)) / RAD + LSP) % 360 + 360) % 360; }
  return out;
  function trueToMean(nu) { nu *= RAD; const E = 2 * Math.atan(Math.sqrt((1 - ECC) / (1 + ECC)) * Math.tan(nu / 2)); return (E - ECC * Math.sin(E)) / RAD; }
})();
const SOL0 = LS.findIndex((v, i) => i && v >= N.startLs && LS[i - 1] < N.startLs);
export const season = sol => LS[Math.floor((SOL0 + sol) % YEAR)];
export function sunlight(sol, tau) { // sin of the sun's height, and watts per square metre on flat ground
  const ls = season(sol), hour = (sol % 1 - .5) * 2 * Math.PI, dec = Math.asin(Math.sin(25.19 * RAD) * Math.sin(ls * RAD));
  const up = Math.sin(N.lat * RAD) * Math.sin(dec) + Math.cos(N.lat * RAD) * Math.cos(dec) * Math.cos(hour);
  if (up <= 0) return { up, w: 0 };
  const top = 590 * ((1 + ECC * Math.cos((ls - LSP) * RAD)) / (1 - ECC * ECC)) ** 2;
  return { up, w: top * up * through(Math.acos(up) / RAD, tau) / 0.9 };
}
export function through(z, tau) {
  const { tau: ts, f } = SUNTABLE; let k = 1; while (k < ts.length - 1 && ts[k] < tau) k++;
  const c = Math.min(z / 5, 17), i = Math.min(16, c | 0), u = c - i, at = r => r[i] + (r[i + 1] - r[i]) * u;
  const edge = z > 85 ? (90 - z) / 5 : 1, lo = at(f[k - 1]), hi = at(f[k]);
  const v = tau <= 6 ? lo + (hi - lo) * clamp((tau - ts[k - 1]) / (ts[k] - ts[k - 1]), 0, 1) : hi * Math.exp(-(tau - 6) * .21);
  return v * edge;
}

// ---------- people ----------
const FIRST = 'Asha,Mateo,Ingrid,Kofi,Yuki,Leila,Tomas,Priya,Noor,Emeka,Sofia,Arjun,Hana,Lucas,Zainab,Viktor,Meera,Diego,Amara,Jonas,Lin,Farah,Oskar,Ravi,Elif,Pablo,Nia,Kenji,Clara,Tariq,Ada,Rohan,Mina,Hugo,Sana,Ivo,Thandi,Leo,Kavya,Omar,Freya,Dev,Aiko,Bruno,Imani,Nils,Tara,Samir,Rosa,Anil'.split(',');
const LAST = 'Rao,Silva,Berg,Mensah,Sato,Haddad,Novak,Iyer,Khan,Obi,Costa,Nair,Park,Weber,Bello,Orlov,Shah,Ruiz,Diallo,Lund,Chen,Aziz,Holm,Menon,Demir,Vega,Mwangi,Mori,Dubois,Saleh,Okoro,Das,Kim,Laurent,Malik,Petrov,Zulu,Rossi,Reddy,Farouk'.split(',');
export const JOBS = ['farm', 'air', 'water', 'power', 'kitchen', 'clinic', 'workshop', 'outside'];
function people(r) {
  return Array.from({ length: N.crew }, (_, i) => {
    const man = i % 2 === 0, age = 25 + Math.floor(r() * 26), tall = (man ? 176 : 163) + (r() - .5) * 18, bmi = 21.5 + r() * 5;
    const mass = bmi * (tall / 100) ** 2, fat = (man ? .13 : .23) + (bmi - 21.5) * .016;
    // energy a starving body can spend: fat above the essential 3 kg, and about 3 kg of protein
    const reserve = ((mass * fat - 3) * 37.7 + (man ? 3.2 : 2.4) * 16.7);
    return { id: i, name: FIRST[(i * 7 + 3) % FIRST.length] + ' ' + LAST[(i * 11 + Math.floor(r() * 40)) % LAST.length], man, age, tall, mass, start: mass, full: reserve, reserve, dry: 0,
      job: i < 34 ? 'farm' : JOBS[1 + i % 7], shift: i % 3, co2Max: 7.2 + r() * 2.6, o2Min: 7.6 + r() * 2.4, heatMax: 34.6 + r() * 2.6, coldMin: -9 - r() * 10, hurt: 0, alive: true, died: 0, why: '' };
  });
}
const bmr = p => 10 * p.mass + 6.25 * p.tall - 5 * p.age + (p.man ? 5 : -161);

// ---------- setting up ----------
export const MACHINES = {
  cooling: 'Cooling', scrubber: 'Air scrubber', oxygen: 'Oxygen maker', recycler: 'Water recycler', well: 'Ice well', lamps: 'Farm lamps', burner: 'Waste burner', reactor: 'Reactors', solar: 'Solar field',
};
export const DEFAULTS = { bays: ['wheat', 'potato', 'soy', 'wheat', 'potato', 'potato'], bayM2: 700, foodDays: 50, spares: 14 };
export function create(opt = {}) {
  const o = { seed: 7, calm: false, ...DEFAULTS, ...opt }, r = rng(o.seed);
  const s = {
    seed: o.seed, step: 0, tau: .5, dust: .04, calm: o.calm,
    home: { T: 22, n2: kgAt(80, 'n2', N.homeM3, 22), o2: kgAt(N.o2Set, 'o2', N.homeM3, 22), co2: kgAt(.25, 'co2', N.homeM3, 22) },
    farm: { T: 23, n2: kgAt(80, 'n2', N.farmM3, 23), o2: kgAt(N.o2Set, 'o2', N.farmM3, 23), co2: kgAt(N.farmCo2Set, 'co2', N.farmM3, 23) },
    o2: N.o2Tank * .8, co2: 300, n2: N.n2Tank, clean: N.cleanTank * .8, dirty: 6000, waste: 1500, food: 0, battery: N.batteryKwh * .7,
    on: Object.fromEntries(Object.keys(MACHINES).map(k => [k, 1])), ok: Object.fromEntries(Object.keys(MACHINES).map(k => [k, 1])),
    light: 1, ration: 1, washing: 1, recover: N.recovery, door: 0, lifeFirst: 1, spares: o.spares, hole: 0, tasks: [],
    crew: people(r), bays: [], events: [], log: [], flow: {}, ran: {}, power: {}, shut: 0,
    ledger: { C: 0, H: 0, O: 0, N: 0 },
  };
  s.food = o.foodDays * 1.0 * dailyFood(s);
  s.bays = o.bays.map((crop, b) => bay(crop, o.bayM2, b));
  // Deal the bad luck now, so the same seed is always the same mission.
  if (!o.calm) {
    const ev = [], day = (a, b) => Math.floor(a + r() * (b - a));
    ev.push({ day: o.stormDay ?? day(205, 260), type: 'storm', tau: 7.5 + r() * 2.5 });
    const list = ['scrubber', 'recycler', 'oxygen', 'well', 'cooling', 'solar', 'reactor'];
    for (let d = day(20, 60); d < N.missionSols - 20; d += day(55, 125)) ev.push({ day: d, type: 'break', what: list[Math.floor(r() * list.length)], hour: r() });
    ev.push({ day: day(330, 520), type: 'blight', bay: Math.floor(r() * o.bays.length) });
    ev.push({ day: day(90, 680), type: 'hole', cm2: .15 + r() * .35 });
    s.events = ev.sort((a, b) => a.day - b.day);
  }
  return s;
}
function bay(crop, m2, b) { // four plantings of different ages, so something is always ripe
  const c = CROPS[crop], v = { crop, m2, plots: [] };
  for (let k = 0; k < 4; k++) { const p = { age: 0, A: 0, m: 0, e: 0, dark: 0, ta: 0 }; const until = c.tM * ((k + .5 * (b % 2) + .25) % 4) / 4; for (let t = 0; t < until; t += .25) grow(c, p, m2 / 4, c.ppf, c.hours / 24.66, .25, 1200); v.plots.push(p); }
  return v;
}
// Grow one plot for `dt` days with light for `lit` of the time. Returns kg of new dry plant.
const memo = new Map();
function poly(c, which, P, Q) { // the same few light and CO2 levels come up all day, so remember them
  const i = P / 5 | 0, j = Q / 5 | 0, key = (c.id ??= Object.values(CROPS).indexOf(c) + 1) * 1e6 + i * 1e3 + j + (which === 'ta' ? 5e7 : 0); let v = memo.get(key);
  if (v === undefined) memo.set(key, v = cropPoly(c[which], i * 5, j * 5)); return v;
}
function grow(c, p, m2, ppf, lit, dt, co2) {
  const P = clamp(ppf, 200, 1100), Q = clamp(co2, 330, 1300); if (!p.ta || p.age < p.ta && ppf > 0) p.ta = clamp(poly(c, 'ta', P, Q), 5, 80);
  if (p.age < p.ta && ppf > 0) p.A = Math.min(.93, p.A + .93 * c.n * ((p.age + dt / 2) / p.ta) ** (c.n - 1) / p.ta * dt * (lit === 1 ? 24.66 / c.hours : 1) * Math.min(1, ppf / c.ppf)); else if (p.age >= p.ta) p.A = Math.min(.93, p.A + .03 * dt);
  let q = poly(c, 'cqy', P, Q); if (p.age > c.tQ && c.tM > c.tQ) q -= (q - c.qmin) * (p.age - c.tQ) / (c.tM - c.tQ);
  // .0888 is 3600 s x 24.66 h, in moles
  const mol = .0888 * lit * c.cue * p.A * q * ppf * dt * c.fit * (Q < 340 ? clamp(co2 / 340, 0, 1) : 1);
  const kg = mol * MF / 1000 * m2 * (1 - p.dark);
  p.m += kg; if (p.age > c.tE) p.e += kg * c.xf; p.age += dt;
  return kg;
}
export const dailyFood = s => { let k = 0; for (const p of s.crew) if (p.alive) k += bmr(p) * N.activity; return k * 4.184 / 1000 / N.mjPerKg / N.gut; };  // kg dry a day
export const alive = s => { let n = 0; for (const p of s.crew) if (p.alive) n++; return n; };
export const clone = s => structuredClone(s);
export const sol = s => s.step / PER_SOL;

// ---------- atoms ----------
const organic = kg => { const m = kg / MF; return { C: m * MC, H: m * X * MH, O: m * Y * MO }; };
export function atoms(s) {
  const t = { C: 0, H: 0, O: 0, N: 0 }, add = (e, f = 1) => { for (const k in e) t[k] += e[k] * f; };
  let org = s.food + s.waste, co2 = s.home.co2 + s.farm.co2 + s.co2, o2 = s.home.o2 + s.farm.o2 + s.o2, h2o = s.clean + s.dirty;
  for (const b of s.bays) for (const p of b.plots) org += p.m;
  for (const p of s.crew) { org += p.reserve / N.mjPerKg; h2o -= p.dry; }
  add(organic(org)); t.C += co2 * MC / CO2; t.O += co2 * 2 * MO / CO2 + o2 + h2o * MO / H2O; t.H += h2o * 2 * MH / H2O; t.N += s.home.n2 + s.farm.n2 + s.n2;
  for (const k in t) t[k] += s.ledger[k];
  return t;
}
const out = { // what leaves the colony (or, negative, comes in)
  co2(s, kg) { s.ledger.C += kg * MC / CO2; s.ledger.O += kg * 2 * MO / CO2; }, o2(s, kg) { s.ledger.O += kg; }, n2(s, kg) { s.ledger.N += kg; },
  h2o(s, kg) { s.ledger.H += kg * 2 * MH / H2O; s.ledger.O += kg * MO / H2O; }, h(s, kg) { s.ledger.H += kg; }, c(s, kg) { s.ledger.C += kg; },
};

// ---------- one half hour ----------
export function step(s, notes = s.log) {
  const now = s.step / PER_SOL, day = Math.floor(now), h = DT, d = h / 24, F = s.flow = {}, home = s.home, farm = s.farm;
  const say = (type, more) => notes.push({ day: now, type, ...more });

  // -- luck --
  while (s.events.length && s.events[0].day + (s.events[0].hour || 0) <= now) {
    const e = s.events.shift();
    if (e.type === 'storm') s.storm = { from: now, tau: e.tau };
    if (e.type === 'break' && s.ok[e.what]) s.ok[e.what] = 0;
    if (e.type === 'blight') for (const p of s.bays[e.bay].plots) { s.waste += p.m; Object.assign(p, { age: 0, A: 0, m: 0, e: 0, dark: 0, ta: 0 }); }
    if (e.type === 'hole') s.hole = e.cm2;
    say(e.type, e);
  }
  if (s.storm) { const t = now - s.storm.from; s.tau = t < 6 ? .5 + (s.storm.tau - .5) * t / 6 : .5 + (s.storm.tau - .5) * Math.exp(-Math.max(0, t - 14) / 43); if (t > 30 && s.tau < .75) { s.storm = null; say('clear'); } }
  else s.tau += (.45 + .15 * Math.max(0, Math.sin((season(now) - 180) * RAD)) - s.tau) * d * .1;
  s.dust = s.calm ? .04 : Math.min(.85, s.dust + N.dustPerSol * d * (s.storm ? 1.6 : 1));

  // -- hands: repairs, sweeping, patching --
  const ppc = kPa(home.co2, 'co2', N.homeM3, home.T); let living = 0, sharp = 0;
  for (const p of s.crew) if (p.alive) { living++; sharp += clamp(1.15 - Math.max(0, ppc - 1.5) * .12, .2, 1) * clamp(p.reserve / p.full * 2.2, .25, 1); }
  const skill = living ? sharp / living : 0;
  for (const t of s.tasks) {
    t.left -= h * skill;
    if (t.left <= 0) { if (t.type === 'repair') { s.ok[t.what] = 1; say('fixed', { what: t.what }); } if (t.type === 'sweep') { s.dust = .04; say('swept'); } if (t.type === 'patch') { s.hole = 0; say('patched'); } }
  }
  if (s.tasks.length) s.tasks = s.tasks.filter(t => t.left > 0);

  // -- power: what we have --
  const sun = sunlight(now, s.tau); s.sun = sun;
  const run = k => s.on[k] && s.ok[k];
  const solar = (run('solar') ? 1 : s.on.solar ? .35 : 0) * N.solarM2 * N.solarEff * (1 - s.dust) * sun.w / 1000;
  const nuclear = (s.on.reactor ? (s.ok.reactor ? 1 : .6) : 0) * N.reactors * N.reactorKw;
  // -- power: what everything wants, in the order it is kept alive --
  const crewKw = living * .12, want = {};
  const o2p = kPa(home.o2, 'o2', N.homeM3, home.T), scrubMax = N.scrubKgDay * d * Math.min(1.6, ppc / N.scrubRef);
  const makeO2 = clamp((N.o2Tank * .75 - s.o2) / (N.o2Tank * .1), 0, 1) * N.o2MakerKgDay * d;
  const farmO2p = kPa(farm.o2, 'o2', N.farmM3, farm.T), pull = clamp(farm.o2 - kgAt(N.o2Set, 'o2', N.farmM3, farm.T), 0, 40 * h);
  want.hotel = N.hotelKw * (living ? .4 + .6 * living / N.crew : 0);
  want.heat = home.T < 20 ? Math.min(120, (21 - home.T) * 60) : 0;
  want.scrubber = run('scrubber') ? scrubMax / h * N.scrubKwhKg : 0;
  want.oxygen = run('oxygen') ? (makeO2 * N.electroKwhKg + pull * N.concentrateKwhKg) / h : 0;
  const canClean = Math.min(s.dirty, N.recycleKgDay * d);
  want.recycler = run('recycler') ? canClean / h * N.recycleKwhKg : 0;
  const dig = s.clean + s.dirty < N.cleanTank * .86 ? N.wellKgDay * d : 0;
  want.well = run('well') ? dig / h * N.wellKwhKg : 0;
  const hr = Math.abs((now % 1) - .5) * N.solHours * 2; let lampKw = 0;
  if (farm.T > 37) s.shut = 1; else if (farm.T < 29) s.shut = 0;
  for (const b of s.bays) { const c = CROPS[b.crop]; b.lit = hr < c.hours ? 1 : 0; lampKw += b.lit * c.ppf / N.ledUmolJ / 1000 * b.m2; }
  want.lamps = run('lamps') && !s.shut ? lampKw * s.light : 0;
  want.burner = run('burner') && s.waste > 50 && s.co2 < N.co2Tank * .8 ? 6 : 0;
  want.cooling = s.on.cooling ? (want.hotel + crewKw + want.scrubber + want.oxygen * .3 + want.recycler + want.lamps + 20) / N.coolCop : 0;

  // -- power: who gets it --
  const got = {}, make = solar + nuclear; let wanted = 0; for (const k in want) wanted += want[k];
  const store = s.battery / h;
  if (s.lifeFirst) { // cooling and air first; lamps may only drain the battery down to a third
    let left = make + store; const order = ['cooling', 'scrubber', 'hotel', 'heat', 'oxygen', 'recycler', 'well', 'burner'];
    for (const k of order) { got[k] = Math.min(want[k], left); left -= got[k]; }
    got.lamps = clamp(left - Math.max(0, N.batteryKwh * .33) / h, 0, want.lamps);
    if (got.lamps < want.lamps) got.lamps = Math.max(got.lamps, clamp(left - store, 0, want.lamps));
  } else { const share = Math.min(1, (make + store) / Math.max(1, wanted)); for (const k in want) got[k] = want[k] * share; }
  let used = 0; for (const k in got) used += got[k];
  const net = (make - used) * h; s.spill = Math.max(0, s.battery + net - N.batteryKwh); s.battery = clamp(s.battery + net, 0, N.batteryKwh);
  const part = k => want[k] > 0 ? got[k] / want[k] : (s.on[k] ? 1 : 0);
  s.power = { solar, nuclear, used, want: wanted, got, wantOf: want, net };

  // -- breathing and eating --
  let need = 0, eatBase = 0, mouths = 0;
  const lean = s.ration < .97 ? N.minActivity + (N.activity - N.minActivity) * clamp((s.ration - .5) / .5, 0, 1) : N.activity;
  for (const p of s.crew) if (p.alive) { const e = bmr(p) * 4.184 / 1000 * lean * clamp(.55 + p.reserve / p.full, .7, 1); p.use = e; need += e; eatBase += bmr(p) * 4.184 / 1000 * N.activity; mouths++; }
  const refill = s.ration >= 1 ? 1 : 0; let extra = 0; if (refill) for (const p of s.crew) if (p.alive && p.reserve < p.full) extra += Math.min(2.5, (p.full - p.reserve) * .1);
  const askKg = (eatBase * Math.min(1, s.ration) + extra) * d / N.mjPerKg / N.gut, ate = Math.min(askKg, s.food), fed = askKg > 0 ? ate / askKg : 0;
  s.food -= ate; s.waste += ate * (1 - N.gut); F.ate = ate / d; s.hungry = fed < .98;
  let burned = 0;
  for (const p of s.crew) if (p.alive) {
    const inn = (bmr(p) * 4.184 / 1000 * N.activity * Math.min(1, s.ration) + (refill && p.reserve < p.full ? Math.min(2.5, (p.full - p.reserve) * .1) : 0)) * fed;
    p.reserve += (inn - p.use) * d; burned += p.use * d;
    if (p.reserve > p.full) { s.waste += (p.reserve - p.full) / N.mjPerKg; p.reserve = p.full; }
    p.mass = p.start * (1 - .42 * (1 - clamp(p.reserve / p.full, 0, 1)));   // an emptied body has lost about 40% of its weight
  }
  const bk = burned / N.mjPerKg; home.o2 -= bk * BURN.o2; home.co2 += bk * BURN.co2; s.dirty += bk * BURN.h2o; F.breath = bk * BURN.o2 / d; F.co2 = bk * BURN.co2 / d;

  // -- water --
  const drink = mouths * N.drink * d, wash = mouths * N.wash * s.washing * d;
  const drank = Math.min(drink, s.clean); s.clean -= drank; s.dirty += drank; const washed = Math.min(wash, s.clean); s.clean -= washed; s.dirty += washed; F.water = (drank + washed) / d;
  const thirst = drink > 0 ? 1 - drank / drink : 0; s.thirst = thirst;
  for (const p of s.crew) if (p.alive) { if (thirst > .45) { const lose = N.obligWater * (thirst - .45) / .55 * d; p.dry += lose; s.dirty += lose; } else if (p.dry > 0) { const b = Math.min(p.dry, 4 * d, s.clean); p.dry -= b; s.clean -= b; } }
  const cleaned = canClean * part('recycler') * (run('recycler') ? 1 : 0); s.dirty -= cleaned; s.clean += cleaned * s.recover; out.h2o(s, cleaned * (1 - s.recover)); F.cleaned = cleaned / d; F.brine = cleaned * (1 - s.recover) / d;
  if (s.dirty > 40000) { out.h2o(s, s.dirty - 40000); s.dirty = 40000; }
  const dug = run('well') ? dig * part('well') : 0; s.clean += dug; out.h2o(s, -dug); F.dug = dug / d;
  if (s.clean > N.cleanTank) { out.h2o(s, s.clean - N.cleanTank); s.clean = N.cleanTank; }

  // -- the farm --
  let grew = 0, reaped = 0, taken = 0, sweat = 0; const lampShare = want.lamps > 0 ? got.lamps / want.lamps * s.light : 0, fc = kPa(farm.co2, 'co2', N.farmM3, farm.T) / 101.3 * 1e6;
  const roomCo2 = farm.co2 * MF / CO2; const tooHot = farm.T > 42 || farm.T < 1;
  for (const b of s.bays) {
    const c = CROPS[b.crop], ppf = b.lit ? c.ppf * lampShare : 0; b.ppf = ppf; b.lightSum = (b.lightSum || 0) + ppf * h; b.fullSum = (b.fullSum || 0) + (b.lit ? c.ppf * h : 0);
    for (const p of b.plots) {
      let g = grow(c, p, b.m2 / 4, ppf, 1, d, fc);
      const lim = roomCo2 * .5 - grew; if (g > lim) { const cut = g - Math.max(0, lim); p.m -= cut; if (p.age > c.tE) p.e -= cut * c.xf; g -= cut; }
      grew += g; sweat += c.wet * (p.A / .93) * (ppf / c.ppf) * (24 / c.hours) * d * b.m2 / 4;
      if (tooHot) p.dark = Math.min(1, p.dark + d * 2);
      if (p.dark >= .98 || p.age >= c.tM) { const good = p.dark < .98 ? p.e : p.e * .3; s.food += good; s.waste += p.m - good; reaped += good; if (p.dark >= .98) { taken++; b.dead = now; } Object.assign(p, { age: 0, A: 0, m: 0, e: 0, dark: 0, ta: 0 }); }
    }
  }
  if (taken) say('cropdead', { n: taken });
  if (s.step % PER_SOL === PER_SOL - 1) for (const b of s.bays) { // plants survive about two weeks of darkness
    const share = b.fullSum ? b.lightSum / b.fullSum : 0; b.day = share; b.lightSum = b.fullSum = 0;
    for (const p of b.plots) if (p.age > 1.5 || p.dark) p.dark = clamp(p.dark + (share < .12 ? 1 / 15 : share < .3 ? 1 / 45 : -.08), 0, 1); }
  s.tranche = reaped; F.grew = grew / d; F.reaped = reaped; F.sweat = sweat / d;
  farm.co2 -= grew * BURN.co2; farm.o2 += grew * BURN.o2; s.clean -= grew * BURN.h2o; F.plantO2 = grew * BURN.o2 / d; F.plantCo2 = grew * BURN.co2 / d;
  if (s.clean < 0) { s.ledger.H += s.clean * 2 * MH / H2O; s.ledger.O += s.clean * MO / H2O; s.clean = 0; }
  const burn = want.burner ? Math.min(s.waste, 90 * d) * part('burner') : 0; s.waste -= burn; farm.o2 -= burn * BURN.o2; s.co2 += burn * BURN.co2; s.dirty += burn * BURN.h2o; F.burnt = burn / d;

  // -- the air machines --
  const caught = run('scrubber') ? Math.min(home.co2, scrubMax * part('scrubber')) : 0; home.co2 -= caught; s.co2 += caught; F.scrubbed = caught / d;
  const wantC = clamp(kgAt(N.farmCo2Set, 'co2', N.farmM3, farm.T) - farm.co2, 0, 60 * h), give = Math.min(wantC, s.co2); farm.co2 += give; s.co2 -= give;
  const mars = Math.min(wantC - give, 25 * h * (want.lamps > 0 ? 1 : 0)); farm.co2 += mars; out.co2(s, -mars); F.marsCo2 = mars / d;    // Mars air is 95% CO2, free for the taking
  if (run('oxygen')) {
    const f = part('oxygen'), up = pull * f; farm.o2 -= up; s.o2 += up; F.fromFarm = up / d;
    const w = Math.min(s.clean, makeO2 * f * 2 * H2O / O2), o = w * O2 / 2 / H2O, hyd = w - o; s.clean -= w; s.o2 += o; F.made = o / d;
    const use = Math.min(s.co2, hyd / (8 * MH) * CO2), hy = use / CO2 * 8 * MH; s.co2 -= use; s.dirty += use / CO2 * 2 * H2O; out.c(s, use * MC / CO2); out.h(s, use / CO2 * 4 * MH + hyd - hy); F.sabatier = use / d;  // methane out, water back
  }
  if (s.o2 > N.o2Tank) { out.o2(s, s.o2 - N.o2Tank); F.spareO2 = (s.o2 - N.o2Tank) / d; s.o2 = N.o2Tank; }
  if (s.co2 > N.co2Tank) { out.co2(s, s.co2 - N.co2Tank); s.co2 = N.co2Tank; }
  for (const [room, m3] of [[home, N.homeM3], [farm, N.farmM3]]) {
    let lose = N.leakPerDay * d; if (room === home && s.hole) { const total = room.n2 + room.o2 + room.co2; lose += Math.min(.3, s.hole * 1e-4 * 1000 * pressure(room, m3) * .0404 / Math.sqrt(room.T + 273) * 3600 * h / total); }
    for (const g of ['n2', 'o2', 'co2']) { const k = room[g] * lose; room[g] -= k; out[g](s, k); }
    const gn = Math.min(s.n2, clamp(kgAt(80, 'n2', m3, room.T) - room.n2, 0, 60 * h)); s.n2 -= gn; room.n2 += gn;
    const go = Math.min(s.o2, clamp(kgAt(N.o2Set, 'o2', m3, room.T) - room.o2, 0, 60 * h)); s.o2 -= go; room.o2 += go;
  }
  if (s.n2 < N.n2Tank) { const k = Math.min(20 * d, N.n2Tank - s.n2); s.n2 += k; out.n2(s, -k); }
  if (s.door) { const mix = Math.min(.45, 6000 * h / N.farmM3); for (const g of ['n2', 'o2', 'co2']) { const a = home[g] / N.homeM3, b = farm[g] / N.farmM3, mv = (a - b) * mix * N.homeM3 * N.farmM3 / (N.homeM3 + N.farmM3); home[g] -= mv; farm[g] += mv; } const mT = (home.T - farm.T) * mix * .02; home.T -= mT; farm.T += mT; }

  // -- heat --
  // two pumps: if one breaks, the spare holds the rooms but not the farm
  const cool = s.on.cooling ? part('cooling') : 0, warm = (room, kwh, inn, ua, cap) => {
    const free = room.T + (inn - ua * (room.T - N.ground)) * h / kwh, over = Math.max(0, free - cap);
    room.T = free - over * (room === farm && !s.ok.cooling ? cool * .15 : cool); };
  warm(home, N.homeKwhK, crewKw + got.hotel + got.heat + got.scrubber + got.oxygen * .3 + got.recycler, N.homeUa, 22);
  warm(farm, N.farmKwhK, got.lamps + got.burner + burn / h * 5, N.farmUa, 23); if (farm.T < 12 && home.T > 15) farm.T += .05;

  // -- who lives --
  s.ppc = kPa(home.co2, 'co2', N.homeM3, home.T); s.ppo = kPa(home.o2, 'o2', N.homeM3, home.T); s.pressure = pressure(home, N.homeM3);
  for (const p of s.crew) if (p.alive) {
    const bad = (s.ppc > p.co2Max ? 1 : 0) + (s.ppo < p.o2Min ? 1.5 : 0) + (home.T > p.heatMax ? .35 : 0) + (home.T < p.coldMin ? .2 : 0);
    p.hurt = clamp(p.hurt + (bad ? bad * h / 6 : -h / 24), 0, 1);
    const why = p.reserve <= 0 ? 'hunger' : p.dry > N.lethalDry * p.start / 72 ? 'thirst' : p.hurt >= 1 ? (s.ppo < p.o2Min ? 'no oxygen' : s.ppc > p.co2Max ? 'bad air' : home.T > 30 ? 'heat' : 'cold') : '';
    if (why) { p.alive = false; p.died = now; p.why = why; say('death', { id: p.id, why }); }
  }
  s.step++; s.living = alive(s);
  return s;
}
const pressure = (r, m3) => kPa(r.n2, 'n2', m3, r.T) + kPa(r.o2, 'o2', m3, r.T) + kPa(r.co2, 'co2', m3, r.T);

// ---------- things people can do ----------
export const TEAMS = 2, HOURS = { repair: 40, sweep: 60, patch: 9 };
export function send(s, type, what) {
  if (s.tasks.length >= TEAMS || s.tasks.some(t => t.type === type && t.what === what)) return false;
  if (type === 'repair') { if (s.ok[what] || s.spares < 1) return false; s.spares--; }
  if (type === 'patch' && !s.hole) return false;
  s.tasks.push({ type, what, left: HOURS[type], of: HOURS[type] }); return true;
}
export function plant(s, i, crop) { const b = s.bays[i]; if (b.crop === crop) return; b.crop = crop; for (const p of b.plots) { s.waste += p.m; Object.assign(p, { age: 0, A: 0, m: 0, e: 0, dark: 0, ta: 0 }); } }

// Plain if-this-then-that rules, for the demo and for anyone who wants help. No learning, no guessing.
const URGENT = ['cooling', 'scrubber', 'reactor', 'recycler', 'oxygen', 'solar', 'well', 'lamps', 'burner'];
export function autopilot(s) {
  if (s.hole) send(s, 'patch');
  for (const k of URGENT) if (!s.ok[k]) send(s, 'repair', k);
  if (s.dust > .22 && s.tau < 1.2) send(s, 'sweep');
  if (!s.ok.scrubber) s.door = 1; else if (s.ppc < .4) s.door = 0;
  if (s.step % PER_SOL === 0) { const r = pantry(s); s.ration = r > 105 ? 1 : r > 80 ? .85 : r > 55 ? .7 : .6; if (!s.storm && r > 130) s.ration = 1; }
}
export function rationing(s, cut) { if (sol(s) >= cut.day && !s.cutDone) { s.ration = cut.to; if (!s.storm && sol(s) > cut.day + 30 && pantry(s) > 120) { s.ration = 1; s.cutDone = 1; } } }
// Days the store lasts at full plates, counting what the farm is really bringing in today.
export function pantry(s) { return s.food / Math.max(1, dailyFood(s)) + ripening(s) / Math.max(1, dailyFood(s)); }
export function ripening(s) { let k = 0; for (const b of s.bays) { const c = CROPS[b.crop]; for (const p of b.plots) if (c.tM - p.age < 30) k += p.e; } return k; }

// ---------- looking ahead ----------
// Run a copy forward with today's settings. Trouble nobody has seen yet stays unknown.
export function forecast(s, days, rules = false, cut = null) { // cut: { day, to }, eat less from that day until the store is healthy again
  const f = clone(s); if (!cut) f.events = []; f.log = []; const path = [], end = f.step + Math.round(days * PER_SOL); let first = null;
  while (f.step < end) { if (rules) autopilot(f); if (cut) rationing(f, cut); step(f, f.log); if (f.step % PER_SOL === 0) { path.push(sample(f)); if (!f.living) break; } }
  for (const e of f.log) if (e.type === 'death') { first = { day: e.day, why: e.why }; break; }
  return { path, first, living: f.living, end: f };
}
export const sample = s => ({ d: s.step / PER_SOL, n: s.living, food: s.food, water: s.clean, o2: s.o2, bat: s.battery, tau: s.tau, solar: s.power.solar });
