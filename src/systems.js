/* "Under load": three small working models of real systems. Each one runs with its fix on or off.
   SYSTEMS below holds the parts and the behaviour; the engine under it only moves messages and time.
   The written notes live in index.html, so they can be read without JavaScript. */

/* at: position on wide screens, small: on phones, both in percent of the stage */
const SYSTEMS = {
  realtime: {
    modes: ['Polling', 'WebSocket'],
    action: 'Send a chat message',
    counters: ['Requests from pages', 'Updates delivered'],
    parts: {
      a: { name: 'Page 1', at: [10, 16], small: [17, 10] },
      b: { name: 'Page 2', at: [10, 50], small: [50, 10] },
      c: { name: 'Page 3', at: [10, 84], small: [83, 10] },
      server: { name: 'Server', note: 'Node.js', at: [42, 50], small: [50, 40] },
      redis: { name: 'Redis', at: [67, 50], small: [50, 65] },
      event: { name: 'Event', note: 'Chat, AI job', at: [90, 50], small: [50, 90] },
    },
    links: () => [['a', 'server'], ['b', 'server'], ['c', 'server'], ['server', 'redis'], ['redis', 'event']],
    begin(s, fixed) {
      s.fresh = 0;
      for (const [i, page] of ['a', 'b', 'c'].entries()) {
        const connect = async () => {
          await s.wait(i * 300);
          s.count(0);
          await s.send(page, 'server');
          if (fixed) { s.mark(page, 'good', 'Connected', 0); return; }
          let seen = 0;
          for (;;) {
            const news = s.fresh > seen; seen = s.fresh;
            await s.send('server', page, news ? 'good' : 'dull');
            if (news) { s.count(1); s.mark(page, 'good', 'Updated'); } else s.mark(page, '', 'Nothing new');
            await s.wait(700);
            s.count(0);
            await s.send(page, 'server');
          }
        };
        connect();
      }
      s.say(fixed ? 'Three connections, then silence until something happens.' : 'Every page keeps asking, even when nothing has changed.');
    },
    async act(s, fixed) {
      s.mark('event', 'good', 'New message');
      await s.send('event', 'redis');
      await s.send('redis', 'server');
      if (!fixed) { s.fresh++; s.say('The message is ready, but each page only finds out the next time it asks.'); return; }
      s.say('Pushed to every page at once. No page had to ask.');
      await Promise.all(['a', 'b', 'c'].map(async (page) => { await s.send('server', page, 'good'); s.count(1); s.mark(page, 'good', 'Updated', 0); }));
    },
  },

  jobs: {
    modes: ['In the request', 'Queue and worker'],
    action: 'Build a website',
    counters: ['Timeouts', 'Websites finished'],
    parts: {
      browser: { name: 'Browser', at: [11, 50], small: [26, 9] },
      api: { name: 'API', note: 'Laravel', at: [36, 15], small: [74, 9] },
      queue: { name: 'Queue', note: 'AWS SQS', at: [62, 15], small: [74, 36], needs: 'fix' },
      worker: { name: 'Worker', at: [88, 15], small: [74, 63], needs: 'fix' },
      claude: { name: 'Claude API', at: [88, 85], small: [26, 90] },
      status: { name: 'Job status', at: [62, 85], small: [26, 63], needs: 'fix' },
      live: { name: 'Realtime', note: 'Flexi Realtime', at: [36, 85], small: [26, 36], needs: 'fix' },
    },
    links: (fixed) => fixed
      ? [['browser', 'api'], ['api', 'queue'], ['queue', 'worker'], ['worker', 'claude'], ['worker', 'status'], ['status', 'live'], ['live', 'browser']]
      : [['browser', 'api'], ['api', 'claude']],
    begin(s, fixed) { s.say(fixed ? 'The request only has to put the job on the queue.' : 'The request stays open for as long as the work takes.'); },
    async act(s, fixed) {
      s.mark('browser', 'busy', 'Waiting', 0);
      await s.send('browser', 'api');
      if (!fixed) {
        s.mark('api', 'busy', 'Holding on', 0);
        await s.send('api', 'claude');
        s.mark('claude', 'busy', 'Writing the site');
        await s.wait(2600);
        s.count(0);
        s.mark('api', 'bad', 'Gave up');
        await s.send('api', 'browser', 'bad');
        s.mark('browser', 'bad', 'Timed out', 0);
        s.say('The site was still being written when the request ran out of time.');
        return;
      }
      const queued = s.send('api', 'queue');
      await s.send('api', 'browser', 'good');
      s.mark('browser', 'good', 'Job accepted', 0);
      s.say('The browser already has its answer. The slow work goes on without it.');
      await queued;
      await s.send('queue', 'worker');
      s.mark('worker', 'busy', 'Working', 0);
      await s.send('worker', 'claude');
      s.mark('claude', 'busy', 'Writing the site');
      await s.wait(2600);
      await s.send('claude', 'worker', 'good');
      s.mark('worker', '', '', 0);
      await s.send('worker', 'status', 'good');
      s.mark('status', 'good', 'Done');
      await s.send('status', 'live', 'good');
      s.mark('live', 'good', 'Pushing');
      await s.send('live', 'browser', 'good');
      s.count(1);
      s.mark('browser', 'good', 'Site ready', 0);
      s.say('Finished. Flexi Realtime told the page, and nothing timed out.');
    },
  },

  payments: {
    modes: ['No key check', 'Idempotency key'],
    action: 'Deliver the webhook',
    again: 'Deliver it again',
    counters: ['Webhooks received', 'Orders created'],
    parts: {
      gateway: { name: 'Gateway', note: 'Razorpay, Stripe', at: [12, 62], small: [50, 10] },
      hook: { name: 'Webhook', at: [39, 62], small: [50, 36] },
      key: { name: 'Key check', at: [63, 20], small: [25, 63], needs: 'fix' },
      order: { name: 'Order', at: [88, 62], small: [74, 90] },
    },
    links: (fixed) => fixed ? [['gateway', 'hook'], ['hook', 'key'], ['key', 'order']] : [['gateway', 'hook'], ['hook', 'order']],
    begin(s, fixed) { s.seen = false; s.orders = 0; s.say(fixed ? 'Every webhook has to show its key first.' : 'Every webhook is treated as a new payment.'); },
    async act(s, fixed) {
      await s.send('gateway', 'hook');
      s.count(0);
      if (fixed) {
        await s.send('hook', 'key');
        if (s.seen) {
          s.mark('key', 'busy', 'Seen before');
          s.say('Same key, so the repeat stops here. Still one order.');
          await s.send('key', 'hook', 'dull');
          await s.send('hook', 'gateway', 'good');
          return;
        }
        s.seen = true;
        s.mark('key', 'good', 'New key');
        await s.send('key', 'order', 'good');
      } else await s.send('hook', 'order', s.orders ? 'bad' : 'good');
      s.orders++;
      s.count(1);
      if (s.orders > 1) { s.mark('order', 'bad', `${s.orders} orders`, 0); s.say(`One payment, ${s.orders} orders. The retry was treated as a new sale.`); }
      else { s.mark('order', 'good', '1 order', 0); s.say('One payment, one order. Now deliver the same webhook again, as gateways do.'); }
      await s.send('hook', 'gateway', 'good');
    },
  },
};

const COLOURS = { '': '#ffffff', good: '#ffb52e', busy: '#ffb52e', bad: '#ff9a7f', dull: '#a9c0ff' };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* one running model inside one article */
function model(article, system) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const canvas = el('canvas'), g = canvas.getContext('2d'), stage = el('div', { className: 'stage' }, canvas);
  canvas.setAttribute('aria-hidden', 'true');
  const parts = Object.fromEntries(Object.entries(system.parts).map(([id, p]) => {
    const note = el('small', { textContent: p.note || '' }), box = el('div', { className: 'part' }, el('b', { textContent: p.name }), note);
    for (const [k, [x, y]] of [['', p.at], ['s', p.small]]) { box.style.setProperty(`--${k}x`, `${x}%`); box.style.setProperty(`--${k}y`, `${y}%`); }
    stage.append(box);
    return [id, { ...p, box, note, x: 0, y: 0, until: 0 }];
  }));
  const totals = system.counters.map((label) => { const n = el('dd', { textContent: '0' }); return { n, row: el('div', {}, el('dt', { textContent: label }), n) }; });
  const message = el('p', { className: 'message' }); message.setAttribute('role', 'status');
  const modes = system.modes.map((label, i) => el('button', { type: 'button', textContent: label, onclick: () => reset(i === 1) }));
  const act = el('button', { type: 'button', className: 'btn', textContent: system.action, onclick: () => { ran = true; if (system.again) act.textContent = system.again; system.act(sim, fixed); } });
  const group = el('div', { className: 'modes' }, ...modes); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Design');
  article.prepend(el('div', { className: 'bench' }, el('div', { className: 'controls' }, group, act), stage, el('div', { className: 'readout' }, message, el('dl', {}, ...totals.map((t) => t.row)))));

  let fixed = true, ran = false, now = 0, last = 0, frame = 0, active = false, visible = false, w = 0, h = 0;
  let packets = [], timers = [];

  /* Dropping the packets and timers on reset also ends every behaviour waiting on them. */
  const sim = {
    wait: (ms) => new Promise((done) => timers.push({ at: now + ms, done })),
    send: (from, to, kind = '') => new Promise((done) => packets.push({ from: parts[from], to: parts[to], kind, start: now, ms: still ? 150 : 620, done })),
    mark(id, state, note, ms = 1300) { const p = parts[id]; p.box.dataset.state = state; p.note.textContent = note || p.note0; p.until = ms ? now + ms : 0; },
    count(i) { totals[i].n.textContent = +totals[i].n.textContent + 1; },
    say(text) { message.textContent = text; },
  };
  for (const p of Object.values(parts)) p.note0 = p.note.textContent;

  function reset(to) {
    fixed = to; packets = []; timers = [];
    modes.forEach((b, i) => b.setAttribute('aria-pressed', (i === 1) === fixed));
    totals.forEach((t) => { t.n.textContent = '0'; });
    act.textContent = system.action;
    for (const p of Object.values(parts)) { p.box.dataset.state = p.needs === 'fix' && !fixed ? 'off' : ''; p.note.textContent = p.note0; p.until = 0; }
    system.begin(sim, fixed);
    if (ran) paint();
  }

  function measure() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = stage.clientWidth; h = stage.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of Object.values(parts)) { p.x = p.box.offsetLeft; p.y = p.box.offsetTop; }
    paint();
  }

  function paint() {
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1.5; g.strokeStyle = '#ffffff73';
    for (const [a, b] of system.links(fixed)) { g.beginPath(); g.moveTo(parts[a].x, parts[a].y); g.lineTo(parts[b].x, parts[b].y); g.stroke(); }
    for (const p of packets) {
      const t = (now - p.start) / p.ms, at = (k) => { const e = k * k * (3 - 2 * k); return [p.from.x + (p.to.x - p.from.x) * e, p.from.y + (p.to.y - p.from.y) * e]; };
      g.fillStyle = COLOURS[p.kind];
      for (let i = 0; i < (still ? 1 : 9); i++) { // the head and a fading tail
        const [x, y] = at(still ? .5 : Math.max(0, Math.min(1, t - i * .022)));
        g.globalAlpha = 1 - i / 9; g.beginPath(); g.arc(x, y, 7 - i * .6, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  function step(t) {
    frame = active && visible ? requestAnimationFrame(step) : 0;
    now += Math.min(50, t - last); last = t;
    const due = [...timers.filter((x) => now >= x.at), ...packets.filter((x) => now - x.start >= x.ms)];
    timers = timers.filter((x) => now < x.at); packets = packets.filter((x) => now - x.start < x.ms);
    due.forEach((x) => x.done());
    for (const p of Object.values(parts)) if (p.until && now >= p.until) { p.until = 0; p.box.dataset.state = ''; p.note.textContent = p.note0; }
    paint();
  }
  const wake = () => {
    if (!active || !visible || frame) return;
    last = performance.now(); frame = requestAnimationFrame(step);
    if (!ran) act.click(); // show it working once, without being asked
  };
  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }, { threshold: .35 }).observe(stage);
  reset(true);
  return { show(on) { active = on; article.hidden = !on; if (on) wake(); } };
}

export function systems() {
  const articles = [...document.querySelectorAll('.system')], list = el('div', { className: 'tabs' });
  list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Systems');
  const models = articles.map((a) => model(a, SYSTEMS[a.dataset.system]));
  const tabs = articles.map((a, i) => {
    const tab = el('button', { type: 'button', id: `tab-${a.dataset.system}`, textContent: a.dataset.tab, onclick: () => pick(i) });
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', a.id);
    a.setAttribute('role', 'tabpanel'); a.setAttribute('aria-labelledby', tab.id);
    return tab;
  });
  const pick = (n) => { tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; }); models.forEach((m, i) => m.show(i === n)); };
  list.append(...tabs);
  list.onkeydown = (e) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!move) return;
    e.preventDefault(); const n = (tabs.indexOf(document.activeElement) + move + tabs.length) % tabs.length; pick(n); tabs[n].focus();
  };
  articles[0].before(list);
  pick(0);
}
