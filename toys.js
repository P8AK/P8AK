// The clay-toy parts the street is made of: a shape builder, people, vehicles and shops.
import * as THREE from './assets/vendor/three.module.min.js';

export const TAU = Math.PI * 2;
export const INK = '#10243e', POP = '#ff5c39', SUN = '#ffd43b', BLUE = '#2f6fde', WHITE = '#ffffff';

// A box with soft edges. The corners are pulled onto small spheres, so light rolls around them.
function softBox(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), half = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)];
    v.set(...a.map((x) => (Math.abs(x) > .4 ? Math.sign(x) : 0))).normalize();
    p.setXYZ(i, ...a.map((x, k) => Math.sign(x) * half[k] + v.getComponent(k) * r)); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

let seeds = 0;
export class Builder {
  constructor() { this.parts = { solid: [], glow: [] }; this.base = new THREE.Matrix4(); }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); return this; }
  add(geometry, color, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, kind = 'solid', on = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m.premultiply(this.base));
    this.parts[kind].push({ g, c: new THREE.Color(color), s: on ? -1 : (seeds = (seeds + .618034) % 1) });
    return this;
  }
  box(w, h, d, color, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  soft(w, h, d, color, x, y, z, o = {}) { return this.add(softBox(w, h, d, o.r ?? .16), color, x, y + h / 2, z, o); }
  cyl(r1, r2, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 20), color, x, y + h / 2, z, o); }
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 16, o.seg ? Math.ceil(o.seg * .7) : 12), color, x, y, z, o); }
  dome(r, color, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, 20, 10, 0, TAU, 0, Math.PI / 2), color, x, y, z, o); }
  ring(r, t, color, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.seg || 24, o.arc || TAU), color, x, y, z, o); }
  pill(r, l, color, x, y, z, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 5, 12), color, x, y, z, o); }
  mesh(kind, material) {
    const list = this.parts[kind], count = list.reduce((n, p) => n + p.g.attributes.position.count, 0);
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3), seed = new Float32Array(count);
    let at = 0;
    for (const { g, c, s } of list) {
      const n = g.attributes.position.count;
      position.set(g.attributes.position.array, at * 3); normal.set(g.attributes.normal.array, at * 3);
      for (let i = 0; i < n; i++) c.toArray(color, (at + i) * 3);
      seed.fill(s, at, at + n); at += n;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(position, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    out.setAttribute('color', new THREE.BufferAttribute(color, 3)); out.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    return new THREE.Mesh(out, material);
  }
}

/* ---------- materials, shared by everything ---------- */
export const light = { night: { value: 0 }, time: { value: 0 } };
export const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// Each window comes on at its own moment in the evening, and now and then one goes off for a while
export const glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffc25a', emissiveIntensity: 1 });
glowMat.onBeforeCompile = (s) => {
  s.uniforms.uTime = light.time; s.uniforms.uNight = light.night;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed; uniform float uTime, uNight; varying float vLit;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = seed < 0. ? uNight : smoothstep(seed * .7, seed * .7 + .25, uNight) * smoothstep(-.95, -.85, sin(uTime * (.1 + fract(seed * 7.3) * .2) + seed * 40.));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb, .45) * vLit * .95;');
};

export function toy(build, shadow = true) {
  const b = new Builder(), g = new THREE.Group();
  build(b);
  if (b.parts.solid.length) { const m = b.mesh('solid', solidMat); m.castShadow = m.receiveShadow = shadow; g.add(m); }
  if (b.parts.glow.length) g.add(b.mesh('glow', glowMat));
  return g;
}

/* ---------- people ---------- */
const HAIR = {
  short: (b, c) => b.dome(.5, c, 0, 1.98, -.05, { rx: -.32, sy: .98 }),
  long: (b, c) => b.dome(.5, c, 0, 1.98, -.05, { rx: -.3 }).soft(.84, .9, .3, c, 0, 1.3, -.34, { r: .15 }),
  bun: (b, c) => b.dome(.5, c, 0, 1.98, -.05, { rx: -.34 }).ball(.23, c, 0, 2.46, -.3),
  tail: (b, c) => b.dome(.5, c, 0, 1.98, -.05, { rx: -.34 }).pill(.13, .42, c, 0, 1.86, -.6, { rx: .5 }),
  curly: (b, c) => { for (let i = 0; i < 9; i++) b.ball(.24, c, Math.sin(i * .7 + .35) * .36, 2.16 + Math.cos(i * 2.1) * .1, -.12 - Math.cos(i * .7) * .3, { seg: 10 }); b.ball(.3, c, 0, 2.4, -.08, { seg: 10 }); },
  cap: (b, c) => b.dome(.5, c, 0, 2.0, -.02, { rx: -.1 }).cyl(.3, .34, .07, c, 0, 2.02, .44),
  helmet: (b, c) => b.add(new THREE.SphereGeometry(.56, 20, 12, 0, TAU, 0, Math.PI * .6), c, 0, 2, -.06, { rx: -.3 }),
};
export function person({ skin = '#d09264', shirt = POP, pants = '#17375e', hair = 'short', hairColor = '#2a1a14', kurta = false, glasses = false, size = 1 }) {
  const g = new THREE.Group(), in_ = new THREE.Group();
  const body = toy((b) => {
    b.soft(.78, kurta ? 1.02 : .8, .52, shirt, 0, kurta ? .42 : .62, 0, { r: .24 }).ball(.46, skin, 0, 1.92, 0);
    HAIR[hair](b, hairColor);
    for (const s of [-1, 1]) b.ball(.064, '#1b1420', s * .17, 1.95, .43, { seg: 8 });
    b.ball(.06, skin, 0, 1.87, .47, { seg: 8 });
    if (glasses) for (const s of [-1, 1]) b.ring(.13, .022, INK, s * .17, 1.95, .45, { seg: 14 });
  });
  const limb = (x, y, r, l, color, tip, tipR) => {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    p.add(toy((b) => b.pill(r, l, color, 0, -l / 2 - r * .4, 0).ball(tipR, tip, 0, -l - r * .8, tipR * .25, { seg: 10 })));
    in_.add(p); return p;
  };
  const armL = limb(-.46, 1.28, .12, .42, shirt, skin, .135), armR = limb(.46, 1.28, .12, .42, shirt, skin, .135);
  const legL = limb(-.19, .66, .15, .32, pants, '#f4f6f9', .17), legR = limb(.19, .66, .15, .32, pants, '#f4f6f9', .17);
  const mouth = toy((b) => b.ring(.12, .028, '#3b100d', 0, 0, 0, { arc: Math.PI, rz: Math.PI, seg: 12 }), false);
  mouth.position.set(0, 1.78, .44); in_.add(body, mouth); g.add(in_); g.scale.setScalar(size);
  const seed = (seeds = (seeds + .618034) % 1) * 20;
  // mood runs from -1 to 1. Arms: 0 hangs, 3 is straight up. walk is how far the legs swing.
  g.pose = ({ t = 0, mood = 1, left = 0, right = 0, outL = .12, outR = .12, walk = 0, pace = 9, hop = 0, bend = 0, sit = 0 } = {}) => {
    const w = Math.sin(t * pace + seed) * walk, breathe = Math.sin(t * 2 + seed) * .012;
    in_.position.y = Math.abs(Math.sin(t * 5 + seed)) * hop + Math.abs(w) * .06 - sit * .3; in_.rotation.x = bend; body.scale.y = 1 + breathe;
    legL.rotation.x = w * .8 - sit * 1.5; legR.rotation.x = -w * .8 - sit * 1.5;
    armL.rotation.set(-left - w * .7, 0, -outL); armR.rotation.set(-right + w * .7, 0, outR);
    mouth.scale.set(1, mood >= 0 ? Math.max(.25, mood) : Math.min(-.25, mood), 1); mouth.position.y = 1.8 - (mood < 0 ? .1 : 0);
  };
  g.pose({});
  return g;
}

/* ---------- things on wheels, and a dog ---------- */
const wheel = (b, x, z, r = .34, w = .2, hub = '#e9edf2') => b.cyl(r, r, w, '#1c2940', x, r - w / 2, z, { rx: Math.PI / 2 }).cyl(r * .45, r * .45, w + .04, hub, x, r - w / 2 - .02, z, { rx: Math.PI / 2 });
// Everything here faces +x, the way the day goes
export const scooterBody = (main, crate) => (b) => {
  wheel(b, .92, 0); wheel(b, -.78, 0);
  b.soft(1.5, .22, .6, main, 0, .4, 0, { r: .1 }).soft(.22, 1, .62, main, .78, .42, 0, { rz: .22, r: .1 }).soft(.8, .55, .58, main, -.5, .55, 0, { r: .2 }).soft(.86, .16, .5, INK, -.42, 1.06, 0, { r: .08 });
  b.pill(.05, .9, INK, .6, 1.5, 0, { rx: Math.PI / 2 }).ball(.14, '#fff6cf', .95, 1.18, 0, { kind: 'glow', on: true });
  if (crate) b.soft(.74, .76, .84, crate, -1.1, 1.12, 0, { r: .1 }).box(.76, .1, .86, WHITE, -1.1, 1.5, 0);
};
export const autoRickshaw = (b) => {
  wheel(b, 1.15, 0, .3); wheel(b, -.8, .62, .3); wheel(b, -.8, -.62, .3);
  b.soft(2.5, .62, 1.35, '#2f9e57', -.05, .32, 0, { r: .2 }).soft(.5, .9, 1.1, '#2f9e57', 1.1, .4, 0, { r: .24 }).soft(2.05, .2, 1.45, SUN, -.25, 1.95, 0, { r: .1 }).soft(.2, 1.2, 1.35, SUN, -1.18, .85, 0, { r: .1 });
  b.box(.07, 1, .07, INK, .85, 1, .6).box(.07, 1, .07, INK, .85, 1, -.6).box(.6, .5, 1.1, '#26344d', -.6, .9, 0).ball(.13, '#fff6cf', 1.36, .88, 0, { kind: 'glow', on: true });
};
export const carBody = (main) => (b) => {
  for (const x of [.95, -.95]) for (const z of [.62, -.62]) wheel(b, x, z, .34);
  b.soft(3.2, .68, 1.5, main, 0, .32, 0, { r: .26 }).soft(1.9, .68, 1.3, '#9ed8e6', -.15, .88, 0, { r: .3 }).soft(1.6, .16, 1.24, main, -.15, 1.46, 0, { r: .08 });
  for (const z of [.48, -.48]) b.ball(.13, '#fff6cf', 1.56, .7, z, { kind: 'glow', on: true }).ball(.11, '#d8352a', -1.56, .7, z);
};
export function makeDog() {
  const g = toy((b) => b.soft(.92, .44, .42, '#c98a4b', 0, .36, 0, { r: .2 }).ball(.27, '#c98a4b', .56, .86, 0).soft(.3, .2, .22, '#e9c69a', .8, .68, 0, { r: .1 }).ball(.05, INK, .95, .8, 0, { seg: 8 }).ball(.035, INK, .76, .94, .14, { seg: 8 }).ball(.035, INK, .76, .94, -.14, { seg: 8 }).soft(.14, .28, .1, '#7f4f26', .48, .84, .24, { r: .05 }).soft(.14, .28, .1, '#7f4f26', .48, .84, -.24, { r: .05 }).ring(.2, .04, POP, .4, .68, 0, { ry: 1.3 }));
  const legs = [[.3, .13], [.3, -.13], [-.3, .13], [-.3, -.13]].map(([x, z]) => { const l = toy((b) => b.pill(.07, .26, '#c98a4b', 0, -.2, 0)); l.position.set(x, .44, z); g.add(l); return l; });
  const tail = toy((b) => b.pill(.055, .34, '#c98a4b', 0, .2, 0)); tail.position.set(-.44, .7, 0); g.add(tail);
  g.run = (t, speed) => { const s = Math.min(1, speed / 5); legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 16 + (i % 3 ? Math.PI : 0)) * .9 * s; }); tail.rotation.set(Math.sin(t * (9 + 6 * s)) * .5, 0, .7); g.position.y = Math.abs(Math.sin(t * 16)) * .1 * s; };
  return g;
}

/* ---------- shops ---------- */
const awning = (b, w, x, y, z, a, c = WHITE, n = 6) => { const s = w / n; for (let i = 0; i < n; i++) b.soft(s + .01, .16, 1.3, i % 2 ? c : a, x - w / 2 + s * (i + .5), y, z, { rx: .36, r: .06 }); };
const pane = (b, w, h, x, y, z, c = '#ffe3a0') => b.soft(w + .22, h + .22, .16, WHITE, x, y - .11, z, { r: .07 }).soft(w, h, .2, c, x, y, z + .02, { r: .05, kind: 'glow' });
const door = (b, c, x, z, h = 2) => b.soft(1.24, h, .18, c, x, 0, z, { r: .08 }).ball(.07, SUN, x + .4, h * .48, z + .12, { seg: 8 });
const shell = (b, w, h, d, c, roof, x = 0, z = -1) => b.soft(w, h, d, c, x, 0, z, { r: .2 }).soft(w + .36, .4, d + .36, roof, x, h - .05, z, { r: .14 });

export const SHOPS = {
  home(b) {
    shell(b, 5.2, 6, 3.8, '#f6b26b', '#d98a3d'); b.soft(5.4, .2, 1.1, '#fff4df', 0, 3, 1.2, { r: .06 });
    for (let i = 0; i < 12; i++) b.cyl(.045, .045, .8, '#fff4df', -2.5 + i * .455, 3.15, 1.64, { seg: 8 });
    b.soft(5.3, .1, .12, '#fff4df', 0, 3.95, 1.64, { r: .04 }); door(b, '#2f6fde', -1.2, .92); pane(b, 1.3, 1.1, 1.2, .9, .88); door(b, '#2f6fde', -1.1, .92 - .02, 0.01); pane(b, 1.1, 1.3, -1.2, 3.5, .88); pane(b, 1.1, 1.3, 1.2, 3.5, .88);
    b.cyl(.75, .75, 1.3, '#26344d', 1.3, 6.5, -1.4).cyl(.4, .75, .24, '#26344d', 1.3, 7.8, -1.4); for (const s of [-.4, .4]) b.cyl(.06, .06, .3, '#8a93a3', 1.3 + s, 6.2, -1.4);
    b.cyl(.34, .26, .5, '#c8623a', 2.1, 0, 1.6).ball(.44, '#3fa34d', 2.1, .9, 1.6);
  },
  vitafit(b) {
    shell(b, 6.2, 3.2, 3.8, '#1c6b4d', '#124a35'); pane(b, 2.9, 1.5, -1.2, .7, .9, '#d9f1ff'); door(b, SUN, 1.9, .92);
    const bar = (r, l, c, x) => b.add(new THREE.CylinderGeometry(r, r, l, 24), c, x, 4.9, -1, { rz: Math.PI / 2 });
    bar(.18, 5.4, '#e9edf2', 0); for (const s of [-1, 1]) { bar(1.3, .46, POP, s * 1.6); bar(.95, .4, '#d8431b', s * 2.1); } b.box(.4, 1.2, .4, '#e9edf2', 0, 3.5, -1);
  },
  blitz(b) {
    b.soft(5, 1.25, 2, '#ffb03a', 0, .25, .2, { r: .2 }).soft(5.3, .18, 2.3, WHITE, 0, 1.45, .2, { r: .08 }); for (const x of [-1.6, 1.6]) wheel(b, x, 1.15, .5, .18, SUN);
    for (const x of [-2.35, 2.35]) b.cyl(.07, .07, 2.4, WHITE, x, 1.5, -.5).cyl(.07, .07, 2, WHITE, x, 1.5, 1.05); b.box(5, 2.2, .14, '#ff8f1f', 0, 1.5, -.75);
    b.soft(5.6, .24, 2.7, '#ff8f1f', 0, 3.7, .1, { r: .1 }); awning(b, 5.6, 0, 3.3, 1.6, POP, WHITE, 8);
    b.cyl(.72, .72, 1.9, '#39c2b0', 0, 3.9, 0).cyl(.3, .72, .5, '#39c2b0', 0, 5.8, 0).cyl(.32, .32, .45, WHITE, 0, 6.2, 0).cyl(.74, .74, .8, WHITE, 0, 4.4, 0).add(new THREE.ConeGeometry(.22, .7, 3), SUN, 0, 4.85, .72, { rz: .3, sz: .3 });
  },
  zepto(b) {
    shell(b, 6.4, 3.4, 4, '#6b35c9', '#4a1f96'); pane(b, 2.4, 1.6, -1.5, .9, 1, '#ffe9a6'); pane(b, 1.5, 1.6, .9, .9, 1, '#ffe9a6'); door(b, SUN, 2.3, 1.02);
    for (let i = 0; i < 5; i++) b.soft(.34, .5, .2, [POP, '#57b947', BLUE, SUN, '#ff7fab'][i], -2.4 + i * .46, .95, 1.14, { r: .06 });
    b.cyl(1.35, 1, 1.1, SUN, 0, 3.75, -.8).ball(.55, POP, -.5, 5, -.6).ball(.5, '#57b947', .5, 4.95, -1).soft(.6, 1.1, .6, WHITE, .1, 4.55, -.2, { r: .08 });
  },
  digest(b) {
    shell(b, 5.8, 3.1, 3.8, '#4544b8', '#2f2e88'); pane(b, 1.3, 1.2, -1.8, .95, .9); pane(b, 1.3, 1.2, 1.8, .95, .9); door(b, INK, 0, .92);
    b.cyl(.5, .5, .7, '#d8512f', 0, 3.4, -1).cyl(1.9, .5, 1.5, '#ff7a5c', 0, 4.1, -1, { seg: 28 }).ring(1.9, .14, '#ffb39f', 0, 5.6, -1, { rx: Math.PI / 2, seg: 32 }).cyl(1.75, 1.75, .04, '#8f2e16', 0, 5.46, -1);
  },
  uber(b) {
    b.soft(4.6, .24, 2.4, '#c9d2dd', -2.4, 0, -.4, { r: .08 }).box(4.2, 2.3, .1, '#9ed8e6', -2.4, .3, -1.4); for (const x of [-4.5, -.3]) b.cyl(.09, .09, 2.9, INK, x, .2, .3);
    b.soft(5, .26, 2.6, INK, -2.4, 3, -.5, { r: .1 }).soft(2.8, .18, .7, '#c98f52', -2.4, .85, -.9, { r: .06 }); b.cyl(.06, .06, 2.6, INK, -5.3, 0, 1).soft(.9, .9, .1, BLUE, -5.3, 2.4, 1, { r: .05 }).soft(.5, .34, .14, WHITE, -5.3, 2.7, 1, { r: .05 });
    b.soft(3.2, 2.9, 2.2, '#fff4df', 3, 0, -1.6, { r: .14 }); awning(b, 3.6, 3, 2.4, -.1, POP); b.soft(3, 1.05, .6, '#a9683a', 3, 0, 0, { r: .08 });
    b.cyl(.3, .22, .42, '#c0c7cf', 2.1, 1.05, 0).cyl(.1, .08, .2, '#d98a3d', 2.9, 1.05, .05).cyl(.1, .08, .2, '#d98a3d', 3.25, 1.05, .05).cyl(.1, .08, .2, '#d98a3d', 3.6, 1.05, .05); pane(b, 1.9, .6, 3, 1.5, -.5);
  },
  skills(b) {
    shell(b, 6, 3, 3.8, '#ffb07a', '#a9562a'); b.add(new THREE.CylinderGeometry(1.2, 1.2, 6.4, 3), '#a9562a', 0, 3.9, -1, { rz: Math.PI / 2, rx: -Math.PI / 2, sz: 1.7 });
    pane(b, 2.3, 1.4, -1.3, .8, .9); door(b, '#7a3b22', 1.7, .92); b.ring(.85, .18, INK, 0, 5.7, -.6).cyl(.8, .8, .1, '#d9f1ff', 0, 5.65, -.6, { rx: Math.PI / 2 }).pill(.15, .9, INK, .95, 4.75, -.6, { rz: .75 });
    [[BLUE, -2.4], ['#57b947', -1.2]].forEach(([c, x]) => b.soft(1, .6, .7, c, x, 0, 2.2, { r: .1 }).ring(.2, .05, INK, x, .62, 2.2, { arc: Math.PI }));
  },
  zomato(b) {
    shell(b, 6.2, 3.2, 3.9, '#e23d3d', '#a92222'); pane(b, 2.6, 1.3, -1.3, .8, .96); door(b, '#7d1515', 1.8, .98); awning(b, 6.3, 0, 2.35, 1.45, '#ffc94d');
    b.cyl(1.9, 1, 1.2, WHITE, 0, 3.6, -1, { seg: 28 }).dome(1.75, '#ffc94d', 0, 4.75, -1, { sy: .6 }).ball(.38, '#f0932b', -.6, 5.6, -.5).ball(.38, '#f0932b', .7, 5.6, -1.2).ball(.28, '#3fa34d', .2, 5.8, -.5).ball(.26, '#3fa34d', -.6, 5.6, -1.5);
  },
  support(b) {
    shell(b, 6.2, 3.3, 3.8, '#167683', '#0e5a66'); pane(b, 3.6, 1.3, -.8, 1, .9, '#d9f1ff'); door(b, '#0a424b', 2.1, .92);
    b.soft(3, 1.7, .6, WHITE, -1, 4.4, -1, { r: .3 }).add(new THREE.ConeGeometry(.4, .7, 4), WHITE, -1.8, 4.2, -1, { rz: Math.PI }).soft(2, .2, .64, '#9fb2c6', -1.1, 5.45, -1, { r: .06 }).soft(1.4, .2, .64, '#9fb2c6', -1.4, 4.95, -1, { r: .06 });
    b.soft(2.1, 1.35, .6, '#ff7a5c', 1.8, 4.9, -.4, { r: .26 }).add(new THREE.ConeGeometry(.34, .9, 4), '#ff7a5c', 2.3, 4.6, -.4, { rz: Math.PI });
  },
  learning(b) {
    const book = (w, d, y, c, x, ry) => b.soft(w, 1.35, d, c, x, y, -1, { ry, r: .14 }).box(w - .2, .9, d + .06, '#fff8ea', x + .16, y + .22, -1, { ry });
    book(6.2, 3.8, 0, BLUE, 0, 0); book(5.4, 3.5, 1.35, POP, .1, .08); book(4.8, 3.3, 2.7, '#6b35c9', -.1, -.06); b.cyl(1, 1, .6, '#17375e', -.1, 4.05, -1).soft(2.9, .2, 2.9, INK, -.1, 4.65, -1, { ry: Math.PI / 4, r: .08 }).box(.08, .9, .08, SUN, 1.8, 3.9, -.9);
    b.soft(1.2, 1.15, .2, '#ffe08a', 0, 0, .96, { kind: 'glow', r: .1 });
  },
  nykaa(b) {
    b.soft(5, 4, 4, '#ff7fab', 0, 0, -1, { r: .2 }).soft(5.5, .95, 4.5, '#ff5c92', 0, 3.9, -1, { r: .18 }).box(.9, 3.92, 4.04, WHITE, 0, 0, -1).soft(.92, .98, 4.56, WHITE, 0, 3.9, -1, { r: .1 }).soft(5.56, .98, .8, WHITE, 0, 3.9, -1, { r: .1 });
    for (const s of [-1, 1]) b.ring(.72, .24, WHITE, s * .8, 5.55, -1, { sx: 1.15, rz: s * .35 }); b.ball(.36, SUN, 0, 5.2, -1); pane(b, 1.1, 1.2, -1.6, 1.1, 1); pane(b, 1.1, 1.2, 1.6, 1.1, 1); door(b, '#a92c5c', 0, 1.04);
  },
  mmt(b) {
    b.soft(6.4, 2.2, 2.6, '#e8eef7', .6, 0, -1.9, { r: .2 }).soft(6.8, .34, 3, BLUE, .6, 2.15, -1.9, { r: .14 }); for (let i = 0; i < 4; i++) pane(b, .95, .9, -1.6 + i * 1.45, .7, -.6, '#d9f1ff');
    b.cyl(.7, .95, 4.6, '#f1f5fa', -3.4, 0, -1.9).cyl(1.5, 1.1, 1.1, '#d9f1ff', -3.4, 4.6, -1.9, { kind: 'glow' }).cyl(1.62, 1.62, .25, POP, -3.4, 5.7, -1.9).cyl(.05, .05, .9, INK, -3.4, 5.9, -1.9);
  },
  airbnb(b) {
    b.soft(5.2, 2.9, 3.4, '#fff4df', -1.2, 0, -1.3, { r: .16 }).add(new THREE.ConeGeometry(4.1, 2.1, 4), POP, -1.2, 3.9, -1.3, { ry: Math.PI / 4, sz: .82 }); door(b, '#7a3b22', -1.2, .42); pane(b, .95, 1, -2.9, .95, .4); pane(b, .95, 1, .5, .95, .4);
    b.soft(5.4, .22, 2.7, WHITE, 4.6, .02, 1.2, { r: .1 }).soft(4.8, .1, 2.1, '#48c6e0', 4.6, .18, 1.2, { r: .04 });
    b.cyl(.14, .22, 3.6, '#8a5a34', 6.4, 0, -1.4, { rz: .1 }); for (let i = 0; i < 7; i++) b.ball(.95, '#2f8f4e', 6.2 + Math.cos(i * TAU / 7) * .85, 3.55, -1.4 - Math.sin(i * TAU / 7) * .85, { sy: .12, sz: .34, ry: i * TAU / 7, rz: -.25 });
  },
  pulse(b) {
    shell(b, 5.8, 2.9, 3.8, '#a3195b', '#7a0f42'); pane(b, 2.8, 1.3, -1.2, .7, .9); door(b, '#4d0829', 1.7, .92);
    for (const [x, z] of [[-.7, -.4], [.7, -.4], [-.7, -1.6], [.7, -1.6]]) b.cyl(.07, .07, 3, WHITE, x * .8, 3.2, z, { rz: x * .08 }); b.soft(1.5, .14, 1.6, POP, 0, 4.4, -1, { r: .05 }).soft(1.1, .14, 1.2, POP, 0, 6, -1, { r: .05 }).cyl(.06, .06, 1, WHITE, 0, 6.1, -1).ball(.26, POP, 0, 7.2, -1, { kind: 'glow', on: true });
  },
  evenly(b) {
    shell(b, 6, 3.3, 3.9, '#fff4df', '#e8512f'); pane(b, 2.5, 1.5, -1.3, .8, .96); door(b, '#7a3b22', 1.7, .98); awning(b, 6.2, 0, 2.5, 1.45, POP);
    b.add(new THREE.CylinderGeometry(1.1, 1.1, .3, 28), BLUE, 0, 4.7, -.6, { rx: Math.PI / 2 }).soft(1.1, .2, .4, WHITE, 0, 4.85, -.6, { r: .06 }).soft(1.1, .2, .4, WHITE, 0, 4.4, -.6, { r: .06 }).box(.2, .6, .2, INK, 0, 3.4, -.6);
  },
  end(b) {
    shell(b, 5.2, 4.6, 3.6, '#7aa7ff', '#4a6fc4', -1.6); door(b, WHITE, -2.8, .82); pane(b, 1.5, 1.2, -.7, .8, .8); pane(b, 1.1, 1.1, -2.8, 2.9, .8); pane(b, 1.1, 1.1, -.5, 2.9, .8);
    b.soft(1, 1.3, 1, '#7a2a1a', 3, 0, 1, { r: .1 }).soft(1.7, 1.7, 1.7, POP, 3, 1.2, 1, { r: .2 }).dome(.86, POP, 3, 2.85, 1).soft(1, .16, .1, INK, 3, 2.35, 1.86, { r: .04 }).soft(.9, .6, .06, WHITE, 3, 2.5, 1.95, { r: .02, rx: -.2 });
  },
};

/* ---------- scenery ---------- */
export const tree = (b, x, z, s = 1, c = '#3fa34d') => b.cyl(.16 * s, .24 * s, 1.3 * s, '#8a5a34', x, 0, z, { seg: 10 }).ball(1.05 * s, c, x, 2.1 * s, z).ball(.72 * s, c, x + .7 * s, 1.85 * s, z + .2 * s).ball(.7 * s, c, x - .65 * s, 1.95 * s, z + .1 * s).ball(.72 * s, c, x + .1 * s, 2.85 * s, z);
export function flat(b, x, z, w, h, c, rand) { // an ordinary block of homes behind the shops
  b.soft(w, h, 3.4, c, x, 0, z, { r: .12 }).soft(w + .3, .26, 3.7, '#ffffff', x, h - .05, z, { r: .08 });
  const cols = Math.floor(w / 1.35), rows = Math.floor((h - 1) / 1.7);
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) b.box(.62, .84, .1, '#ffdf9c', x + (i - (cols - 1) / 2) * 1.3, 1.1 + r * 1.7, z + 1.72, { kind: 'glow' });
  const tank = x + (rand() - .5) * w * .5; b.cyl(.5, .5, .9, rand() > .5 ? '#26344d' : '#dfe6ee', tank, h + .2, z).cyl(.25, .5, .18, '#26344d', tank, h + 1.1, z);
}
