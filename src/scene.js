import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { N, cells, sunk } from './rules.js';

const V = THREE.Vector3;
export const cellPos = (r, c) => new V(c - 4.5, 0, r - 4.5);
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .28, clearcoat: .8, clearcoatRoughness: .2, ...o });
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 28, 20).scale(sx, sy, sz);
const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V(...p))), 32, r, 14);

export function duckModel(color = 0xffd21f, scale = 1) {
  const g = new THREE.Group(), y = mat(color), o = mat(0xff7a1a), k = mat(0x111418);
  add(g, ball(.55, 1.35, .72, .85), y, -.1, .25, 0);
  add(g, new THREE.ConeGeometry(.22, .5, 20).rotateZ(1.0), y, -.82, .5, 0);
  add(g, ball(.36), y, .38, .82, 0);
  add(g, ball(.17, 1.25, .45, 1), o, .76, .76, 0);
  for (const s of [-1, 1]) { add(g, ball(.055), k, .65, .93, s * .2); add(g, ball(.26, 1.5, .6, .4), y, -.2, .34, s * .43); }
  g.scale.setScalar(scale); return g;
}
function hull(len, color) {
  const h = len / 2 - .08, s = new THREE.Shape();
  s.moveTo(-h, -.3); s.lineTo(h - .5, -.34); s.quadraticCurveTo(h, -.2, h, 0); s.quadraticCurveTo(h, .2, h - .5, .34); s.lineTo(-h, .3); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4 }).rotateX(Math.PI / 2);
  const g = new THREE.Group(); add(g, geo, mat(color), 0, .32, 0); return g;
}
/* every boat is built along +x, centred, `len` squares long */
export function boatModel(id, len) {
  const g = new THREE.Group();
  if (id === 'banana') {
    const h = len / 2 - .15;
    add(g, tube([[-h, .55, 0], [-h * .6, .2, 0], [0, .1, 0], [h * .6, .2, 0], [h, .55, 0]], .34), mat(0xffd83a));
    for (const x of [-h, h]) add(g, ball(.18), mat(0x5a3b14), x, .58, 0);
    for (let i = -1; i <= 1; i++) { add(g, ball(.17), mat([0x2f7df6, 0xe8415a, 0x37b36b][i + 1]), i * .85, .66, 0); add(g, ball(.14), mat(0xf2c39a), i * .85, .92, 0); }
  } else if (id === 'pizza') {
    const s = new THREE.Shape(), h = len / 2 - .1; s.moveTo(h, 0); s.lineTo(-h, .46); s.quadraticCurveTo(-h - .2, 0, -h, -.46); s.closePath();
    add(g, new THREE.ExtrudeGeometry(s, { depth: .14, bevelSize: .05, bevelThickness: .05 }).rotateX(Math.PI / 2), mat(0xf6c453), 0, .26, 0);
    add(g, tube([[-h, .3, .44], [-h - .12, .32, 0], [-h, .3, -.44]], .13), mat(0xb9722c, { roughness: .6 }));
    [[-1.2, .18], [-.7, -.2], [0, .08], [.6, -.06], [-1.4, -.22]].forEach(([x, z]) => add(g, new THREE.CylinderGeometry(.14, .14, .07, 20), mat(0xc92f2a), x, .34, z));
    add(g, new THREE.CylinderGeometry(.025, .025, .9), mat(0xdddddd), -.2, .75, 0); add(g, new THREE.PlaneGeometry(.5, .3), mat(0x2fa84f, { side: 2 }), .08, 1.02, 0);
  } else if (id === 'tug') {
    const t = hull(len, 0xd8343b); g.add(t);
    add(g, new RoundedBoxGeometry(1.1, .42, .5, 4, .08), mat(0xffffff), -.25, .55, 0);
    add(g, new RoundedBoxGeometry(.6, .32, .42, 4, .07), mat(0x2f7df6), -.15, .9, 0);
    add(g, new THREE.CylinderGeometry(.13, .15, .5, 20), mat(0x222a36), -.65, 1.0, 0);
    for (const x of [.55, -.9]) for (const z of [-.36, .36]) add(g, new THREE.TorusGeometry(.12, .045, 10, 20), mat(0x1c1c1c), x, .2, z);
  } else if (id === 'flamingo') {
    const p = mat(0xff5fa2);
    add(g, new THREE.TorusGeometry(.62, .25, 18, 36).rotateX(Math.PI / 2).scale(1.55, 1, .58), p, -.2, .25, 0);
    add(g, tube([[.55, .3, 0], [1.0, .7, 0], [.7, 1.15, 0], [1.0, 1.45, 0]], .13), p);
    add(g, ball(.21), p, 1.04, 1.47, 0); add(g, new THREE.ConeGeometry(.1, .32, 14).rotateZ(-2.1), mat(0x20242c), 1.28, 1.36, 0);
    for (const s of [-1, 1]) add(g, ball(.04), mat(0x111111), 1.12, 1.54, s * .15);
  } else g.add(duckModel(0xffd21f, 1.05));
  return g;
}

export class Scene {
  constructor(canvas) {
    const R = this.r = new THREE.WebGLRenderer({ canvas, antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .72;
    const S = this.s = new THREE.Scene(); S.background = new THREE.Color(0x1d5874);
    S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
    this.cam = new THREE.PerspectiveCamera(42, 1, .1, 200);
    const sun = this.sun = new THREE.DirectionalLight(0xffe6b8, 2.1); sun.position.set(-7, 14, 6); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sun.shadow.bias = -.0005;
    S.add(sun, new THREE.HemisphereLight(0xcdeeff, 0x8a6a50, .5));
    this.room(); this.tub(); this.water(); this.drain();
    this.boats = new THREE.Group(); this.pegs = new THREE.Group(); this.fx = new THREE.Group(); S.add(this.boats, this.pegs, this.fx);
    this.cursor = new THREE.Group(); S.add(this.cursor);
    this.parts = []; this.tweens = []; this.t = 0; this.shake = 0; this.ray = new THREE.Raycaster();
    this.top = 0; this.bottom = 0;
  }
  room() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#3f8fa3'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#d9eef0'; x.lineWidth = 7;
    for (let i = 0; i <= 256; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(18, 18); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    add(this.s, new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), mat(0xffffff, { map: tx }), 0, -2.6, 0);
    const d = duckModel(0x6fe0c8, 1.6); d.position.set(-9.5, -2.4, -7); d.rotation.y = -.7; this.s.add(d);
    add(this.s, new THREE.CylinderGeometry(.7, .8, 3, 30), mat(0xa66cff), 9.4, -1, -6.5);
    add(this.s, new THREE.CylinderGeometry(.35, .35, .6, 20), mat(0xffffff), 9.4, .8, -6.5);
  }
  tub() {
    const rr = (p, w, h, r) => { p.moveTo(-w + r, -h); p.lineTo(w - r, -h); p.quadraticCurveTo(w, -h, w, -h + r); p.lineTo(w, h - r); p.quadraticCurveTo(w, h, w - r, h); p.lineTo(-w + r, h); p.quadraticCurveTo(-w, h, -w, h - r); p.lineTo(-w, -h + r); p.quadraticCurveTo(-w, -h, -w + r, -h); return p; };
    const s = rr(new THREE.Shape(), 6.3, 6.3, 2); s.holes.push(rr(new THREE.Path(), 5.4, 5.4, 1.3));
    const porcelain = mat(0xfdfdfb, { roughness: .12 });
    add(this.s, new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelSize: .28, bevelThickness: .28, bevelSegments: 8, curveSegments: 20 }).rotateX(-Math.PI / 2), porcelain, 0, -2.2, 0);
    add(this.s, new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), mat(0x0d5f7d), 0, -1.5, 0);
    const chrome = mat(0xdfe6ee, { metalness: 1, roughness: .12 });
    add(this.s, tube([[0, .8, -6.1], [0, 2.3, -6.1], [0, 2.5, -5.4], [0, 2.0, -5.0]], .26), chrome);
    for (const sx of [-1, 1]) { add(this.s, new THREE.CylinderGeometry(.18, .22, .7, 20), chrome, sx * 1.3, .9, -6.0); add(this.s, ball(.3, 1, .6, 1), mat(sx < 0 ? 0xe8415a : 0x2f7df6), sx * 1.3, 1.35, -6.0); }
  }
  water() {
    const geo = new THREE.PlaneGeometry(10.9, 10.9, 90, 90).rotateX(-Math.PI / 2);
    const m = new THREE.MeshPhysicalMaterial({ color: 0x0b84ad, roughness: .08, metalness: 0, transparent: true, opacity: .82, envMapIntensity: .3 });
    this.uT = { value: 0 };
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = this.uT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `
        float a=position.x*1.7+uT*1.6, b=position.z*2.3+uT*1.2, d=(position.x+position.z)*3.1-uT*2.1;
        vec3 objectNormal=normalize(vec3(-(cos(a)*1.7*.035+cos(d)*3.1*.015),1.,-(cos(b)*2.3*.03+cos(d)*3.1*.015)));`)
        .replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.y+=sin(a)*.035+sin(b)*.03+sin(d)*.015;');
    };
    this.sea = add(this.s, geo, m); this.sea.castShadow = false;
    const pts = [];
    for (let i = 0; i <= N; i++) { const p = i - 5; pts.push(-5, 0, p, 5, 0, p, p, 0, -5, p, 0, 5); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6 })); lines.position.y = .1; this.s.add(lines);
    const foam = new THREE.InstancedMesh(ball(1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .35, transmission: 0 }), 260), o = new THREE.Object3D();
    for (let i = 0; i < 260; i++) {
      const side = i % 4, u = (Math.random() - .5) * 10.6, e = 5.22 + Math.random() * .18, big = (Math.abs(u) > 4 ? .3 : .12) * (.4 + Math.random());
      o.position.set(side < 2 ? u : (side === 2 ? e : -e), .02, side < 2 ? (side ? e : -e) : u); o.scale.setScalar(Math.min(big, .24)); o.updateMatrix(); foam.setMatrixAt(i, o.matrix);
    }
    this.s.add(foam);
  }
  drain() {
    this.plug = new THREE.Group();
    add(this.plug, new THREE.CylinderGeometry(.34, .28, .3, 24), mat(0x2b2f38));
    add(this.plug, new THREE.TorusGeometry(.18, .05, 10, 24), mat(0xdfe6ee, { metalness: 1 }), 0, .3, 0);
    this.plug.position.set(6.35, .65, 5.2); this.s.add(this.plug);
  }
  clear(g) { while (g.children.length) g.remove(g.children[0]); }
  /* show one player's waters. reveal: draw unsunk boats too */
  show(side, reveal) {
    this.clear(this.boats); this.clear(this.pegs);
    for (const s of side.ships) {
      if (!s.placed || !(reveal || sunk(s))) continue;
      this.boats.add(this.boatAt(s, sunk(s)));
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (side.shots[r][c]) this.peg(r, c, side.shots[r][c] === 2);
    for (const [k, n] of side.marks) { const r = k / N | 0, c = k % N; if (!side.shots[r][c]) this.mark(r, c, n); }
  }
  boatAt(s, isSunk) {
    const b = boatModel(s.id, s.len), cs = cells(s), a = cellPos(...cs[0]), z = cellPos(...cs[cs.length - 1]);
    b.position.copy(a.add(z).multiplyScalar(.5)); b.rotation.y = s.dir === 'h' ? 0 : -Math.PI / 2;
    b.userData = { bob: Math.random() * 6, sunk: isSunk, id: s.id };
    return b;
  }
  peg(r, c, hit) {
    const g = new THREE.Group(); g.position.copy(cellPos(r, c));
    if (hit) {
      const f = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
      add(g, new THREE.TorusGeometry(.3, .09, 10, 24).rotateX(Math.PI / 2), mat(0xe8252f), 0, .16, 0);
      const fl = add(g, new THREE.ConeGeometry(.19, .6, 12), f, 0, .5, 0); add(g, new THREE.ConeGeometry(.1, .36, 10), new THREE.MeshBasicMaterial({ color: 0xffe14a }), 0, .44, 0);
      g.userData.flame = fl;
    } else {
      for (const [x, z, s] of [[0, 0, .2], [.22, .1, .11], [-.15, .18, .09]]) add(g, ball(s), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: .05 }), x, .12, z);
    }
    this.pegs.add(g);
  }
  mark(r, c, n) {
    const g = new THREE.Group(); g.position.copy(cellPos(r, c));
    add(g, new THREE.TorusGeometry(.36, .04, 8, 30).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: n ? 0xffe14a : 0x44506a }), 0, .16, 0);
    this.pegs.add(g);
  }
  /* list: [[r,c,ok]] highlighted squares */
  aim(list, color = 0xffffff) {
    const key = JSON.stringify([list, color]); if (key === this.aimKey) return; this.aimKey = key;
    this.clear(this.cursor);
    for (const [r, c, ok = true] of list) {
      const m = new THREE.MeshBasicMaterial({ color: ok ? color : 0xff3050, transparent: true, opacity: .55, depthWrite: false });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(.92, .92).rotateX(-Math.PI / 2), m); q.position.copy(cellPos(r, c)).setY(.13); this.cursor.add(q);
    }
  }
  pick(x, y) {
    const b = this.r.domElement.getBoundingClientRect();
    this.ray.setFromCamera({ x: (x - b.left) / b.width * 2 - 1, y: -(y - b.top) / b.height * 2 + 1 }, this.cam);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new V(0, 1, 0), -.1), new V()); if (!p) return null;
    const r = Math.floor(p.z + 5), c = Math.floor(p.x + 5); return r >= 0 && c >= 0 && r < N && c < N ? [r, c] : null;
  }
  tween(dur, fn) { return new Promise(done => this.tweens.push({ t: 0, dur, fn, done })); }
  async lob(r, c, kind) {
    const to = cellPos(r, c), from = new V((Math.random() - .5) * 6, 5, 9);
    const p = kind === 'duck' ? duckModel(0xffd21f, .6) : new THREE.Mesh(ball(kind === 'bomb' ? .4 : .22), mat(kind === 'bomb' ? 0xd9a6ff : 0x2b2f38));
    this.fx.add(p);
    await this.tween(.6, k => { p.position.lerpVectors(from, to, k); p.position.y += Math.sin(k * Math.PI) * 3.2; p.rotation.x += .2; p.rotation.y += .1; });
    this.fx.remove(p);
  }
  splash(r, c, hit, big = 1) {
    const at = cellPos(r, c), cols = hit ? [0xff4a1f, 0xffc21f, 0xfff1a0, 0x555560] : [0xffffff, 0xbdeeff, 0x7fd6ee];
    for (let i = 0; i < (hit ? 44 : 30) * big; i++) {
      const m = new THREE.Mesh(ball(.05 + Math.random() * .1), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      m.position.copy(at); this.fx.add(m);
      const a = Math.random() * 6.283, s = Math.random() * 2.6 * big;
      this.parts.push({ m, v: new V(Math.cos(a) * s, 2 + Math.random() * 4.5, Math.sin(a) * s), life: 1, g: 11 });
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
    ring.position.copy(at).setY(.14); this.fx.add(ring);
    this.tween(.9, k => { ring.scale.setScalar(.2 + k * 1.8 * big); ring.material.opacity = 1 - k; }).then(() => this.fx.remove(ring));
    if (hit) this.shake = .35 * big;
  }
  bubbles() {
    const m = new THREE.Mesh(ball(.04 + Math.random() * .1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .45, roughness: 0 }));
    m.position.set((Math.random() - .5) * 13, 0, (Math.random() - .5) * 12); this.fx.add(m);
    this.parts.push({ m, v: new V((Math.random() - .5) * .3, .5 + Math.random() * .5, 0), life: 3, g: 0 });
  }
  resize(w, h, top = 0, bottom = 0) {
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.w = w; this.h = h; this.top = top; this.bottom = bottom; this.frame();
  }
  /* fit the 11x11 water into the space the HUD leaves free */
  frame() {
    const { w, h, top, bottom } = this; if (!w) return;
    const free = Math.max(120, h - top - bottom);
    this.cam.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
    const dir = new V(0, 1, w / h < 1 ? .42 : .7).normalize(), tan = Math.tan(this.cam.fov * Math.PI / 360);
    const need = Math.max(11.4 / (2 * tan * (w / h)), 11.2 * dir.y * h / (2 * tan * free));
    this.home = dir.multiplyScalar(need + 1.5);
  }
  tick(dt) {
    this.t += dt; this.uT.value = this.t;
    if (Math.random() < dt * 2.5) this.bubbles();
    for (const b of this.boats.children) {
      const u = b.userData, t = this.t * 1.7 + u.bob;
      b.position.y = (u.sunk ? -.42 : 0) + Math.sin(t) * .05; b.rotation.z = (u.sunk ? .28 : 0) + Math.sin(t * .8) * .03; b.rotation.x = (u.sunk ? .2 : 0);
    }
    for (const g of this.pegs.children) if (g.userData.flame) g.userData.flame.scale.set(1, 1 + Math.sin(this.t * 14 + g.position.x) * .25, 1);
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.life -= dt;
      if (p.g) p.m.material.opacity = Math.max(0, p.life);
      if (p.life <= 0 || p.m.position.y < -.4) { this.fx.remove(p.m); this.parts.splice(i, 1); }
    }
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i]; w.t = Math.min(w.dur, w.t + dt); w.fn(w.t / w.dur);
      if (w.t >= w.dur) { this.tweens.splice(i, 1); w.done(); }
    }
    this.shake *= Math.pow(.02, dt);
    this.cam.position.copy(this.home || new V(0, 14, 9));
    this.cam.position.x += Math.sin(this.t * .25) * .12 + (Math.random() - .5) * this.shake; this.cam.position.y += (Math.random() - .5) * this.shake;
    this.cam.lookAt(0, 0, 0);
    this.r.render(this.s, this.cam);
  }
}
