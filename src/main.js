import * as R from './rules.js';
import { Scene } from './scene.js';
import { audio, sfx, setMusic, setMuted, isMuted } from './sound.js';

const $ = s => document.querySelector(s), ui = $('#ui');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ba2-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ba2-' + k, JSON.stringify(v)); } catch {} } };
const scene = new Scene($('#c'));
const LEVELS = ['Easy', 'Normal', 'Hard'];
const CHAPTERS = [
  { foe: 'Ensign Squeak', face: '🐭', skill: 0, intro: 'Admiral Mallard wants to pull the PLUG. No more bath time. Ever. First you have to get past his lookout.', taunt: 'Squeak! You will never find my teeny boats!', win: 'Squeak drops a soggy map. “Mallard is heading for the drain…”' },
  { foe: 'Captain Loofah', face: '🧽', skill: 0, intro: 'Captain Loofah guards the Soap Dish Straits. She is rough on the outside and rougher on the inside.', taunt: 'I am going to scrub you off the map.', win: 'Loofah confesses: the plug chain is guarded by three loyal captains.' },
  { foe: 'Sir Shampoo', face: '🧴', skill: 1, intro: 'Sir Shampoo rules the Bubble Banks. No more tears, he promises. He is lying.', taunt: 'Lather. Rinse. SURRENDER.', win: '“He made me do it,” sniffs Shampoo. “He promised me a shelf with a view.”' },
  { foe: 'The Kraken Sponge', face: '🐙', skill: 1, intro: 'Something with eight arms and a wind-up key waits in the deep end.', taunt: 'BLUB. BLUB BLUB. (This is very threatening.)', win: 'The Kraken winds down. The path to Mallard is open. The water is already gurgling.' },
  { foe: 'Admiral Mallard', face: '🦆', skill: 2, intro: 'The plug chain is in his bill. Sink his fleet before the tub runs dry!', taunt: 'Quack. When I pull this plug, bath time ends FOREVER.', win: 'Mallard lets go of the chain. “I only wanted a bath to myself…” You scoot over. The tub is saved!' },
];
let G = null, cur = [4, 4], dir = 'h', busy = false, menuKey = 0;
const opt = Object.assign({ level: 0, mate: true }, store.get('opt', {}));
const wait = ms => new Promise(r => setTimeout(r, ms));
const me = () => G.sides[G.turn], foe = () => G.sides[1 - G.turn];
const isCPU = p => G.mode !== 'versus' && p === 1;

/* ---------- screens ---------- */
function panel(html, cls = '') {
  ui.innerHTML = `<div class="shade ${cls}"><div class="card">${html}</div></div>`; menuKey = 0; focusMenu(0); layout();
}
const btns = () => [...ui.querySelectorAll('button:not([disabled])')];
function focusMenu(d) {
  const b = btns(); if (!b.length) return; menuKey = (menuKey + d + b.length) % b.length;
  b.forEach((x, i) => x.classList.toggle('focus', i === menuKey));
  b[menuKey].scrollIntoView?.({ block: 'nearest' });
}
function on(map) { ui.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { audio(); sfx('click'); map[b.dataset.a]?.(b); })); }
function title() {
  G = null; setMusic('menu'); demo();
  const done = store.get('chapter', 0);
  panel(`<h1>Bathtub<br><span>Admirals</span></h1><p class="tag">The War for the Drain</p>
    <button class="big" data-a="story">📖 Story${done && done < 5 ? ` · Chapter ${done + 1}` : ''}</button>
    <button data-a="coop">🤝 Story for two (co-op)</button>
    <button data-a="quick">🤖 Quick battle vs computer</button>
    <button data-a="versus">⚔️ Two players, head to head</button>
    <div class="row"><button data-a="level">Level: ${LEVELS[opt.level]}</button><button data-a="mate">First Mate: ${opt.mate ? 'On' : 'Off'}</button></div>
    <div class="row"><button data-a="help">How to play</button><button data-a="full">⛶ Full screen</button><button data-a="mute">${isMuted() ? '🔇' : '🔊'} Sound</button></div>`, 'title');
  on({
    story: () => chapter(done >= 5 ? 0 : done, 'story'), coop: () => chapter(done >= 5 ? 0 : done, 'coop'),
    quick: () => start('cpu'), versus: () => start('versus'),
    level: () => { opt.level = (opt.level + 1) % 3; store.set('opt', opt); title(); focusMenu(4); },
    mate: () => { opt.mate = !opt.mate; store.set('opt', opt); title(); focusMenu(5); },
    help, full, mute: () => { setMuted(!isMuted()); title(); },
  });
}
function help() {
  panel(`<h2>How to play</h2><ol>
    <li>Hide your five bath toys. Tap a square to place; <b>Turn</b> to rotate.</li>
    <li>Take turns lobbing shots. Flames are hits, bubbles are misses. Sink all five to win.</li>
    <li>Hits and misses fill your <b>Suds</b> meter. Spend it on power-ups.</li>
    <li><b>First Mate Pip</b> circles a good square and, every third turn, takes a free shot.</li></ol>
    <p class="keys"><b>Xbox:</b> stick / D-pad aim · A fire · B back · X turn boat · LB RB pick power-up · Start menu<br><b>Keys:</b> arrows · Enter · R turn · 1 2 3 power-ups · Esc menu</p>
    <button class="big" data-a="back">Got it</button>`);
  on({ back: title });
}
function full() {
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  const blocked = () => toast('Full screen is blocked in this preview. Open the game in your browser.');
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else if (f) f.call(d)?.catch(blocked); else toast('On iPhone: Share, then “Add to Home Screen” for full screen');
}
function demo() {
  const s = R.newSide(); R.autoPlace(s); scene.show(s, true); scene.aim([]);
}
function story(face, name, text, label, next) {
  panel(`<div class="face">${face}</div><h3>${name}</h3><p class="say">${text}</p><button class="big" data-a="go">${label}</button><button data-a="menu">Menu</button>`);
  on({ go: next, menu: title });
}
function chapter(i, mode) {
  const ch = CHAPTERS[i];
  story(ch.face, `Chapter ${i + 1} of 5 · ${ch.foe}`, ch.intro, 'To the tub!', () => story(ch.face, ch.foe, `“${ch.taunt}”`, 'Hide your boats', () => start(mode, i)));
}
function start(mode, ch = null) {
  G = { mode, ch, turn: 0, sides: [R.newSide(), R.newSide()], phase: 'place', power: null, names: mode === 'versus' ? ['Admiral Blue', 'Admiral Pink'] : [mode === 'coop' ? 'Your crew' : 'You', ch == null ? 'Computer' : CHAPTERS[ch].foe] };
  G.skill = ch == null ? opt.level : Math.max(0, Math.min(2, CHAPTERS[ch].skill + opt.level - 1));
  if (mode !== 'versus') R.autoPlace(G.sides[1]);
  setMusic('battle'); placing(0);
}

/* ---------- hiding boats ---------- */
function placing(p) {
  G.turn = p; G.phase = 'place'; dir = 'h'; cur = [4, 4]; scene.show(me(), true); hud(); aim();
}
const nextShip = () => me().ships.find(s => !s.placed);
function placeAt(r, c) {
  const s = nextShip();
  if (!s) return;
  if (!R.canPlace(me(), s, r, c, dir)) { sfx('no'); return toast('That boat won’t fit there'); }
  Object.assign(s, { r, c, dir, placed: true }); sfx('plop'); scene.show(me(), true); scene.splash(r, c, false, .7); hud(); aim();
}
function turnBoat() { dir = dir === 'h' ? 'v' : 'h'; sfx('click'); aim(); }
function shuffle() { R.autoPlace(me()); sfx('plop'); scene.show(me(), true); hud(); aim(); }
function ready() {
  if (nextShip()) return;
  if (G.mode === 'versus') { if (G.turn === 0) return curtain(1, () => placing(1)); return curtain(0, () => turn(0)); }
  turn(0);
}
function curtain(p, next) {
  G.phase = 'curtain'; scene.clear(scene.boats); scene.aim([]);
  panel(`<div class="face">🚿</div><h2>Pass to ${G.names[p]}</h2><p class="say">No peeking, ${G.names[1 - p]}!</p><button class="big" data-a="go">I’m ${G.names[p]}</button>`, 'curtain');
  on({ go: next });
}

/* ---------- battle ---------- */
async function turn(p) {
  G.turn = p; G.power = null; const t = me(), target = foe(); t.turns++;
  if (isCPU(p)) return cpuTurn();
  G.phase = 'aim'; scene.show(target, false);
  if (target.shots[cur[0]][cur[1]]) cur = R.aiPick(target, 0);
  G.hint = opt.mate && G.mode !== 'versus' ? R.aiPick(target, Math.max(1, G.skill)) : null;
  hud(); aim(); say(G.mode === 'coop' ? `Captain ${t.turns % 2 ? 1 : 2}, fire!` : G.mode === 'versus' ? `${G.names[p]}, fire!` : 'Your shot!');
}
async function shoot(r, c) {
  if (busy || G.phase !== 'aim') return;
  const t = foe(), attacker = me(), pw = G.power && R.POWERS.find(x => x.id === G.power);
  if (!pw && t.shots[r][c]) { sfx('no'); return toast('Already splashed there'); }
  busy = true; G.phase = 'anim'; scene.aim([]); G.hint = null;
  let results = [];
  if (pw) { attacker.energy -= pw.cost; G.power = null; }
  if (pw?.id === 'scout') {
    sfx('quack'); await scene.lob(r, c, 'duck');
    let n = 0;
    for (const [y, x] of R.powerCells('scout', r, c)) { if (t.shots[y][x]) continue; const has = R.shipAt(t, y, x) ? 1 : 0; n += has; t.marks.set(y * R.N + x, has); }
    scene.show(t, false); say(n ? `Scout Duck spots ${n} boat square${n > 1 ? 's' : ''} (gold rings)` : 'Scout Duck: nothing but suds');
  } else {
    const list = pw ? R.powerCells(pw.id, r, c) : [[r, c]];
    sfx(pw ? 'wave' : 'launch');
    if (pw?.id !== 'wave') await scene.lob(r, c, pw ? 'bomb' : 'ball');
    for (const [y, x] of list) {
      const res = R.fire(t, y, x); if (!res) continue; results.push(res);
      impact(res, pw ? .7 : 1); if (pw) await wait(90);
    }
    scene.show(t, false);
    if (!pw) attacker.energy += results[0].hit ? 2 : 1;
    report(results);
  }
  hud(); await wait(900);
  if (R.dead(t)) { busy = false; return over(G.turn); }
  if (opt.mate && G.mode !== 'versus' && attacker.turns % 3 === 0) {
    const [y, x] = R.aiPick(t, G.skill ? 1 : 2);
    say('🐥 Pip takes a free shot!'); sfx('quack'); await wait(500); await scene.lob(y, x, 'ball');
    const res = R.fire(t, y, x); impact(res, 1); scene.show(t, false); report([res]); hud(); await wait(900);
    if (R.dead(t)) { busy = false; return over(G.turn); }
  }
  busy = false;
  if (G.mode === 'versus') return curtain(1 - G.turn, () => turn(1 - G.turn));
  turn(1);
}
function impact(res, big) {
  scene.splash(res.r, res.c, res.hit, res.sunk ? 1.8 : big);
  sfx(res.sunk ? 'sunk' : res.hit ? 'boom' : 'splash');
  rumble(res.sunk ? 450 : res.hit ? 220 : 60, res.hit ? 1 : .2);
}
function report(list) {
  const down = list.find(x => x.sunk), hits = list.filter(x => x.hit).length;
  if (down) say(`💥 ${down.ship.name} goes GLUG!`); else if (hits) say(hits > 1 ? `${hits} direct hits!` : 'Direct hit!'); else say('Sploosh. Miss.');
}
async function cpuTurn() {
  busy = true; G.phase = 'anim'; const t = G.sides[0];
  scene.show(t, true); hud(); say(`${G.names[1]} is aiming…`); await wait(800);
  const [r, c] = R.aiPick(t, G.skill); await scene.lob(r, c, 'ball');
  const res = R.fire(t, r, c); impact(res, 1); scene.show(t, true); report([res]); hud(); await wait(1200);
  busy = false;
  if (!G) return;
  if (R.dead(t)) return over(1);
  turn(0);
}
function over(w) {
  G.phase = 'over'; scene.aim([]); setMusic('menu');
  const won = G.mode === 'versus' || w === 0, ch = G.ch == null ? null : CHAPTERS[G.ch];
  sfx(won ? 'win' : 'lose'); rumble(600, .8);
  if (won) for (let i = 0; i < 10; i++) setTimeout(() => scene.splash(Math.random() * 10 | 0, Math.random() * 10 | 0, true, 1), i * 220);
  if (ch && w === 0) store.set('chapter', G.ch + 1);
  const { mode, ch: i } = G;
  const head = ch ? (w === 0 ? (i === 4 ? '🏆 The tub is saved!' : 'Victory!') : 'Glug. Sunk.') : `${G.names[w]} ${G.names[w] === 'You' ? 'win' : 'wins'}!`;
  panel(`<div class="face">${w === 0 || mode === 'versus' ? '🏆' : '🫧'}</div><h2>${head}</h2><p class="say">${ch ? (w === 0 ? ch.win : `${ch.foe} cackles. The plug wiggles. Try again!`) : 'Rematch before the water gets cold?'}</p>
    <button class="big" data-a="next">${ch && w === 0 && i < 4 ? 'Next chapter' : 'Play again'}</button><button data-a="menu">Menu</button>`);
  on({ next: () => ch ? chapter(w === 0 ? (i + 1) % 5 : i, mode) : start(mode), menu: title });
}
function pause() {
  if (!G || busy || !['aim', 'place'].includes(G.phase)) return;
  const back = G.phase; G.phase = 'menu';
  panel(`<h2>Paused</h2><button class="big" data-a="go">Resume</button><button data-a="full">⛶ Full screen</button><button data-a="mute">${isMuted() ? '🔇' : '🔊'} Sound</button><button data-a="menu">Main menu</button>`);
  const resume = () => { G.phase = back; hud(); aim(); };
  on({ go: resume, full, mute: () => { setMuted(!isMuted()); G.phase = back; pause(); }, menu: title });
}

/* ---------- HUD & aiming ---------- */
function mini(side, reveal) {
  let h = '';
  for (let r = 0; r < R.N; r++) for (let c = 0; c < R.N; c++) {
    const s = side.shots[r][c], boat = reveal && R.shipAt(side, r, c);
    h += `<i class="${s === 2 ? 'h' : s === 1 ? 'm' : boat ? 'b' : ''}"></i>`;
  }
  return `<div class="mini">${h}</div>`;
}
const fleet = side => side.ships.map(s => `<em class="${R.sunk(s) ? 'x' : ''}" title="${s.name}">${{ banana: '🍌', pizza: '🍕', tug: '🚢', flamingo: '🦩', duck: '🦆' }[s.id]}</em>`).join('');
function hud() {
  if (!G) return;
  const p = G.turn;
  if (G.phase === 'place') {
    const s = nextShip();
    ui.innerHTML = `<div class="top"><button data-a="menu">☰</button><button data-a="full" aria-label="Full screen">⛶</button><div class="msg">${G.mode === 'versus' ? G.names[p] + ': ' : ''}${s ? `Place the <b>${s.name}</b> (${s.len})` : 'Fleet hidden. Ready?'}</div></div>
      <div class="bottom"><button data-a="turn">⟳ Turn</button><button data-a="shuffle">🎲 Shuffle</button><button data-a="clear">Clear</button><button class="big" data-a="ready" ${s ? 'disabled' : ''}>Ready!</button></div>`;
    on({ menu: pause, full, turn: turnBoat, shuffle, clear: () => { me().ships.forEach(x => x.placed = false); scene.show(me(), true); hud(); aim(); }, ready });
  } else {
    const viewCpu = isCPU(p), a = G.sides[viewCpu ? 0 : p], t = G.sides[viewCpu ? 1 : 1 - p];
    ui.innerHTML = `<div class="top"><button data-a="menu">☰</button><button data-a="full" aria-label="Full screen">⛶</button><div class="msg">${viewCpu ? 'Your waters' : (G.mode === 'versus' ? G.names[1 - p] + '’s waters' : 'Enemy waters')}</div><div class="fleet">${fleet(t)}</div></div>
      <div class="own">${viewCpu ? '' : `<small>Your fleet</small>${mini(a, true)}`}</div>
      <div class="bottom"><div class="suds">Suds <b>${a.energy}</b></div>${R.POWERS.map((x, i) => `<button data-a="p${i}" class="pw ${G.power === x.id ? 'on' : ''}" ${a.energy < x.cost || viewCpu ? 'disabled' : ''} title="${x.help}">${['🐤', '🧼', '🌊'][i]} ${x.name}<small>${x.cost}</small></button>`).join('')}</div>`;
    on({ menu: pause, full, p0: () => power(0), p1: () => power(1), p2: () => power(2) });
  }
  layout();
}
function power(i) {
  const x = R.POWERS[i]; if (G.phase !== 'aim' || me().energy < x.cost) return sfx('no');
  G.power = G.power === x.id ? null : x.id; hud(); aim(); if (G.power) say(`${x.name}: ${x.help}. Pick a square.`);
}
function cyclePower(d) {
  const can = R.POWERS.filter(x => me().energy >= x.cost).map(x => x.id); if (!can.length) return toast('Not enough Suds yet');
  const list = [null, ...can]; G.power = list[(list.indexOf(G.power) + d + list.length) % list.length]; sfx('click'); hud(); aim();
}
function aim() {
  if (!G) return;
  const [r, c] = cur;
  if (G.phase === 'place') {
    const s = nextShip(); if (!s) return scene.aim([]);
    const ok = R.canPlace(me(), s, r, c, dir);
    scene.aim(R.cells({ r, c, dir, len: s.len }).filter(([y, x]) => R.inB(y, x)).map(([y, x]) => [y, x, ok]), 0x7dff9a);
  } else if (G.phase === 'aim') {
    const list = G.power ? R.powerCells(G.power, r, c) : [[r, c]];
    if (G.hint && !G.power && (G.hint[0] !== r || G.hint[1] !== c)) list.push([...G.hint]);
    scene.aim(list, G.power ? 0xd69bff : 0xffffff);
    $('#pip').hidden = !G.hint;
  }
}
function say(t) { const m = ui.querySelector('.msg'); if (m) m.textContent = t; }
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2200); }

/* ---------- input ---------- */
function move(dr, dc) { cur = [(cur[0] + dr + R.N) % R.N, (cur[1] + dc + R.N) % R.N]; sfx('tick'); aim(); }
const act = () => G.phase === 'place' ? (nextShip() ? placeAt(...cur) : ready()) : shoot(...cur);
const inGame = () => G && (G.phase === 'place' || G.phase === 'aim');
function command(k) {
  audio();
  if (ui.querySelector('.card')) {
    if (k === 'up' || k === 'left') focusMenu(-1); else if (k === 'down' || k === 'right') focusMenu(1);
    else if (k === 'a') btns()[menuKey]?.click(); else if (k === 'b' || k === 'start') ui.querySelector('[data-a=back],[data-a=go]')?.click();
    return;
  }
  if (!inGame()) return;
  if (k === 'up') move(-1, 0); else if (k === 'down') move(1, 0); else if (k === 'left') move(0, -1); else if (k === 'right') move(0, 1);
  else if (k === 'a') act(); else if (k === 'start') pause();
  else if (G.phase === 'place') { if (k === 'x' || k === 'rb' || k === 'lb') turnBoat(); else if (k === 'y') shuffle(); }
  else if (k === 'rb') cyclePower(1); else if (k === 'lb') cyclePower(-1); else if (k === 'b' && G.power) { G.power = null; hud(); aim(); }
}
addEventListener('keydown', e => {
  const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'a', ' ': 'a', Escape: 'start', Backspace: 'b', r: 'x', R: 'x' }[e.key];
  if (/^[123]$/.test(e.key) && inGame() && G.phase === 'aim') return power(e.key - 1);
  if (k) { e.preventDefault(); if (!e.repeat || k.length > 1) command(k); }
});
const cv = $('#c');
let downAt = null;
cv.addEventListener('pointermove', e => { if (!inGame() || busy) return; const h = scene.pick(e.clientX, e.clientY); if (h) { cur = h; aim(); } });
cv.addEventListener('pointerdown', e => { audio(); downAt = scene.pick(e.clientX, e.clientY); if (downAt && inGame() && !busy) { cur = downAt; aim(); } });
cv.addEventListener('pointerup', e => { if (e.button === 0 && inGame() && !busy && scene.pick(e.clientX, e.clientY)) { cur = scene.pick(e.clientX, e.clientY); act(); } });
cv.addEventListener('contextmenu', e => { e.preventDefault(); if (G?.phase === 'place') turnBoat(); });

/* Gamepads. Head to head: pad 1 is Blue, pad 2 is Pink (one pad can be passed around). Co-op: captains alternate. */
const held = {};
/* Some preview windows block controllers, and asking then throws. */
const getPads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(Boolean); } catch { return []; } };
function seat() {
  const pads = getPads();
  if (pads.length < 2 || !G || ui.querySelector('.title')) return pads;
  if (G.mode === 'versus') return [pads[G.phase === 'curtain' ? 0 : G.turn], ...(G.phase === 'curtain' ? [pads[1]] : [])];
  if (G.mode === 'coop' && G.phase === 'aim') return [pads[me().turns % 2 ? 0 : 1]];
  return pads;
}
function rumble(ms, s) {
  for (const p of getPads()) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }).catch(() => {});
  if (ms > 100) try { navigator.vibrate?.(ms / 3); } catch {}
}
function poll(now) {
  for (const p of seat()) {
    const b = i => p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0;
    const map = { a: b(0), b: b(1), x: b(2), y: b(3), lb: b(4), rb: b(5), start: b(9), up: b(12) || y < -.55, down: b(13) || y > .55, left: b(14) || x < -.55, right: b(15) || x > .55 };
    for (const [k, v] of Object.entries(map)) {
      const id = p.index + k;
      if (!v) { delete held[id]; continue; }
      const repeat = ['up', 'down', 'left', 'right'].includes(k);
      if (!held[id]) { held[id] = now + 320; command(k); } else if (repeat && now > held[id]) { held[id] = now + 130; command(k); }
    }
  }
}

/* ---------- loop ---------- */
function layout() {
  const top = ui.querySelector('.top'), bot = ui.querySelector('.bottom');
  scene.resize(innerWidth, innerHeight, top ? top.getBoundingClientRect().bottom : 0, bot ? innerHeight - bot.getBoundingClientRect().top : 0);
  $('#pip').hidden = true;
}
addEventListener('resize', layout);
let last = performance.now();
function loop(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  requestAnimationFrame(loop); poll(now); scene.tick(dt);
}
layout(); title(); requestAnimationFrame(loop);
window.BA = { get G() { return G; }, shoot, get busy() { return busy; } };
