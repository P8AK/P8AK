// Playable demos for the six newer cases. Used by demos.js.
// All text here is written in this file, so building with innerHTML is safe.

const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const $$ = (root, s) => [...root.querySelectorAll(s)];
const press = (root, attr, on) => $$(root, `[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', on(b.dataset[attr])));

/* ---------- Zomato: 100 app opens, step by step ---------- */
export function zomato(root) {
  // [step, people left, what the case would try there]
  const steps = [
    ['App open', 100, 'A hundred people open the app, hungry. Step through and see who’s left.'],
    ['Discovery', 82, 'Show fewer, better restaurants first, each with a price for one and an ETA.'],
    ['Menu', 48, 'This is the biggest drop. A tighter first screen helps people choose where to eat.'],
    ['Cart', 21, 'A dish card should say what it is, how much food it is and what you’ll pay.'],
    ['Checkout', 14, 'Show the full price early, and pick the best offer for them.'],
    ['Placed', 10.5, 'If a payment fails, keep the cart and offer another way to pay.'],
    ['Delivered', 10, 'If an order runs late, say so, say why and offer a human.'],
  ];
  let at = 0;
  root.innerHTML = `
    <p class="demo-title">Where do 100 hungry people go?</p>
    <div class="crowd" aria-hidden="true">${'<i></i>'.repeat(100)}</div>
    <div class="chips" role="group" aria-label="Step">${steps.map(([n], i) => `<button type="button" class="chip" data-step="${i}">${n}</button>`).join('')}</div>
    <p class="demo-note" role="status"></p>`;
  const dots = $$(root, '.crowd i');
  const draw = () => {
    const [, left, idea] = steps[at], before = at ? steps[at - 1][1] : 100;
    dots.forEach((d, i) => { d.className = i < Math.floor(left) ? 'in' : i < left ? 'in half' : i < before ? 'lost' : ''; });
    press(root, 'step', (i) => +i === at);
    root.querySelector('.demo-note').textContent = at ? `${left} left, ${before - left} lost at this step. ${idea}` : idea;
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) { at = +b.dataset.step; draw(); } });
  draw();
}

/* ---------- MakeMyTrip: the same three fares, shown two ways ---------- */
export function mmt(root) {
  const fares = [['Spicesaver', 6292, 'Paid', 'None', 'No'], ['Spiceflex', 6867, 'Free', 'Paid', 'No'], ['Spicemax', 7759, 'Free', 'Free', 'Yes']];
  let view = 'today', open = new Set(), taps = 0, pick = -1;
  root.innerHTML = `
    <p class="demo-title">Find the cheapest fare with a free seat</p>
    <div class="chips" role="group" aria-label="Version"><button type="button" class="chip" data-view="today">Today’s layout</button><button type="button" class="chip" data-view="mine">My redesign</button></div>
    <div class="fares"></div><p class="demo-note" role="status"></p>`;
  const box = root.querySelector('.fares');
  const draw = () => {
    press(root, 'view', (v) => v === view);
    box.className = 'fares ' + view;
    box.innerHTML = view === 'today'
      ? fares.map(([n, p, seat, meal, first], i) => `<div class="fare"><p><b>${n}</b><b>${rupees(p)}</b></p><ul><li>Cabin bag 7 kg</li><li>Check-in 15 kg</li><li>Cancellation fee from ₹3,899</li><li>Date change fee from ₹2,999</li></ul>${open.has(i) ? `<p class="found">Seat: ${seat}. Meal: ${meal}. Priority: ${first}.</p>` : `<button type="button" class="link" data-look="${i}">View seat, meal<span class="vh"> on ${n}</span></button>`}<button type="button" class="chip" data-pick="${i}">Book now<span class="vh">, ${n}</span></button></div>`).join('')
      : `<p class="same"><b>In every fare</b> 7 kg cabin, 15 kg check-in, same change and cancellation terms</p>
        <table><thead><tr><td></td>${fares.map(([n, p], i) => `<th scope="col"><button type="button" data-pick="${i}" aria-pressed="${pick === i}"><b>${n}</b>${rupees(p)}<small>${i ? '+' + rupees(p - fares[0][1]) : 'Lowest'}</small></button></th>`).join('')}</tr></thead>
        <tbody>${['Seat', 'Meal', 'Priority'].map((k, r) => `<tr><th scope="row">${k}</th>${fares.map((f) => `<td>${f[r + 2]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const t = `${taps} ${taps === 1 ? 'tap' : 'taps'}`;
    root.querySelector('.demo-note').textContent = pick < 0 ? (view === 'today' ? 'Three fares, the same four lines on each. What are you paying more for?' : 'Shared terms appear once, so only the differences are left to compare.')
      : pick === 1 ? `Yes, Spiceflex, in ${t}.${view === 'today' ? ' Now try the redesign.' : ''}`
        : pick === 2 ? `Free seat, but ${rupees(892)} more than you needed to spend.` : 'That one charges for the seat.';
  };
  root.addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]'), l = e.target.closest('[data-look]'), p = e.target.closest('[data-pick]');
    if (v) { view = v.dataset.view; open = new Set(); taps = 0; pick = -1; draw(); }
    else if (l) { const i = +l.dataset.look; open.add(i); taps++; draw(); box.querySelector(`[data-pick="${i}"]`).focus({ preventScroll: true }); }
    else if (p) { const i = +p.dataset.pick; pick = i; taps++; draw(); box.querySelector(`[data-pick="${i}"]`).focus({ preventScroll: true }); }
  });
  draw();
}

/* ---------- Airbnb: blend a group's tastes ---------- */
export function airbnb(root) {
  const friends = [['Aarav', '#2f6fde'], ['Meera', '#d6336c'], ['Kabir', '#20854a'], ['Isha', '#6b35c9']];
  const days = [['Pool and music', 'Party'], ['Sunrise trek', 'Explore'], ['Slow café morning', 'Chill'], ['Local food walk', 'Explore']];
  const tastes = { Party: '#ff5c39', Chill: '#48b6c4', Explore: '#ffd43b' };
  const names = { Party: 'Budget Party Crew', Chill: 'Staycation Seekers', Explore: 'Weekend Explorers' };
  // [place, party, chill, explore]
  const places = [['Dhaba brunch', 2, 3, 2], ['Sunset point', 2, 3, 3], ['Lake kayak', 2, 1, 3], ['Night market', 3, 1, 2], ['Old fort walk', 0, 1, 3], ['Pool time', 3, 3, 0]];
  const pick = [0, 2, 0, 1];
  root.innerHTML = `
    <p class="demo-title">Your ideal day on this trip?</p>
    <ul class="quiz">${friends.map(([n, c], k) => `<li><span class="who" style="--c:${c}">${n[0]}</span><label><span>${n}</span><select data-f="${k}">${days.map(([d], i) => `<option value="${i}"${pick[k] === i ? ' selected' : ''}>${d}</option>`).join('')}</select></label></li>`).join('')}</ul>
    <div class="blend" aria-hidden="true">${Object.entries(tastes).map(([t, c]) => `<i data-t="${t}" style="background:${c}"></i>`).join('')}</div>
    <p class="legend"></p>
    <p class="demo-title group"></p>
    <ol class="picks"></ol><p class="demo-note" role="status"></p>`;
  const draw = () => {
    const keys = Object.keys(tastes), n = Object.fromEntries(keys.map((t) => [t, 0]));
    pick.forEach((d) => { n[days[d][1]]++; });
    keys.forEach((t) => { root.querySelector(`[data-t="${t}"]`).style.flexGrow = n[t]; });
    root.querySelector('.legend').innerHTML = keys.map((t) => `<span><i style="background:${tastes[t]}"></i>${t} ${n[t] * 25}%</span>`).join('');
    const most = Math.max(...Object.values(n)), top = keys.filter((t) => n[t] === most);
    root.querySelector('.group').textContent = top.length > 1 ? 'A split group' : names[top[0]];
    const best = places.map(([p, ...w]) => [p, w.reduce((s, x, i) => s + x * n[keys[i]], 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    root.querySelector('.picks').innerHTML = best.map(([p]) => `<li>${p}</li>`).join('');
    root.querySelector('.demo-note').textContent = top.length > 1 ? `Evenly split between ${top.join(' and ').toLowerCase()}. The app would ask everyone to swipe to settle it.` : most === 4 ? 'Everyone agrees, so book it before someone changes their mind.' : 'Nobody had to scroll up through 200 messages to find out.';
  };
  root.addEventListener('change', (e) => { if (e.target.dataset.f) { pick[+e.target.dataset.f] = +e.target.value; draw(); } });
  draw();
}

/* ---------- AI customer operations: act, or hand off with context ---------- */
export function support(root) {
  const tickets = [
    { q: 'I was charged twice this month.', steps: [['Understand', 'Billing question, duplicate charge'], ['Check', 'Two charges on one invoice. Policy allows a refund.'], ['Act', 'Refunds the second charge']], end: 'Resolved, and the customer gets a written confirmation.' },
    { q: 'Our export keeps failing.', steps: [['Understand', 'Product issue, exports'], ['Check', 'Matches a known issue with a tested workaround'], ['Act', 'Sends the steps and links this account to the fix']], end: 'Resolved for now. The product team sees one more account affected.' },
    { q: 'You locked us out and we lost a client. I want compensation.', human: true, steps: [['Understand', 'Account access, with real business damage'], ['Check', 'Account was locked by a failed payment. No policy covers this.'], ['Act', 'Restores access, then stops. This needs a person.']] },
  ];
  let at = 0, context = true;
  root.innerHTML = `
    <p class="demo-title">Pick a customer</p>
    <div class="asks">${tickets.map((t, i) => `<button type="button" class="hang" data-ask="${i}">“${t.q}”</button>`).join('')}</div>
    <ol class="flow"></ol><div class="handoff" hidden><label class="switch"><input type="checkbox" checked><span></span>Pass on the context</label><div class="seen"></div></div>
    <p class="demo-note" role="status"></p>`;
  const draw = (fresh) => {
    const t = tickets[at];
    press(root, 'ask', (i) => +i === at);
    if (fresh) root.querySelector('.flow').innerHTML = t.steps.map(([k, v]) => `<li><b>${k}</b>${v}</li>`).join('');
    root.querySelector('.handoff').hidden = !t.human;
    if (t.human) root.querySelector('.seen').innerHTML = `<b>What the human agent sees</b>${context ? '<ul><li>Summary: locked out after a failed payment, lost a client</li><li>Evidence: payment log and lock time</li><li>Done so far: access restored</li><li>Why it’s here: compensation needs a decision</li></ul>' : '<ul><li class="hang">“You locked us out and we lost a client.”</li></ul>'}`;
    root.querySelector('.demo-note').textContent = !t.human ? t.end : context ? 'The agent starts at the decision, not at the beginning.' : '“Sorry about that. Could you explain what happened?” The customer starts again.';
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (b) { at = +b.dataset.ask; draw(true); } });
  root.querySelector('input').addEventListener('change', (e) => { context = e.target.checked; draw(); });
  draw(true);
}

/* ---------- VitaFit: miss a day and see what happens ---------- */
export function vitafit(root) {
  const plan = ['Mon', 'Wed', 'Fri', 'Sun'], CREW = 24, GOAL = 28, XP = 40;
  const done = [true, true, true, true];
  root.innerHTML = `
    <p class="demo-title">Four workouts planned. Tap one to skip it.</p>
    <div class="week">${plan.map((d, i) => `<button type="button" data-day="${i}"><span class="tick"></span><b>${d}</b><small></small></button>`).join('')}</div>
    <ul class="versus"><li><span>A daily-streak app</span><b data-a></b></li><li class="mine"><span>VitaFit Momentum</span><b data-b></b></li></ul>
    <p class="crew-line"><span>Your Crew this week</span><output></output></p><div class="meter"><i></i></div>
    <p class="demo-note" role="status"></p>`;
  const draw = () => {
    const n = done.filter(Boolean).length, missed = 4 - n, frozen = done.indexOf(false), total = CREW + n;
    $$(root, '[data-day]').forEach((b, i) => {
      b.setAttribute('aria-pressed', done[i]);
      b.className = done[i] ? 'done' : i === frozen ? 'frozen' : 'missed';
      b.querySelector('small').textContent = done[i] ? `+${XP} XP` : i === frozen ? 'Streak-Freeze' : 'Missed';
    });
    root.querySelector('[data-a]').textContent = missed ? 'Streak back to 0' : 'Streak intact';
    root.querySelector('[data-b]').textContent = missed < 2 ? 'Weekly streak safe' : 'Restart with one workout';
    root.querySelector('output').textContent = `${total} of ${GOAL} workouts`;
    root.querySelector('.meter i').style.setProperty('--w', (total / GOAL) * 100 + '%');
    root.querySelector('.meter').classList.toggle('over', total >= GOAL);
    root.querySelector('.demo-note').textContent = [`${n * XP} XP and the Crew’s goal is met. The Crew sees one shared total, never a ranking.`, 'One miss a week is free. Missing a day is a normal part of building a habit.', 'Past the free miss, so the app offers one small way back in. You keep all your XP.', 'Past the free miss, so the app offers one small way back in. You keep all your XP.', 'A quiet week. Your history is still here, and so is your Crew.'][missed];
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) { const i = +b.dataset.day; done[i] = !done[i]; draw(); } });
  draw();
}

/* ---------- Learning: what should the feed care about? ---------- */
export function learning(root) {
  // [lesson, chance of a click, chance of finishing, fit with the goal]
  const lessons = [['Exam hacks in 60 seconds', .9, .35, .2], ['Heat: 10 practice questions', .45, .8, .9], ['Thermodynamics from the basics', .35, .65, .95], ['Study playlist, live now', .8, .5, .1], ['3-hour revision marathon', .6, .1, .7], ['Rotational motion recap', .4, .7, .55]];
  const presets = { mine: [3, 5, 2], click: [10, 0, 0], finish: [0, 10, 0] };
  let w = [...presets.mine];
  root.innerHTML = `
    <div class="rank">${lessons.map(([n], i) => `<div data-l="${i}"><span>${n}</span><i><b></b></i><output></output></div>`).join('')}</div>
    <div class="dials"><p class="demo-title">For a student weak in thermodynamics</p>
      ${['Will they click?', 'Will they finish?', 'Does it fit their goal?'].map((n, i) => `<label class="range">${n} <output></output><input type="range" data-w="${i}" min="0" max="10" step="1"></label>`).join('')}
      <div class="chips"><button type="button" class="chip" data-p="mine">My mix</button><button type="button" class="chip" data-p="click">Clicks only</button><button type="button" class="chip" data-p="finish">Finishing only</button></div>
      <p class="demo-note" role="status"></p></div>`;
  const draw = () => {
    const sum = w[0] + w[1] + w[2], share = w.map((x) => (sum ? x / sum : 0));
    const score = lessons.map(([, ...v]) => v.reduce((s, x, i) => s + x * share[i], 0));
    const order = score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1]);
    $$(root, '[data-l]').forEach((el, i) => { el.style.setProperty('--at', order.indexOf(i)); el.classList.toggle('first', order[0] === i); el.querySelector('i b').style.setProperty('--w', score[i] * 100 + '%'); el.querySelector('output').textContent = score[i].toFixed(2); });
    $$(root, '[data-w]').forEach((el, i) => { el.value = w[i]; el.parentElement.querySelector('output').textContent = Math.round(share[i] * 100) + '%'; });
    press(root, 'p', (k) => presets[k].every((x, i) => x === w[i]));
    const [, , finish, fit] = lessons[order[0]];
    root.querySelector('.demo-note').textContent = !sum ? 'With no signal, the feed is just a list.' : fit < .3 ? `“${lessons[order[0]][0]}” wins the click, and does little for the exam.` : `“${lessons[order[0]][0]}” comes first: ${Math.round(finish * 100)}% likely to be finished, and close to the goal.`;
  };
  root.addEventListener('input', (e) => { if (e.target.dataset.w) { w[+e.target.dataset.w] = +e.target.value; draw(); } });
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { w = [...presets[b.dataset.p]]; draw(); } });
  draw();
}

/* ---------- Feedback digest: tag a review, then see what the model said ---------- */
export function digest(root) {
  // [review as the model saw it, three themes, my label, the model's label, why]
  const rows = [
    ['Ordered for my son’s birthday, the cake arrived crushed and 50 mins late. Ruined the evening.', ['Delivery Delays', 'Food Quality', 'Customer Support'], 0, 1, 'The model tagged the crushed cake. I tagged the delay as the root cause.'],
    ['Great, another “Your order is on the way” notification while the rider hasn’t even left the restaurant for 40 mins. Amazing tracking.', ['Notifications', 'Praise', 'Delivery Delays'], 2, 2, 'The model saw through the sarcasm.'],
    ['Promo code FEAST50 says “invalid” even though I got it in today’s email. Wasted 15 minutes.', ['App Bugs', 'Notifications & Promos', 'Pricing & Fees'], 0, 1, 'The model matched the word “promo”. The app is what broke.'],
    ['My order was marked delivered but I never got it. Rider’s phone was switched off. Need full refund ASAP. [NAME]', ['Payments & Refunds', 'Order Accuracy', 'Delivery Delays'], 1, 0, 'It ends with a refund request, so the model called it Payments. The name was removed before the model saw it.'],
    ['Order was 35 mins late and when I contacted support they gave me a ₹20 coupon. Feels like an insult.', ['Delivery Delays', 'Pricing & Fees', 'Customer Support'], 2, 0, 'Late food started it. The coupon is what made them write in.'],
  ];
  let at = 0, pick = -1, you = 0, model = 0;
  root.innerHTML = '<div class="demo-head"><p class="demo-title">What is this review really about?</p><b class="tally"></b></div><blockquote></blockquote><div class="chips themes"></div><div class="reveal" hidden><ul class="versus"></ul></div><p class="demo-note" role="status"></p><button type="button" class="chip next-row"></button>';
  const next = root.querySelector('.next-row');
  const draw = () => {
    const [text, themes, mine, its, why] = rows[at];
    root.querySelector('.tally').textContent = `${at + 1} of ${rows.length}`;
    root.querySelector('blockquote').innerHTML = text.replace('[NAME]', '<mark>[NAME]</mark>');
    root.querySelector('.themes').innerHTML = themes.map((t, i) => `<button type="button" class="chip" data-t="${i}" aria-pressed="${i === pick}"${pick < 0 ? '' : ' disabled'}>${t}</button>`).join('');
    root.querySelector('.reveal').hidden = pick < 0; next.hidden = pick < 0;
    if (pick >= 0) root.querySelector('.versus').innerHTML = `<li><span>The model said</span><b>${themes[its]}</b></li><li class="mine"><span>My label</span><b>${themes[mine]}</b></li>`;
    const last = at === rows.length - 1;
    next.textContent = last ? 'Play again' : 'Next review';
    root.querySelector('.demo-note').textContent = pick < 0 ? 'Pick the root cause, not the loudest word.' : why + (last ? ` You matched me on ${you} of 5, the model on ${model}. These are mostly its hardest reviews.` : '');
  };
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t && pick < 0) { pick = +t.dataset.t; you += pick === rows[at][2]; model += rows[at][3] === rows[at][2]; draw(); next.focus({ preventScroll: true }); }
    else if (e.target === next) { pick = -1; at++; if (at === rows.length) { at = 0; you = 0; model = 0; } draw(); root.querySelector('[data-t]').focus({ preventScroll: true }); }
  });
  draw();
}

/* ---------- Support skills: a small copy of the reply checker ---------- */
export function skills(root) {
  const drafts = {
    rushed: 'Dear Sir/Madam,\n\nWe apologize for any inconvenience caused by the duplicate charge. Please be advised that as per our policy the duplicate payment of ₹15,992 will be refunded and should appear within 3 days!\n\nRegarding annual billing, YES the 25% discount your sales rep mentioned is still available if you switch this month!!\n\nDo not hesitate to contact us.\n\nBest regards,\nSupport Team',
    skill: 'Hi Priya,\n\nI’ve refunded the duplicate ₹15,992 charge from November 3 to the card it came from. Refunds take 5–10 business days to show up on your statement.\n\nSorry you were charged twice. That one’s on us.\n\nOn switching to annual: our current annual pricing is a 20% discount on the monthly list price. I can’t confirm the offer your sales contact mentioned in October. I’ve asked our Billing team to look into it and reply to you on this thread.\n\nJust reply here if anything else comes up.\n\nCheers,\nMaya\nRelay Support',
  };
  const allowed = ['20%', '18%', '10%', '50%', '₹999', '₹1,999', '₹3,299', '5-10 business days', '30 day', '30 days', '₹15,992'];
  const banned = ['we apologize for any inconvenience', 'apologies for any inconvenience', 'please be advised', 'as per our policy', 'kindly', 'nothing we can do', 'rest assured', 'do not hesitate to contact', 'don’t hesitate to contact', 'valued customer', 'dear sir', 'dear madam'];
  const FIGURE = /(?:₹|\brs\.?|\binr)\s?\d+(?:,\d+)*|\d+(?:\.\d+)?\s?%|\d+(?:\s?[–-]\s?\d+)?[\s-]?(?:business\s)?(?:days?|hours?|weeks?|months?)\b/gi;
  const tidy = (f) => f.toLowerCase().replace(/–/g, '-').replace(/\s?-\s?/g, '-').replace(/^(\d+)-(day|hour|week|month)/, '$1 $2').replace(/^(rs\.?|inr)\s?/, '₹').replace(/₹\s/, '₹').replace(/\s%/, '%').replace(/\s+/g, ' ');
  root.innerHTML = `
    <div class="demo-head"><p class="demo-title">Would this reply get past the checker?</p><b class="stamp"></b></div>
    <div class="chips"><button type="button" class="chip" data-draft="rushed">A rushed reply</button><button type="button" class="chip" data-draft="skill">The skill’s reply</button></div>
    <div class="check"><label><span class="vh">Reply to check</span><textarea rows="15" spellcheck="false"></textarea></label><div role="status"><p class="verdict"></p><ul class="problems"></ul></div></div>
    <p class="fine">Edit the reply and watch it re-check. The policy allows a 20% annual discount and refunds in 5–10 business days. Billing confirms one duplicate charge of ₹15,992.</p>`;
  const area = root.querySelector('textarea'), list = root.querySelector('.problems');
  const run = () => {
    const text = area.value, low = text.toLowerCase().replace(/'/g, '’').replace(/\s+/g, ' '), words = text.split(/\s+/).filter(Boolean).length, lines = text.trim().split('\n').map((l) => l.trim()).filter(Boolean), bad = [];
    const figures = [...new Set((text.match(FIGURE) || []).map(tidy))];
    figures.filter((f) => !allowed.includes(f)).forEach((f) => bad.push(`${f} isn’t in the policy`));
    banned.filter((b) => low.includes(b)).forEach((b) => bad.push(`Off-voice: “${b}”`));
    if (!/^(Hi|Hello|Hey) \p{Lu}[\p{L}’'-]*,?$/u.test(lines[0] || '')) bad.push('Greeting should be “Hi” and a first name');
    if (!/(^|\n)(cheers|thanks|best),?\s*\n\s*\p{Lu}\p{L}+\s*\n\s*Relay Support\s*$/iu.test(text)) bad.push('Sign-off should be “Cheers”, a name and “Relay Support”');
    if ((text.match(/!/g) || []).length > 1) bad.push('Too many exclamation marks');
    const caps = (text.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !['INR', 'UPI', 'GST', 'CSV', 'SSO', 'API', 'PDF', 'SLA', 'URL', 'GDPR', 'SAML', 'FAQ'].includes(w));
    if (caps.length) bad.push(`Shouting: ${caps[0]}`);
    if (words < 25 || words > 220) bad.push(`${words} words. Aim for 25 to 220`);
    const ok = !bad.length;
    root.querySelector('.stamp').textContent = ok ? 'Pass' : 'Fail';
    root.classList.toggle('ok', ok);
    root.querySelector('.verdict').textContent = ok ? `Ready to send. ${figures.length} ${figures.length === 1 ? 'figure' : 'figures'} checked.` : `${bad.length} ${bad.length === 1 ? 'problem' : 'problems'} to fix`;
    list.replaceChildren(...bad.map((b) => { const li = document.createElement('li'); li.textContent = b; return li; })); // visitor's text, so never innerHTML
    press(root, 'draft', (d) => drafts[d] === text);
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-draft]'); if (b) { area.value = drafts[b.dataset.draft]; run(); } });
  area.addEventListener('input', run);
  area.value = drafts.rushed; run();
}

/* ---------- PulseReel: score a fast-rising reel, using the PRD's default weights and rule ---------- */
export function pulse(root) {
  const signals = [['Tells people to act', 30], ['Makes an unverified claim', 30], ['Gathers in one place', 25], ['Spreads unusually', 15]];
  const reels = { dance: ['Dance trend', 10, 5, 10, 60], match: ['Cricket win', 55, 10, 45, 70], rally: ['Permitted rally', 80, 20, 85, 60], claim: ['Unverified incident', 80, 85, 75, 70] };
  const tiers = [['Normal', 'Nothing changes'], ['Watch', 'An analyst sees it. Users notice nothing.'], ['Friction', 'Reach is capped for two hours, with an “unverified” label'], ['Review', 'A person decides within 30 minutes'], ['Removal', 'Never automatic. Two people, and only for a broken policy or a legal order.']];
  let v = reels.dance.slice(1), event = false, news = false;
  root.innerHTML = `
    <p class="demo-title">Is this reel just viral, or is it mobilising people?</p>
    <div class="chips" role="group" aria-label="Reel">${Object.entries(reels).map(([k, [n]]) => `<button type="button" class="chip" data-reel="${k}">${n}</button>`).join('')}</div>
    <div class="scoring"><div>${signals.map(([n], i) => `<label class="range">${n} <output></output><input type="range" data-v="${i}" min="0" max="100" step="5"></label>`).join('')}
      <label class="switch"><input type="checkbox" data-mod="event"><span></span>Registered event</label><label class="switch"><input type="checkbox" data-mod="news"><span></span>Verified news partner</label></div>
      <div><p class="score"><b></b> out of 100</p><ol class="ladder">${tiers.map(([n, d]) => `<li><b>${n}</b>${d}</li>`).join('')}</ol></div></div>
    <p class="demo-note" role="status"></p>`;
  const draw = () => {
    // A registered event halves the call to act and the gathering. A verified source caps the claim at 30.
    const [act, claim, place, spread] = [event ? v[0] / 2 : v[0], news ? Math.min(30, v[1]) : v[1], event ? v[2] / 2 : v[2], v[3]];
    const score = [act, claim, place, spread].reduce((s, x, i) => s + (x * signals[i][1]) / 100, 0);
    const rule = claim >= 50 && (act >= 40 || place >= 50);
    const tier = score >= 75 && rule ? 3 : score >= 60 && rule ? 2 : score >= 40 ? 1 : 0;
    $$(root, '[data-v]').forEach((el, i) => { el.value = v[i]; el.parentElement.querySelector('output').textContent = v[i]; });
    $$(root, '[data-mod]').forEach((el) => { el.checked = el.dataset.mod === 'event' ? event : news; });
    press(root, 'reel', (k) => reels[k].slice(1).every((x, i) => x === v[i]));
    root.querySelector('.score b').textContent = Math.floor(score);
    $$(root, '.ladder li').forEach((li, i) => { li.className = i === tier ? 'on' : ''; if (i === tier) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    root.querySelector('.demo-note').textContent = tier === 3 ? 'An unverified claim is pushing people to act, fast. A person takes over from here.'
      : tier === 2 ? 'The reel stays up and followers still see it. Only its push to strangers is slowed.'
        : score >= 60 ? 'A high score, but no strong unverified claim, so nobody’s reach is touched.'
          : tier === 1 ? 'Worth an analyst’s glance. Nothing changes for anyone watching.' : 'Popular, and harmless. Leave it alone.';
  };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-reel]'); if (b) { v = reels[b.dataset.reel].slice(1); event = news = false; draw(); } });
  root.addEventListener('input', (e) => { const { v: i, mod } = e.target.dataset; if (i) v[+i] = +e.target.value; else if (mod === 'event') event = e.target.checked; else if (mod) news = e.target.checked; draw(); });
  draw();
}
