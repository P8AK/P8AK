// One street and one day. Scrolling moves along the street, and the clock moves with it.
import * as THREE from './assets/vendor/three.module.min.js';
import { TAU, INK, POP, SUN, BLUE, WHITE, SHOPS, light, toy, person, scooterBody, autoRickshaw, carBody, makeDog, tree, flat } from './toys.js';
import { SCENES } from './scenes.js';

export const GAP = 16;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const spring = (value) => ({ // critically damped: starts and stops gently at any frame rate
  value, speed: 0,
  to(goal, time, dt) {
    if (dt <= 0) return this.value;
    const w = 2 / time, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = this.value - goal, s = (this.speed + w * d) * dt;
    this.speed = (this.speed - w * s) * k;
    return (this.value = goal + (d + s) * k);
  },
  set(v) { this.value = v; this.speed = 0; },
});

/* ---------- the light at every hour ---------- */
// minutes, sky (top, middle, horizon), sunlight, its strength, light from the sky, from the ground, strength, night
const HOURS = [
  [360, '#9cc3ee', '#f7d9c6', '#ffbf98', '#ffc08a', 2.0, '#dfe6ff', '#c9a58a', 1.5, .25],
  [420, '#8ccaf3', '#d3e9f0', '#ffe2bd', '#ffdcae', 2.5, '#eef4ff', '#b9c592', 1.7, 0],
  [540, '#7cc8f7', '#b4e1f8', '#e9f6fb', '#fff1d6', 2.7, '#ffffff', '#a9c78f', 1.8, 0],
  [780, '#6fc2f6', '#a8dcf8', '#def2fb', '#fff7e6', 2.8, '#ffffff', '#a9c78f', 1.9, 0],
  [960, '#7cc4f2', '#bfe1ee', '#f6ecd2', '#ffeac2', 2.7, '#ffffff', '#b9c08a', 1.75, 0],
  [1050, '#8cbdeb', '#f3dcc0', '#ffd29a', '#ffd394', 2.6, '#f4efff', '#c9a878', 1.6, 0],
  [1115, '#93a8e0', '#f7b79d', '#ff9a66', '#ffa05c', 2.3, '#dcd2ff', '#b98468', 1.45, .3],
  [1165, '#2a3676', '#6b4a8d', '#e57e6e', '#c98bd0', 1.2, '#a8a4ee', '#6a4f72', 1.25, .82],
  [1235, '#101e50', '#25386f', '#4d5490', '#8fa8ff', 1.0, '#8fa2ee', '#39406e', 1.15, 1],
  [1320, '#0a1538', '#162a5e', '#34487f', '#8fa8ff', 1.0, '#8298ea', '#39406e', 1.1, 1],
  [1440, '#070f2b', '#10204b', '#283a6d', '#8fa8ff', .9, '#7d92e2', '#333b68', 1.05, 1],
].map((h) => h.map((v) => (typeof v === 'string' ? new THREE.Color().setStyle(v, THREE.LinearSRGBColorSpace) : v)));
const col = () => new THREE.Color();
const air = { top: col(), mid: col(), low: col(), sun: col(), sky: col(), ground: col() };
function hour(min) {
  const i = clamp(HOURS.findIndex((h) => h[0] > min) - 1, 0, HOURS.length - 2), a = HOURS[i], b = HOURS[i + 1], k = clamp((min - a[0]) / (b[0] - a[0]));
  for (const [n, j] of [['top', 1], ['mid', 2], ['low', 3], ['sun', 4], ['sky', 6], ['ground', 7]]) air[n].copy(a[j]).lerp(b[j], k);
  air.power = mix(a[5], b[5], k); air.fill = mix(a[8], b[8], k); air.night = mix(a[9], b[9], k);
}

export function startStreet(stage, { stops, calm = false, onPick = () => {}, onFrame = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), canvas = renderer.domElement;
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas);
  canvas.addEventListener('webglcontextlost', () => stage.classList.remove('ready'));
  canvas.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; stage.classList.add('ready'); });

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 4, 260);
  scene.fog = new THREE.Fog('#fff', 62, 150);
  const sky = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .05; sun.shadow.bias = -.0004; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 20, bottom: -18, near: 1, far: 120 });
  // Stands in for the lamps and shop windows at the stop you're at
  const warm = new THREE.PointLight('#ffb765', 0, 26, 1.1);
  scene.add(sky, sun, sun.target, warm);

  /* the sky is painted straight onto the screen: a gradient, the sun or moon, and stars */
  const paint = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false,
    uniforms: { top: { value: air.top }, mid: { value: air.mid }, low: { value: air.low }, line: { value: .5 }, orb: { value: new THREE.Vector3() }, tint: { value: col() }, night: light.night, size: { value: new THREE.Vector2() }, pan: { value: 0 }, time: light.time },
    vertexShader: 'varying vec2 at; void main(){ at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 at; uniform vec3 top, mid, low, orb, tint; uniform float line, night, pan, time; uniform vec2 size;
      float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float h = clamp((at.y - line) / (1. - line), 0., 1.);
        vec3 c = mix(low, mid, smoothstep(0., .42, h)); c = mix(c, top, smoothstep(.3, 1., h));
        vec2 px = at * size; float unit = size.y / 768.;
        vec2 cell = floor((px + vec2(pan, 0.)) / (26. * unit)), in_ = fract((px + vec2(pan, 0.)) / (26. * unit)) - .5;
        float r = rnd(cell); vec2 off = vec2(rnd(cell + 3.1), rnd(cell + 7.7)) * .7 - .35;
        float star = step(.84, r) * smoothstep(.055, .02, length(in_ - off)) * (.55 + .45 * sin(time * (.6 + r) + r * 60.));
        c += star * smoothstep(.75, 1., night) * smoothstep(.1, .6, h) * .8;
        float d = length(px - orb.xy * size) / unit;
        c = mix(c, tint, smoothstep(orb.z + 1.2, orb.z - 1.2, d) * smoothstep(-.02, .03, at.y - line + .03));
        gl_FragColor = vec4(c + (rnd(px) - .5) / 200., 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint); dome.frustumCulled = false; dome.renderOrder = -9; scene.add(dome);

  /* ---------- the ground, the road and everything that never moves ---------- */
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const N = stops.length, L = (N - 1) * GAP, greens = ['#3fa34d', '#57b947', '#2f8f4e', '#4aa85a'];
  const walls = ['#ffd9b8', '#cfe3f5', '#f6c8c8', '#d8ecc8', '#ffe9b0', '#dcd3f2', '#f3d2b3'];
  const chunk = (i) => toy((b) => { // one stop's worth of street, so what's out of view isn't drawn
    b.base.makeTranslation(0, 0, 0);
    b.box(GAP, .3, 30, '#8fcf72', 0, -.34, -18).box(GAP, .3, 7.5, '#e4e2df', 0, -.28, .4).box(GAP, .3, 7.6, '#56627a', 0, -.42, 7.9).box(GAP, .34, .35, '#f6f5f2', 0, -.28, 4.25).box(GAP, .34, .35, '#f6f5f2', 0, -.28, 11.55).box(GAP, .3, 24, '#8fcf72', 0, -.3, 23.6);
    for (let k = 0; k < 4; k++) b.box(1.9, .02, .16, '#f2f4f7', -6 + k * 4, -.12, 7.9);
    for (let k = 0; k < 8; k++) b.box(.04, .02, 7, '#cfccc7', -8 + k * 2, .02, .6);
    b.cyl(.08, .11, 4, INK, -7.4, 0, 3.5, { seg: 10 }).pill(.07, .9, INK, -6.95, 4, 3.5, { rz: Math.PI / 2 }).soft(.7, .18, .36, '#fff3c4', -6.5, 3.78, 3.5, { kind: 'glow', on: true, r: .08 });
    for (let x = -GAP / 2; x < GAP / 2 - 1;) { const w = 3.2 + rand() * 2.4, h = 3.6 + Math.floor(rand() * 3) * 1.7 + rand(); if (rand() > .22) flat(b, x + w / 2, -9.5 - rand() * 2, w, h, walls[Math.floor(rand() * walls.length)], rand); x += w + .5; }
    for (let k = 0; k < 5; k++) tree(b, -8 + k * 3.4 + rand() * 1.6, -5.6 - rand() * 1.2, .8 + rand() * .5, greens[Math.floor(rand() * 4)]);
    tree(b, -6.2 + rand(), -1.6 - rand(), .95 + rand() * .3, greens[i % 4]);
    for (let k = 0; k < 4; k++) { const x = -7 + k * 4 + rand() * 2, z = 12.9 + rand() * 1.2; if (rand() > .4) b.ball(.42 + rand() * .2, greens[Math.floor(rand() * 4)], x, .2, z); else for (let f = 0; f < 3; f++) b.cyl(.03, .03, .4, '#3fa34d', x + f * .3, -.1, z, { seg: 6 }).ball(.13, [SUN, '#ff7fab', WHITE][k % 3], x + f * .3, .36, z, { seg: 8 }); }
  });
  const places = [];
  for (let i = -3; i < N + 3; i++) { const g = chunk(i); g.position.x = i * GAP; scene.add(g); places.push({ g, x: i * GAP }); }

  // Delhi in the distance, in one flat colour that follows the sky
  const far = new THREE.MeshBasicMaterial({ fog: false }), skyline = new THREE.Group();
  const block = (w, h, x, d = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), far); m.position.set(x, h / 2 - 1, d); skyline.add(m); };
  const shape = (g, x, y) => { const m = new THREE.Mesh(g, far); m.position.set(x, y - 1, 0); skyline.add(m); };
  for (let x = -70; x < L * .55 + 90;) { const w = 2.5 + rand() * 5; block(w, 4.5 + rand() * 6, x + w / 2); x += w + rand() * 1.5; }
  const gate = (x) => { block(2.6, 11, x - 3.1); block(2.6, 11, x + 3.1); block(9.4, 3, x); skyline.children.at(-1).position.y = 11; block(6.6, 1.2, x); skyline.children.at(-1).position.y = 13; };
  const minar = (x) => { shape(new THREE.CylinderGeometry(.7, 1.7, 17, 12), x, 8.5); for (const y of [6, 10, 13.5]) shape(new THREE.CylinderGeometry(1.72 - y * .045, 1.72 - y * .045, .5, 12), x, y); shape(new THREE.ConeGeometry(.6, 1.4, 12), x, 17.6); };
  const lotus = (x) => { for (let k = -3; k <= 3; k++) { const m = new THREE.ConeGeometry(2.6, 13 - Math.abs(k) * 2.4, 4); m.rotateZ(-k * .22); shape(m, x + k * 2.6, 6 - Math.abs(k) * .7); } };
  gate(24); minar(62); lotus(104); gate(150); minar(8 + L * .7);
  skyline.position.z = -76; scene.add(skyline);

  /* ---------- the stops ---------- */
  const acts = stops.map(({ id }, i) => {
    const g = new THREE.Group(), x = i * GAP;
    const shop = toy((b) => { b.at(SCENES[id]?.shop ?? -2.6, 0, -1.2); SHOPS[id](b); });
    g.add(shop); g.position.x = x; scene.add(g);
    const act = { id, x, g, shop, k: spring(0), fixed: false, since: 99, ...(SCENES[id]?.make(g) || { update() {}, head: new THREE.Vector3(0, 3, 2) }) };
    places.push({ g, x });
    return act;
  });

  /* ---------- you, on the yellow scooter, and the dog that follows ---------- */
  const scooter = toy(scooterBody(SUN, BLUE)), rider = person({ shirt: POP, hair: 'helmet', hairColor: WHITE, skin: '#d09264' });
  rider.position.set(-.3, .42, 0); rider.rotation.y = Math.PI / 2; scooter.add(rider); scooter.scale.setScalar(1.12); scene.add(scooter);
  const dog = makeDog(); scene.add(dog);
  const traffic = [[autoRickshaw, 5.2], [carBody('#7aa7ff'), 6.4], [carBody(SUN), 5.6], [autoRickshaw, 5.2], [carBody('#ffc0d6'), 6]].map(([make, v], i) => { const m = toy(make); m.rotation.y = Math.PI; scene.add(m); return { m, v, at: i * 44 + 20 }; });

  const PUFFS = 14, puffs = Array.from({ length: PUFFS }, () => ({ age: 9, x: 0, s: 1 })), smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial({ color: '#eef2f6', transparent: true, opacity: .8 }), PUFFS);
  smoke.frustumCulled = false; scene.add(smoke);
  const PIECES = 26, bits = Array.from({ length: PIECES }, () => ({ v: new THREE.Vector3(), at: new THREE.Vector3(), r: 0 })), confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .2, .04), new THREE.MeshLambertMaterial(), PIECES);
  confetti.frustumCulled = false; confetti.visible = false; scene.add(confetti);
  bits.forEach((_, i) => confetti.setColorAt(i, new THREE.Color([POP, SUN, BLUE, '#57b947', '#ff7fab'][i % 5])));
  let burst = 9;

  // Clouds and kites drift, and birds cross at dawn
  const clouds = Array.from({ length: 7 }, (_, i) => { const c = toy((b) => b.ball(1.6, WHITE, 0, 0, 0).ball(1.2, WHITE, 1.7, -.25, .2).ball(1.05, WHITE, -1.6, -.3, 0).ball(.9, WHITE, .6, .8, 0), false); c.children[0].material = new THREE.MeshBasicMaterial({ color: WHITE, fog: false, transparent: true, opacity: .9 }); c.scale.set(1.5 + (i % 3) * .4, .8 + (i % 2) * .2, .6); scene.add(c); return c; });
  const kites = [POP, SUN, BLUE].map((c) => { const k = toy((b) => b.box(1, 1, .06, c, 0, -.5, 0).box(.06, 1.3, .08, WHITE, 0, -.65, 0, { rz: Math.PI / 4 }).box(.1, 1.1, .04, c, -.55, -1.75, 0, { rz: -.4 }), false); k.rotation.z = Math.PI / 4; scene.add(k); return k; });

  // Warm pools of light under the street lamps
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  { const c = dot.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,170,80,1)'); g.addColorStop(.5, 'rgba(255,140,50,.35)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, N * 3);
  { const m = new THREE.Matrix4(); for (let i = 0; i < N; i++) { m.makeScale(9, 1, 8).setPosition(i * GAP - 6.5, .05, 3.6); pools.setMatrixAt(i * 3, m); m.makeScale(9, 1, 5).setPosition(i * GAP - 2.6, .06, 1); pools.setMatrixAt(i * 3 + 1, m); m.makeScale(9, 1, 6).setPosition(i * GAP + 3.5, .07, 2.4); pools.setMatrixAt(i * 3 + 2, m); } }
  pools.frustumCulled = false; scene.add(pools);

  /* ---------- where things are right now ---------- */
  let W = 0, H = 0, goal = 0, clock = 0, shot = null, mouse = 0, shadowAt = '';
  const pos = spring(0), px = spring(0), me = spring(-5), M = new THREE.Matrix4(), v = new THREE.Vector3();
  // The scooter pulls up beside whoever has the problem. Scenes can set a distance for wide and narrow screens, so it doesn't hide the fix
  const park = acts.map((a, i) => i && i < N - 1 ? (SCENES[a.id]?.park ?? [-2.9, -2.9]).map((d) => a.head.x + d) : null);
  const parked = (p) => { const i = clamp(Math.floor(p), 0, N - 2), wide = W > 900, narrow = clamp((1.15 - W / H) / .7), home = -(wide ? 6.6 : mix(6.4, 2.6, narrow)); return p * GAP + mix(park[i]?.[wide ? 0 : 1] ?? home, park[i + 1]?.[wide ? 0 : 1] ?? home, smooth(clamp(p - i))); };
  const minutes = (p) => { const i = clamp(Math.floor(p), 0, N - 2); return mix(stops[i].min, stops[i + 1].min, clamp(p - i)); };

  function frame(dt) {
    const t = calm && !shot ? 0 : clock, p = shot ? shot.i : calm ? (pos.set(goal), goal) : pos.to(goal, .42, dt), min = shot?.min ?? minutes(p), x = p * GAP;
    hour(min); light.night.value = air.night; light.time.value = t;
    sky.color.copy(air.sky).convertSRGBToLinear(); sky.groundColor.copy(air.ground).convertSRGBToLinear(); sky.intensity = air.fill;
    sun.color.copy(air.sun).convertSRGBToLinear(); sun.intensity = air.power;
    scene.fog.color.copy(air.low).convertSRGBToLinear();
    far.color.copy(air.low).lerp(air.mid, .45).lerp(new THREE.Color(.36, .55, .85), .24 - air.night * .1).convertSRGBToLinear();
    poolMat.opacity = smooth((air.night - .35) * 1.6) * .62;
    warm.position.set(x + 3.4, 5.2, 7.5); warm.intensity = smooth((air.night - .4) * 1.8) * 17;
    const dayK = clamp((min - 360) / 750), moon = min > 1135, mk = clamp((min - 1135) / 300), ax = moon ? -.45 : mix(-1, 1, dayK);
    sun.target.position.set(x + 1, 0, 0); sun.position.set(x + 1 + ax * 26, moon ? 34 : 15 + Math.sin(dayK * Math.PI) * 26, 26);

    /* camera: low and far away, like looking at a model on a shelf */
    const wide = W > 900, narrow = clamp((1.15 - W / H) / .7), d = shot?.d ?? mix(47, 58, narrow), high = shot?.high ?? mix(6.4, 9.4, narrow), line = shot?.line ?? (wide ? .5 : mix(.5, .41, narrow));
    camera.fov = shot?.fov ?? mix(24, 32, narrow);
    const aim = shot?.x ?? (wide ? -W * .11 : 0);
    px.to(calm ? 0 : mouse, .9, dt);
    const cx = x + (shot?.dx ?? .9) + px.value * 1.1;
    camera.position.set(cx, high, d); camera.lookAt(x + (shot?.dx ?? .9) + px.value * .25, high, 0); camera.aspect = W / H;
    camera.setViewOffset(W, H, aim, -(line - .5) * H * -1 * -1, W, H); // moves the horizon without tilting the houses
    camera.updateMatrixWorld();
    paint.uniforms.line.value = 1 - (.5 + (line - .5));
    paint.uniforms.pan.value = x * 1.2;
    const unit = H / 768, rise = moon ? Math.sin(mix(.25, 1.45, mk)) : Math.sin(dayK * Math.PI), ox = moon ? mix(.56, .84, mk) : mix(.5, .93, dayK);
    paint.uniforms.orb.value.set(shot ? mix(.2, .85, moon ? mk : dayK) : ox, 1 - line + (moon ? rise * mix(.33, .06, narrow) : rise * mix(.36, .045, narrow) + .035), moon ? 17 : 24);
    paint.uniforms.tint.value.setRGB(1, moon ? .97 : mix(.96, .62, smooth((min - 1000) / 120)), moon ? .86 : mix(.78, .4, smooth((min - 1000) / 120)));

    /* shops, people */
    places.forEach((q) => { q.g.visible = Math.abs(q.x - x) < (W / H > 1 ? 34 : 24); });
    let busy = false;
    acts.forEach((a, i) => {
      if (!a.g.visible) { if (a.fixed) a.k.set(1); return; }
      a.since += dt; const k = calm || shot ? (a.k.set(a.fixed ? 1 : 0), a.k.value) : a.k.to(a.fixed ? 1 : 0, .55, dt);
      a.update(clamp(k), t, Math.abs(p - i) < .6, a.since); busy ||= true;
    });
    skyline.position.x = x * .45 - 4;

    /* scooter */
    const was = me.value, target = shot ? x + (shot.me ?? -99) : parked(p);
    if (shot || calm) me.set(target); else me.to(target, .5, dt);
    const speed = dt > 0 && !shot ? (me.value - was) / dt : 0, dir = shot ? 1 : Math.abs(speed) < .4 ? scooter.userData.dir || 1 : Math.sign(speed);
    scooter.userData.dir = dir;
    scooter.rotation.y += ((dir > 0 ? 0 : Math.PI) - scooter.rotation.y) * (1 - Math.exp(-9 * dt)); scooter.rotation.z = clamp(speed * .006, -.1, .1) * dir;
    scooter.position.set(me.value, -.12 + Math.abs(Math.sin(t * 14)) * clamp(Math.abs(speed) / 60, 0, .05), 9.5);
    const still = Math.abs(speed) < .5, hello = still && (p < .4 || p > N - 1.4);
    rider.pose({ t, sit: .9, left: 1.25, right: hello ? 2.75 : 1.25, outR: hello ? .35 + Math.sin(t * 6) * .25 : .05, outL: .05 });
    const dx = me.value - dir * 2.9; dog.userData.x = shot || calm ? dx : mix(dog.userData.x ?? dx, dx, 1 - Math.exp(-3.2 * dt));
    const dv = dx - dog.userData.x; dog.position.set(dog.userData.x, 0, 10.3); dog.rotation.y = Math.abs(dv) > .3 ? (dv > 0 ? 0 : Math.PI) : dir > 0 ? 0 : Math.PI; dog.run(t, Math.abs(dv) * 4); dog.position.y -= .12;
    smoke.visible = !calm && !shot;
    if (smoke.visible) {
      if (Math.abs(speed) > 1.5 && (puffs.wait = (puffs.wait || 0) - dt) < 0) { puffs.wait = .085; puffs.n = ((puffs.n || 0) + 1) % PUFFS; Object.assign(puffs[puffs.n], { age: 0, x: me.value - dir * 1.4, s: .3 + (puffs.n % 4) * .05 }); }
      puffs.forEach((q, i) => { q.age += dt; const k = clamp(q.age / 1.4), s = q.s * Math.sin(k * Math.PI) * (1 + k * .5) + .0001; M.makeScale(s, s, s).setPosition(q.x, .35 + k * 1.3, 9.5); smoke.setMatrixAt(i, M); }); smoke.instanceMatrix.needsUpdate = true;
    }
    const clear = shot ? 0 : Math.min(...['uber', 'evenly'].map((id) => clamp(Math.abs(p - acts.findIndex((a) => a.id === id)) * 1.6 - .5)));
    traffic.forEach((c, i) => { const span = 44 * traffic.length; let q = (c.at - c.v * t) % span; if (q < 0) q += span; c.m.position.set(x + q - span / 2, -.12, 6); c.m.visible = clear > .02 && Math.abs(q - span / 2) < 36; c.m.scale.setScalar(1.08 * Math.max(.01, clear)); });
    burst += dt; confetti.visible = burst < 1.6 && !calm && !shot;
    if (confetti.visible) { bits.forEach((b, i) => { b.v.y -= 9 * dt; b.v.multiplyScalar(Math.exp(-1.1 * dt)); b.at.addScaledVector(b.v, dt); b.r += dt * 7; const s = clamp((1.6 - burst) * 2); M.makeRotationFromEuler(new THREE.Euler(b.r + i, b.r * .7, i)).scale(v.set(s, s, s)).setPosition(b.at); confetti.setMatrixAt(i, M); }); confetti.instanceMatrix.needsUpdate = true; }
    const gone = smooth((min - 1108) / 45); // white clouds belong to the daytime
    clouds.forEach((c, i) => { const span = 130; let q = (i * 19 + t * .35 - x * .8) % span; if (q < 0) q += span; c.position.set(x + q - span / 2, 24 + (i % 3) * 5.5, -72); const m = c.children[0].material; m.opacity = (1 - gone) * .9; m.color.copy(air.low).lerp(new THREE.Color(1, 1, 1), .72).convertSRGBToLinear(); c.visible = gone < 1; });
    kites.forEach((c, i) => { const q = clamp((min - 420) / 60) * (1 - gone); c.visible = q > 0 && narrow < .5 && !shot; c.scale.setScalar(1.5 * q || .01); c.position.set(x + 8 + i * 7 + Math.sin(t * .5 + i * 2) * 1.6, 16 + i * 2 + Math.sin(t * .8 + i) * .9, -40); c.rotation.z = Math.PI / 4 + Math.sin(t * .9 + i) * .22; });

    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    onFrame(p, min);
  }

  /* ---------- the loop ---------- */
  const resize = () => { W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); paint.uniforms.size.value.set(W, H); frame(0); };
  let last = 0, running = false, visible = true, slow = 0, n = 0, soft = 0;
  function tick(now) {
    if (!running) return;
    const ms = now - last, dt = Math.min(.05, ms / 1000 || 0); last = now; clock += dt;
    // If a device can't keep up, draw fewer pixels instead of fewer frames
    if (ms < 250) { slow += ms; if (++n === 50) { const avg = slow / n; slow = n = 0; if (avg > 21 && soft < 3) { soft++; ratio = Math.max(1, ratio - .35); renderer.setPixelRatio(ratio); if (soft === 2) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } renderer.setSize(W, H, false); } } }
    frame(dt); requestAnimationFrame(tick);
  }
  const update = () => {
    const on = visible && !document.hidden && !calm && !shot;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); } running = on;
    if (calm && visible) frame(0);
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(stage);
  document.addEventListener('visibilitychange', update);

  /* ---------- pressing things in the scene ---------- */
  const pick = (e) => {
    const box = canvas.getBoundingClientRect(), mx = e.clientX - box.left, my = e.clientY - box.top; let best = -1, near = Infinity;
    acts.forEach((a, i) => { if (!a.g.visible) return; v.set(a.x + .6, 2.4, 1).project(camera); const sx = (v.x * .5 + .5) * W, sy = (.5 - v.y * .5) * H; const u = H / 26, q = Math.hypot((mx - sx) / 7.2, (my - sy) / 4.2) / u; if (q < 1 && q < near) { near = q; best = i; } });
    return best;
  };
  let hover = -1;
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mouse = (e.clientX / innerWidth - .5) * 2; hover = pick(e); canvas.style.cursor = hover > 0 ? 'pointer' : ''; });
  canvas.addEventListener('click', (e) => { const i = pick(e); if (i >= 0) onPick(i); });

  resize(); update();
  return {
    go(p, now) { goal = p; if (now) { pos.set(p); me.set(parked(p)); } if (calm) frame(0); },
    at: () => pos.value,
    fix(i, quiet) {
      const a = acts[i]; if (!a || a.fixed) return; a.fixed = true; a.since = 0;
      if (!quiet && !calm) { burst = 0; bits.forEach((b) => { b.at.set(a.x + a.head.x, 2.6, 2.4); b.v.set((rand() - .5) * 7, 3 + rand() * 5, (rand() - .5) * 4); }); }
      if (calm) frame(0);
    },
    // Where the person who's speaking is on screen, in pixels
    head(i) { const a = acts[i]; v.copy(a.head).add(a.g.position).project(camera); return { x: (v.x * .5 + .5) * W, y: (.5 - v.y * .5) * H }; },
    // Used to make the still pictures on the project pages
    still(options, time = 2) { shot = options; running = false; clock = time; acts.forEach((a, i) => { a.fixed = i === options.i && options.fixed !== false; }); frame(.016); },
  };
}
