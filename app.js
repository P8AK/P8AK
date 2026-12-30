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
    const small = matchMedia('(max-width:620px)').matches && p.go.startsWith('#play') && p.more; // those demos live on the case pages on a phone
    go.href = small ? p.more : p.go; go.textContent = small ? 'Open the case' : p.cta;
    more.hidden = !p.more || !!small;
    if (!calm) card.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (p.more) { more.href = p.more; more.textContent = p.moreText || 'Read the case'; }
  };
  /* On a phone the town is a live picture, and the tour opens over the whole screen */
  const phone = matchMedia('(max-width:620px)'), hero = stage.parentElement, shut = byId('close'), tip = document.querySelector('.tip');
  const behind = [...document.querySelectorAll('.top, main > :not(.town-hero), footer')];
  const hint = tip.textContent;
  let early = false, loading = null; // early: pressed before the town had loaded
  const load = () => loading ??= import('./town.js')
    .then(({ startTown }) => {
      town = startTown(stage, { night: isNight(), onVisit, calm, visited });
      stage.classList.add('ready'); setTimeout(() => stage.classList.add('shown'), 800);
      tip.textContent = hint;
      byId('overview').addEventListener('click', () => { town.reset(); stage.focus({ preventScroll: true }); });
      byId('next').addEventListener('click', town.next);
      byId('back').addEventListener('click', town.back);
      town.home(phone.matches);
      if (early) startTour();
    })
    .catch(() => { // no WebGL: the still picture stays, and the note says so
      stage.classList.add('failed'); stage.removeAttribute('tabindex');
      tip.textContent = 'The 3D town couldn’t load here, so this is a picture of it. Every project is listed below.';
    });
  const close = (to = null) => { // to: a part of this page to land on, or nothing for the top
    if (!hero.classList.contains('touring')) return;
    early = false; town?.reset(); town?.home(true);
    hero.classList.remove('touring'); root.style.overflow = ''; shut.hidden = true;
    behind.forEach((el) => { el.inert = false; });
    byId('tour').focus({ preventScroll: true });
    // Some phones put the old scroll position back a moment after going back, so set it again
    const top = () => { if (hero.classList.contains('touring')) return; if (to) to.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); mark(); };
    top(); requestAnimationFrame(top); setTimeout(top, 80);
    setTimeout(() => { history.scrollRestoration = 'auto'; }, 400); // once the browser has finished going back
  };
  const open = () => {
    if (hero.classList.contains('touring')) return;
    scrollTo({ top: 0, behavior: 'instant' });
    hero.classList.add('touring'); root.style.overflow = 'hidden'; shut.hidden = false;
    behind.forEach((el) => { el.inert = true; });
    history.scrollRestoration = 'manual';
    history.pushState({ tour: true }, ''); // so the phone’s own back button closes it
    if (!town && !stage.classList.contains('failed')) tip.textContent = 'Loading the town';
    shut.focus({ preventScroll: true });
  };
  const startTour = () => {
    if (phone.matches) open();
    load();
    if (!town) { early = true; return; }
    early = false; town.home(false); town.next(); byId('next').focus({ preventScroll: true });
  };
  byId('tour').addEventListener('click', startTour);
  stage.addEventListener('click', () => { if (phone.matches && !hero.classList.contains('touring') && !stage.classList.contains('failed')) startTour(); });
  shut.addEventListener('click', () => { if (history.state?.tour) history.back(); else close(); });
  addEventListener('popstate', () => close());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !shut.hidden) shut.click(); });
  // A link to somewhere on this page closes the tour first, then goes there
  card.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !hero.classList.contains('touring') || !a.getAttribute('href').startsWith('#')) return;
    e.preventDefault(); history.replaceState(null, ''); close(document.querySelector(a.getAttribute('href')));
  });
  // The words and buttons come first on a phone. The still picture stays for reduced motion and data saving.
  const later = () => { if (phone.matches && !calm && !navigator.connection?.saveData) setTimeout(load, 300); };
  const fit = () => {
    if (!phone.matches) { close(); load(); }
    else if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
    town?.home(phone.matches && !hero.classList.contains('touring'));
  }; // also when a phone is turned sideways
  phone.addEventListener('change', fit); fit();

  // The menu marks the part of the page you’re in
  const marks = [...document.querySelectorAll('.links a[href^="#"]')].map((a) => [a, document.querySelector(a.getAttribute('href'))]);
  let wait = 0;
  const mark = () => {
    wait = 0;
    const line = innerHeight * .4, end = scrollY + innerHeight > root.scrollHeight - 40;
    let now = null;
    marks.forEach(([a, to]) => { if (to.getBoundingClientRect().top < line) now = a; });
    if (end) now = marks.at(-1)[0];
    marks.forEach(([a]) => { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', () => { wait ||= requestAnimationFrame(mark); }, { passive: true }); mark();
}
