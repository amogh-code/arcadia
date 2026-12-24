// Where every room is. One plan for wide screens, one for tall ones. Metres, floor height y, the ground is y = 0.
export const ROOMS = ['out', 'farm0', 'farm1', 'farm2', 'farm3', 'farm4', 'farm5', 'kitchen', 'bunks', 'commons', 'clinic', 'workshop', 'store', 'power', 'air', 'water', 'lift'];
export const ID = Object.fromEntries(ROOMS.map((r, i) => [r, i]));
export const DEPTH = 7;
const R = (x0, x1, y, h) => ({ x0, x1, x: (x0 + x1) / 2, w: x1 - x0, y, h });
export const WIDE = {
  name: 'wide', half: 39, top: 19, bottom: -21, ice: -21.4, lift: [-3.6, -1],
  rooms: {
    farm0: R(-39, -28, -7.7, 5), farm1: R(-27.2, -16.2, -7.7, 5), farm2: R(-15.4, -4.4, -7.7, 5), kitchen: R(-.2, 18.6, -7.7, 5), bunks: R(19.4, 39, -7.7, 5),
    farm3: R(-39, -28, -13.6, 5), farm4: R(-27.2, -16.2, -13.6, 5), farm5: R(-15.4, -4.4, -13.6, 5), commons: R(-.2, 17.4, -13.6, 5), clinic: R(18.2, 27, -13.6, 5), workshop: R(27.8, 39, -13.6, 5),
    store: R(-39, -22.8, -19.5, 5), power: R(-22, -4.4, -19.5, 5), air: R(-.2, 18, -19.5, 5), water: R(18.8, 39, -19.5, 5), lift: R(-3.6, -1, -19.5, 21.5),
  },
};
const row = i => -7 - i * 5, L = i => R(-12.6, -2.2, row(i), 4.2), Q = i => R(2.2, 12.6, row(i), 4.2);
export const TALL = {
  name: 'tall', half: 12.9, top: 11, bottom: -37.8, ice: -38.6, lift: [-1.4, 1.4],
  rooms: {
    farm0: L(0), farm1: Q(0), farm2: L(1), farm3: Q(1), farm4: L(2), farm5: Q(2), kitchen: L(3), bunks: Q(3),
    commons: L(4), workshop: Q(4), clinic: L(5), store: Q(5), power: L(6), air: Q(6), water: Q(6), lift: R(-1.4, 1.4, row(6), 39.2),
  },
};
TALL.rooms.power = R(-12.6, -7.4, row(6), 4.2); TALL.rooms.air = R(-6.6, -2.2, row(6), 4.2);
