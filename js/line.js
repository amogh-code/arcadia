// The time line: people on top, the food store underneath, the storm as a stain across both.
const C = { ink: '#10303f', people: '#1f6f9c', food: '#a8761b', storm: 'rgba(150,72,30,', red: '#b01030' };
export function line(cv, o) { // o: { from, to, now, people:[[day,n]], ahead:[[day,n]], ghost, food:[[day,kg]], foodAhead, foodMax, tau:[[day,tau]], small }
  const r = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
  const x = d => (d - o.from) / (o.to - o.from) * W, base = H - 17, mid = Math.round(base * .56), yp = n => mid - 4 - n / 100 * (mid - 8), yf = k => base - Math.min(1, k / o.foodMax) * (base - mid - 5);
  g.save(); g.beginPath(); g.roundRect(0, 0, W, base, 14); g.fillStyle = 'rgba(255,255,255,.62)'; g.fill(); g.clip();
  if (o.tau?.length > 1) { const x0 = x(o.tau[0][0]), x1 = x(o.tau.at(-1)[0]); if (x1 > x0 + 1) { const st = g.createLinearGradient(x0, 0, x1, 0), n = Math.max(1, Math.ceil(o.tau.length / 160)); for (let i = 0; i < o.tau.length; i += n) st.addColorStop(Math.min(1, Math.max(0, (x(o.tau[i][0]) - x0) / (x1 - x0))), C.storm + Math.max(0, Math.min(.62, (o.tau[i][1] - .75) * .085)).toFixed(3) + ')'); g.fillStyle = st; g.fillRect(x0, 0, x1 - x0, base); } }
  const area = (a, y, zero, fill) => { if (!a || a.length < 2) return; g.beginPath(); g.moveTo(x(a[0][0]), zero); for (const [d, v] of a) g.lineTo(x(d), y(v)); g.lineTo(x(a.at(-1)[0]), zero); g.fillStyle = fill; g.fill(); };
  const stroke = (a, y, c, w, dash = []) => { if (!a || a.length < 2) return; g.beginPath(); a.forEach(([d, v], i) => i ? g.lineTo(x(d), y(v)) : g.moveTo(x(d), y(v))); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.lineJoin = 'round'; g.stroke(); g.setLineDash([]); };
  area(o.ahead, yp, mid - 3, 'rgba(31,111,156,.22)'); area(o.people, yp, mid - 3, 'rgba(31,111,156,.85)'); area(o.foodAhead, yf, base, 'rgba(190,136,34,.28)'); area(o.food, yf, base, 'rgba(190,136,34,.9)');
  stroke(o.ghost, yp, C.red, 2, [2, 5]); stroke(o.ahead, yp, C.people, 2.5); stroke(o.foodAhead, yf, C.food, 2);
  g.fillStyle = 'rgba(16,48,63,.25)'; g.fillRect(0, mid - 1, W, 1); g.restore();
  if (o.now > o.from) { g.fillStyle = C.ink; g.fillRect(x(o.now) - 1.25, 0, 2.5, base); g.beginPath(); g.arc(x(o.now), mid - 1, 6, 0, 7); g.fill(); }
  g.font = '680 13.5px Mona,sans-serif'; g.fillStyle = C.ink; g.textBaseline = 'alphabetic';
  const chip = (t, px, y) => { const w = g.measureText(t).width; g.fillStyle = 'rgba(255,255,255,.86)'; g.beginPath(); g.roundRect(px - 6, y - 14, w + 12, 19, 9); g.fill(); g.fillStyle = C.ink; g.fillText(t, px, y); };
  chip('People', 14, 24); chip('Food store', 14, mid + 21); const step = (o.to - o.from) > 500 ? 100 : 50; g.textAlign = 'center'; for (let d = Math.ceil((o.from + 1) / step) * step; d < o.to - step * .3; d += step) { g.fillStyle = C.ink; g.fillText((W > 600 || d % 200 === 0 ? 'day ' : '') + d, x(d), H - 2); } g.textAlign = 'left';
}
