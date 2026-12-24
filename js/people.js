// One hundred model people. Where each one is follows their shift and job; how they move follows how they feel.
import * as T from '../vendor/three.js';
import { Kit, Crowd } from './kit.js';
import { ID } from './plan.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SKIN = ['#8d5a3b', '#c98f68', '#e0b08c', '#5f3a26', '#b27850', '#f0c8a8'], HAIR = ['#231a16', '#3a2417', '#6b4526', '#1c1c20', '#a8763e', '#8f8a86'];
const SUIT = { farm: '#6c9150', air: '#7fb2c4', water: '#3f79a3', power: '#d3a63a', kitchen: '#e9e1cf', clinic: '#5fa38f', workshop: '#a2554a', outside: '#d8d2c6' };
const FREE = ['kitchen', 'commons', 'commons', 'kitchen'];

export class People {
  constructor(world) {
    this.w = world; this.group = new T.Group(); const mk = (f, n = 100) => { const k = new Kit(); f(k); const c = new Crowd(k, n); this.group.add(c.m); return c; };
    this.torso = mk(k => k.box(0, 0, 0, .4, .34, .24, '#fff', 0).box(0, .3, 0, .46, .27, .26, '#fff', 0).ball(0, .56, 0, .15, '#fff', 0, { ry1: .06 }));
    this.head = mk(k => k.ball(0, .15, 0, .135, '#fff', 0, { ry1: .165 }).cyl(0, -.04, 0, .06, .1, '#fff', 0));
    this.hair = mk(k => k.ball(0, .2, -.025, .15, '#fff', 0, { ry1: .15 }));
    this.leg = mk(k => k.box(0, -.82, 0, .15, .82, .17, '#fff', 0).box(0, -.86, .05, .16, .1, .28, '#fff', 0), 200);
    this.arm = mk(k => k.box(0, -.56, 0, .11, .56, .12, '#fff', 0).ball(0, -.6, 0, .065, '#fff', 0), 200);
    this.p = Array.from({ length: 100 }, (_, i) => ({ i, room: null, x: 0, y: 0, z: -2, face: 0, path: [], pose: 'stand', phase: i * 1.7, sp: null, vis: 1, speed: 1.15 + (i * 37 % 10) * .05 })); this.m = new T.Matrix4(); this.q = new T.Matrix4(); this.b = new T.Matrix4(); this.e = new T.Euler(); this.ready = false; this.used = {};
  }
  plan(s, c, clock) { // which room does this person want now?
    const h = (clock * 24.66 + (c.id * 7 % 10) * .12) % 24.66, sl = [22.2, 6.2, 14.2][c.shift], since = (h - sl + 24.66) % 24.66;
    if (since < 8) return 'bunks'; if (since < 9.4) return 'kitchen'; if (since > 17.6 && since < 19) return 'kitchen';
    if (since < 17.6) { if (c.job === 'farm') return 'farm' + (c.id % 6); if (c.job === 'outside') return h > 8 && h < 17 && s.tau < 1.5 ? 'out' : 'store'; return c.job === 'air' || c.job === 'water' || c.job === 'power' || c.job === 'kitchen' || c.job === 'clinic' || c.job === 'workshop' ? c.job : 'commons'; }
    return FREE[(c.id + 1) % 2 ? 1 : 0];
  }
  spotFor(room, i) {
    if (room === 'out') { const n = i % 9; return { x: (this.w.plan.name === 'wide' ? -30 + n * 3.4 : -10 + n * 1.6), z: -6.8 - (n % 3) * 1.3, pose: 'reach', face: Math.PI, y: 0 }; }
    const list = this.w.spots[room] || [], u = this.used[room] ||= new Set(); for (let k = 0; k < list.length; k++) { const j = (i * 5 + k) % list.length; if (!u.has(j)) { u.add(j); return { ...list[j], key: [room, j] }; } }
    const b = this.w.plan.rooms[room]; return { x: b.x0 + 1 + ((i * 0.618) % 1) * (b.w - 2), z: -1.3 - (i % 4) * .28, pose: 'stand', face: (i % 7) - 3, y: 0 };
  }
  send(p, room) {
    if (p.sp?.key) this.used[p.sp.key[0]]?.delete(p.sp.key[1]); const pl = this.w.plan, L = pl.rooms.lift, y = room === 'out' ? 0 : pl.rooms[room].y, sp = p.sp = this.spotFor(room, p.i), lane = -1.15 - (p.i % 5) * .16, from = p.fy ?? y; p.path = [];
    if (p.room === null) { p.x = sp.x; p.fy = y; p.z = sp.z; p.y = y; } else { p.path.push([p.x, from, lane]); if (Math.abs(from - y) > .1) { p.path.push([L.x + (p.i % 3 - 1) * .4, from, lane]); p.path.push([L.x + (p.i % 3 - 1) * .4, y, lane, 1]); } p.path.push([sp.x, y, lane]); p.path.push([sp.x, y, sp.z]); }
    p.room = room; p.pose = 'walk';
  }
  gather(room, ids) { for (const i of ids) { const p = this.p[i]; p.hold = room; } }
  frame(s, dt, clock, o) {
    const ill = clamp((s.ppc - 2.2) / 5, 0, 1), cold = clamp((6 - s.home.T) / 14, 0, 1), hot = clamp((s.home.T - 29) / 8, 0, 1), thin = clamp((s.ppo - 8) / 9, 0, 1), weak = Math.max(ill, cold * .8, hot, 1 - thin), W = this.w, fast = clamp((o.pace || .02) * 14, 1, 5); if (this.first === undefined) this.first = true;
    const busy = new Map(); s.tasks.forEach((t, k) => { for (let j = 0; j < 4; j++) busy.set(3 + k * 11 + j * 2, t); });
    for (const p of this.p) {
      const c = s.crew[p.i]; if (!c.alive) { p.vis = Math.max(0, p.vis - dt * .8); if (p.vis <= 0) { for (const g of [this.torso, this.head, this.hair]) g.hide(p.i); this.leg.hide(p.i * 2); this.leg.hide(p.i * 2 + 1); this.arm.hide(p.i * 2); this.arm.hide(p.i * 2 + 1); if (p.sp?.key) { this.used[p.sp.key[0]]?.delete(p.sp.key[1]); p.sp = null; } p.room = null; continue; } } else p.vis = 1;
      if ((p.next = (p.next || 0) - dt) < 0 || p.room === null) { p.next = 1 + (p.i % 10) * .13; let want = this.plan(s, c, clock); const t = busy.get(p.i); if (t) want = t.type === 'sweep' ? 'out' : t.type === 'patch' ? 'commons' : { scrubber: 'air', oxygen: 'air', recycler: 'water', well: 'water', cooling: 'out', solar: 'out', reactor: 'power', lamps: 'farm0', burner: 'store' }[t.what] || 'workshop'; if (weak > .75 && p.room && p.i % 3) want = p.room === 'out' ? 'bunks' : p.room; if (want !== p.room) this.send(p, want); }
      let pose = p.pose, ry = p.face, lift = 0; p.phase += dt * (pose === 'walk' ? 7.5 * Math.min(1.6, fast) : pose === 'run' ? 11 : 1.6);
      if (p.path.length) { const g = p.path[0], v = p.speed * 1.25 * fast * (1 - .6 * weak) * (g[3] ? 2.6 : 1) * dt, dx = g[0] - p.x, dy = g[1] - p.fy, dz = g[2] - p.z, d = Math.hypot(dx, dy, dz); if (d <= v) { p.x = g[0]; p.fy = g[1]; p.z = g[2]; p.path.shift(); } else { p.x += dx / d * v; p.fy += dy / d * v; p.z += dz / d * v; if (Math.abs(dx) > .02 || Math.abs(dz) > .02) { const a = Math.atan2(dx, dz); let q = a - p.face; q = Math.atan2(Math.sin(q), Math.cos(q)); p.face += q * Math.min(1, dt * 12); } } pose = g[3] ? 'stand' : 'walk'; ry = p.face; }
      else if (p.sp) { pose = p.sp.pose; let q = p.sp.face - p.face; q = Math.atan2(Math.sin(q), Math.cos(q)); p.face += q * Math.min(1, dt * 8); ry = p.face; lift = p.sp.y || 0; if (weak > .55 && pose !== 'lie' && (p.i * 13 % 10) / 10 < weak) pose = 'down'; else if (pose === 'run' && weak > .3) pose = 'stand'; }
      p.pose = pose; this.draw(p, c, pose, ry, lift, clamp(c.mass / c.start, .55, 1), weak);
    }
    for (const g of [this.torso, this.head, this.hair, this.leg, this.arm]) g.done();
  }
  draw(p, c, pose, ry, lift, fat, weak) {
    const t = p.phase, sw = Math.sin(t), out = p.room === 'out' || (p.fy > -1.5), k = (c.tall / 172) * p.vis; let hip = .86, lean = .02 + weak * .22, legA = 0, legB = 0, armA = .06 * Math.sin(t * .7), armB = -.06 * Math.sin(t * .7), roll = 0, armOut = .1;
    let x = p.x, y = p.fy + lift, z = p.z;
    if (pose === 'walk') { legA = sw * .6; legB = -sw * .6; armA = -sw * .5; armB = sw * .5; hip = .86 - Math.abs(sw) * .03; lean += .06; }
    if (pose === 'run') { legA = sw * .95; legB = -sw * .95; armA = -sw * .9; armB = sw * .9; hip = .88 + Math.abs(Math.cos(t)) * .05; lean += .12; }
    if (pose === 'reach') { armA = -1.05 + Math.sin(t * 1.3) * .3; armB = -1.0 + Math.cos(t * 1.1) * .35; lean += .08; }
    if (pose === 'sit') { hip = .06; legA = legB = -1.5; armA = -.8 + Math.sin(t * .9) * .25; armB = -.7; lean += .06; }
    if (pose === 'bike') { hip = .06; legA = -.9 + Math.sin(t * 4) * .45; legB = -.9 - Math.sin(t * 4) * .45; armA = armB = -1.1; lean += .3; }
    if (pose === 'down') { hip = .1; legA = -1.45; legB = -1.3; armA = -.5; armB = -.4; lean = .45 + Math.sin(t * .8) * .04; }
    const B = this.b, e = this.e; if (pose === 'lie') { e.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); B.makeRotationFromEuler(e); B.setPosition(x + .1, y + .02, z); hip = 0; lean = 0; armA = armB = 0; } else { e.set(0, ry, 0, 'YXZ'); B.makeRotationFromEuler(e); B.setPosition(x, y, z); }
    B.scale(this.v3 ||= new T.Vector3(1, 1, 1)); const put = (crowd, i, ox, oy, oz, rx, rz, sx, sy, sz) => { this.q.makeRotationFromEuler(e.set(rx, 0, rz)); this.q.scale(this.sv ||= new T.Vector3()).setPosition(ox * k, oy * k, oz * k); const m = this.q.elements; this.q.makeRotationFromEuler(e.set(rx, 0, rz)); for (let a = 0; a < 3; a++) { m[a] *= sx * k; m[4 + a] *= sy * k; m[8 + a] *= sz * k; } m[12] = ox * k; m[13] = oy * k; m[14] = oz * k; this.m.multiplyMatrices(B, this.q); crowd.m.setMatrixAt(i, this.m); if (i >= crowd.m.count) crowd.m.count = i + 1; };
    const f = .62 + .38 * (fat - .55) / .45, sh = hip + .56 * Math.cos(lean), sz = .56 * Math.sin(lean); put(this.torso, p.i, 0, hip, 0, lean, 0, f, 1, f); put(this.head, p.i, 0, hip + .62 * Math.cos(lean), .62 * Math.sin(lean) + .01, lean + weak * .35, 0, out ? 1.25 : 1, out ? 1.15 : 1, out ? 1.25 : 1); put(this.hair, p.i, 0, hip + .62 * Math.cos(lean), .62 * Math.sin(lean) + .01, lean + weak * .35, 0, out ? .6 : 1, out ? .6 : 1, out ? .6 : 1);
    const lw = f * .5 + .5; put(this.leg, p.i * 2, .1, hip, 0, legA, 0, lw, hip < .5 && pose !== 'lie' ? .62 : 1, lw); put(this.leg, p.i * 2 + 1, -.1, hip, 0, legB, 0, lw, hip < .5 && pose !== 'lie' ? .62 : 1, lw); put(this.arm, p.i * 2, .27 * f + .02, sh, sz, armA, armOut, f, 1, f); put(this.arm, p.i * 2 + 1, -.27 * f - .02, sh, sz, armB, -armOut, f, 1, f);
    const L = this.w.plan.rooms.lift, inLift = p.path.length && p.x > L.x0 && p.x < L.x1, room = out ? 0 : inLift ? ID.lift : ID[p.path.length ? this.under(p) : p.room]; if (p.lit !== room || p.out !== out) { p.lit = room; p.out = out; const s = out ? '#f1ece2' : SUIT[c.job]; this.torso.tint(p.i, s, room); this.head.tint(p.i, out ? '#4b5d66' : SKIN[(p.i * 7) % 6], room); this.hair.tint(p.i, out ? '#f1ece2' : HAIR[(p.i * 5) % 6], room); for (const j of [0, 1]) { this.leg.tint(p.i * 2 + j, out ? '#e4ddd0' : '#4a4f5a', room); this.arm.tint(p.i * 2 + j, s, room); } }
  }
  under(p) { const R = this.w.plan.rooms; for (const id in R) { const b = R[id]; if (p.x >= b.x0 - .5 && p.x <= b.x1 + .5 && Math.abs(p.fy - b.y) < 2) return id; } return p.room === 'out' ? 'lift' : p.room; }
  screenOf(i) { const p = this.p[i]; return this.w.screen(p.x, p.fy + 1.9, p.z); }
}
