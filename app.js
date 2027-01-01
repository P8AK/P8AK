import { startDemos } from './demos.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id), $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

startDemos();

/* Case pages load while the pointer is still on the link */
if (HTMLScriptElement.supports?.('speculationrules')) {
  const rules = document.createElement('script');
  rules.type = 'speculationrules';
  rules.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: 'a[href*=".html"]' }, eagerness: 'moderate' }] });
  document.head.append(rules);
}

/* ---------- copy email ---------- */
const copy = byId('copy-email');
if (copy && navigator.clipboard) {
  const text = copy.textContent, said = byId('copied');
  copy.hidden = false; copy.style.minWidth = `${copy.offsetWidth}px`; // the label changes, the button doesn’t
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; said.textContent = ''; } catch { said.textContent = `Your browser blocked the copy. The address is ${copy.dataset.email}`; }
    setTimeout(() => { copy.textContent = text; }, 2500);
  });
}

/* ---------- the project list ---------- */
const tiles = document.querySelector('.tiles');
tiles && document.querySelector('.filter').addEventListener('click', (e) => {
  const b = e.target.closest('[data-show]'); if (!b) return;
  const all = b.dataset.show === 'all';
  const change = () => {
    $$('[data-show]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    tiles.classList.toggle('some', !all);
    $$('.tile', tiles).forEach((t) => { t.hidden = !all && !t.dataset.kind.split(' ').includes(b.dataset.show); });
    byId('shown').textContent = `${$$('.tile:not([hidden])', tiles).length} projects shown`;
  };
  if (!document.startViewTransition || calm) return change();
  $$('.tile', tiles).forEach((t, i) => { t.style.viewTransitionName = `tile-${i}`; });
  document.startViewTransition(change).finished.finally(() => $$('.tile', tiles).forEach((t) => { t.style.viewTransitionName = ''; }));
});

/* ---------- the header is plain on the sky and solid over the page ---------- */
const bar = document.querySelector('.top'), day = byId('day'), sky = day || document.querySelector('.head');
const marks = day ? $$('.links a[href^="#"]').map((a) => [a, document.querySelector(a.getAttribute('href'))]) : [];
const header = () => {
  bar.classList.toggle('past', !sky || sky.getBoundingClientRect().bottom < 64);
  const line = innerHeight * .4; let now = null;
  marks.forEach(([a, to]) => { if (to.getBoundingClientRect().top < line) now = a; });
  marks.forEach(([a]) => { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
};
addEventListener('scroll', header, { passive: true }); header();
if (!day && sky?.classList.contains('night')) bar.classList.add('night');

/* ---------- the day ---------- */
if (day) {
  const stage = byId('stage'), view = byId('view'), cards = $$('.card', stage), sun = byId('sun'), time = byId('time'), say = byId('say'), helped = byId('helped'), N = cards.length;
  const stops = cards.map((c) => ({ id: c.dataset.id, min: +c.dataset.min }));
  const fixed = new Set(); let street = null, now = -1, dragging = false, failed = false;
  const clock = (m) => { m = Math.round(m / 5) * 5; const h = Math.floor(m / 60) % 24; return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  const PEOPLE = N - 2;

  const ticks = stage.querySelector('.ticks');
  const dots = stops.slice(1, -1).map((_, i) => { const d = document.createElement('i'); d.style.left = `${((i + 1) / (N - 1)) * 100}%`; ticks.append(d); return d; });

  // Scrolling rests at each stop for a while, then rides on to the next
  const step = () => (day.offsetHeight - stage.offsetHeight) / (N - 1), top = () => day.getBoundingClientRect().top + scrollY;
  const ride = (raw) => { const i = Math.floor(raw), k = clamp((raw - i - .28) / .44); return i + k * k * (3 - 2 * k); };
  const go = (i, how = calm ? 'instant' : 'smooth') => scrollTo({ top: top() + clamp(i, 0, N - 1) * step(), behavior: how });

  function count() {
    helped.textContent = !fixed.size ? 'Scroll, or drag the sun' : fixed.size === PEOPLE ? 'You helped everyone' : `${fixed.size} of ${PEOPLE} helped`;
    dots.forEach((d, i) => d.classList.toggle('done', fixed.has(stops[i + 1].id)));
  }
  function fix(i, quiet) {
    const { id } = stops[i]; if (fixed.has(id) || i < 1 || i > PEOPLE) return;
    fixed.add(id); cards[i].classList.add('fixed'); street?.fix(i, quiet); count();
    if (quiet) return;
    say.textContent = cards[i].dataset.then;
    try { sessionStorage.setItem('helped', JSON.stringify([...fixed])); } catch { /* private mode */ }
    cards[i].querySelector('.after').setAttribute('role', 'status');
    if (cards[i].contains(document.activeElement) || document.activeElement === document.body) cards[i].querySelector('.go').focus({ preventScroll: true });
  }
  function open(i) { // i is the stop you're resting at, or -1 on the way
    if (i === now) return; now = i;
    cards.forEach((c, k) => { c.classList.toggle('on', k === i); c.inert = k !== i; });
    const c = cards[i]; say.classList.toggle('on', !!c?.dataset.say && !failed);
    if (c?.dataset.say) say.textContent = fixed.has(c.dataset.id) ? c.dataset.then : c.dataset.say;
    if (failed && c) stage.style.backgroundImage = `url(assets/scenes/${c.dataset.id}-wide.webp)`;
  }
  const show = (p, min) => {
    const near = Math.round(p); open(Math.abs(p - near) < .16 ? near : -1);
    const late = min >= 1140; stage.classList.toggle('night', late); bar.classList.toggle('night', late);
    time.textContent = clock(min);
    if (!dragging) sun.value = p;
    sun.setAttribute('aria-valuetext', `${clock(min)}, ${cards[near].querySelector('h1,h2').textContent}`);
  };
  const minutes = (p) => { const i = clamp(Math.floor(p), 0, N - 2); return stops[i].min + (stops[i + 1].min - stops[i].min) * (p - i); };
  const onScroll = () => { const p = ride(clamp((scrollY - top()) / step(), 0, N - 1)); if (street) street.go(p); if (!street || calm) show(p, minutes(p)); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

  /* buttons, the sun and the keyboard */
  stage.addEventListener('click', (e) => {
    if (e.target.closest('.fix')) fix(now); else if (e.target.closest('.go')) go(now + 1);
  });
  sun.addEventListener('pointerdown', () => { dragging = true; });
  sun.addEventListener('input', () => { scrollTo({ top: top() + sun.value * step(), behavior: 'instant' }); });
  const drop = () => { if (dragging) { dragging = false; go(Math.round(sun.value)); } };
  sun.addEventListener('pointerup', drop); sun.addEventListener('pointercancel', drop); sun.addEventListener('change', drop);
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || day.getBoundingClientRect().bottom < innerHeight * .6 || (e.target.matches?.('input,select,textarea') && e.target !== sun)) return;
    const at = Math.round((scrollY - top()) / step()), to = { ArrowRight: at + 1, ArrowLeft: at - 1, ...(e.target === sun && { ArrowUp: at + 1, ArrowDown: at - 1, Home: 0, End: N - 1 }) }[e.key];
    if (to === undefined) return;
    e.preventDefault(); go(to);
  });

  /* picking up where you were, or arriving from a case page */
  try { (JSON.parse(sessionStorage.getItem('helped')) || []).forEach((id) => fix(stops.findIndex((s) => s.id === id), true)); } catch { /* nothing saved */ }
  const arrive = () => { const i = cards.findIndex((c) => c.id && `#${c.id}` === location.hash); if (i > 0) go(i, 'instant'); };
  addEventListener('hashchange', arrive); arrive(); count(); onScroll(); if (now < 0) open(0);

  import('./street.js').then(({ startStreet }) => {
    const start = ride(clamp((scrollY - top()) / step(), 0, N - 1));
    const placeBubble = () => {
      if (now < 1 || !cards[now]?.dataset.say) return;
      const { x, y } = street.head(now), w = say.offsetWidth / 2 + 12, cx = clamp(x, w, innerWidth - w);
      say.style.setProperty('--nib', `${clamp(x - cx, -w + 30, w - 30)}px`);
      say.style.transform = `translate3d(${cx.toFixed(1)}px,${(y - 14).toFixed(1)}px,0) translate(-50%,-100%)`;
    };
    let ready = false;
    street = startStreet(view, { stops, calm, onPick: (i) => { if (i === now) fix(i); else go(i); }, onFrame: (p, min) => { if (!ready) return; show(p, min); placeBubble(); } });
    fixed.forEach((id) => street.fix(stops.findIndex((s) => s.id === id), true));
    ready = true; street.go(start, true); view.classList.add('ready');
    onScroll();
  }).catch((e) => { // no WebGL: still pictures of each stop take over
    console.warn(e); street = null; failed = true; stage.classList.add('failed'); say.classList.remove('on'); const i = now; now = -2; open(i < 0 ? 0 : i);
  });
}
