// The storm chapter always starts from the same colony, so what you learn is about timing and not about luck.
import * as E from './engine.js';
export const HIT = 200, LAST = 600, CUTS = [...Array.from({ length: 21 }, (_, i) => 200 + i * 10), 999];
let kept;
export function stormStart() {
  if (!kept) { const s = E.create({ calm: true, foodDays: 50 }); while (E.sol(s) < 198.5) E.step(s); s.calm = false; s.dust = .5; s.log = []; s.events = [{ day: HIT, type: 'storm', tau: 9.5 }]; kept = s; }
  return E.clone(kept);
}
