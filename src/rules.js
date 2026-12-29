export const N = 10;
export const SHIPS = [
  { id: 'banana', name: 'Banana Boat', len: 5 },
  { id: 'pizza', name: 'Pizza Raft', len: 4 },
  { id: 'tug', name: 'Toy Tugboat', len: 3 },
  { id: 'flamingo', name: 'Flamingo Floatie', len: 3 },
  { id: 'duck', name: 'Rubber Ducky', len: 2 },
];
export const POWERS = [
  { id: 'scout', name: 'Scout Duck', cost: 4, help: 'Peek at a 3×3 patch' },
  { id: 'bomb', name: 'Soap Bomb', cost: 6, help: 'Blast a plus of 5 squares' },
  { id: 'wave', name: 'Tidal Wave', cost: 9, help: 'Sweep a whole row' },
];
export const inB = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
export const cells = s => Array.from({ length: s.len }, (_, i) => s.dir === 'h' ? [s.r, s.c + i] : [s.r + i, s.c]);
export const newSide = () => ({
  ships: SHIPS.map(s => ({ ...s, r: -1, c: -1, dir: 'h', placed: false, hits: 0 })),
  shots: Array.from({ length: N }, () => Array(N).fill(0)), // shots received: 0 none, 1 miss, 2 hit
  energy: 0, marks: new Map(), turns: 0,
});
export const shipAt = (side, r, c) => side.ships.find(s => s.placed && cells(s).some(([y, x]) => y === r && x === c));
export const canPlace = (side, ship, r, c, dir) => cells({ r, c, dir, len: ship.len })
  .every(([y, x]) => { if (!inB(y, x)) return false; const o = shipAt(side, y, x); return !o || o === ship; });
export function autoPlace(side, rnd = Math.random) {
  side.ships.forEach(s => s.placed = false);
  for (const s of side.ships) {
    let r, c, dir;
    do { r = rnd() * N | 0; c = rnd() * N | 0; dir = rnd() < .5 ? 'h' : 'v'; } while (!canPlace(side, s, r, c, dir));
    Object.assign(s, { r, c, dir, placed: true });
  }
}
export const sunk = s => s.hits >= s.len;
export const dead = side => side.ships.every(sunk);
export function fire(side, r, c) {
  if (!inB(r, c) || side.shots[r][c]) return null;
  const s = shipAt(side, r, c);
  side.shots[r][c] = s ? 2 : 1;
  if (s) s.hits++;
  return { r, c, hit: !!s, ship: s, sunk: !!s && sunk(s) };
}
export function powerCells(id, r, c) {
  if (id === 'wave') return Array.from({ length: N }, (_, x) => [r, x]);
  if (id === 'bomb') return [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => inB(y, x));
  const out = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (inB(y, x)) out.push([y, x]);
  return out;
}
/* skill 0: mostly random. 1: chases hits. 2: probability map. Never reads hidden boats. */
export function aiPick(side, skill, rnd = Math.random) {
  const open = []; const wounded = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!side.shots[r][c]) open.push([r, c]);
    else if (side.shots[r][c] === 2 && !sunk(shipAt(side, r, c))) wounded.push([r, c]);
  }
  const pick = a => a[rnd() * a.length | 0];
  if (skill === 0 && (!wounded.length || rnd() < .55)) return pick(open);
  const score = new Map(); const k = (r, c) => r * N + c;
  const left = side.ships.filter(s => !sunk(s));
  if (skill < 2) {
    for (const [r, c] of wounded) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const y = r + dr, x = c + dc; if (!inB(y, x) || side.shots[y][x]) continue;
      const by = r - dr, bx = c - dc;
      const line = inB(by, bx) && side.shots[by][bx] === 2;
      score.set(k(y, x), (score.get(k(y, x)) || 0) + (line ? 5 : 1));
    }
  } else {
    for (const s of left) for (const dir of ['h', 'v']) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cs = cells({ r, c, dir, len: s.len });
      if (!cs.every(([y, x]) => inB(y, x) && (side.shots[y][x] === 0 || wounded.some(w => w[0] === y && w[1] === x)))) continue;
      const touch = cs.filter(([y, x]) => side.shots[y][x] === 2).length;
      for (const [y, x] of cs) if (!side.shots[y][x]) score.set(k(y, x), (score.get(k(y, x)) || 0) + 1 + touch * 30);
    }
  }
  if (!score.size) { const par = open.filter(([r, c]) => (r + c) % 2 === 0); return pick(skill && par.length ? par : open); }
  const best = Math.max(...score.values());
  return pick(open.filter(([r, c]) => score.get(k(r, c)) === best));
}
