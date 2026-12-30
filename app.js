import { squash, startDemos } from './demos.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = (id) => document.getElementById(id);
let town = null;

/* ---------- day and night (the first value is set in the page head) ---------- */
const toggle = byId('theme');
const isNight = () => root.dataset.theme === 'dark';
const label = () => { toggle.setAttribute('aria-pressed', isNight()); };
toggle.addEventListener('click', () => {
  root.dataset.theme = isNight() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private mode */ }
  label(); squash(toggle.firstElementChild, 32, 34, isNight()); town?.setNight(isNight());
});
label();

startDemos();

/* Case pages load while the pointer is still on the link */
if (HTMLScriptElement.supports?.('speculationrules')) {
  const rules = document.createElement('script');
  rules.type = 'speculationrules';
  rules.textContent = JSON.stringify({ prefetch: [{ where: { selector_matches: 'a[href*=".html"]' }, eagerness: 'moderate' }] });
  document.head.append(rules);
}

/* ---------- experience route ---------- */
const stops = [...document.querySelectorAll('.route [role=tab]')];
const openStop = (tab, focus) => {
  stops.forEach((s) => {
    const on = s === tab;
    s.setAttribute('aria-selected', on); s.tabIndex = on ? 0 : -1;
    byId(s.getAttribute('aria-controls')).hidden = !on;
  });
  document.querySelector('.route').style.setProperty('--at', stops.indexOf(tab));
  if (focus) tab.focus();
};
stops.forEach((s, i) => {
  s.addEventListener('click', () => openStop(s));
  s.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); openStop(stops[(i + d + stops.length) % stops.length], true); }
  });
});
if (stops.length) openStop(stops[0]);

/* ---------- copy email ---------- */
const copy = byId('copy-email');
if (copy && navigator.clipboard) {
  const text = copy.textContent, said = byId('copied');
  copy.hidden = false;
  copy.style.minWidth = `${copy.offsetWidth}px`; // the label changes, the button doesn’t
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; said.textContent = ''; } catch { said.textContent = `Your browser blocked the copy. The address is ${copy.dataset.email}`; }
    setTimeout(() => { copy.textContent = text; }, 2500);
  });
}

/* ---------- the town ---------- */
const stage = byId('town');
if (stage) {
  const card = byId('place'), count = byId('count');
  let visited = [];
  try { visited = JSON.parse(sessionStorage.getItem('visited')) || []; } catch { /* private mode */ }
  const onVisit = (p, seen, all) => {
    card.hidden = !p;
    count.textContent = seen.size === all ? 'You’ve seen the whole town' : `${seen.size} of ${all} places visited`;
    try { sessionStorage.setItem('visited', JSON.stringify([...seen])); } catch { /* private mode */ }
    if (!p) return;
    card.querySelector('h2').textContent = p.title;
    card.querySelector('p').textContent = p.text;
    const [go, more] = card.querySelectorAll('a');
    go.href = p.go; go.textContent = p.cta;
    more.hidden = !p.more;
    if (!calm) card.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (p.more) { more.href = p.more; more.textContent = p.moreText || 'Read the case'; }
  };
  let early = false; // pressed before the town had loaded
  const startTour = () => { if (!town) { early = true; return; } town.next(); byId('next').focus({ preventScroll: true }); };
  byId('tour').addEventListener('click', startTour);
  import('./town.js')
    .then(({ startTown }) => {
      town = startTown(stage, { night: isNight(), onVisit, calm, visited });
      stage.classList.add('ready'); setTimeout(() => stage.classList.add('shown'), 800);
      byId('overview').addEventListener('click', () => { town.reset(); stage.focus({ preventScroll: true }); });
      byId('next').addEventListener('click', town.next);
      byId('back').addEventListener('click', town.back);
      if (early) startTour();
    })
    .catch(() => { // no WebGL: the still picture stays, and the note says so
      stage.classList.add('failed'); stage.removeAttribute('tabindex');
      document.querySelector('.tip').textContent = 'The 3D town couldn’t load here, so this is a picture of it. Every project is listed below.';
    });
}
