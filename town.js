// The 3D town on the home page. Each place on the ring road is a piece of work.
// Tap the ground or a place to drive there, or use the arrow keys.
import * as THREE from './assets/vendor/three.module.min.js';

const TAU = Math.PI * 2;
const ROAD = 19.8;       // ring road radius
const LOTS = 26.1;      // distance of the buildings from the centre
const ISLAND = 32.8;

const PLACES = [
  { id: 'evenly', name: 'Evenly café', title: 'Evenly', text: 'My live app for splitting bills. 26 interviews, then 10 days of building.', go: '#play-evenly', cta: 'Split a bill', more: 'work/evenly.html' },
  { id: 'zepto', name: 'Zepto store', title: 'Zepto', text: 'Why do baskets stay small when delivery is this fast?', go: '#play-zepto', cta: 'Fill a basket', more: 'work/zepto.html' },
  { id: 'zomato', name: 'Zomato kitchen', title: 'Zomato', text: 'What makes the next order feel easier than the last?', go: 'work/zomato.html#try', cta: 'Follow the orders', more: 'work/zomato.html' },
  { id: 'research', name: 'Research lab', title: 'Health forecasting', text: 'A co-authored paper predicting health outcomes across 2,585 ZIP codes.', go: '#more-work', cta: 'See the research', more: 'sdoh-health-forecasting.pdf', moreText: 'Read the paper' },
  { id: 'learning', name: 'Learning library', title: 'Learning recommendations', text: 'A feed that cares if you finish, not just if you click.', go: 'work/learning.html#try', cta: 'Tune the feed', more: 'work/learning.html' },
  { id: 'digest', name: 'Feedback press', title: 'Weekly feedback digest', text: 'Forty reviews go in. Three problems worth fixing come out.', go: 'work/feedback-digest.html#try', cta: 'Beat the model', more: 'work/feedback-digest.html' },
  { id: 'pulse', name: 'PulseReel station', title: 'PulseReel', text: 'Slowing risky reels down without silencing anyone.', go: 'work/pulsereel.html#try', cta: 'Score a reel', more: 'work/pulsereel.html' },
  { id: 'mmt', name: 'MakeMyTrip airfield', title: 'MakeMyTrip', text: 'Three fares that look the same. Can you spot the right one?', go: 'work/makemytrip.html#try', cta: 'Pick a fare', more: 'work/makemytrip.html' },
  { id: 'office', name: 'Office tower', title: 'Experience', text: 'Amdocs, Insight Alpha, ONGC Videsh and more, one stop at a time.', go: '#journey', cta: 'Ride the route' },
  { id: 'support', name: 'AI support desk', title: 'AI customer operations', text: 'Support that finishes the job, or hands it over properly.', go: 'work/ai-operations.html#try', cta: 'Send in a customer', more: 'work/ai-operations.html' },
  { id: 'skills', name: 'Skills workshop', title: 'AI support assistant', text: 'Three Claude skills I built and tested. Try getting a reply past the checker.', go: 'work/support-skills.html#try', cta: 'Check a reply', more: 'work/support-skills.html' },
  { id: 'airbnb', name: 'Airbnb villa', title: 'Airbnb India', text: 'A 30-second quiz that turns a group chat argument into a plan.', go: 'work/airbnb.html#try', cta: 'Blend a group', more: 'work/airbnb.html' },
  { id: 'uber', name: 'Uber pickup', title: 'Uber', text: 'The ride is booked. So why is the pickup still hard?', go: '#play-uber', cta: 'Move the pin', more: 'work/uber.html' },
  { id: 'vitafit', name: 'VitaFit gym', title: 'VitaFit Circuit', text: 'What if missing a workout was fine?', go: 'work/vitafit.html#try', cta: 'Skip a workout', more: 'work/vitafit.html' },
  { id: 'nykaa', name: 'Nykaa gifts', title: 'Nykaa', text: 'From “I need a gift” to a confident purchase.', go: '#play-nykaa', cta: 'Find a gift', more: 'work/nykaa.html' },
  { id: 'contact', name: 'Post box', title: 'Say hello', text: 'I’m looking for associate product manager roles.', go: '#contact', cta: 'Get in touch' },
];
// The tall tower sits at the far side, so it never hides the scooter.
PLACES.forEach((p, i) => { p.angle = Math.PI + ((i - 8) * TAU) / PLACES.length; });

/* ---------- static geometry, merged into two meshes ---------- */

let lights = 0;
class Builder {
  constructor() { this.parts = { solid: [], glow: [] }; this.base = new THREE.Matrix4(); }
  add(geometry, color, x, y, z, { ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, kind = 'solid', steady = false } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(local.premultiply(this.base));
    this.parts[kind].push({ g, c: new THREE.Color(color), s: steady ? -1 : (lights = (lights + .618034) % 1) });
    return this;
  }
  box(w, h, d, color, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, o); }
  cyl(r1, r2, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 12), color, x, y + h / 2, z, o); }
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.detail ?? 1), color, x, y, z, o); }
  mesh(kind, material) {
    const list = this.parts[kind];
    const count = list.reduce((n, p) => n + p.g.attributes.position.count, 0);
    const position = new Float32Array(count * 3), color = new Float32Array(count * 3);
    const seed = new Float32Array(count); // when each light blinks
    let at = 0;
    for (const { g, c, s } of list) {
      const src = g.attributes.position;
      position.set(src.array, at * 3);
      for (let i = 0; i < src.count; i++) c.toArray(color, (at + i) * 3);
      seed.fill(s, at, at + src.count);
      at += src.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(position, 3));
    out.setAttribute('color', new THREE.BufferAttribute(color, 3));
    if (kind === 'glow') out.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    out.computeVertexNormals();
    return new THREE.Mesh(out, material);
  }
}

const BUILD = {
  evenly(b) {
    b.box(6, 3, 3.6, '#fff4df', 0, 0, -1).box(6.4, .35, 4, '#c8452d', 0, 3, -1);
    for (let i = 0; i < 6; i++) b.box(1.02, .16, 1.5, i % 2 ? '#ffffff' : '#ff5c39', -2.55 + i * 1.02, 2.3, 1.4, { rx: .35 });
    b.box(1.1, 1.9, .12, '#7a3b22', -1.9, 0, .84).box(2.6, 1.2, .1, '#ffe08a', .9, .8, .84, { kind: 'glow' });
    b.cyl(1.05, 1.05, .14, '#b8733f', 1.5, 1, 3.4).cyl(.1, .1, 1, '#5c3a22', 1.5, 0, 3.4);
    b.cyl(.55, .55, .08, '#f7c45b', 1.5, 1.14, 3.4).cyl(.44, .44, .1, '#e2542f', 1.5, 1.15, 3.4);
    b.cyl(.05, .05, 2.6, '#f4f4f4', 1.5, 1, 3.4).cyl(.04, 1.7, .8, '#ff5c39', 1.5, 3, 3.4, { seg: 8 });
    for (const x of [.1, 2.9]) b.cyl(.36, .36, .55, '#2f6fde', x, 0, 3.4);
    b.box(2, 1.9, .18, '#ffffff', 1.4, 3.35, -.4).box(1.3, .14, .2, '#c9ced6', 1.4, 4.7, -.38).box(1.3, .14, .2, '#c9ced6', 1.4, 4.35, -.38).box(.8, .22, .2, '#ff5c39', 1.15, 3.8, -.38);
  },
  zepto(b) {
    b.box(6.2, 3.1, 4, '#6b35c9', 0, 0, -1).box(6.5, .4, 4.3, '#4a1f96', 0, 3.1, -1);
    b.box(2.6, 2.1, .1, '#ffd43b', -1.4, 0, 1.03).box(2.2, .1, .14, '#e0b21c', -1.4, .6, 1.06).box(2.2, .1, .14, '#e0b21c', -1.4, 1.2, 1.06);
    b.box(2, 1.2, .1, '#ffe9a6', 1.6, .9, 1.03, { kind: 'glow' });
    b.cyl(1.35, 1, 1.1, '#ffd43b', 0, 3.5, -.8, { seg: 10 }).ball(.55, '#ff5c39', -.5, 4.75, -.6).ball(.5, '#57b947', .5, 4.7, -1).box(.6, 1.1, .6, '#ffffff', .1, 4.3, -.2);
    b.box(.9, .8, .9, '#c98f52', 2.4, 0, 2.4).box(.8, .7, .8, '#dba768', 2.3, .8, 2.5, { ry: .4 }).box(.9, .8, .9, '#c98f52', 1.2, 0, 2.7, { ry: -.3 });
  },
  research(b) {
    b.cyl(2.7, 2.9, 2.3, '#f1f5fa', 0, 0, -1, { seg: 16 }).cyl(2.95, 2.95, .3, '#2f8f9d', 0, 2.3, -1, { seg: 16 });
    b.add(new THREE.SphereGeometry(2.5, 16, 6, 0, TAU, 0, Math.PI / 2), '#48b6c4', 0, 2.6, -1);
    b.cyl(.42, .55, 3, '#f1f5fa', .5, 3.4, .3, { rx: .8, seg: 10 }).cyl(.46, .46, .2, '#ffd43b', .5, 5.4, 1.55, { rx: .8, seg: 10 });
    b.box(1.1, 1.6, .2, '#17375e', 0, 0, 1.78);
    for (const s of [-1, 1]) b.box(.8, .8, .2, '#fff0b8', s * 1.5, .9, 1.28, { ry: s * .5, kind: 'glow' });
    // Bar chart on the lawn
    [.7, 1.2, 1.7, 2.3].forEach((h, i) => b.box(.45, h, .45, ['#8bd0ff', '#4aa3f0', '#2f6fde', '#ff5c39'][i], 2.1 + i * .58, 0, 2.5));
  },
  office(b) {
    b.box(4.2, 7.6, 3.6, '#2f6fde', -.6, 0, -1.4).box(4.5, .35, 3.9, '#1c4aa3', -.6, 7.6, -1.4).box(2.8, 5.6, 3, '#e8eef7', 2.4, 0, -1).box(3, .3, 3.2, '#b9c6d9', 2.4, 5.6, -1);
    for (let f = 0; f < 5; f++) for (let c = 0; c < 4; c++) b.box(.62, .8, .1, '#d9f1ff', -2.1 + c, 1.9 + f * 1.15, .42, { kind: 'glow' });
    for (let f = 0; f < 3; f++) for (let c = 0; c < 2; c++) b.box(.7, .8, .1, '#d9f1ff', 2.05 + c * 1.05, 1.2 + f * 1.4, .52, { kind: 'glow' });
    b.box(1.3, 1.4, .2, '#10243e', -.6, 0, .42).cyl(.06, .06, 1.8, '#ffffff', -.6, 7.9, -1.4).ball(.2, '#ff5c39', -.6, 9.8, -1.4, { kind: 'glow' });
  },
  uber(b) {
    b.box(4.4, .22, 2.2, '#c9d2dd', -.6, 0, -.6).box(4.4, 2.4, .12, '#9ed8e6', -.6, .2, -1.6);
    for (const x of [-2.7, 1.5]) b.box(.16, 2.8, .16, '#10243e', x, .2, .2);
    b.box(4.8, .24, 2.5, '#10243e', -.6, 2.9, -.6).box(2.6, .16, .7, '#c98f52', -.6, .8, -1);
    b.box(2.6, 2, 2.4, '#fff4df', 3.4, 0, -2.2);
    for (let i = 0; i < 4; i++) b.box(.72, .14, 1.2, i % 2 ? '#ffffff' : '#ff5c39', 2.33 + i * .72, 1.9, -.6, { rx: .3 });
    b.box(2.6, .9, .4, '#a9683a', 3.4, 0, -.7).cyl(.16, .2, .4, '#c0c7cf', 3, .9, -.7).cyl(.16, .2, .4, '#c0c7cf', 3.7, .9, -.7);
  },
  nykaa(b) {
    b.box(5, 3.9, 4, '#ff7fab', 0, 0, -1).box(5.5, .9, 4.5, '#ff5c92', 0, 3.9, -1);
    b.box(.9, 3.92, 4.06, '#ffffff', 0, 0, -1).box(.92, .92, 4.56, '#ffffff', 0, 3.9, -1).box(5.52, .92, .8, '#ffffff', 0, 3.9, -1);
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(.75, .25, 6, 12), '#ffffff', s * .75, 5.4, -1, { sx: 1.15, rz: s * .35 });
    b.ball(.38, '#ffd43b', 0, 5.15, -1);
    b.box(1.3, 1.2, .12, '#fff0b8', -1.5, 1, 1.03, { kind: 'glow' }).box(1.3, 1.2, .12, '#fff0b8', 1.5, 1, 1.03, { kind: 'glow' }).box(.92, 1.9, .14, '#a92c5c', 0, 0, 1.05);
    b.cyl(.3, .36, 1, '#ff5c92', -2.6, 0, 2.2).cyl(.18, .18, .4, '#ffd43b', -2.6, 1, 2.2).cyl(.42, .42, .6, '#ffffff', -1.7, 0, 2.7).cyl(.44, .44, .16, '#ff7fab', -1.7, .6, 2.7);
  },
  zomato(b) {
    b.box(6, 2.9, 3.8, '#e23d3d', 0, 0, -1).box(6.4, .35, 4.2, '#a92222', 0, 2.9, -1);
    b.box(2.6, 1.3, .1, '#ffe08a', -1.3, .8, .94, { kind: 'glow' }).box(1.2, 1.9, .12, '#7d1515', 1.7, 0, .95);
    for (let i = 0; i < 6; i++) b.box(1.02, .16, 1.3, i % 2 ? '#ffffff' : '#ffc94d', -2.55 + i * 1.02, 2.2, 1.4, { rx: .35 });
    b.cyl(1.9, 1, 1.2, '#ffffff', 0, 3.4, -1, { seg: 16 }).add(new THREE.SphereGeometry(1.75, 14, 6, 0, TAU, 0, Math.PI / 2), '#ffc94d', 0, 4.55, -1, { sy: .6 });
    b.ball(.4, '#f0932b', -.6, 5.4, -.5).ball(.4, '#f0932b', .7, 5.4, -1.2).ball(.3, '#3fa34d', .2, 5.6, -.5).ball(.28, '#3fa34d', -.6, 5.4, -1.5);
    for (const x of [-2.2, 0]) b.cyl(.5, .5, .12, '#ffffff', x, .9, 2.9).cyl(.08, .08, .9, '#7d1515', x, 0, 2.9);
  },
  mmt(b) {
    b.box(8.6, .05, 2.3, '#33445e', 0, .05, 1.9);
    for (let i = 0; i < 5; i++) b.box(.9, .02, .16, '#ffffff', -3.4 + i * 1.7, .1, 1.9);
    b.cyl(.75, 1, 4, '#f1f5fa', -2.6, 0, -1.8, { seg: 10 }).cyl(1.5, 1.1, 1.1, '#d9f1ff', -2.6, 4, -1.8, { seg: 10, kind: 'glow' }).cyl(1.6, 1.6, .25, '#ff5c39', -2.6, 5.1, -1.8, { seg: 10 });
    b.box(4.6, 1.9, 2.4, '#e8eef7', 1.6, 0, -2.1).box(4.9, .3, 2.7, '#2f6fde', 1.6, 1.9, -2.1).box(3.6, .8, .1, '#d9f1ff', 1.6, .6, -.88, { kind: 'glow' });
    // Plane, nose to the right
    b.add(new THREE.CylinderGeometry(.62, .62, 4, 12), '#ffffff', .4, 1.3, 1.9, { rz: Math.PI / 2 }).ball(.62, '#ffffff', 2.4, 1.3, 1.9, { detail: 2, sx: 1.4 }).add(new THREE.CylinderGeometry(.62, .2, 1.4, 12), '#ffffff', -2.3, 1.4, 1.9, { rz: -Math.PI / 2 });
    b.box(1.1, .12, 5.4, '#ff5c39', .4, 1.1, 1.9).box(.8, 1.3, .14, '#ff5c39', -2.6, 1.6, 1.9).box(.6, .1, 2, '#ff5c39', -2.6, 1.5, 1.9).box(.4, .26, .8, '#10243e', 2.55, 1.45, 1.9);
  },
  airbnb(b) {
    b.box(4.8, 2.6, 3.2, '#fff4df', -1.2, 0, -1.5).add(new THREE.CylinderGeometry(0, 3.7, 2, 4), '#ff5c39', -1.2, 3.6, -1.5, { ry: Math.PI / 4, sz: .8 });
    b.box(1, 1.7, .12, '#7a3b22', -1.2, 0, .12); for (const x of [-2.7, .3]) b.box(.9, .9, .12, '#ffe08a', x, .9, .12, { kind: 'glow' });
    b.box(3.6, .16, 2.4, '#ffffff', 1.9, .04, 2.1).box(3.1, .1, 1.9, '#48c6e0', 1.9, .13, 2.1);
    b.cyl(.14, .22, 3.2, '#8a5a34', 3.3, 0, -.6, { rz: -.1, seg: 7 });
    for (let i = 0; i < 6; i++) b.box(1.7, .1, .5, '#2f8f4e', 3.45 + Math.cos(i * TAU / 6) * .8, 3.15, -.6 - Math.sin(i * TAU / 6) * .8, { ry: i * TAU / 6 });
    b.box(1.5, .16, .6, '#ffd43b', -1.9, .3, 2.4).box(.6, .16, .6, '#ffd43b', -2.8, .5, 2.4, { rz: -.7 });
  },
  support(b) {
    b.box(6, 3, 3.6, '#167683', 0, 0, -1).box(6.3, .35, 3.9, '#0e5a66', 0, 3, -1).box(4.4, 1.2, .1, '#d9f1ff', -.5, 1.1, .84, { kind: 'glow' }).box(1, 1.9, .12, '#0a424b', 2.3, 0, .84);
    b.box(3, 1.7, .5, '#ffffff', -1.1, 4, -1).box(.5, .7, .5, '#ffffff', -1.9, 3.35, -1).box(2, .2, .54, '#9fb2c6', -1.2, 5.1, -1).box(1.4, .2, .54, '#9fb2c6', -1.5, 4.6, -1);
    b.box(2.1, 1.3, .5, '#ff7a5c', 1.7, 4.6, -.4).box(.4, 1.3, .4, '#ff7a5c', 2.2, 3.35, -.4).box(.3, .7, .56, '#ffffff', 1.4, 4.85, -.4, { rz: .75 }).box(.3, 1, .56, '#ffffff', 1.9, 4.75, -.4, { rz: -.75 });
    b.box(3.4, .9, .7, '#ffd43b', -1, 0, 2.2);
  },
  vitafit(b) {
    b.box(6, 2.9, 3.6, '#1c6b4d', 0, 0, -1).box(6.3, .35, 3.9, '#124a35', 0, 2.9, -1).box(3.4, 1.5, .1, '#d9f1ff', -1, .7, .84, { kind: 'glow' }).box(1.1, 1.9, .12, '#ffd43b', 2, 0, .84);
    const bar = (r, l, c, x) => b.add(new THREE.CylinderGeometry(r, r, l, 14), c, x, 4.6, -1, { rz: Math.PI / 2 });
    bar(.2, 5.4, '#e9edf2', 0); for (const s of [-1, 1]) { bar(1.3, .5, '#ff5c39', s * 1.6); bar(1, .45, '#d8431b', s * 2.15); }
    b.box(.4, .9, .4, '#e9edf2', 0, 3.25, -1);
    ['#ffd43b', '#ffd43b', '#9ed8ff', '#ffd43b'].forEach((c, i) => b.cyl(.42, .42, .16, c, -2.4 + i * 1.3, .05, 2.4));
  },
  learning(b) {
    const book = (w, d, y, c, x, ry) => b.box(w, 1.3, d, c, x, y, -1, { ry }).box(w - .2, .9, d + .06, '#fff8ea', x + .16, y + .2, -1, { ry });
    book(6.2, 3.8, 0, '#2f6fde', 0, 0); book(5.4, 3.5, 1.3, '#ff5c39', .1, .08); book(4.8, 3.3, 2.6, '#6b35c9', -.1, -.06);
    b.cyl(1, 1, .7, '#17375e', -.1, 3.9, -1, { seg: 10 }).box(3, .18, 3, '#10243e', -.1, 4.6, -1, { ry: Math.PI / 4 }).box(.1, 1, .1, '#ffd43b', 1.7, 3.8, -.6);
    b.box(1.1, 1.1, .1, '#ffe08a', 0, 0, .96, { kind: 'glow' });
    b.box(.16, 1.2, .16, '#8a5a34', 3.2, 0, 2.2); for (const [r, c, z] of [[.95, '#ffffff', 2.2], [.65, '#ff5c39', 2.26], [.32, '#ffffff', 2.32]]) b.add(new THREE.CylinderGeometry(r, r, .12, 18), c, 3.2, 1.8, z, { rx: Math.PI / 2 });
  },
  digest(b) {
    b.box(5.6, 2.8, 3.6, '#4544b8', 0, 0, -1).box(5.9, .35, 3.9, '#2f2e88', 0, 2.8, -1).box(1.4, 1.2, .1, '#ffe08a', -1.7, .9, .84, { kind: 'glow' }).box(1.4, 1.2, .1, '#ffe08a', 1.7, .9, .84, { kind: 'glow' });
    b.cyl(.5, .5, .7, '#d8512f', 0, 3.1, -1, { seg: 10 }).cyl(1.9, .5, 1.5, '#ff7a5c', 0, 3.8, -1, { seg: 14 }).cyl(2, 2, .22, '#ffb39f', 0, 5.2, -1, { seg: 14 });
    [['#ffffff', -.7, 5.5, .4], ['#ffd43b', .5, 5.8, -.3], ['#ffffff', .1, 6.5, .7]].forEach(([c, x, y, r]) => b.box(1, .7, .08, c, x, y, -1, { rz: r, ry: r }));
    b.box(1.5, .7, .16, '#10243e', 0, .8, .84).box(1.2, .06, 2, '#ffffff', 0, .85, 1.7, { rx: .3 }).box(1.2, .5, 1, '#ffffff', 0, .05, 3);
  },
  skills(b) {
    b.box(6, 2.8, 3.6, '#ffb07a', 0, 0, -1);
    for (const s of [-1, 0, 1]) b.box(2.02, .3, 4, '#a9562a', s * 2, 3, -1, { rz: .25 });
    b.box(2.6, 2.1, .1, '#ffe08a', -1.2, 0, .84, { kind: 'glow' }).box(2.8, .3, .3, '#a9562a', -1.2, 2.1, .9);
    b.add(new THREE.TorusGeometry(1.1, .22, 8, 20), '#10243e', .3, 5.1, -1).add(new THREE.CylinderGeometry(1, 1, .1, 18), '#d9f1ff', .3, 5.1, -1, { rx: Math.PI / 2 }).box(.34, 1.4, .34, '#10243e', 1.5, 3.1, -1, { rz: .75 });
    b.box(.24, .6, .3, '#20854a', 0, 4.75, -1, { rz: .75 }).box(.24, 1.1, .3, '#20854a', .55, 4.65, -1, { rz: -.65 });
    [['#2f6fde', -.2], ['#ff5c39', 1.4], ['#57b947', 3]].forEach(([c, x]) => b.box(1.2, .7, .8, c, x, 0, 2.4).box(.5, .22, .2, '#10243e', x, .7, 2.4));
  },
  pulse(b) {
    b.box(5.4, 2.5, 3.6, '#a3195b', -.3, 0, -1).box(5.7, .35, 3.9, '#7a0f42', -.3, 2.5, -1).box(3, 1.3, .1, '#ffe08a', -1.1, .7, .84, { kind: 'glow' }).box(1, 1.8, .12, '#4d0829', 1.5, 0, .84);
    for (const [x, z] of [[-.7, -.4], [.7, -.4], [-.7, -1.6], [.7, -1.6]]) b.box(.14, 3.2, .14, '#ffffff', x * .8 - 1, 2.85, z);
    b.box(1.5, .14, 1.6, '#ff5c39', -1, 4.2, -1).box(1.5, .14, 1.6, '#ff5c39', -1, 5.9, -1).cyl(.06, .06, 1, '#ffffff', -1, 6, -1).ball(.24, '#ff5c39', -1, 7.1, -1, { kind: 'glow' });
    b.cyl(1.15, .3, .6, '#ffffff', 1.4, 3.3, -.8, { rx: .9, seg: 14 }).cyl(.05, .05, .9, '#ff5c39', 1.4, 3.5, -.3, { rx: .9 }).cyl(.16, .2, .6, '#c0c7cf', 1.4, 2.8, -1);
    [['#57b947', .5], ['#ffd43b', .95], ['#ff9f43', 1.4]].forEach(([c, h], i) => b.box(.7, h, .7, c, -2.4 + i * .85, 0, 2.4));
  },
  contact(b) {
    b.box(1, 1.3, 1, '#7a4a2a', 0, 0, 0).box(2.4, 1.9, 3.2, '#ff5c39', 0, 1.3, 0);
    b.add(new THREE.CylinderGeometry(1.2, 1.2, 3.2, 14, 1, false, 0, Math.PI), '#ff5c39', 0, 3.2, 0, { rx: Math.PI / 2, rz: Math.PI / 2 });
    b.box(1.6, .2, .1, '#10243e', 0, 2.6, 1.62).box(.12, 1.5, .5, '#ffd43b', 1.3, 2.6, -.4).box(.12, .6, 1, '#ffd43b', 1.3, 3.7, -.1);
    b.box(1.3, .85, .06, '#ffffff', 0, 2.75, 1.75, { rx: -.25 });
  },
};

function buildStatic() {
  const b = new Builder();
  b.cyl(ISLAND, ISLAND + .6, 1.2, '#7fd069', 0, -1.2, 0, { seg: 56 });
  b.cyl(ISLAND + .6, ISLAND - 5, 4.5, '#b9824f', 0, -5.7, 0, { seg: 28 });
  const flat = (r1, r2, color, y) => b.add(new THREE.RingGeometry(r1, r2, 72), color, 0, y, 0, { rx: -Math.PI / 2 });
  flat(ROAD - 2.3, ROAD + 2.3, '#e9edf2', .03);
  flat(ROAD - 1.9, ROAD + 1.9, '#4b5a70', .05);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    b.box(.16, .02, .8, '#ffffff', Math.sin(a) * ROAD, .055, Math.cos(a) * ROAD, { ry: a + Math.PI / 2 });
  }
  // Fountain in the middle
  b.cyl(3, 3.2, .5, '#e9edf2', 0, 0, 0, { seg: 20 }).cyl(2.6, 2.6, .08, '#4fc3f7', 0, .48, 0, { seg: 20 });
  b.cyl(.4, .6, 1.7, '#e9edf2', 0, .4, 0, { seg: 10 }).cyl(1.2, .5, .4, '#e9edf2', 0, 2, 0, { seg: 12 }).cyl(1, 1, .08, '#4fc3f7', 0, 2.36, 0, { seg: 12 });

  // Repeatable scatter, so the town looks the same on every visit
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const greens = ['#3fa34d', '#57b947', '#2f8f4e'];
  for (let i = 0; i < 190; i++) {
    const a = rand() * TAU, outer = rand() > .3, r = outer ? ROAD + 3.4 + rand() * (ISLAND - ROAD - 4.4) : 4.6 + rand() * (ROAD - 8);
    const near = PLACES.some((p) => outer && Math.abs(Math.atan2(Math.sin(a - p.angle), Math.cos(a - p.angle))) * r < 5.4 && r < ISLAND - 2);
    if (near) continue;
    const x = Math.sin(a) * r, z = Math.cos(a) * r, s = .7 + rand() * .6, g = greens[Math.floor(rand() * 3)];
    if (rand() > .45) b.cyl(.16 * s, .22 * s, .9 * s, '#8a5a34', x, 0, z, { seg: 6 }).ball(.95 * s, g, x, 1.65 * s, z).ball(.6 * s, g, x + .4 * s, 2.3 * s, z);
    else if (rand() > .4) b.cyl(.16 * s, .2 * s, .5 * s, '#8a5a34', x, 0, z, { seg: 6 }).cyl(0, 1 * s, 1.5 * s, g, x, .5 * s, z, { seg: 7 }).cyl(0, .75 * s, 1.3 * s, g, x, 1.3 * s, z, { seg: 7 });
    else b.ball(.2, ['#ffd43b', '#ff7fab', '#ffffff'][i % 3], x, .2, z, { detail: 0 });
  }
  // Street lamps
  for (let i = 0; i < 22; i++) {
    const a = ((i + .5) / 22) * TAU + .02, x = Math.sin(a) * (ROAD - 2.7), z = Math.cos(a) * (ROAD - 2.7);
    b.cyl(.06, .08, 2.3, '#10243e', x, 0, z, { seg: 6 }).ball(.24, '#fff0b8', x, 2.45, z, { kind: 'glow' });
  }
  return b;
}

function buildPlace(p) {
  const b = new Builder();
  b.box(9, .06, 7.4, '#dfe6ee', 0, 0, -.2);
  BUILD[p.id](b);
  return b;
}

function makeBalloon() {
  const b = new Builder();
  const stripes = ['#ff5c39', '#ffffff', '#ffd43b', '#ffffff'];
  for (let i = 0; i < 12; i++) b.add(new THREE.SphereGeometry(2.4, 2, 10, (i * TAU) / 12, TAU / 12, 0, Math.PI * .82), stripes[i % 4], 0, 0, 0, { sy: 1.12 });
  b.cyl(1.25, .55, 1, '#ff5c39', 0, -3.1, 0, { seg: 12 }).box(1.1, .8, 1.1, '#a9683a', 0, -4.9, 0);
  for (const x of [-.45, .45]) for (const z of [-.45, .45]) b.box(.06, 1.2, .06, '#5c3a22', x, -4.2, z);
  return b;
}

// Critically damped spring: starts and stops gently, at any frame rate
const spring = (value) => ({
  value, speed: 0,
  to(goal, time, dt) {
    if (dt <= 0) return this.value;
    const w = 2 / time, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = this.value - goal, t = (this.speed + w * d) * dt;
    this.speed = (this.speed - w * t) * k;
    return (this.value = goal + (d + t) * k);
  },
  set(v) { this.value = v; this.speed = 0; },
});
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const toy = () => new THREE.MeshLambertMaterial({ vertexColors: true });

function makeScooter() {
  const b = new Builder();
  b.box(.62, .22, 1.5, '#ffd43b', 0, .42, 0).box(.62, .95, .2, '#ffd43b', 0, .45, .72, { rx: -.2 }).box(.56, .55, .7, '#ffd43b', 0, .6, -.5).box(.5, .14, .8, '#10243e', 0, 1.14, -.45);
  b.box(.95, .1, .1, '#10243e', 0, 1.45, .55).box(.85, .8, .72, '#2f6fde', 0, 1.25, -1.05).box(.87, .12, .74, '#ffffff', 0, 1.6, -1.05);
  for (const z of [.85, -.7]) b.add(new THREE.CylinderGeometry(.34, .34, .2, 12), '#10243e', 0, .34, z, { rz: Math.PI / 2 }).add(new THREE.CylinderGeometry(.16, .16, .22, 10), '#e9edf2', 0, .34, z, { rz: Math.PI / 2 });
  // Rider
  b.box(.5, .75, .36, '#ff5c39', 0, 1.25, -.25).ball(.27, '#b87748', 0, 2.24, -.2).add(new THREE.SphereGeometry(.35, 10, 6, 0, TAU, 0, Math.PI * .55), '#ffffff', 0, 2.3, -.22);
  for (const s of [-1, 1]) b.box(.15, .15, .8, '#ff5c39', s * .33, 1.6, .15, { rx: .2 }).box(.2, .2, .75, '#17375e', s * .17, 1.12, .05).box(.18, .55, .2, '#17375e', s * .17, .62, .4);
  b.ball(.13, '#fff6cf', 0, 1.2, .9, { kind: 'glow', steady: true });
  return b;
}

function makeCar() {
  const b = new Builder();
  b.box(1.3, .5, 2.7, '#ffffff', 0, .3, 0).box(1.14, .5, 1.4, '#9ed8e6', 0, .8, -.1).box(1.16, .1, 1.3, '#ffffff', 0, 1.28, -.1).box(1.32, .14, 2.72, '#10243e', 0, .42, 0);
  for (const s of [-1, 1]) for (const z of [.85, -.85]) b.add(new THREE.CylinderGeometry(.3, .3, .2, 10), '#10243e', s * .62, .3, z, { rz: Math.PI / 2 });
  for (const s of [-1, 1]) b.box(.26, .16, .06, '#fff6cf', s * .4, .52, 1.36, { kind: 'glow', steady: true });
  return b;
}

/* ---------- the running scene ---------- */

export function startTown(stage, { night, onVisit, calm, visited = [] }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);
  // A phone can take the graphics away while the page is in the background: show the picture until they're back
  renderer.domElement.addEventListener('webglcontextlost', () => stage.classList.remove('ready'));
  renderer.domElement.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; stage.classList.add('ready'); });
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 220);
  const sky = new THREE.HemisphereLight('#ffffff', '#9fc58d', 1.9);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.5);
  sun.position.set(-26, 40, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 110 });
  scene.add(sky, sun);

  const solidMat = toy();
  const glowMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffcf6b', emissiveIntensity: 0 });
  // Each light goes off for a second or two, then back on, at its own pace
  const blink = { time: { value: 0 }, night: { value: 0 } };
  if (!calm) glowMat.onBeforeCompile = (s) => {
    s.uniforms.uTime = blink.time; s.uniforms.uNight = blink.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed; uniform float uTime; varying float vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = seed < 0. ? 1. : smoothstep(-.4, -.15, sin(uTime * (1. + fract(seed * 7.3) * 1.1) + seed * 40.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vLit;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(mix(.74, .4, uNight), 1., vLit);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vLit;');
  };
  const assemble = (b, shadows) => {
    const group = new THREE.Group();
    const solid = b.mesh('solid', solidMat);
    solid.castShadow = solid.receiveShadow = shadows;
    group.add(solid);
    if (b.parts.glow.length) group.add(b.mesh('glow', glowMat));
    return group;
  };
  scene.add(assemble(buildStatic(), true));
  const lots = new Map(PLACES.map((p) => {
    const g = assemble(buildPlace(p), true);
    g.position.set(Math.sin(p.angle) * LOTS, 0, Math.cos(p.angle) * LOTS); g.rotation.y = p.angle + Math.PI;
    scene.add(g);
    return [p, { g, size: 1, push: 0 }];
  }));

  const blob = (w, l) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: '#10243e', transparent: true, opacity: .28, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.set(w, l, 1); m.position.y = .08;
    return m;
  };
  const scooter = assemble(makeScooter(), false);
  scooter.add(blob(.6, 1.3)); scooter.scale.setScalar(1.25);
  const car = assemble(makeCar(), false);
  car.add(blob(.9, 1.6));
  scene.add(scooter, car);

  // Smoke: a few puffs, used again and again, that grow, rise and shrink away behind the scooter
  const PUFFS = 16, puffs = Array.from({ length: PUFFS }, () => ({ age: 9, x: 0, z: 0, dx: 0, dz: 0, size: 1 }));
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#dfe6ee', transparent: true, opacity: .8 }), PUFFS);
  smoke.frustumCulled = false; smoke.visible = !calm;
  scene.add(smoke);
  const puffAt = new THREE.Matrix4(), LIFE = 1.7;
  let nextPuff = 0, sinceLast = 0, wasX = 0, wasZ = 0;
  function puff(dt) {
    const moved = Math.hypot(me.x - wasX, me.z - wasZ), size = scooter.scale.x;
    wasX = me.x; wasZ = me.z; sinceLast += dt;
    if (moved > dt * .8 && moved < 3 && sinceLast > .11) {
      sinceLast = 0;
      const bx = -Math.sin(me.heading), bz = -Math.cos(me.heading), side = (nextPuff % 3 - 1) * .12;
      Object.assign(puffs[nextPuff], { age: 0, x: me.x + bx * 1.15 * size + bz * side, z: me.z + bz * 1.15 * size - bx * side, dx: bx * .5, dz: bz * .5, size: size * (.38 + (nextPuff % 4) * .035) });
      nextPuff = (nextPuff + 1) % PUFFS;
    }
    puffs.forEach((p, i) => {
      p.age += dt;
      const k = Math.min(1, p.age / LIFE), s = p.size * (k < .45 ? .35 + .65 * Math.sin((k / .45) * Math.PI / 2) : Math.cos(((k - .45) / .55) * Math.PI / 2)) + .0001;
      puffAt.makeScale(s, s, s).setPosition(p.x + p.dx * p.age, .5 * size + 1.5 * k * size, p.z + p.dz * p.age);
      smoke.setMatrixAt(i, puffAt);
    });
    smoke.instanceMatrix.needsUpdate = true;
  }

  // A floating pin over the pickup point
  const pinShape = new Builder();
  pinShape.ball(.8, '#ff5c39', 0, 1.6, 0, { detail: 2 }).cyl(.72, 0, 1.5, '#ff5c39', 0, -.1, 0, { seg: 14 }).ball(.34, '#ffffff', 0, 1.65, .58);
  const pin = assemble(pinShape, false);
  const uber = PLACES.find((p) => p.id === 'uber');
  scene.add(pin);

  const cloudShape = new Builder();
  cloudShape.ball(1.5, '#ffffff', 0, 0, 0).ball(1.1, '#ffffff', 1.5, -.2, .2).ball(1, '#ffffff', -1.5, -.25, 0).ball(.8, '#ffffff', .5, .7, .3);
  const clouds = Array.from({ length: 11 }, (_, i) => { const c = assemble(cloudShape, false); c.userData = { a: Math.PI - 1.1 + i * .75 * (i < 4 ? 1 : .86), r: 38 + (i % 2) * 5, y: 8 + (i % 3) * 2 }; c.userData.size = i % 2 ? 1.3 : 1; scene.add(c); return c; });

  const balloon = assemble(makeBalloon(), false);
  scene.add(balloon);

  const marker = new THREE.Mesh(new THREE.RingGeometry(.5, .8, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2; marker.position.y = .1; marker.visible = false;
  scene.add(marker);

  let hot = null;
  /* labels are real buttons, so the town also works with a keyboard */
  const labels = PLACES.map((p) => {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'sign'; el.textContent = p.name;
    el.addEventListener('click', () => travel(p));
    el.addEventListener('pointerenter', () => { hot = p; });
    el.addEventListener('pointerleave', () => { hot = null; });
    stage.append(el);
    return { el, p, w: 0, state: '', top: new THREE.Vector3(Math.sin(p.angle) * LOTS, { office: 8.9, contact: 5, uber: 5.4, airbnb: 5.6, mmt: 6.2, pulse: 7.6 }[p.id] || 6.6, Math.cos(p.angle) * LOTS) };
  });

  /* driving */
  const me = { x: Math.sin(.5) * (ROAD - .9), z: Math.cos(.5) * (ROAD - .9), heading: .5 + Math.PI / 2, speed: 0 };
  let route = [], trip = null, playing = false, here = null, steering = false;
  const keys = new Set();
  const seen = new Set(visited.filter((id) => PLACES.some((p) => p.id === id)));
  let orbit = 0, facing = 0; // what a drag adds to the camera angle, and where the camera wants to be

  const begin = () => { if (!playing) { playing = true; orbit = 0; stage.classList.add('playing'); } };

  function show(place) {
    here = place;
    if (place) { seen.add(place.id); lots.get(place).push += 1.6; }
    labels.forEach((l) => { l.el.classList.toggle('here', l.p === place); l.el.classList.toggle('seen', seen.has(l.p.id)); l.w = 0; });
    onVisit(place, seen, PLACES.length);
  }

  // Follows the ring road the short way round. Long trips go faster, so none drags on.
  function travel(place) {
    begin();
    const turn = wrap(place.angle - Math.atan2(me.x, me.z)), dir = Math.sign(turn) || 1, left = Math.abs(turn);
    const along = Math.sin(me.heading) * Math.cos(place.angle - turn) - Math.cos(me.heading) * Math.sin(place.angle - turn);
    if (along * dir < 0) me.speed = 0;
    route = []; steering = false; orbit = 0; marker.visible = false;
    trip = { place, dir, left, top: Math.min(27, Math.max(9, left * ROAD / 1.9)) };
    if (calm) { me.x = Math.sin(place.angle) * ROAD; me.z = Math.cos(place.angle) * ROAD; me.heading = place.angle + Math.PI / 2; me.speed = 0; trip = null; }
    if (here !== place) show(place);
  }
  const hop = (by) => {
    const i = here ? PLACES.indexOf(here) + by : by > 0 ? 0 : -1;
    travel(PLACES[(i + PLACES.length) % PLACES.length]);
  };

  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  // How far this point on screen is from a building, roof included. Infinity when it's not on it.
  const mid = new THREE.Vector3(), rim = new THREE.Vector3();
  const over = (q, x, y) => {
    mid.set(Math.sin(q.angle) * LOTS, q.id === 'office' ? 4 : 1.8, Math.cos(q.angle) * LOTS);
    rim.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(q.id === 'office' ? 4.6 : 3.8).add(mid);
    mid.project(camera); rim.project(camera);
    const d = Math.hypot((mid.x * .5 + .5) * W - x, (.5 - mid.y * .5) * H - y);
    return d < ((rim.x - mid.x) / 2) * W ? d : Infinity;
  };
  const pick = (x, y) => {
    let best = null, bestD = Infinity;
    for (const q of PLACES) { const d = over(q, x, y); if (d < bestD) { best = q; bestD = d; } }
    return best;
  };
  // Buildings lift a little under the mouse, so it's clear they can be pressed
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || press) return;
    hot = pick(e.offsetX, e.offsetY);
    stage.classList.toggle('over', !!hot);
  });
  renderer.domElement.addEventListener('pointerleave', () => { hot = null; });
  let press = null, tapped = false, home = false; // home: a live picture on a phone’s first screen, which only the page responds to
  stage.addEventListener('pointerdown', (e) => { if (!home && e.target === renderer.domElement) press = { x: e.clientX, y: e.clientY, orbit, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!press) return;
    const dx = e.clientX - press.x;
    if (Math.abs(dx) > 8) press.moved = true;
    if (press.moved) { orbit = press.orbit - dx * .006; stage.classList.add('dragging'); }
  });
  addEventListener('pointercancel', () => { press = null; stage.classList.remove('dragging'); });
  addEventListener('pointerup', (e) => {
    const p = press; press = null; stage.classList.remove('dragging');
    tapped = !!p && !p.moved && Math.abs(e.clientY - p.y) <= 8;
  });
  // Acts on the click, not the release: on a phone the card would otherwise open under the finger and take the tap
  renderer.domElement.addEventListener('click', (e) => {
    if (!tapped || home) return;
    tapped = false;
    const box = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const near = pick(e.clientX - box.left, e.clientY - box.top);
    if (near) return travel(near);
    if (!ray.ray.intersectPlane(ground, hit) || Math.hypot(hit.x, hit.z) > ISLAND) return;
    begin();
    route = [[hit.x, hit.z]]; trip = null; steering = false;
    marker.position.set(hit.x, .1, hit.z); marker.visible = true;
  });

  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  stage.addEventListener('keydown', (e) => {
    const k = KEYS[e.code];
    if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); begin(); route = []; trip = null; steering = true; orbit = 0; keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(KEYS[e.code]));
  addEventListener('blur', () => keys.clear());

  function drive(dt) {
    if (!playing) {
      if (calm) { me.x = ROAD * .6; me.z = ROAD * .8; me.heading = 2.2; return; }
      // Tours the ring road by itself until someone takes over
      const r = Math.hypot(me.x, me.z), a = Math.atan2(me.x, me.z) + dt * .19, nr = r + (ROAD - .9 - r) * ease(2, dt);
      me.x = Math.sin(a) * nr; me.z = Math.cos(a) * nr; me.heading += wrap(a + Math.PI / 2 - me.heading) * ease(6, dt); me.speed = 0;
      return;
    }
    let want = 0;
    if (keys.size) {
      const turn = (keys.has('left') ? 1 : 0) - (keys.has('right') ? 1 : 0);
      want = keys.has('up') ? 11 : keys.has('down') ? -4 : 0;
      me.heading += turn * dt * 2.6 * (want < 0 ? -1 : 1);
      if (!want && turn) want = 3;
    } else if (trip) {
      const r = Math.hypot(me.x, me.z), a = Math.atan2(me.x, me.z);
      const goal = Math.min(trip.top, Math.sqrt(2 * 16 * trip.left * ROAD));
      me.speed += (goal - me.speed) * ease(goal < me.speed ? 14 : 3.2, dt);
      const by = Math.min(trip.left, (me.speed * dt) / ROAD);
      trip.left -= by;
      const na = a + by * trip.dir, nr = r + (ROAD - r) * ease(2.6, dt);
      me.x = Math.sin(na) * nr; me.z = Math.cos(na) * nr;
      me.heading += wrap(na + (trip.dir * Math.PI) / 2 - me.heading) * ease(8, dt);
      if (trip.left < .002) { trip = null; me.speed = 0; }
      return;
    } else if (route.length) {
      const [x, z] = route[0], dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
      if (d < (route.length > 1 ? 1.2 : .5)) route.shift();
      else {
        const diff = Math.atan2(Math.sin(Math.atan2(dx, dz) - me.heading), Math.cos(Math.atan2(dx, dz) - me.heading));
        me.heading += diff * ease(7, dt);
        want = (route.length > 1 ? 10 : Math.min(9, 2 + d * 2.5)) * Math.max(.15, Math.cos(diff));
      }
    } else marker.visible = false;
    me.speed += (want - me.speed) * ease(keys.size ? 4 : 5, dt);
    me.x += Math.sin(me.heading) * me.speed * dt;
    me.z += Math.cos(me.heading) * me.speed * dt;
    // Stay on the island and out of the buildings
    const push = (cx, cz, r) => {
      const dx = me.x - cx, dz = me.z - cz, d = Math.hypot(dx, dz) || 1;
      if (d < r) { me.x = cx + (dx / d) * r; me.z = cz + (dz / d) * r; if (route.length === 1) { route = []; } }
    };
    push(0, 0, 4);
    PLACES.forEach((p) => push(Math.sin(p.angle) * (LOTS + .8), Math.cos(p.angle) * (LOTS + .8), 4.4));
    const d = Math.hypot(me.x, me.z);
    if (d > ISLAND - 1.2) { me.x *= (ISLAND - 1.2) / d; me.z *= (ISLAND - 1.2) / d; }
  }

  function visit() {
    if (!playing || trip) return;
    let best = null, bestD = here ? 5 : 4.2;
    for (const p of PLACES) {
      const d = Math.hypot(me.x - Math.sin(p.angle) * ROAD, me.z - Math.cos(p.angle) * ROAD);
      if (d < bestD) { best = p; bestD = d; }
    }
    if (best !== here) show(best);
  }

  let W = 0, H = 0, drawn = false;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    labels.forEach((l) => { l.w = 0; });
    if (drawn) step(0); // resizing clears the canvas, so draw again at once
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const look = new THREE.Vector3(), v = new THREE.Vector3();
  const cam = { zoom: spring(0), turn: spring(0), x: spring(0), z: spring(0) };
  function frameCamera(dt) {
    const far = Math.max(1, 1.15 / camera.aspect), r = Math.hypot(me.x, me.z);
    // On a trip the camera stands in the park and looks out at the shopfronts. With the keys it rides behind.
    let base = facing;
    if (!playing) base = 0;
    else if (steering) base = me.heading + Math.PI;
    else if (r > 7) base = Math.atan2(me.x, me.z) + Math.PI;
    facing += wrap(base - facing);
    const out = steering ? 0 : .1, gx = playing ? me.x * (1 + out) + (steering ? Math.sin(me.heading) * 4 : 0) : 0, gz = playing ? me.z * (1 + out) + (steering ? Math.cos(me.heading) * 4 : 0) : 0;
    if (calm) { cam.zoom.set(playing ? 1 : 0); cam.turn.set(facing + orbit); cam.x.set(gx); cam.z.set(gz); }
    const k = cam.zoom.to(playing ? 1 : 0, 1.05, dt), az = cam.turn.to(facing + orbit, press?.moved ? .12 : steering ? .55 : .8, dt);
    const d = (far > 1 || home ? 110 * Math.min(1.5, far) : 116) * (1 - k) + 46 * Math.min(1.15, far) * k;
    const flat = .76 + .12 * k, up = .65 - .2 * k;
    look.set(cam.x.to(gx, .38, dt), (1.5 + (far > 1 ? 1.5 : home ? .7 : 0)) * (1 - k) + 2.4 * k, cam.z.to(gz, .38, dt));
    camera.position.set(look.x + Math.sin(az) * d * flat, look.y + d * up, look.z + Math.cos(az) * d * flat);
    camera.lookAt(look);
    // Keeps the town clear of the headline, and the place clear of its card
    const wide = W > 900;
    camera.setViewOffset(W, H, wide ? -W * (.2 - .11 * k) : 0, wide ? 0 : H * .13 * k, W, H);
    camera.updateMatrixWorld();
    return az;
  }

  // Signs near the camera go first. One that would cover another fades out until there's room.
  function placeLabels() {
    const taken = [];
    // Sizes are read once and kept, so the browser never has to redo its layout mid-frame
    const roof = W > 900 ? 100 : playing ? 40 : 0; // signs stay clear of the page header
    labels.forEach((l) => { if (!l.w) l.w = l.el.offsetWidth; });
    labels.forEach((l) => { v.copy(l.top).project(camera); l.x = (v.x * .5 + .5) * W; l.y = (.5 - v.y * .5) * H; l.behind = v.z > 1; if (l.p === here) l.y = Math.max(l.y, roof); l.depth = l.p === here || l.p === hot ? -9 : v.z; });
    for (const l of [...labels].sort((a, b) => a.depth - b.depth)) {
      const off = l.behind || l.x < -60 || l.x > W + 60 || l.y < roof - 24 || l.y > H + 20;
      const half = l.w / 2 + 6, cx = Math.min(W - half, Math.max(half, l.x));
      const clash = !off && taken.some((t) => Math.abs(t.x - cx) < t.half + half - 6 && Math.abs(t.y - l.y) < 30);
      if (!off && !clash) taken.push({ x: cx, y: l.y, half });
      const state = off ? 'off' : clash ? 'faint' : 'on';
      if (state !== l.state) { l.el.style.visibility = off ? 'hidden' : ''; l.el.classList.toggle('faint', clash); l.state = state; }
      if (!off) l.el.style.transform = `translate3d(${cx.toFixed(1)}px,${l.y.toFixed(1)}px,0) translate(-50%,-100%)`;
    }
  }

  let dark = night ? 1 : 0, wantDark = dark;
  const mix = (m, a, b) => m.set(a).lerp(new THREE.Color(b), dark);
  function light() {
    mix(sky.color, '#ffffff', '#9db4f2'); mix(sky.groundColor, '#9fc58d', '#3b4f86'); sky.intensity = 1.9 - dark * .55;
    mix(sun.color, '#fff1d6', '#9db8ff'); sun.intensity = 2.5 - dark * 1.5;
    glowMat.emissiveIntensity = (calm ? 0 : .22) + dark * (calm ? .95 : .73); blink.night.value = dark;
  }
  light();

  let last = 0, clock = 0, running = false, visible = true;
  // If a device can't keep up, draw fewer pixels instead of fewer frames
  let slow = 0, frames = 0, before = null, settled = false;
  function pace(ms) {
    if (ms > 250) return;
    slow += ms;
    if (++frames < 45) return;
    const now = slow / frames, use = (r) => { ratio = r; renderer.setPixelRatio(r); renderer.setSize(W, H, false); };
    slow = frames = 0;
    if (settled) return;
    if (before && now > before.ms * .93) { settled = true; use(before.ratio); } // it didn't help, for example in low power mode
    else if (now > 21 && ratio > 1) { before = { ms: now, ratio }; use(Math.max(1, ratio - .35)); }
    else before = null;
  }
  // From above, anything floating on the near side would cover the town, so it shrinks away
  const airy = (a) => Math.max(.001, Math.min(1, Math.max(cam.zoom.value * 1.6 - .4, -Math.cos(a - cam.turn.value) * 4 + .6)));
  let lean = 0, lastHeading = 0;
  function tick(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    pace((now - last)); last = now; clock += dt;
    step(dt);
    requestAnimationFrame(tick);
  }
  function step(dt) {
    drive(dt); visit();
    if (dark !== wantDark) { dark = calm ? wantDark : dark + Math.sign(wantDark - dark) * Math.min(Math.abs(wantDark - dark), dt * 1.6); light(); }
    const t = calm ? 0 : clock;
    blink.time.value = t;
    scooter.position.set(me.x, 0, me.z); scooter.rotation.y = me.heading;
    if (dt > 0 && !calm) {
      lean += (Math.max(-.3, Math.min(.3, (-wrap(me.heading - lastHeading) / dt) * me.speed * .016)) - lean) * ease(7, dt);
      scooter.rotation.z = lean;
    }
    lastHeading = me.heading;
    // From far away on a phone the scooter would be a speck, so it's drawn larger there
    scooter.scale.setScalar(1.25 + (home || camera.aspect < 1.15 ? .85 * (1 - Math.min(1, cam.zoom.value)) : 0));
    if (!calm) puff(dt);
    for (const [p, l] of lots) {
      l.push += ((p === hot ? 1.07 : 1) - l.size) * 190 * dt - l.push * (1 - Math.exp(-11 * dt));
      l.size += l.push * dt;
      if (calm) l.size = 1;
      if (l.g.scale.y !== l.size) l.g.scale.set(1 + (l.size - 1) * .35, l.size, 1 + (l.size - 1) * .35);
    }
    const ca = -t * .22 + 2;
    car.position.set(Math.sin(ca) * (ROAD + .95), .05, Math.cos(ca) * (ROAD + .95)); car.rotation.y = ca - Math.PI / 2;
    pin.position.set(Math.sin(uber.angle) * (LOTS - 2.8), 1.1 + Math.sin(t * 2.4) * .25, Math.cos(uber.angle) * (LOTS - 2.8));
    marker.scale.setScalar(1 + Math.sin(t * 5) * .12);
    clouds.forEach((c) => { const { a, r, y } = c.userData; const s = a + Math.sin(t * .05 + a) * .25; c.position.set(Math.sin(s) * r, y, Math.cos(s) * r - 4 * (1 - cam.zoom.value)); c.scale.setScalar(airy(s) * c.userData.size); });
    const b = t * .035 + 2.5;
    balloon.scale.setScalar(airy(b));
    balloon.position.set(Math.sin(b) * 39, 13 + Math.sin(t * .5) * .8, Math.cos(b) * 39);
    pin.rotation.y = frameCamera(dt); if (!home) placeLabels();
    renderer.render(scene, camera); drawn = true;
    renderer.shadowMap.autoUpdate = false; // buildings never move
  }
  let resting = false; // closed on a phone, so nothing needs drawing
  const update = () => {
    const on = visible && !resting && !document.hidden;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    running = on;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(stage);
  document.addEventListener('visibilitychange', update);
  show(null); step(0); update();

  return {
    setNight(on) { wantDark = on ? 1 : 0; },
    rest(on) { resting = on; update(); },
    home(on) { home = on; labels.forEach((l) => { l.w = 0; }); },
    next: () => hop(1),
    back: () => hop(-1),
    reset() { playing = steering = false; trip = null; route = []; orbit = 0; marker.visible = false; stage.classList.remove('playing'); show(null); },
  };
}
