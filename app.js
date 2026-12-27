import { startDemos } from './demos.js';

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
  label(); town?.setNight(isNight());
});
label();

startDemos();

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
  const text = copy.textContent;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; } catch { copy.textContent = copy.dataset.email; }
    setTimeout(() => { copy.textContent = text; }, 2500);
  });
}

/* ---------- the town ---------- */
const stage = byId('town');
if (stage) {
  const card = byId('place'), count = byId('count');
  const onVisit = (p, seen, all) => {
    card.hidden = !p;
    count.textContent = seen === all ? 'You’ve seen the whole town' : `${seen} of ${all} places visited`;
    if (!p) return;
    card.querySelector('h2').textContent = p.title;
    card.querySelector('p').textContent = p.text;
    const [go, more] = card.querySelectorAll('a');
    go.href = p.go; go.textContent = p.cta;
    more.hidden = !p.more;
    if (p.more) { more.href = p.more; more.textContent = p.moreText || 'Read the case'; }
  };
  import('./town.js')
    .then(({ startTown }) => {
      town = startTown(stage, { night: isNight(), onVisit, calm });
      stage.classList.add('ready');
      byId('overview').addEventListener('click', () => { town.reset(); stage.focus({ preventScroll: true }); });
    })
    .catch(() => stage.classList.add('failed')); // no WebGL: the still picture stays
}
