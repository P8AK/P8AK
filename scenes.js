// What happens at each stop. k runs from 0 (the problem) to 1 (the fix).
import * as THREE from './assets/vendor/three.module.min.js';
import { TAU, INK, POP, SUN, BLUE, WHITE, toy, person, carBody, tree } from './toys.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const part = (k, i, n, over = .5) => ease((k * (1 + over) - (i / n)) / over); // staggers n things across one fix
const pop = (k) => { k = clamp(k); return k === 0 ? .001 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The same few friends turn up all day
const CAST = {
  aarav: { shirt: BLUE, skin: '#d09264', hair: 'short', glasses: true },
  priya: { shirt: '#d6336c', skin: '#c48255', hair: 'tail', pants: '#26344d' },
  rohan: { shirt: '#20854a', skin: '#a96f45', hair: 'curly' },
  meera: { shirt: '#ff8f5a', skin: '#dca376', hair: 'bun', kurta: true, pants: '#7a2f5c' },
  kabir: { shirt: SUN, skin: '#b87c4f', hair: 'cap', hairColor: '#d8431b', pants: '#3b4f86' },
  isha: { shirt: '#6b35c9', skin: '#d09264', hair: 'long', pants: '#26344d' },
};
const put = (g, who, x, z, ry = 0, extra) => { const p = person({ ...(CAST[who] || who), ...extra }); p.position.set(x, .02, z); p.rotation.y = ry; g.add(p); return p; };
const prop = (g, build, x = 0, y = 0, z = 0, shadow) => { const p = toy(build, shadow); p.position.set(x, y, z); g.add(p); return p; };
const table = (b, x, z, w = 1.8, d = 1, c = '#c98f52') => { b.soft(w, .14, d, c, x, .98, z, { r: .06 }); for (const s of [-1, 1]) b.cyl(.06, .06, 1, INK, x + s * (w / 2 - .2), 0, z, { seg: 8 }); };
const size = (o, s) => { s = Math.max(.001, s); o.scale.setScalar(s); o.visible = s > .004; };

export const SCENES = {
  home: { shop: -4.2, make(g) {
    prop(g, (b) => { tree(b, 5.6, -1, 1.1); b.soft(2, .16, .7, '#c98f52', 2.4, .55, .4, { r: .06 }).soft(2, .6, .12, '#c98f52', 2.4, .9, .1, { r: .05 }); for (const s of [-.8, .8]) b.cyl(.06, .06, .6, INK, 2.4 + s, 0, .4); });
    const a = put(g, 'meera', -.4, 2.4, .2);
    return { head: V(-.4, 2.7, 2.4), update: (k, t) => a.pose({ t, mood: 1, right: 2.6, outR: .3 + Math.sin(t * 5) * .25 }) };
  } },

  vitafit: { park: [-4.2, -3.6], make(g) {
    prop(g, (b) => b.soft(3.2, .1, 1.5, '#39c2b0', 3, .02, 2.4, { r: .05 }).cyl(.09, .09, 4.1, INK, 2.1, 0, -.2).cyl(.09, .09, 4.1, INK, 5.5, 0, -.2).soft(4.6, 1.5, .22, WHITE, 3.8, 4, -.2, { r: .1 }));
    const tick = (c, mark) => (b) => { b.cyl(.44, .44, .12, c, 0, -.06, 0, { rx: Math.PI / 2 }); mark(b); };
    const yes = (b) => b.soft(.12, .26, .08, WHITE, -.12, -.16, .1, { rz: .75, r: .03 }).soft(.12, .44, .08, WHITE, .08, -.18, .1, { rz: -.65, r: .03 }), no = (b) => b.soft(.11, .5, .08, WHITE, 0, -.25, .1, { rz: .78, r: .03 }).soft(.11, .5, .08, WHITE, 0, -.25, .1, { rz: -.78, r: .03 });
    [0, 1].forEach((i) => prop(g, tick('#20854a', yes), 2.2 + i * 1.07, 4.75, -.02, false));
    const miss = prop(g, tick('#d8352a', no), 4.34, 4.75, -.02, false), free = prop(g, tick('#2f8fd0', (b) => b.soft(.1, .5, .08, WHITE, 0, -.25, .1, { r: .03 }).soft(.1, .5, .08, WHITE, 0, -.25, .1, { rz: 1.05, r: .03 }).soft(.1, .5, .08, WHITE, 0, -.25, .1, { rz: -1.05, r: .03 })), 4.34, 4.75, -.02, false);
    const next = prop(g, tick('#20854a', yes), 5.41, 4.75, -.02, false), gap = prop(g, (b) => b.cyl(.44, .44, .06, '#d9dce0', 0, -.03, 0, { rx: Math.PI / 2 }), 5.41, 4.75, -.06, false);
    const p = put(g, 'priya', 3, 2.5), crew = [put(g, 'kabir', .6, 2.9, .3), put(g, 'isha', 5.7, 2.9, -.3)];
    const bar = prop(g, (b) => { b.add(new THREE.CylinderGeometry(.05, .05, 2.6, 10), '#dfe5ec', 0, 0, 0, { rz: Math.PI / 2 }); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(.38, .38, .16, 20), POP, s * 1.1, 0, 0, { rz: Math.PI / 2 }).add(new THREE.CylinderGeometry(.28, .28, .14, 20), SUN, s * 1.25, 0, 0, { rz: Math.PI / 2 }); }, 3, .4, 3.1);
    return { head: V(3, 2.6, 2.5), update(k, t) {
      miss.rotation.y = free.rotation.y = 0; size(miss, 1 - ease(k * 2)); size(free, pop(k * 2 - .8)); size(next, pop(k * 3 - 2)); gap.visible = k < .9;
      const lift = ease(k * 1.6 - .5) * (.72 + Math.sin(t * 2.6) * .28), up = mix(.4, 2.45, lift); bar.position.set(3, up, mix(3.15, 2.62, lift));
      p.pose({ t, mood: mix(-1, 1, k), left: mix(.1, 2.95, lift), right: mix(.1, 2.95, lift), outL: .32, outR: .32, bend: mix(.14, 0, k) });
      crew.forEach((c, i) => c.pose({ t: t + i, mood: mix(.1, 1, k), left: k * 2.7, right: k * 2.7, outL: .12 + k * (.5 + Math.sin(t * 6 + i) * .4), outR: .12 + k * (.5 + Math.sin(t * 6 + i) * .4), hop: k * .22 }));
    } };
  } },

  blitz: { park: [3, -2.9], shop: -1.9, make(g) {
    prop(g, (b) => { tree(b, 6.4, -.6, 1.25, '#57b947'); tree(b, 4.6, -2, 1, '#2f8f4e'); });
    const shut = prop(g, (b) => { for (let i = 0; i < 6; i++) b.soft(4.5, .34, .12, i % 2 ? '#e2e6ec' : '#cfd5de', 0, -i * .34 - .34, 0, { r: .05 }); }, -1.9, 3.5, 0);
    const bottle = (c) => (b) => b.cyl(.17, .17, .48, c, 0, 0, 0).cyl(.08, .17, .14, c, 0, .48, 0).cyl(.08, .08, .12, WHITE, 0, .62, 0).cyl(.176, .176, .18, WHITE, 0, .15, 0);
    const row = ['#39c2b0', POP, '#39c2b0', SUN, '#39c2b0', POP, '#39c2b0'].map((c, i) => prop(g, bottle(c), -3.7 + i * .6, .46, -.9 + 1.15));
    const p = put(g, 'rohan', 3.5, 2.6, -.25, { pants: INK }), mine = prop(g, bottle('#39c2b0'));
    const q = put(g, { shirt: '#7aa7ff', skin: '#dca376', hair: 'bun', pants: '#26344d' }, -2, -1, 0);
    return { head: V(3.5, 2.6, 2.6), update(k, t) {
      shut.scale.y = Math.max(.02, 1 - ease(k * 1.5)); shut.visible = k < .66;
      row.forEach((r, i) => { size(r, pop(k * 2.6 - .8 - i * .12)); r.position.y = 1.64 - 1.2 + 0; });
      row.forEach((r) => { r.position.set(r.position.x, .46, .1); });
      const sip = ease(k * 2.4 - 1.4); p.pose({ t, mood: mix(-1, 1, k), bend: mix(.42, -.06, ease(k * 1.5)), left: mix(.9, .15, k), right: mix(.9, 1.95, sip), outR: mix(.1, -.25, sip), walk: 0 });
      size(mine, sip); mine.position.set(3.58, 1.95, 3.25); mine.rotation.x = -.5; q.visible = k > .3; q.pose({ t, mood: 1, right: 2.5 * k, outR: .4 });
    } };
  } },

  zepto: { park: [3, -2.9], shop: -3, make(g) {
    prop(g, (b) => table(b, 3.2, 2.3, 2.4, 1.3, WHITE));
    prop(g, (b) => { b.soft(1.7, .14, 1, '#6b35c9', 0, 0, 0, { r: .05 }); for (const s of [-1, 1]) b.soft(.1, .5, 1, '#6b35c9', s * .82, 0, 0, { r: .04 }).soft(1.7, .5, .1, '#8450e0', 0, 0, s * .46, { r: .04 }); b.ring(.72, .06, '#4a1f96', 0, .45, 0, { arc: Math.PI }); }, 3.2, 1.12, 2.3);
    const milk = (b) => b.soft(.36, .66, .3, WHITE, 0, 0, 0, { r: .05 }).soft(.37, .2, .31, BLUE, 0, .2, 0, { r: .04 });
    prop(g, milk, 2.75, 1.22, 2.3);
    const items = [(b) => b.soft(.5, .46, .34, '#d9964a', 0, 0, 0, { r: .14 }), (b) => b.cyl(.17, .17, .44, '#c2255c', 0, 0, 0).cyl(.18, .18, .12, WHITE, 0, .44, 0), (b) => b.soft(.42, .28, .3, SUN, 0, 0, 0, { r: .05 }), (b) => b.cyl(.18, .18, .5, '#6f3f22', 0, 0, 0).cyl(.19, .19, .12, SUN, 0, .5, 0)].map((f, i) => prop(g, f, [3.2, 3.65, 3.3, 2.98][i], 0, [2.15, 2.4, 2.55, 2.5][i]));
    const bubble = prop(g, (b) => b.soft(2.6, 1.1, .16, WHITE, 0, 0, 0, { r: .3 }).add(new THREE.ConeGeometry(.2, .4, 3), WHITE, 0, -.1, 0, { rz: Math.PI, sz: .3 }), 3.2, 3.2, 1.6);
    const p = put(g, 'meera', 5.3, 2.5, -.5);
    return { head: V(5.3, 2.6, 2.5), update(k, t) {
      size(bubble, pop(k * 4) * (1 - ease(k * 4 - 3)));
      items.forEach((o, i) => { const q = part(clamp(k * 1.3 - .25), i, 4); size(o, clamp(q * 5)); o.position.y = mix(3.6, [1.24, 1.24, 1.5, 1.22][i], q) + Math.sin(q * Math.PI) * .3; });
      p.pose({ t, mood: mix(-.6, 1, k), right: mix(.2, 1.6, k), left: .2, outR: mix(.1, -.2, k), hop: k > .98 ? .05 : 0 });
    } };
  } },

  digest: { shop: -3.2, make(g) {
    const sheet = (c) => (b) => b.soft(.72, .04, .95, c, 0, 0, 0, { r: .02 }).box(.48, .02, .07, '#b9c2cf', 0, .035, -.22).box(.48, .02, .07, '#b9c2cf', 0, .035, 0).box(.3, .02, .07, '#b9c2cf', -.09, .035, .2);
    const N = 22, sheets = Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = .25 + (i % 6) * .27, s = prop(g, sheet([WHITE, WHITE, '#ffe9a6', '#ffd0c4'][i % 4]), 3.9 + Math.cos(a) * r * 1.3, .1 + Math.max(0, 1.5 - r) * (i / N) * 1.15, 2.5 + Math.sin(a) * r * .7); s.userData = { x: s.position.x, y: s.position.y, z: s.position.z, a }; return s; });
    const boards = [POP, SUN, BLUE].map((c, i) => prop(g, (b) => b.soft(1.35, 1.75, .16, WHITE, 0, 0, 0, { r: .08 }).soft(1.35, .42, .18, c, 0, 1.33, 0, { r: .06 }).box(.95, .12, .04, '#b9c2cf', 0, .95, .09).box(.95, .12, .04, '#b9c2cf', 0, .65, .09).box(.6, .12, .04, '#b9c2cf', -.17, .35, .09), 2.7 + i * 1.5, .2, 2));
    const p = put(g, 'aarav', .9, 2.8, .35);
    return { head: V(.9, 2.6, 2.8), update(k, t) {
      sheets.forEach((s, i) => { const u = s.userData, q = part(clamp(k * 1.5), i, N, .7); s.position.set(mix(u.x, -3.2, q), mix(u.y, 4.6, q) + Math.sin(q * Math.PI) * 2.2, mix(u.z, -2.2, q)); s.rotation.set(Math.sin(u.a) * .18 + q * 7, u.a, Math.cos(u.a) * .18 + q * 4); size(s, 1 - ease(q * 6 - 5)); });
      boards.forEach((b, i) => size(b, pop(k * 3.2 - 1.7 - i * .25)));
      p.pose({ t, mood: mix(-1, 1, k), left: mix(2.5, .2, ease(k * 2)), right: mix(2.5, 1.5, ease(k * 2)), outL: mix(-.35, .12, k), outR: mix(-.35, -.3, k) });
    } };
  } },

  uber: { park: [-4.1, -2.9], shop: .3, make(g) {
    const car = prop(g, carBody(WHITE), 12, -.12, 6); car.rotation.y = Math.PI;
    const pin = prop(g, (b) => b.ball(.66, POP, 0, 1.75, 0).add(new THREE.ConeGeometry(.6, 1.45, 24), POP, 0, .72, 0, { rx: Math.PI }).ball(.27, WHITE, 0, 1.8, .5), -3.4, 0, 7);
    const spot = prop(g, (b) => b.cyl(1, 1, .04, SUN, 0, .04, 0), 1.6, 0, 3, false);
    const p = put(g, 'kabir', -1.6, 3.1), chai = put(g, { shirt: '#f1f5fa', skin: '#a96f45', hair: 'short', pants: '#7a4a2a' }, 2.6, -1.9);
    return { head: V(-1.6, 2.6, 3.1), update(k, t, near, since) {
      const q = ease(k * 1.4), w = clamp(k * 1.4); pin.position.set(mix(-3.4, 1.6, q), Math.sin(q * Math.PI) * 2.4 + Math.abs(Math.sin(t * 2.4)) * .22, mix(7, 3, q)); pin.rotation.z = -Math.sin(q * TAU) * .25;
      size(spot, pop(k * 2 - 1)); car.position.x = mix(13, 4.4, ease(clamp(k * 1.5 - .35))); car.visible = near || k > .02;
      const going = k > .15 && k < .9; p.position.x = mix(-1.6, .1, ease(k * 1.2)); p.rotation.y = going ? 1.3 : mix(.5, .75, k); this.head.x = p.position.x;
      p.pose({ t, mood: mix(-1, 1, k), walk: going ? .8 : 0, right: k < .1 ? 2.3 + Math.sin(t * 7) * .25 : k > .9 ? 2.5 : .1, left: k < .1 ? 1.5 : .1, outR: .25, outL: k < .1 ? -.25 : .1 });
      chai.pose({ t, mood: 1, right: .8 + Math.sin(t * 3) * .2, outR: -.1 });
    } };
  } },

  skills: { park: [3, -4.6], shop: -3, make(g) {
    prop(g, (b) => { table(b, 3.3, 2.1, 3.4, 1.4, '#c98f52'); b.soft(.5, 1.1, .5, '#a9562a', 4.9, 1.1, 1.7, { r: .08 }); });
    const page = prop(g, (b) => { b.soft(1.7, 2.1, .1, WHITE, 0, 0, 0, { r: .04 }); for (let i = 0; i < 6; i++) b.box(i % 3 === 2 ? .7 : 1.2, .09, .02, '#b9c2cf', i % 3 === 2 ? -.25 : 0, 1.72 - i * .2, .06); }, 2.9, 1.12, 2.1); page.rotation.x = -.16;
    const bad = [0, 1, 2].map((i) => prop(g, (b) => b.soft(1.2 - i * .25, .16, .04, '#ff8a78', 0, 0, 0, { r: .02 }), 2.9 - i * .1, 2.78 - i * .4, 2.14 - i * -.05, false));
    const ok = prop(g, (b) => b.cyl(.5, .5, .12, '#20854a', 0, -.06, 0, { rx: Math.PI / 2 }).soft(.14, .32, .08, WHITE, -.14, -.2, .1, { rz: .75, r: .03 }).soft(.14, .54, .08, WHITE, .1, -.22, .1, { rz: -.65, r: .03 }), 3.4, 1.75, 2.35, false);
    const stamp = prop(g, (b) => b.soft(.9, .3, .9, INK, 0, 0, 0, { r: .1 }).cyl(.12, .2, .6, '#a9562a', 0, .3, 0).ball(.24, '#a9562a', 0, 1, 0), 3.4, 2, 3); stamp.rotation.x = Math.PI / 2;
    const p = put(g, 'isha', 5.9, 2.5, -.5);
    return { head: V(5.9, 2.6, 2.5), update(k, t) {
      bad.forEach((b, i) => { b.scale.x = Math.max(.001, 1 - ease(k * 3.4 - i * .35)); b.visible = b.scale.x > .01; });
      const hit = ease(k * 3 - 1.3), away = ease(k * 3 - 2.1); stamp.position.set(3.4 + away * 1.5, mix(3.1, 1.8, hit) + away * 1.3, mix(3.2, 2.5, hit) + away * .3); size(stamp, clamp(k * 6) * (1 - ease(k * 5 - 4))); size(ok, k > .66 ? pop(k * 3 - 2) : 0);
      p.pose({ t, mood: mix(-.8, 1, k), right: mix(1.9, 2.7, k), outR: mix(-.5, .3, k), left: .15 });
    } };
  } },

  zomato: { park: [3, -4.6], shop: -3.1, make(g) {
    prop(g, (b) => { b.cyl(1.05, 1.05, .14, WHITE, 3.5, 1, 2.4, { seg: 32 }).cyl(.09, .09, 1, '#7d1515', 3.5, 0, 2.4).cyl(.5, .5, .06, '#7d1515', 3.5, 0, 2.4); });
    const bowl = (c, d) => (b) => b.cyl(.42, .24, .26, WHITE, 0, 0, 0).dome(.37, c, 0, .24, 0, { sy: .6 }).ball(.08, d, .1, .46, .1, { seg: 8 }).ball(.07, d, -.12, .44, .05, { seg: 8 });
    const cols = ['#ffc94d', '#e8703a', '#57b947', '#f4dfb8', '#c2255c', '#f0932b'], all = Array.from({ length: 12 }, (_, i) => prop(g, bowl(cols[i % 6], cols[(i + 2) % 6])));
    const steam = [0, 1, 2].map((i) => prop(g, (b) => b.ball(.12, '#ffffff', 0, 0, 0, { seg: 8 }), 0, 0, 0, false));
    const p = put(g, 'priya', 5.4, 2.5, -.5, { shirt: '#39c2b0' });
    return { head: V(5.4, 2.6, 2.5), update(k, t) {
      all.forEach((o, i) => { const a = (i / 12) * TAU + t * .5, hero = i === 0, out = ease(k * 2.2 - (i % 4) * .15), x = 3.6 + Math.cos(a) * 2, y = 3.6 + Math.sin(a * 2 + i) * .35 + (i % 2) * .55, z = 2 + Math.sin(a) * 1;
        if (hero) { const q = ease(k * 1.7 - .5); o.position.set(mix(x, 3.5, q), mix(y, 1.14, q), mix(z, 2.4, q)); size(o, mix(1, 2, q)); } else { o.position.set(x, y + out, z); size(o, 1 - out); } });
      steam.forEach((s, i) => { const q = (t * .5 + i / 3) % 1; s.position.set(3.5 + Math.sin(t * 2 + i * 2) * .12, 2.15 + q * 1.1, 2.4); size(s, k > .9 ? Math.sin(q * Math.PI) * .9 : 0); });
      p.pose({ t, mood: mix(-.9, 1, k), left: mix(2.3, .9, k), right: mix(2.3, .9, k), outL: mix(-.4, .1, k), outR: mix(-.4, .1, k) });
    } };
  } },

  support: { shop: -3.2, make(g) {
    prop(g, (b) => { table(b, 5.6, 2, 1.9, 1, WHITE); b.soft(.9, .62, .1, INK, 5.75, 1.15, 1.9, { rx: -.1, r: .05 }); });
    const knot = prop(g, (b) => b.add(new THREE.TorusKnotGeometry(.42, .09, 90, 8, 3, 5), '#8d97a8', 0, 0, 0), .4, 3.5, 2.4);
    const bot = prop(g, (b) => { b.soft(1, .95, .8, WHITE, 0, .35, 0, { r: .24 }).soft(1.15, .85, .9, WHITE, 0, 1.4, 0, { r: .3 }).soft(.9, .55, .1, INK, 0, 1.55, .43, { r: .05 }).cyl(.04, .04, .3, '#9fb2c6', 0, 2.25, 0).ball(.11, POP, 0, 2.6, 0, { kind: 'glow', on: true }).soft(.3, .3, .06, '#48b6c4', 0, .65, .4, { r: .03 }); for (const s of [-1, 1]) b.cyl(.27, .27, .2, INK, s * .36, .17, 0, { rx: Math.PI / 2 }).ball(.1, '#8ff0ff', s * .2, 1.83, .48, { seg: 10 }).pill(.1, .45, '#dfe6ee', s * .66, .85, .2, { rx: 1.2 }); }, 2.2, 0, 2.6);
    const folder = prop(g, (b) => b.soft(.95, .08, .7, SUN, 0, 0, 0, { r: .03 }).soft(.85, .05, .6, WHITE, 0, .08, 0, { r: .02 }));
    const c = put(g, 'rohan', .4, 2.5, .4, { shirt: '#ff8f5a' }), a = put(g, 'aarav', 6.1, .9, -.2, { shirt: '#39c2b0' });
    return { head: V(.4, 2.6, 2.5), update(k, t) {
      const q = ease(k * 1.6 - .45), moving = q > .02 && q < .98; size(knot, 1 - ease(k * 2)); knot.rotation.set(t * .7, t, 0);
      bot.position.set(mix(1.9, 4, q), moving ? Math.abs(Math.sin(t * 12)) * .04 : Math.sin(t * 2) * .015, 2.8); bot.rotation.y = moving ? 1.2 : mix(-.45, .35, q); bot.rotation.z = moving ? -.05 : 0;
      const give = ease(k * 4 - 3); folder.position.set(mix(bot.position.x + .15, 5, give), mix(1.3, 1.14, give), mix(3.45, 2.1, give)); size(folder, pop(k * 4));
      c.pose({ t, mood: mix(-1, 1, k), right: k < .5 ? 1.9 + Math.sin(t * 8) * .2 : 2.7 * ease(k * 3 - 2), left: mix(1.2, .1, k), outR: .3 }); a.pose({ t, mood: mix(.2, 1, k), left: 1.1, right: mix(1.1, 2.4 * give + 1.1 * (1 - give), k) });
    } };
  } },

  learning: { park: [2.9, -2.9], shop: -3.2, make(g) {
    prop(g, (b) => b.soft(5.2, .2, 1.8, '#dfe3ea', 2.5, 0, .9, { r: .08 }));
    const bar = (c, x) => prop(g, (b) => b.soft(1.25, 1, 1.1, c, 0, 0, 0, { r: .07 }), x, .2, .9), bars = [bar('#ff8a78', 1), bar(SUN, 2.5), bar(BLUE, 4)];
    const tops = [(b) => b.soft(1, .72, .2, '#d8352a', 0, 0, 0, { r: .1 }).add(new THREE.ConeGeometry(.2, .34, 3), WHITE, 0, .36, .12, { rz: -Math.PI / 2, sz: .2 }), (b) => b.ring(.3, .09, '#8a5a00', 0, .4, 0).cyl(.05, .05, .3, '#8a5a00', 0, .36, 0), (b) => b.soft(1, .2, .76, WHITE, 0, 0, 0, { r: .05 }).soft(.9, .2, .7, POP, .03, .2, 0, { ry: .15, r: .05 }).soft(.9, .2, .7, '#57b947', -.02, .4, 0, { ry: -.1, r: .05 })].map((f) => prop(g, f));
    const p = put(g, 'kabir', 6.5, 2.7, -1.2, { shirt: '#ff7fab', hair: 'short' });
    return { head: V(6.5, 2.6, 2.7), update(k, t) {
      const h = [mix(3, .7, ease(k * 1.4)), mix(1.7, 1.5, k), mix(.7, 3, ease(k * 1.4 - .2))];
      bars.forEach((b, i) => { b.scale.y = h[i]; tops[i].position.set(1 + i * 1.5, .24 + h[i] + Math.abs(Math.sin(t * 2 + i)) * .05, .9); tops[i].rotation.y = Math.sin(t + i) * .15; });
      p.rotation.y = mix(-1.1, -.2, ease(k * 2 - 1));
      p.pose({ t, mood: mix(-.6, 1, k), right: mix(1.2, 2.8, ease(k * 2 - 1)), left: mix(1.2, 2.8, ease(k * 2 - 1)), outL: .35, outR: .35, hop: k > .95 ? .1 : 0 });
    } };
  } },

  nykaa: { shop: -3.2, make(g) {
    prop(g, (b) => { for (const y of [1, 2.15, 3.3]) b.soft(4.6, .12, .9, '#ffe3ec', 3.4, y, .5, { r: .05 }); for (const s of [-1, 1]) b.soft(.14, 4.5, .9, '#ffc0d6', 3.4 + s * 2.3, 0, .5, { r: .05 }); b.soft(4.6, 4.4, .1, '#fff2f6', 3.4, 0, .05, { r: .03 }); });
    const kinds = [(c) => (b) => b.cyl(.2, .2, .55, c, 0, 0, 0).cyl(.09, .09, .2, SUN, 0, .55, 0), (c) => (b) => b.cyl(.3, .3, .32, c, 0, 0, 0).cyl(.31, .31, .12, WHITE, 0, .32, 0), (c) => (b) => b.soft(.5, .55, .4, c, 0, 0, 0, { r: .04 }).box(.1, .56, .42, WHITE, 0, 0, 0), (c) => (b) => b.cyl(.12, .12, .4, INK, 0, 0, 0).cyl(.09, .09, .28, c, 0, .4, 0)];
    const cols = ['#ff7fab', BLUE, '#c98f52', '#57b947', '#6b35c9', POP], goods = Array.from({ length: 12 }, (_, i) => prop(g, kinds[(i * 3 + Math.floor(i / 4)) % 4](cols[i % 6]), 1.85 + (i % 4) * 1.03, 1.12 + Math.floor(i / 4) * 1.15, .6));
    const gift = prop(g, (b) => { b.soft(1.1, .8, .9, '#ff5c92', 0, 0, 0, { r: .08 }).box(.2, .82, .92, WHITE, 0, 0, 0).box(1.12, .82, .2, WHITE, 0, 0, 0); for (const s of [-1, 1]) b.ring(.2, .07, WHITE, s * .2, .98, 0, { rz: s * .4 }); });
    const keep = [1, 6, 8], p = put(g, 'aarav', 4.4, 2.8, 2.9);
    return { head: V(4.4, 2.6, 2.8), update(k, t) {
      goods.forEach((o, i) => { const j = keep.indexOf(i); if (j < 0) size(o, 1 - ease(k * 2 - (i % 5) * .12)); else { size(o, mix(1, 1.45, ease(k * 2 - .6))); o.position.y = 1.12 + Math.floor(i / 4) * 1.15 + Math.sin(k * Math.PI) * .1; } });
      size(gift, pop(k * 3 - 1.9)); gift.position.set(p.position.x - .05, .66, 3.5);
      p.rotation.y = mix(2.9, .1, ease(k * 2 - .9)); p.pose({ t, mood: mix(-.8, 1, k), right: mix(k < .05 ? 2.6 : 2, 1.35, ease(k * 2 - 1)), left: mix(.2, 1.35, ease(k * 2 - 1)), outR: mix(-.5, -.12, k), outL: mix(.1, -.12, k) });
    } };
  } },

  mmt: { park: [3.4, -2.9], shop: -3.3, make(g) {
    const plane = prop(g, (b) => { b.pill(.55, 3, WHITE, 0, 0, 0, { rz: Math.PI / 2 }).add(new THREE.ConeGeometry(.5, 1.4, 20), WHITE, -2.5, .12, 0, { rz: Math.PI / 2 }).soft(1, .12, 5, POP, 0, -.15, 0, { r: .05 }).soft(.8, 1.3, .14, POP, -2.6, .2, 0, { r: .05, rz: .35 }).soft(.6, .1, 1.9, POP, -2.7, .2, 0, { r: .04 }).soft(.5, .3, .7, INK, 1.75, .12, 0, { r: .1 }); for (let i = 0; i < 5; i++) b.ball(.11, '#9ed8e6', -1.3 + i * .55, .12, .5, { seg: 8 }); });
    const cards = [0, 1, 2].map((i) => prop(g, (b) => { b.soft(1.5, 2.5, .14, WHITE, 0, 0, 0, { r: .08 }).soft(1.5, .5, .16, BLUE, 0, 2, 0, { r: .06 }); }, 2 + i * 1.72, .5, 1.3));
    const same = cards.map((c) => prop(c, (b) => { for (let r = 0; r < 4; r++) b.box(1.1, .14, .04, '#b9c2cf', 0, .35 + r * .4, .08); }, 0, 0, 0, false));
    const diff = cards.map((c, i) => prop(c, (b) => b.soft(1.1, [.5, .95, 1.45][i], .12, ['#9ed8e6', '#20854a', SUN][i], 0, .3, .1, { r: .05 }), 0, 0, 0, false));
    const p = put(g, 'isha', 6.6, 2.9, -.5); prop(g, (b) => b.soft(.7, .95, .4, '#ff8f5a', 0, .1, 0, { r: .1 }).ring(.16, .04, INK, 0, 1.06, 0, { arc: Math.PI }), 7.4, 0, 3);
    return { head: V(6.6, 2.6, 2.9), update(k, t, near, since) {
      same.forEach((s) => { s.scale.x = Math.max(.001, 1 - ease(k * 2.5)); s.visible = k < .4; }); diff.forEach((d, i) => { d.scale.y = Math.max(.001, ease(k * 2.4 - .8 - i * .2)); d.visible = k > .3; }); cards[1].position.z = mix(1.3, 1.8, ease(k * 2 - 1)); cards[1].scale.setScalar(mix(1, 1.1, ease(k * 2 - 1)));
      const fly = k < .9 ? 0 : clamp(since > 90 ? .55 : (since - .6) / 7); plane.position.set(mix(-3.4, 24, fly ** 1.7), 1 + ease(fly * 1.5 - .12) * 11, mix(3.1, -5, fly)); plane.rotation.z = ease(fly * 3) * .28; plane.visible = fly < 1;
      p.pose({ t, mood: mix(-.8, 1, k), right: mix(1.9, 2.6, k), outR: mix(-.5, .3, k) + (k > .9 ? Math.sin(t * 6) * .2 : 0) });
    } };
  } },

  airbnb: { park: [-3.5, -3.3], shop: -2.6, make(g) {
    const who = ['priya', 'rohan', 'isha', 'kabir'], from = [[1.6, 3.2, .9], [3.4, 3.1, -2.2], [5.1, 3.2, 2.4], [6.8, 3.1, -.8]], to = [[1.2, 2.7, .5], [2.8, 3.1, .2], [5.4, 3.1, -.2], [6.9, 2.7, -.5]];
    const crew = who.map((w, i) => put(g, w, from[i][0], from[i][1], from[i][2])), ideas = [POP, '#39c2b0', '#9b6bff', '#57b947'].map((c) => prop(g, (b) => b.ball(.34, c, 0, 0, 0).ball(.1, WHITE, -.3, -.45, 0, { seg: 8 }).ball(.06, WHITE, -.4, -.68, 0, { seg: 8 })));
    const star = prop(g, (b) => { for (let i = 0; i < 5; i++) b.add(new THREE.ConeGeometry(.26, .62, 4), SUN, Math.sin(i * TAU / 5) * .4, Math.cos(i * TAU / 5) * .4, 0, { rz: -i * TAU / 5, sz: .6, kind: 'glow', on: true }); b.ball(.38, SUN, 0, 0, 0, { sz: .55, kind: 'glow', on: true }); });
    const ball = prop(g, (b) => b.ball(.4, WHITE, 0, 0, 0).ring(.4, .05, POP, 0, 0, 0)), lights = prop(g, (b) => { for (const x of [1, 7.4]) b.cyl(.05, .05, 3.9, INK, x, 0, .2, { seg: 8 }); for (let i = 0; i < 13; i++) { const q = i / 12; b.ball(.13, '#ffe08a', 1 + q * 6.4, 3.8 - Math.sin(q * Math.PI) * .7, .2, { seg: 8, kind: 'glow', on: true }); } });
    return { head: V(3.4, 2.7, 3.1), update(k, t) {
      const q = ease(k * 1.5 - .3);
      crew.forEach((c, i) => { c.position.set(mix(from[i][0], to[i][0], q), .02, mix(from[i][1], to[i][1], q)); c.rotation.y = mix(from[i][2], to[i][2], q); c.pose({ t, mood: mix(-1, 1, k), left: k > .6 ? 2.5 : .2, right: k > .6 ? 2.5 : mix(1.7, .2, k), outL: k > .6 ? .4 + Math.sin(t * 5 + i) * .3 : .1, outR: k > .6 ? .4 - Math.sin(t * 5 + i) * .3 : .1, hop: k > .6 ? .2 : 0 }); });
      ideas.forEach((o, i) => { const m = ease(k * 2.4); o.position.set(mix(from[i][0] + .2, 4.2, m), mix(3.35 + Math.sin(t * 2 + i) * .08, 4.1, m), mix(3, 1.5, m)); size(o, 1 - ease(k * 2.6 - 1)); });
      star.position.set(4.2, 4.3 + Math.sin(t * 1.6) * .1, 1.2); star.rotation.y = Math.sin(t) * .5; size(star, pop(k * 3 - 1.4)); ball.position.set(4.3 + Math.sin(t * .6) * 1.2, .62, 1.1); ball.rotation.z = t * .6; lights.visible = true;
    } };
  } },

  pulse: { park: [-4.8, -4.8], shop: -2.9, make(g) {
    const ring = (c) => toy((b) => b.ring(1, .05, c, 0, 0, 0, { seg: 48 }), false), hot = [0, 1, 2, 3].map(() => { const r = ring('#ff4a3a'); g.add(r); return r; }), cool = [0, 1].map(() => { const r = ring(SUN); g.add(r); return r; });
    const phone = prop(g, (b) => b.soft(1.9, 3.3, .22, INK, 0, 0, 0, { r: .18 }).soft(1.6, 2.8, .24, '#ff7fab', 0, .25, 0, { r: .08, kind: 'glow', on: true }).add(new THREE.ConeGeometry(.42, .7, 3), WHITE, 0, 1.75, .16, { rz: -Math.PI / 2, sz: .2 }), 2, .1, 1.2);
    const tag = prop(g, (b) => { b.soft(2.1, .66, .2, SUN, 0, 0, 0, { r: .09 }); b.box(.12, .26, .04, INK, -.72, .26, .11).box(.12, .09, .04, INK, -.72, .12, .11).box(1.15, .12, .04, INK, .14, .26, .11); }, 2, 2.3, 1.45);
    const crowd = [['rohan', 3.9, 2.7], ['meera', 5, 3.2], ['kabir', 5.9, 2.6], ['priya', 7, 3.1]].map(([w, x, z]) => put(g, w, x, z));
    return { head: V(5, 2.7, 3.2), update(k, t) {
      hot.forEach((r, i) => { const q = (t * .75 + i / 4) % 1, s = .5 + q * 3.3; r.position.set(-2.9, 6, -2.2); r.scale.set(s, s, 1 - q); r.visible = k < .6 && q < .96 - k * 1.5; });
      cool.forEach((r, i) => { const q = (t * .22 + i / 2) % 1, s = .5 + q * 1.1; r.position.set(-2.9, 6, -2.2); r.scale.set(s, s, 1); r.visible = k > .5; });
      size(tag, pop(k * 3 - 1.2));
      crowd.forEach((c, i) => { c.rotation.y = mix(1.2, [-.5, -.15, .3, -.3][i], k); c.pose({ t: t + i * .3, mood: mix(-.7, .8, k), walk: (1 - k) * .9, pace: 11, left: mix(2.6, .1, k), right: mix(2.6, .1, k), outL: .3 * (1 - k) + .1, outR: .3 * (1 - k) + .1 }); });
    } };
  } },

  evenly: { shop: -3.6, make(g) {
    prop(g, (b) => { table(b, 3.7, 2.7, 6.2, 1.3, '#d9a066'); for (let i = 0; i < 5; i++) b.cyl(.34, .28, .06, WHITE, 1.3 + i * 1.2, 1.12, 2.9); b.dome(.2, '#ffc94d', 1.3, 1.17, 2.9).dome(.2, '#e8703a', 3.7, 1.17, 2.9).dome(.2, '#57b947', 6.1, 1.17, 2.9);
      for (const x of [1.9, 4.3, 5.5]) b.cyl(.11, .09, .34, '#ffd98a', x, 1.12, 2.5); for (const x of [.3, 7.3]) b.cyl(.06, .06, 4.3, INK, x, 0, .6, { seg: 8 }); for (let i = 0; i < 15; i++) { const q = i / 14; b.ball(.13, '#ffe08a', .3 + q * 7, 4.2 - Math.sin(q * Math.PI) * .75, .6, { seg: 8, kind: 'glow', on: true }); } });
    const crew = ['meera', 'priya', 'aarav', 'rohan', 'kabir'].map((w, i) => put(g, w, 1.3 + i * 1.2, 1.5));
    const bill = (n) => (b) => { b.soft(.62, 1.9, .07, WHITE, 0, 0, 0, { r: .02 }); for (let r = 0; r < 4; r++) b.box(.42, .08, .02, r === 3 ? POP : '#b9c2cf', 0, 1.5 - r * .36, .045); };
    const parts = [0, 1, 2].map((i) => prop(g, bill(i), 0, 0, 0)), goal = [1.3, 3.7, 6.1].map((x) => x);
    return { head: V(3.7, 2.7, 1.5), update(k, t) {
      parts.forEach((o, i) => { const q = ease(k * 1.6 - .25 - i * .08); o.position.set(mix(3.7 + (i - 1) * .6, goal[i], q), mix(2.9, 2.75, q) + Math.sin(q * Math.PI) * .5 + Math.sin(t * 1.5 + i * q) * .05, mix(2.3, 1.9, q)); o.scale.set(1, mix(1, .5, q), 1); o.rotation.z = Math.sin(q * Math.PI) * (i - 1) * .3; });
      crew.forEach((c, i) => { const cheer = ease(k * 3 - 2); c.rotation.y = mix([.5, .3, 0, -.3, -.5][i], 0, k); c.pose({ t: t + i * .4, mood: mix(-.9, 1, k), right: mix(.9, 2.45, cheer), left: mix(.9, .7, k), outR: cheer * .3, hop: cheer * .07 }); });
    } };
  } },

  end: { shop: -2.2, make(g) {
    prop(g, (b) => { tree(b, 5.4, -1, 1.2); b.soft(2.2, .16, .7, '#c98f52', 4.9, .55, 1.6, { r: .06 }).soft(2.2, .6, .12, '#c98f52', 4.9, .9, 1.25, { r: .05 }); for (const s of [-.9, .9]) b.cyl(.06, .06, .6, INK, 4.9 + s, 0, 1.6); });
    return { head: V(.8, 3, 1), update() {} };
  } },
};
