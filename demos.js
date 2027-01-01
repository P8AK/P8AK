// Small playable demos, one per case. Any element with data-demo="name" gets one.
// All text here is written in this file, so building with innerHTML is safe.

import * as cases from './cases.js';

const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (root, s) => [...root.querySelectorAll(s)];

/* ---------- Evenly: tap who had what ---------- */
function evenly(root) {
  const people = [['Aarav', '#2f6fde'], ['Priya', '#d6336c'], ['Rohan', '#20854a']];
  const items = [['Pepperoni pizza', 840, [0, 1, 2]], ['Chicken biryani', 960, [0, 2]], ['Pints × 4', 880, [0, 2]], ['Veg momos', 240, [1]]];
  let had, paid;
  root.innerHTML = `
    <p class="demo-title">Aarav paid the bill. Tap who had what.</p>
    <ul class="bill">${items.map(([n, p], i) => `<li><span><b>${n}</b><small>${rupees(p)}</small></span><span class="faces">${people.map(([who, c], k) => `<button type="button" class="face" style="--c:${c}" data-i="${i}" data-k="${k}" aria-label="${who} had ${n}">${who[0]}</button>`).join('')}</span></li>`).join('')}</ul>
    <ul class="shares">${people.map(([who, c], k) => `<li style="--c:${c}"><span>${who}</span><i><b></b></i><output></output>${k ? `<button type="button" class="chip" data-pay="${k}">Pay</button>` : '<span class="chip still">Paid the bill</span>'}</li>`).join('')}</ul>
    <p class="demo-note" role="status"></p>
    <button type="button" class="link" data-reset>Start again</button>`;
  const note = root.querySelector('.demo-note');
  function draw() {
    const share = [0, 0, 0];
    items.forEach(([, price], i) => {
      const n = had[i].size, each = Math.floor(price / n);
      had[i].forEach((k) => { share[k] += each; });
      share[0] += price - each * n; // whole rupees, remainder to the payer
    });
    const total = items.reduce((s, x) => s + x[1], 0);
    $$(root, '.face').forEach((b) => b.setAttribute('aria-pressed', had[b.dataset.i].has(+b.dataset.k)));
    $$(root, '.shares li').forEach((li, k) => {
      li.querySelector('i b').style.setProperty('--w', (share[k] / total) * 100 + '%');
      li.querySelector('output').textContent = rupees(share[k]);
      const pay = li.querySelector('[data-pay]');
      if (pay) { const done = paid.has(k) || !share[k]; pay.textContent = done ? 'Square' : 'Pay'; pay.disabled = done; li.classList.toggle('square', done); }
    });
    const left = [1, 2].filter((k) => !paid.has(k) && share[k]);
    root.classList.toggle('all-square', !left.length);
    note.textContent = left.length ? left.map((k) => `${people[k][0]} sees only “You owe Aarav ${rupees(share[k])}”.`).join(' ') : 'Everyone is square, and nobody had to ask.';
  }
  const reset = () => { had = items.map((x) => new Set(x[2])); paid = new Set(); draw(); };
  root.addEventListener('click', (e) => {
    const f = e.target.closest('.face'), p = e.target.closest('[data-pay]');
    if (f) {
      const set = had[f.dataset.i], k = +f.dataset.k;
      if (set.has(k) && set.size === 1) { note.textContent = 'Someone has to have had it.'; return; }
      set.has(k) ? set.delete(k) : set.add(k);
      paid.clear(); draw();
    } else if (p) { paid.add(+p.dataset.pay); draw(); } else if (e.target.closest('[data-reset]')) reset();
  });
  reset();
}

/* ---------- Zepto: smart complements ---------- */
const FOOD = {
  milk: '<path d="M16 20h24v32H16z" fill="#fff"/><path d="M16 20l6-10h12l6 10z" fill="#cfe3f5"/><path d="M16 32h24v10H16z" fill="#2f6fde"/>',
  bread: '<path d="M10 26c0-14 36-14 36 0v24H10z" fill="#d9964a"/><path d="M15 28c0-9 26-9 26 0v17H15z" fill="#ffe2b0"/>',
  eggs: '<path d="M8 36h40l-4 14H12z" fill="#9aa7b8"/><g fill="#fff3e0"><ellipse cx="18" cy="31" rx="6" ry="9"/><ellipse cx="38" cy="31" rx="6" ry="9"/></g><ellipse cx="28" cy="31" rx="6" ry="9" fill="#ffd9ae"/>',
  coffee: '<path d="M14 20h28v32H14z" fill="#6f3f22"/><path d="M12 12h32v9H12z" fill="#ffd43b"/><path d="M14 30h28v12H14z" fill="#fff4df"/>',
  chips: '<path d="M14 10l28 0-3 6 3 36H14l3-36z" fill="#ff5c39"/><circle cx="28" cy="33" r="9" fill="#ffd43b"/>',
  butter: '<path d="M8 28h40v18H8z" fill="#ffd43b"/><path d="M8 28l8-8h40l-8 8z" fill="#ffe98f"/><path d="M48 28l8-8v18l-8 8z" fill="#dcae17"/>',
  jam: '<path d="M14 20h28v30a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="#c2255c"/><path d="M12 11h32v9H12z" fill="#fff"/><path d="M14 30h28v12H14z" fill="#ffe3ec"/>',
  biscuits: '<g fill="#c98f52"><circle cx="20" cy="38" r="13"/><circle cx="36" cy="26" r="13"/></g><g fill="#7a4a2a"><circle cx="16" cy="36" r="2"/><circle cx="24" cy="42" r="2"/><circle cx="33" cy="23" r="2"/><circle cx="40" cy="30" r="2"/></g>',
  dip: '<path d="M10 28h36l-5 22H15z" fill="#fff"/><ellipse cx="28" cy="28" rx="18" ry="6" fill="#57b947"/>',
};
const pic = (id) => `<svg viewBox="0 0 56 56" aria-hidden="true">${FOOD[id]}</svg>`;
function zepto(root) {
  const goods = { milk: ['Milk', 34], bread: ['Bread', 50], eggs: ['Eggs', 72], coffee: ['Coffee', 165], chips: ['Chips', 40], butter: ['Butter', 62], jam: ['Jam', 95], biscuits: ['Biscuits', 45], dip: ['Dip', 89] };
  const goesWith = { bread: ['butter', 'jam'], milk: ['coffee', 'biscuits'], coffee: ['milk', 'biscuits'], eggs: ['bread', 'butter'], chips: ['dip'] };
  const shelf = ['milk', 'bread', 'eggs', 'coffee', 'chips'], TOP = 560, AOV = 372;
  let basket = [], smart = true;
  root.innerHTML = `
    <div class="demo-head"><p class="demo-title">Add something to the basket</p><label class="switch"><input type="checkbox" checked><span></span>Smart Complements</label></div>
    <div class="shelf">${shelf.map((id) => `<button type="button" class="good" data-add="${id}">${pic(id)}<b>${goods[id][0]}</b><small>${rupees(goods[id][1])}</small></button>`).join('')}</div>
    <div class="suggest" aria-live="polite"></div>
    <div class="basket"><ul></ul></div>
    <div class="meter"><span class="fill"><i></i></span><u style="left:${(AOV / TOP) * 100}%"><span>₹372 today</span></u></div>
    <p class="demo-note" role="status"></p><button type="button" class="link" data-reset>Empty the basket</button>`;
  const suggest = root.querySelector('.suggest');
  function draw() {
    const total = basket.reduce((s, id) => s + goods[id][1], 0), last = basket.at(-1);
    root.querySelector('.basket ul').innerHTML = basket.length ? basket.map((id, i) => `<li><button type="button" data-drop="${i}" aria-label="Remove ${goods[id][0]}">${pic(id)}</button></li>`).join('') : '<li class="empty">Nothing here yet</li>';
    const ideas = smart ? [...new Set(basket.slice().reverse().flatMap((id) => goesWith[id] || []))].filter((id) => !basket.includes(id)).slice(0, 2) : [];
    suggest.innerHTML = ideas.length ? `<span>Goes well with that</span>${ideas.map((id) => `<button type="button" class="chip" data-add="${id}">+ ${goods[id][0]} ${rupees(goods[id][1])}</button>`).join('')}` : `<span class="quiet">${!smart ? 'Suggestions are off, so it’s one item and straight to checkout.' : last ? 'Nothing more to suggest.' : 'Suggestions appear here as you add things.'}</span>`;
    root.querySelector('.meter i').style.setProperty('--w', Math.min(100, (total / TOP) * 100) + '%');
    root.querySelector('.meter').classList.toggle('over', total >= AOV);
    root.querySelector('.demo-note').textContent = !basket.length ? 'Can you beat the average order in our case?' : total >= AOV ? `${rupees(total)}. That’s ${total > AOV ? 'past' : 'level with'} the average, without a single search.` : `${rupees(total)} so far, ${rupees(AOV - total)} to go.`;
  }
  root.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]'), drop = e.target.closest('[data-drop]');
    if (add) { if (basket.length < 12) basket.push(add.dataset.add); } else if (drop) basket.splice(+drop.dataset.drop, 1); else if (e.target.closest('[data-reset]')) basket = []; else return;
    draw();
  });
  root.querySelector('input').addEventListener('change', (e) => { smart = e.target.checked; draw(); });
  basket = ['bread']; draw();
}

/* ---------- Uber: move the pickup pin ---------- */
function uber(root) {
  const spots = [
    { x: 92, name: 'Metro gate 2', say: '“Meet me at Metro gate 2.” Both of you know exactly where that is.' },
    { x: 318, name: 'Tea stall', say: '“I’m at the tea stall with the red awning.” The driver can see it from the road.' },
    { x: 540, name: 'Bank corner', say: '“Outside the bank, on the corner.” There’s room to pull over, too.' },
  ];
  let x = 206, raf = 0, carX = 640;
  root.innerHTML = `
    <p class="demo-title">Drag the pin to a better pickup point</p>
    <svg class="street" viewBox="0 0 640 330" role="group" aria-label="A street with a metro gate, a tea stall and a bank">
      <rect width="640" height="330" fill="#bfe8ff"/><circle cx="560" cy="52" r="26" fill="#fff3b8"/>
      <path d="M0 96h60V58h70v38h50V74h70v22h130V48h60v48h70V70h60v26h70v124H0z" fill="#93cdee"/>
      <path d="M0 210h640v120H0z" fill="#4e5d70"/><path d="M0 204h640v18H0z" fill="#eef0f1"/>
      <path d="M10 290h60M110 290h60M210 290h60M310 290h60M410 290h60M510 290h60M610 290h30" stroke="#fff" stroke-width="5" opacity=".7"/>
      <g><path d="M40 112h104v92H40z" fill="#2f6fde"/><path d="M58 142h68v62H58z" fill="#17375e"/><path d="M40 112h104v20H40z" fill="#1c4aa3"/><circle cx="92" cy="122" r="7" fill="#fff"/></g>
      <g><path d="M262 132h112v72H262z" fill="#fff4df"/><path d="M252 112h132l10 32H242z" fill="#ff5c39"/><path d="M280 112h26l-3 32h-31zM332 112h26l9 32h-31z" fill="#fff"/><path d="M254 172h128v12H254z" fill="#a9683a"/><path d="M292 156h18l-3 16h-12zM322 156h18l-3 16h-12z" fill="#d9dce0"/></g>
      <g><path d="M486 104h108v100H486z" fill="#eef0f1"/><path d="M476 104l64-34 64 34z" fill="#bcc4cf"/><path d="M500 116h12v76h-12zM534 116h12v76h-12zM568 116h12v76h-12z" fill="#fff"/><path d="M480 192h120v12H480z" fill="#bcc4cf"/></g>
      ${spots.map((s, i) => `<g class="halo" data-h="${i}"><ellipse cx="${s.x}" cy="214" rx="38" ry="8" fill="#ffd43b"/></g>`).join('')}
      <g class="car"><ellipse cx="0" cy="34" rx="54" ry="6" fill="#10243e" opacity=".4"/><path d="M-50 12c2-8 8-10 16-11l14-18h34l17 18c12 1 19 4 19 14v14h-100z" fill="#fff"/><path d="M-26 0l9-12h14v12zM2-12h11l11 12H2z" fill="#17375e"/><circle cx="-28" cy="29" r="9" fill="#10243e"/><circle cx="28" cy="29" r="9" fill="#10243e"/></g>
      <g class="pin" tabindex="0" role="slider" aria-label="Pickup point" aria-valuemin="20" aria-valuemax="620"><g class="tilt"><path d="M0 0c-24-32-34-48-34-66a34 34 0 0 1 68 0c0 18-10 34-34 66z" fill="#ff5c39" stroke="#fff" stroke-width="4"/><circle cy="-66" r="12" fill="#fff"/></g></g>
    </svg>
    <div class="spots">${spots.map((s, i) => `<button type="button" class="chip" data-s="${i}">${s.name}</button>`).join('')}</div>
    <p class="demo-note" role="status"></p>`;
  const svg = root.querySelector('svg'), pin = root.querySelector('.pin'), car = root.querySelector('.car'), note = root.querySelector('.demo-note');
  const place = () => {
    const spot = spots.find((s) => Math.abs(s.x - x) < 46);
    pin.setAttribute('transform', `translate(${x} ${spot ? 212 : 268})`);
    pin.setAttribute('aria-valuenow', Math.round(x)); pin.setAttribute('aria-valuetext', spot ? spot.name : 'Middle of the road');
    $$(root, '.halo').forEach((h, i) => h.classList.toggle('on', spots[i] === spot));
    $$(root, '[data-s]').forEach((b, i) => b.setAttribute('aria-pressed', spots[i] === spot));
    return spot;
  };
  const setCar = (v) => { carX = v; car.setAttribute('transform', `translate(${v} 262)`); };
  function settle() {
    const spot = spots.find((s) => Math.abs(s.x - x) < 46);
    if (spot) x = spot.x;
    place();
    note.textContent = spot ? spot.say : 'GPS is exact, but this is the middle of the road. Expect a call: “Where are you?”';
    // The car pulls up beside a landmark, or stops short and waits when there isn't one
    const goal = spot ? Math.min(570, spot.x + 72) : Math.min(585, x + 190), from = 700, start = performance.now();
    cancelAnimationFrame(raf);
    if (calm) return setCar(goal);
    const run = (now) => { const p = Math.min(1, (now - start) / 1300), k = 1 - (1 - p) ** 3; setCar(from + (goal - from) * k); if (p < 1) raf = requestAnimationFrame(run); };
    raf = requestAnimationFrame(run);
  }
  const at = (e) => { const b = svg.getBoundingClientRect(); return Math.max(20, Math.min(620, ((e.clientX - b.left) / b.width) * 640)); };
  // The faster the pin is pulled, the further its head swings behind the tip
  const tilt = pin.querySelector('.tilt');
  let drag = false, lean = 0, speed = 0, last = 0, swing = 0, px = x;
  const sway = (now) => {
    const dt = Math.max(.004, Math.min(.032, (now - last) / 1000)); last = now;
    const pull = drag ? Math.max(-28, Math.min(28, -(x - px) / dt * .03)) : 0; px = x;
    speed = (speed + (pull - lean) * 160 * dt) * Math.exp(-13 * dt); lean += speed * dt;
    tilt.setAttribute('transform', `rotate(${lean.toFixed(2)})`);
    if (drag || Math.abs(lean) > .1 || Math.abs(speed) > 1) swing = requestAnimationFrame(sway);
    else { swing = 0; tilt.setAttribute('transform', 'rotate(0)'); }
  };
  pin.addEventListener('pointerdown', (e) => { drag = true; px = x; pin.setPointerCapture(e.pointerId); if (!calm && !swing) { last = performance.now(); swing = requestAnimationFrame(sway); } });
  pin.addEventListener('pointermove', (e) => { if (drag) { x = at(e); place(); } });
  const drop = () => { if (drag) { drag = false; settle(); } };
  pin.addEventListener('pointerup', drop); pin.addEventListener('pointercancel', drop);
  pin.addEventListener('keydown', (e) => { const d = { ArrowLeft: -30, ArrowRight: 30 }[e.key]; if (d) { e.preventDefault(); x = Math.max(20, Math.min(620, x + d)); const s = spots.find((q) => Math.abs(q.x - x) < 46); place(); note.textContent = s ? s.say : 'This is the middle of the road.'; } });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { x = spots[b.dataset.s].x; settle(); } });
  setCar(590); place(); note.textContent = 'GPS is exact, but this is the middle of the road. Expect a call: “Where are you?”';
}

/* ---------- Nykaa: narrow the shelf ---------- */
function nykaa(root) {
  const shapes = {
    bottle: (c, d) => `<path d="M20 6h16v10H20z" fill="${d}"/><path d="M14 18h28v36a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="${c}"/><path d="M14 30h28v14H14z" fill="#fff" opacity=".75"/>`,
    jar: (c, d) => `<path d="M10 24h36v10H10z" fill="${d}"/><path d="M12 34h32v20a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="${c}"/><path d="M12 42h32v8H12z" fill="#fff" opacity=".75"/>`,
    stick: (c, d) => `<path d="M20 34h16v24H20z" fill="${d}"/><path d="M22 24h12v10H22z" fill="#ffd43b"/><path d="M23 24V12l10-5v17z" fill="${c}"/>`,
    set: (c, d) => `<path d="M8 26h40v32H8z" fill="${c}"/><path d="M6 18h44v10H6z" fill="${d}"/><path d="M24 18h8v40h-8z" fill="#fff"/><path d="M28 18c-4-14-18-12-16-4 1 5 10 5 16 4zM28 18c4-14 18-12 16-4-1 5-10 5-16 4z" fill="#fff"/>`,
  };
  // [name, price, category, gift-ready, shape, colours]
  const goods = [['Rose mist', 450, 'Skincare', 0, 'bottle', '#ff7fab', '#a92c5c'], ['Lip duo', 899, 'Makeup', 1, 'stick', '#c2255c', '#10243e'], ['Night cream', 1250, 'Skincare', 0, 'jar', '#7aa7ff', '#1c4aa3'], ['Festive set', 1499, 'Makeup', 1, 'set', '#ff5c39', '#c8452d'],
    ['Oud perfume', 2400, 'Fragrance', 1, 'bottle', '#c98f52', '#6f3f22'], ['Glow set', 1399, 'Skincare', 1, 'set', '#57b947', '#2f8f4e'], ['Body mist', 699, 'Fragrance', 0, 'bottle', '#48b6c4', '#17636d'], ['Matte lipstick', 550, 'Makeup', 0, 'stick', '#e8590c', '#7a3b22'],
    ['Scent minis', 1450, 'Fragrance', 1, 'set', '#6b35c9', '#4a1f96'], ['Clay mask', 780, 'Skincare', 0, 'jar', '#b9824f', '#7a4a2a'], ['Eye palette', 1850, 'Makeup', 1, 'jar', '#d6336c', '#10243e'], ['Face serum', 1990, 'Skincare', 0, 'bottle', '#ffd43b', '#b88a00']];
  let budget = 3000, cat = 'All', gift = false;
  root.innerHTML = `
    <p class="demo-title">Find a Rakshabandhan gift</p>
    <div class="shelves">${goods.map(([n, p, , , s, c, d]) => `<div class="prod"><svg viewBox="0 0 56 60" aria-hidden="true">${shapes[s](c, d)}</svg><b>${n}</b><small>${rupees(p)}</small></div>`).join('')}</div>
    <div class="controls">
      <label class="range">Budget <output>₹3,000</output><input type="range" min="500" max="3000" step="100" value="3000"></label>
      <div class="chips" role="group" aria-label="Category">${['All', 'Skincare', 'Makeup', 'Fragrance'].map((c) => `<button type="button" class="chip" data-c="${c}">${c}</button>`).join('')}</div>
      <label class="switch"><input type="checkbox"><span></span>Gift-ready only</label>
    </div><p class="demo-note" role="status"></p>`;
  const draw = () => {
    let n = 0;
    $$(root, '.prod').forEach((el, i) => { const [, p, c, g] = goods[i], ok = p <= budget && (cat === 'All' || c === cat) && (!gift || g); n += ok; el.classList.toggle('out', !ok); });
    $$(root, '[data-c]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === cat));
    root.querySelector('output').textContent = rupees(budget);
    root.querySelector('.demo-note').textContent = n > 6 ? `${n} things to weigh up. Where would you even start?` : n > 3 ? `${n} left, so it’s getting easier.` : n ? `${n === 1 ? 'Just one' : n} left. Now you can choose with confidence.` : 'Nothing fits this budget and these filters. A good guide would loosen one filter for you.';
  };
  root.querySelector('[type=range]').addEventListener('input', (e) => { budget = +e.target.value; draw(); });
  root.querySelector('[type=checkbox]').addEventListener('change', (e) => { gift = e.target.checked; draw(); });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { cat = b.dataset.c; draw(); } });
  draw();
}

/* ---------- RICE: re-rank Evenly's real backlog ---------- */
function rice(root) {
  const start = [['Join by WhatsApp link', 10, 3, 90, 1], ['Private balances', 10, 2, 90, 1], ['“Equal, except…” split', 8, 2, 80, 1], ['UPI pay and confirm', 9, 3, 80, 2], ['Drafted reminders', 7, 3, 60, 2], ['Bill photo read by AI', 6, 2, 70, 2], ['The Table', 8, 1, 50, 1], ['WhatsApp logging', 5, 2, 40, 5]];
  const dials = [['Reach', 1, 10, 1, (v) => `${v} of 10 groups`], ['Impact', .5, 3, .5, (v) => v], ['Confidence', 10, 100, 10, (v) => v + '%'], ['Effort', 1, 8, 1, (v) => `${v} ${v === 1 ? 'day' : 'days'}`]];
  let rows, pick = 7;
  const score = (r) => (r[1] * r[2] * r[3]) / 100 / r[4];
  root.innerHTML = `
    <div class="rank">${start.map((r, i) => `<button type="button" data-r="${i}"><span>${r[0]}</span><i><b></b></i><output></output></button>`).join('')}</div>
    <div class="dials"><p class="demo-title"></p>${dials.map(([n, a, b, s], i) => `<label class="range">${n} <output></output><input type="range" data-d="${i}" min="${a}" max="${b}" step="${s}"></label>`).join('')}
    <p class="demo-note" role="status"></p><button type="button" class="link" data-reset>Back to my scores</button></div>`;
  function draw() {
    const order = rows.map((r, i) => [score(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1]);
    const max = Math.max(27, ...rows.map(score));
    $$(root, '[data-r]').forEach((el, i) => {
      el.style.setProperty('--at', order.indexOf(i)); el.setAttribute('aria-pressed', i === pick);
      el.querySelector('i b').style.setProperty('--w', (score(rows[i]) / max) * 100 + '%'); el.querySelector('output').textContent = score(rows[i]).toFixed(1);
    });
    root.querySelector('.dials .demo-title').textContent = rows[pick][0];
    $$(root, '[data-d]').forEach((el, i) => { el.value = rows[pick][i + 1]; el.parentElement.querySelector('output').textContent = dials[i][4](rows[pick][i + 1]); });
    const now = order.indexOf(pick) + 1;
    root.querySelector('.demo-note').textContent = `Ranked ${now} of 8${now <= 4 ? ', so it would ship in the first version.' : '. The top four shipped first.'}`;
  }
  const reset = () => { rows = start.map((r) => r.slice()); draw(); };
  root.addEventListener('input', (e) => { if (e.target.dataset.d) { rows[pick][+e.target.dataset.d + 1] = +e.target.value; draw(); } });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { pick = +b.dataset.r; draw(); } else if (e.target.closest('[data-reset]')) reset(); });
  reset();
}

const DEMOS = { evenly, zepto, uber, nykaa, rice, ...cases };
/* ---------- small touches shared by every demo ---------- */
const ease = (p) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 3;
// Two edges on different clocks: the front leaves first, the back catches up
const edges = (from, to, k = 12) => Array.from({ length: k + 1 }, (_, i) => {
  const front = ease(i / k / .8), back = ease((i / k - .18) / .82), right = to.r >= from.r;
  return { l: from.l + (to.l - from.l) * (right ? back : front), r: from.r + (to.r - from.r) * (right ? front : back) };
});

export function glide(group) {
  const mark = document.createElement('i');
  group.classList.add('glide'); group.prepend(mark);
  let was = null;
  const move = (slide) => {
    const chip = group.querySelector('[aria-pressed=true]');
    mark.style.opacity = chip ? 1 : 0;
    if (!chip) { was = null; return; }
    const w = group.offsetWidth, h = group.offsetHeight;
    const at = { l: chip.offsetLeft, r: chip.offsetLeft + chip.offsetWidth, t: chip.offsetTop, b: chip.offsetTop + chip.offsetHeight };
    const clip = ({ l, r }) => `inset(${at.t}px ${w - r}px ${h - at.b}px ${l}px round 12px)`;
    mark.style.clipPath = clip(at);
    if (slide && !calm && was && was.t === at.t && was.l !== at.l) mark.animate(edges(was, at).map((e) => ({ clipPath: clip(e) })), { duration: 340 });
    was = at;
  };
  new MutationObserver(() => move(true)).observe(group, { attributes: true, attributeFilter: ['aria-pressed'], subtree: true });
  new ResizeObserver(() => move(false)).observe(group);
}

// The knob of a switch stretches while it slides and lands round
export function squash(el, size, travel, on, pseudo) {
  if (calm) return;
  const a = { l: 0, r: size }, b = { l: travel, r: travel + size };
  const frames = (on ? edges(a, b) : edges(b, a)).map(({ l, r }) => {
    const s = (r - l) / size;
    return { transform: `translateX(${(l + r - size) / 2}px) scale(${s}, ${1 - (s - 1) * .3})` };
  });
  el.animate(frames, pseudo ? { duration: 340, pseudoElement: pseudo } : { duration: 340 });
}

export function startDemos() {
  $$(document, '[data-demo]').forEach((el) => { el.classList.add('demo', 'demo-' + el.dataset.demo); DEMOS[el.dataset.demo](el); });
  $$(document, '.demo .chips:not(.themes), .demo .spots').forEach(glide);
  document.addEventListener('change', (e) => { if (e.target.matches('.switch input')) squash(e.target.nextElementSibling, 22, 20, e.target.checked, '::after'); });
  // Notes that open with a quote mark hang it outside the text
  const hang = (el) => el.classList.toggle('hang', el.textContent.trim().startsWith('“'));
  $$(document, '.demo-note, .demo blockquote').forEach((el) => { hang(el); new MutationObserver(() => hang(el)).observe(el, { childList: true }); });
}
