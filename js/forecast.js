// Runs the real engine ahead of time, off the drawing thread.
import { forecast } from './engine.js';
onmessage = ({ data: q }) => { const f = forecast(q.s, q.days, q.rules, q.cut), why = {}; for (const e of f.end.log) if (e.type === 'death') why[e.why] = (why[e.why] || 0) + 1; postMessage({ id: q.id, path: f.path, first: f.first, living: f.living, why }); };
