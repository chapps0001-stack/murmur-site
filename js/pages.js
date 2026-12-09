// PITWALL // ONE pages: home, the 2027 Club100 Junior hub, the discipline workspaces and the account / garage page.
// Each page's <body data-page> picks its renderer; tools come from tools.js, data from config.js and the garage.
(function () {
  const PW = window.PW, CFG = window.PW_CONFIG, C100 = window.PW_CLUB100, Store = window.PWStore, T = window.PWTools;
  const { $, esc, load, save, n, toast, href, ext, tabs, followStrip, page } = window.PWUI;
  const main = $('#main');
  const DISCIPLINES = ['Club100 Junior', 'F1 25', 'Assetto Corsa', 'iRacing', 'Karting'];
  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const dates = (e) => (e.end ? `${day(e.date).replace(/ \d{4}$/, '')} – ${day(e.end)}` : day(e.date));
  const short = (e) => { const d = (iso) => day(iso).replace(/ \d{4}$/, '').replace(',', ''); return e.end ? `${d(e.date)} – ${d(e.end).replace(/^\w+ /, '')}` : d(e.date); };

  // ---------------------------------------------------------------- Club100 countdown (shared by home and the hub)
  function nextEvents() {
    const all = [...C100.academy.map((e) => ({ ...e, label: 'Academy Day' })),
      ...Object.values(C100.series).flatMap((s) => s.events.map((e, i) => ({ ...e, label: `${s.name} · R${i + 1}` })))];
    const now = Date.now();
    return all.filter((e) => Date.parse(`${e.end ?? e.date}T23:59:59Z`) >= now).sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  function countdown(el) {
    const tick = () => {
      if (!el.isConnected) return clearInterval(timer);
      const next = nextEvents()[0];
      if (!next) { el.innerHTML = '<div class="k">2027 CLUB100 JUNIOR</div><div class="v sm">Season complete</div>'; return; }
      const ms = Math.max(0, Date.parse(`${next.date}T08:00:00Z`) - Date.now()), s = Math.floor(ms / 1000);
      const t = `${Math.floor(s / 86400)}d ${String(Math.floor((s % 86400) / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      el.innerHTML = `<div class="k">NEXT · 2027 CLUB100 JUNIOR</div><div class="v count">T−${t}</div><div class="dim mono">${esc(next.label)} · ${esc(next.venue ?? 'Venue TBC')} · ${dates(next)}</div>`;
    };
    const timer = setInterval(tick, 1000); tick();
  }

  // ---------------------------------------------------------------- home
  const CARDS = [
    ['club100', 'CLUB100 JUNIOR', '2027 campaign hub', ['Ballast & class calculator', 'Race day format & kit checklist', 'North / South calendar & round tracker', 'Race weekend log']],
    ['f1', 'F1 25', 'Strategy & setups', ['Fuel & pit strategy', 'Tyre & ERS stint notes', 'F1 setup vault', 'Lap delta converters']],
    ['ac', 'ASSETTO CORSA', 'Trackdays & mods', ['Fuel & stint calculator', 'CSP / mod / trackday notes', 'GT3 & Formula setup vault', 'Endurance stint planner']],
    ['iracing', 'IRACING', 'Timed races & endurance', ['Fuel with pace lap & overtime buffer', 'Multi-driver stint planner', 'iRacing setup vault', 'Lap delta converters']],
    ['karting', 'KARTING / TRACKDAY', 'Real-world karts', ['Sprocket ratio & top speed', 'Tyre pressure & track temp sheet', 'Session lap & chassis notes', 'Karting setup vault']],
  ];
  function home() {
    const featured = ['ac-spa-gt3-dry', 'f1-silverstone-wet', 'kart-whilton-x30-dry'].map((id) => window.PW_SETUPS.find((s) => s.id === id)).filter(Boolean);
    const gamePage = { 'F1 25': 'f1', 'Assetto Corsa': 'ac', iRacing: 'iracing', Karting: 'karting' };
    main.innerHTML = `<section class="paddock panel"><div class="paddock-copy"><p class="k-label">MURMURONE.CO.UK · PITWALL // ONE</p>
        <h1>Race engineering tools for the pit wall.</h1>
        <p class="dim">Fuel and pit strategy, setup vaults, stint planning and the 2027 Club100 Junior campaign hub, for F1 25, Assetto Corsa, iRacing and real-world karting. Free to use.</p></div>
        <div class="cell countdown" id="cd"></div></section>
      <section class="panel hub"><h2>HARRY CHAPPELL RACING — FOLLOW &amp; RACE HUB <span class="faint">@harrychappellracing</span></h2><div class="panel-b">${followStrip(true)}</div></section>
      <section class="launch">${CARDS.map(([p, title, sub, items]) => `<a class="panel card" href="${href(p)}"><div class="panel-h">${title}<span class="faint">→</span></div><div class="panel-b"><p class="dim">${sub}</p><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul></div></a>`).join('')}</section>
      <div class="grid g-2 home-lower">
        <section class="panel"><h2>FEATURED SETUPS</h2><div class="list">${featured.map((s) => `<a class="row-link" href="${href(gamePage[s.game])}#vault"><span class="t">${esc(s.track)} · ${esc(s.car)}</span><span class="badge ${s.condition === 'Wet' ? 'wet' : ''}">${esc(s.condition.toUpperCase())}</span><span class="m">${esc(s.game)} · ${esc(s.notes)}</span></a>`).join('')}</div></section>
        <section class="panel"><h2>PADDOCK</h2><div class="panel-b stack">
          <p class="dim">Race chat, setups, leagues and Club100 race weekends in the PITWALL // ONE Discord. The bot does <span class="mono">/fuel</span> and <span class="mono">/setup</span> right in chat.</p>
          <div class="row">${ext(CFG.DISCORD_URL, '[ JOIN THE DISCORD ]', 'btn accent')}<span class="desktop-hide">${ext(CFG.DOWNLOAD_URL, '[ DOWNLOAD DESKTOP APP · WINDOWS ]', 'btn')}</span><a class="btn ghost" href="${href('account')}">[ CREATE A FREE ACCOUNT ]</a></div>
          <p class="note">The desktop app has an always-on-top pit wall mode for your sim rig.</p></div></section></div>`;
    countdown($('#cd'));
  }

  // ---------------------------------------------------------------- Club100 Junior hub
  function club100() {
    main.innerHTML = `<section class="page-h"><div><p class="k-label">2027 CAMPAIGN HUB</p><h1>CLUB100 JUNIOR</h1></div><div class="cell countdown" id="cd"></div></section><div id="tabs"></div>`;
    countdown($('#cd'));
    tabs($('#tabs'), [['calendar', 'CALENDAR & ROUNDS'], ['ballast', 'BALLAST & CLASS'], ['raceday', 'RACE DAY & KIT'], ['log', 'RACE WEEKEND LOG']], (id, el) => ({ calendar, ballast, raceday, log: weekendLog })[id](el));
  }
  function calendar(el) {
    const series = load('pw.c100.series', 'south'), s = C100.series[series], rounds = Store.garage.logs.c100 ?? {};
    const done = s.events.filter((e) => rounds[e.id]?.done).length;
    el.innerHTML = `<div class="grid g-cal">
      <section class="panel"><div class="panel-h">2027 CALENDAR <div class="seg" role="group" aria-label="Series"><button data-s="south" aria-pressed="${series === 'south'}">JUNIOR SOUTH</button><button data-s="north" aria-pressed="${series === 'north'}">JUNIOR NORTH</button></div></div>
        <div class="panel-b dim">${s.rounds} rounds · ${esc(s.scoring)} · postcode restrictions are removed for 2027, so either series is open. <span class="mono">${done}/${s.rounds}</span> rounds marked done.</div>
        <table><tr><th>Rd</th><th>Date</th><th>Venue</th><th>Done</th><th>Final pos</th><th>Notes</th></tr>
        ${s.events.map((e, i) => { const r = rounds[e.id] ?? {}; return `<tr data-id="${e.id}"><td class="num">R${i + 1}</td><td class="num nowrap">${short(e)}</td><td>${esc(e.venue ?? 'Venue TBC')}</td>
          <td><input type="checkbox" data-f="done" ${r.done ? 'checked' : ''} aria-label="Round ${i + 1} done"></td><td><input class="tiny" data-f="pos" value="${esc(r.pos ?? '')}" maxlength="6" aria-label="Round ${i + 1} final position"></td>
          <td><input data-f="notes" value="${esc(r.notes ?? '')}" maxlength="200" aria-label="Round ${i + 1} notes"></td></tr>`; }).join('')}</table></section>
      <section class="panel"><h2>ACADEMY DAYS</h2><table><tr><th>Date</th><th>Venue</th></tr>${C100.academy.map((e) => `<tr><td class="num nowrap">${short(e)} 2027</td><td>${esc(e.venue)}</td></tr>`).join('')}</table>
        <div class="panel-b stack"><p class="dim">An Academy Day test is required before your first race.</p>
        <p class="k-label">FOLLOW HARRY'S 2027 CAMPAIGN</p>${followStrip()}<p class="note">Live race reports, results and season backing are on Sponsor Driven.</p></div></section></div>`;
    $('.seg', el).onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { save('pw.c100.series', b.dataset.s); calendar(el); } };
    let t = null;
    el.querySelector('table').oninput = (e) => {
      const tr = e.target.closest('tr[data-id]'), f = e.target.dataset.f; if (!tr || !f) return;
      const val = f === 'done' ? e.target.checked : e.target.value;
      clearTimeout(t); t = setTimeout(() => Store.update((g) => { g.logs.c100 = { ...(g.logs.c100 ?? {}), [tr.dataset.id]: { ...(g.logs.c100?.[tr.dataset.id] ?? {}), [f]: val } }; }), f === 'done' ? 0 : 400);
    };
  }
  function ballast(el) {
    const v = { cls: 'super', kg: '', ...load('pw.c100.ballast', {}) };
    el.innerHTML = `<div class="grid g-2"><section class="panel"><h2>CLASS & DRIVER WEIGHT</h2><div class="panel-b" id="b-form">
        <div class="field"><label>Class</label><div class="seg" role="group" aria-label="Class"><button data-c="super" aria-pressed="${v.cls === 'super'}">SUPER LIGHTWEIGHT</button><button data-c="light" aria-pressed="${v.cls === 'light'}">LIGHTWEIGHT</button></div></div>
        <div class="field"><label for="b-kg">Driver weight in full race kit (kg)<small>helmet, suit, gloves, boots, as weighed</small></label><input id="b-kg" inputmode="decimal" value="${esc(v.kg)}" placeholder="e.g. 52.4"></div>
        <table class="spec"><tr><th>Class</th><th>Min racing weight</th><th>Driver minimum</th></tr><tr><td>Super Lightweight</td><td class="num">60 kg</td><td class="num">—</td></tr><tr><td>Lightweight</td><td class="num">70 kg</td><td class="num">63 kg in race kit</td></tr></table>
      </div></section><section class="panel"><h2>BALLAST</h2><div id="b-out" aria-live="polite"></div></section></div>`;
    const draw = () => {
      const cls = $('[data-c][aria-pressed="true"]', el).dataset.c, kg = $('#b-kg', el).value; save('pw.c100.ballast', { cls, kg });
      const r = PW.club100Ballast(cls, kg);
      $('#b-out', el).innerHTML = !r ? '<div class="panel-b dim">Enter the driver\'s weight in full race kit.</div>' : `<div class="readout">
        <div class="cell key"><div class="k">Ballast to add</div><div class="v">${n(r.ballastRounded, 1)}<small>kg</small></div></div>
        <div class="cell"><div class="k">Exact shortfall</div><div class="v">${n(r.ballast, 2)}<small>kg</small></div></div>
        <div class="cell"><div class="k">Racing weight</div><div class="v">${n(r.total, 1)}<small>kg</small></div></div>
        <div class="cell"><div class="k">Class minimum</div><div class="v">${r.min}<small>kg</small></div></div></div>
        <div class="panel-b">${r.eligible ? '' : `<p class="warn">Below the Lightweight driver minimum (${r.driverMin} kg in race kit): race Super Lightweight.</p>`}
        <p class="note">Ballast is rounded up to the next 0.5 kg so you never weigh in light. The official scales and the current Club100 regulations always decide.</p></div>`;
    };
    $('#b-form', el).oninput = draw;
    $('.seg', el).onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; el.querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
    draw();
  }
  function raceday(el) {
    const kit = Store.garage.logs.c100kit ?? {};
    el.innerHTML = `<div class="grid g-2"><section class="panel"><h2>RACE DAY FORMAT · ARRIVE &amp; DRIVE ROTAX</h2>
        <table>${C100.format.map(([s, t], i) => `<tr><td class="num">${i + 1}</td><td>${s}</td><td class="num">${t}</td></tr>`).join('')}</table>
        <div class="panel-b"><p class="dim">Karts are arrive-and-drive Rotax, prepared by Club100: you bring the driver and the kit.</p></div></section>
      <section class="panel"><h2>KIT CHECKLIST · MOTORSPORT UK / CLUB100</h2><div class="panel-b" id="kit">
        ${C100.kit.map((k, i) => `<label class="check big"><input type="checkbox" data-i="${i}" ${kit[i] ? 'checked' : ''}> ${esc(k)}</label>`).join('')}
        <p class="note">Ticks are saved in your garage. Always check the current Club100 and Motorsport UK regulations before race day.</p></div></section></div>`;
    $('#kit', el).onchange = (e) => { const i = e.target.dataset.i; if (i !== undefined) Store.update((g) => { g.logs.c100kit = { ...(g.logs.c100kit ?? {}), [i]: e.target.checked }; }); };
  }
  function weekendLog(el) {
    const rows = Store.garage.logs.weekends ?? [];
    el.innerHTML = `<div class="grid g-2"><section class="panel"><h2>LOG A RACE WEEKEND</h2><form class="panel-b" id="w-form">
        <div class="field"><label for="w-date">Date</label><input id="w-date" type="date" required></div>
        <div class="field"><label for="w-track">Track</label><input id="w-track" required maxlength="60" list="w-venues"></div>
        <datalist id="w-venues">${[...new Set([...C100.academy, ...C100.series.south.events, ...C100.series.north.events].map((e) => e.venue).filter(Boolean))].map((v) => `<option value="${esc(v)}">`).join('')}</datalist>
        <div class="field"><label for="w-series">Series</label><select id="w-series"><option>Junior South</option><option>Junior North</option><option>Academy Day</option><option>Other</option></select></div>
        <div class="field"><label for="w-q">Qualifying position</label><input id="w-q" maxlength="6"></div>
        <div class="field"><label for="w-p">Pre-Final position</label><input id="w-p" maxlength="6"></div>
        <div class="field"><label for="w-f">Trophy Final position</label><input id="w-f" maxlength="6"></div>
        <div class="field"><label for="w-n">Notes</label><textarea id="w-n" maxlength="2000" placeholder="Best lap, grip, what to change next time"></textarea></div>
        <div class="row end"><button class="btn accent" type="submit">[ SAVE TO LOG ]</button></div></form></section>
      <section class="panel"><div class="panel-h">RACE WEEKEND LOG ${ext(CFG.SPONSOR_URL, '[ LIVE RACE REPORTS ]', 'btn small')}</div>
        ${rows.length ? `<table><tr><th>Date</th><th>Track</th><th>Q</th><th>PF</th><th>F</th><th></th></tr>${[...rows].sort((a, b) => (a.date < b.date ? 1 : -1)).map((r) => `<tr><td class="num">${esc(r.date)}</td><td>${esc(r.track)}<div class="faint">${esc(r.series)}${r.notes ? ` · ${esc(r.notes)}` : ''}</div></td>
          <td class="num">${esc(r.q)}</td><td class="num">${esc(r.p)}</td><td class="num">${esc(r.f)}</td><td><button class="btn small" data-del="${esc(r.id)}" aria-label="Delete entry">✕</button></td></tr>`).join('')}</table>` : '<div class="panel-b dim">No race weekends logged yet.</div>'}</section></div>`;
    $('#w-form', el).onsubmit = (e) => {
      e.preventDefault();
      const r = { id: uid(), date: $('#w-date', el).value, track: $('#w-track', el).value.trim(), series: $('#w-series', el).value, q: $('#w-q', el).value.trim(), p: $('#w-p', el).value.trim(), f: $('#w-f', el).value.trim(), notes: $('#w-n', el).value.trim() };
      Store.update((g) => { g.logs.weekends = [...(g.logs.weekends ?? []), r]; }); toast('RACE WEEKEND LOGGED'); weekendLog(el);
    };
    el.onclick = (e) => { const b = e.target.closest('[data-del]'); if (b && confirm('Delete this log entry?')) { Store.update((g) => { g.logs.weekends = (g.logs.weekends ?? []).filter((r) => r.id !== b.dataset.del); }); weekendLog(el); } };
  }

  // ---------------------------------------------------------------- discipline workspaces
  function workspace(gameId, kicker, items) {
    main.innerHTML = `<section class="page-h"><div><p class="k-label">${esc(kicker)}</p><h1>${esc(T.GAMES[gameId].label)}</h1></div></section><div id="tabs"></div>`;
    tabs($('#tabs'), items.map(([id, label]) => [id, label]), (id, el) => items.find((x) => x[0] === id)[2](el));
  }
  const f1 = () => workspace('F1 25', 'STRATEGY & SETUPS', [
    ['fuel', 'FUEL & STRATEGY', (el) => T.fuel(el, 'F1 25')],
    ['stints', 'TYRE & ERS NOTES', (el) => T.notes(el, 'f1', 'Tyre and ERS plans per track.', [['tyres', 'TYRE STINT PLAN', 'e.g. Silverstone: M 18 laps → H to the flag; undercut window lap 16-19'], ['ers', 'ERS DEPLOYMENT', 'e.g. Overtake on Hangar Straight, harvest through Maggotts / Becketts'], ['race', 'RACE NOTES', 'Weather, safety car calls, league rules']])],
    ['vault', 'SETUP VAULT', (el) => T.vault(el, 'F1 25')],
    ['convert', 'CONVERTERS', (el) => T.convert(el, 'F1 25')]]);
  const ac = () => workspace('Assetto Corsa', 'TRACKDAYS, MODS & SETUPS', [
    ['fuel', 'FUEL & STINTS', (el) => T.fuel(el, 'Assetto Corsa')],
    ['stints', 'ENDURANCE STINTS', (el) => T.stints(el, 'Assetto Corsa')],
    ['notes', 'CSP / MODS / TRACKDAY NOTES', (el) => T.notes(el, 'ac', 'Your Assetto Corsa notes.', [['csp', 'CSP & CONTENT MANAGER', 'CSP version, Pure / Sol weather, graphics presets'], ['mods', 'CARS & TRACKS', 'Mods you run, where they came from (legit sources only), versions'], ['trackday', 'TRACKDAY & SERVER NOTES', 'Servers, lobby passwords you are allowed to keep, meet-up times']])],
    ['vault', 'SETUP VAULT', (el) => T.vault(el, 'Assetto Corsa')],
    ['convert', 'CONVERTERS', (el) => T.convert(el, 'Assetto Corsa')]]);
  const iracing = () => workspace('iRacing', 'TIMED RACES & ENDURANCE', [
    ['fuel', 'FUEL & STRATEGY', (el) => T.fuel(el, 'iRacing')],
    ['stints', 'ENDURANCE STINTS', (el) => T.stints(el, 'iRacing')],
    ['vault', 'SETUP VAULT', (el) => T.vault(el, 'iRacing')],
    ['convert', 'CONVERTERS', (el) => T.convert(el, 'iRacing')]]);
  const karting = () => workspace('Karting', 'REAL-WORLD KARTS & TRACKDAYS', [
    ['gearing', 'SPROCKETS & GEARING', gearing],
    ['tyres', 'TYRES & TEMPS', tyreSheet],
    ['notes', 'SESSION & CHASSIS NOTES', (el) => T.notes(el, 'karting', 'Your karting notes.', [['laps', 'SESSION LAP TIMES', 'S1: 52.41 52.18 52.05 · S2: …'], ['chassis', 'CHASSIS', 'Front width, rear track, axle, seat position, castor / camber'], ['track', 'TRACK & LINES', 'Grip, rubber line, kerbs to use or avoid']])],
    ['vault', 'SETUP VAULT', (el) => T.vault(el, 'Karting')]]);

  function gearing(el) {
    const v = { f: 11, r: 77, f2: 11, r2: 80, rpm: 14000, tyre: 280, ...load('pw.kart.gearing', {}) };
    el.innerHTML = `<div class="grid g-2"><section class="panel"><h2>SPROCKETS</h2><div class="panel-b" id="g-form">
        <div class="field"><label for="g-f">Current front (engine) sprocket</label><input id="g-f" inputmode="numeric" value="${esc(v.f)}"></div>
        <div class="field"><label for="g-r">Current rear (axle) sprocket</label><input id="g-r" inputmode="numeric" value="${esc(v.r)}"></div>
        <div class="field"><label for="g-f2">Compare: front</label><input id="g-f2" inputmode="numeric" value="${esc(v.f2)}"></div>
        <div class="field"><label for="g-r2">Compare: rear</label><input id="g-r2" inputmode="numeric" value="${esc(v.r2)}"></div>
        <div class="field"><label for="g-rpm">Max engine rpm</label><input id="g-rpm" inputmode="numeric" value="${esc(v.rpm)}"></div>
        <div class="field"><label for="g-tyre">Rear tyre diameter (mm)</label><input id="g-tyre" inputmode="numeric" value="${esc(v.tyre)}"></div></div></section>
      <section class="panel"><h2>RATIO & TOP SPEED</h2><div id="g-out" aria-live="polite"></div></section></div>`;
    const draw = () => {
      const x = { f: $('#g-f', el).value, r: $('#g-r', el).value, f2: $('#g-f2', el).value, r2: $('#g-r2', el).value, rpm: $('#g-rpm', el).value, tyre: $('#g-tyre', el).value }; save('pw.kart.gearing', x);
      const a = PW.gearing(x.f, x.r, x.rpm, x.tyre), b = PW.gearing(x.f2, x.r2, x.rpm, x.tyre);
      if (!a) { $('#g-out', el).innerHTML = '<div class="panel-b dim">Enter front and rear sprockets.</div>'; return; }
      const pct = b ? ((b.ratio - a.ratio) / a.ratio) * 100 : NaN;
      $('#g-out', el).innerHTML = `<div class="readout">
        <div class="cell key"><div class="k">Ratio ${esc(x.f)}/${esc(x.r)}</div><div class="v">${n(a.ratio, 3)}</div></div>
        <div class="cell"><div class="k">Top speed (theory)</div><div class="v">${n(a.kmh, 1)}<small>km/h</small></div><div class="dim mono">${n(a.mph, 1)} mph</div></div>
        ${b ? `<div class="cell"><div class="k">Ratio ${esc(x.f2)}/${esc(x.r2)}</div><div class="v">${n(b.ratio, 3)}</div><div class="dim mono">${n(b.kmh, 1)} km/h</div></div>
        <div class="cell"><div class="k">Change</div><div class="v">${pct >= 0 ? '+' : ''}${n(pct, 1)}<small>%</small></div><div class="dim mono">${pct > 0 ? 'shorter: more drive, less top speed' : pct < 0 ? 'longer: more top speed, less drive' : 'same'}</div></div>` : ''}</div>
        <p class="note panel-b">Top speed is the theoretical figure at max rpm with no tyre growth or slip; use it to compare gearings, not to predict a lap.</p>`;
    };
    $('#g-form', el).oninput = draw; draw();
  }
  function tyreSheet(el) {
    const rows = Store.garage.logs.tyres ?? [];
    el.innerHTML = `<div class="grid g-2"><section class="panel"><h2>ADD A SESSION</h2><form class="panel-b" id="t-form">
        <div class="field"><label for="t-s">Session</label><input id="t-s" required maxlength="40" placeholder="Practice 1"></div>
        <div class="field"><label for="t-tt">Track temp (°C)</label><input id="t-tt" inputmode="decimal"></div>
        <div class="field"><label for="t-at">Air temp (°C)</label><input id="t-at" inputmode="decimal"></div>
        <div class="field"><label for="t-cf">Cold pressure front / rear (psi)</label><input id="t-cf" placeholder="10.5 / 10.5" maxlength="20"></div>
        <div class="field"><label for="t-hf">Hot pressure front / rear (psi)</label><input id="t-hf" placeholder="13.0 / 13.5" maxlength="20"></div>
        <div class="field"><label for="t-n">Notes</label><input id="t-n" maxlength="200" placeholder="Compound, grip, best lap"></div>
        <div class="row end"><button class="btn accent" type="submit">[ ADD TO SHEET ]</button></div></form></section>
      <section class="panel"><h2>TYRE PRESSURE & TRACK TEMP SHEET</h2>${rows.length ? `<table><tr><th>Session</th><th>Track</th><th>Air</th><th>Cold</th><th>Hot</th><th></th></tr>
        ${rows.map((r) => `<tr><td>${esc(r.s)}<div class="faint">${esc(r.n)}</div></td><td class="num">${esc(r.tt)}°</td><td class="num">${esc(r.at)}°</td><td class="num">${esc(r.c)}</td><td class="num">${esc(r.h)}</td><td><button class="btn small" data-del="${esc(r.id)}" aria-label="Delete row">✕</button></td></tr>`).join('')}</table>` : '<div class="panel-b dim">No sessions yet. Log cold and hot pressures with the track temperature to see what works.</div>'}</section></div>`;
    $('#t-form', el).onsubmit = (e) => {
      e.preventDefault();
      const r = { id: uid(), s: $('#t-s', el).value.trim(), tt: $('#t-tt', el).value.trim(), at: $('#t-at', el).value.trim(), c: $('#t-cf', el).value.trim(), h: $('#t-hf', el).value.trim(), n: $('#t-n', el).value.trim() };
      Store.update((g) => { g.logs.tyres = [...(g.logs.tyres ?? []), r]; }); tyreSheet(el);
    };
    el.onclick = (e) => { const b = e.target.closest('[data-del]'); if (b) { Store.update((g) => { g.logs.tyres = (g.logs.tyres ?? []).filter((r) => r.id !== b.dataset.del); }); tyreSheet(el); } };
  }

  // ---------------------------------------------------------------- account, profile and garage
  function account() {
    const s = Store.state, g = Store.garage;
    const summary = `<section class="panel"><h2>${s.user ? 'YOUR GARAGE' : 'GARAGE ON THIS DEVICE'}</h2><div class="panel-b stack">
      <div class="readout"><div class="cell"><div class="k">Custom setups</div><div class="v sm">${g.setups.length}</div></div><div class="cell"><div class="k">Bookmarks</div><div class="v sm">${g.bookmarks.length}</div></div>
        <div class="cell"><div class="k">Race weekends</div><div class="v sm">${(g.logs.weekends ?? []).length}</div></div><div class="cell"><div class="k">Tyre sessions</div><div class="v sm">${(g.logs.tyres ?? []).length}</div></div></div>
      ${g.setups.length ? `<table><tr><th>Setup</th><th>Game</th><th></th></tr>${g.setups.map((x) => `<tr><td>${esc(x.track)} · ${esc(x.car)} · ${esc(x.condition)}</td><td>${esc(x.game)}</td><td><button class="btn small" data-del="${esc(x.id)}" aria-label="Delete setup">✕</button></td></tr>`).join('')}</table>` : ''}
      ${g.bookmarks.length ? `<p class="k-label">BOOKMARKED</p><p class="dim">${g.bookmarks.map((id) => T.allSetups().find((x) => x.id === id)).filter(Boolean).map((x) => `★ ${esc(x.track)} · ${esc(x.car)} (${esc(x.game)})`).join('<br>')}</p>` : ''}
      <div class="row"><button class="btn small" id="g-export">[ EXPORT GARAGE JSON ]</button><label class="btn small" for="g-import">[ IMPORT JSON ]</label><input type="file" id="g-import" accept="application/json,.json" hidden></div>
      <p class="note">${s.user ? 'Synced to your account: sign in on the website or the desktop app to see it.' : 'Saved in this browser only. Create a free account to keep it and use it on the desktop app.'}</p></div></section>`;
    if (s.recovery) {
      main.innerHTML = `<section class="page-h"><h1>SET A NEW PASSWORD</h1></section><section class="panel narrow"><form class="panel-b" id="pw-form">
        <div class="field"><label for="pw-new">New password<small>8 characters or more</small></label><input id="pw-new" type="password" minlength="8" required autocomplete="new-password"></div>
        <div class="row end"><button class="btn accent">[ SAVE PASSWORD ]</button></div><p class="note" id="pw-msg" role="status"></p></form></section>`;
      $('#pw-form').onsubmit = (e) => submit(e, $('#pw-msg'), async () => { await Store.setPassword($('#pw-new').value); toast('PASSWORD UPDATED'); account(); });
      return;
    }
    if (s.user) {
      main.innerHTML = `<section class="page-h"><div><p class="k-label">DRIVER PROFILE</p><h1>${esc(g.profile.name || 'YOUR GARAGE')}</h1></div><div class="dim mono">${esc(s.user.email)}</div></section>
        <div class="grid g-2"><section class="panel"><h2>PROFILE</h2><form class="panel-b" id="p-form">
          <div class="field"><label for="p-name">Display name</label><input id="p-name" maxlength="40" value="${esc(g.profile.name)}" autocomplete="nickname"></div>
          <div class="field"><label for="p-disc">Main discipline</label><select id="p-disc"><option value="">Choose…</option>${DISCIPLINES.map((d) => `<option ${g.profile.discipline === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
          <div class="field"><label for="p-discord">Discord handle<small>so the paddock can find you</small></label><input id="p-discord" maxlength="40" value="${esc(g.profile.discord)}" placeholder="yourname"></div>
          <div class="row end"><button class="btn accent">[ SAVE PROFILE ]</button></div></form>
          <div class="panel-b stack" style="border-top:1px solid var(--line)"><p class="k-label">ACCOUNT</p><p class="dim">Free access: every tool is free, no paywall and no subscriptions. ${esc({ synced: 'Garage synced.', saving: 'Saving…', loading: 'Syncing…', error: `Sync failed: ${s.error ?? ''}` }[s.sync] ?? '')}</p>
          <div class="row"><button class="btn small" id="a-out">[ SIGN OUT ]</button><button class="btn small" id="a-wipe">[ DELETE SYNCED GARAGE ]</button></div>
          <p class="note">Signing out removes the garage from this device; it stays in your account.</p></div></section>${summary}</div>`;
      $('#p-form').onsubmit = (e) => { e.preventDefault(); Store.update((gar) => { gar.profile = { name: $('#p-name').value.trim(), discipline: $('#p-disc').value, discord: $('#p-discord').value.trim() }; }); toast('PROFILE SAVED'); };
      $('#a-out').onclick = async () => { await Store.signOut(); toast('SIGNED OUT'); };
      $('#a-wipe').onclick = async () => { if (!confirm('Delete the garage stored in your account? This device keeps its copy until you sign out.')) return; try { await Store.deleteCloudGarage(); toast('SYNCED GARAGE DELETED'); } catch (err) { toast(err.message.toUpperCase()); } };
    } else {
      main.innerHTML = `<section class="page-h"><div><p class="k-label">FREE ACCOUNT · NO PAYWALL</p><h1>SIGN UP / LOG IN</h1></div></section>
        ${Store.available ? '' : '<p class="warn">Accounts cannot be reached right now. Everything still works and saves on this device.</p>'}
        <div class="grid g-3"><section class="panel"><h2>CREATE AN ACCOUNT</h2><form class="panel-b" id="su-form">
            <div class="field"><label for="su-name">Display name</label><input id="su-name" required maxlength="40" autocomplete="nickname"></div>
            <div class="field"><label for="su-email">Email</label><input id="su-email" type="email" required autocomplete="email"></div>
            <div class="field"><label for="su-pass">Password<small>8 characters or more</small></label><input id="su-pass" type="password" minlength="8" required autocomplete="new-password"></div>
            <div class="field"><label for="su-disc">Main discipline</label><select id="su-disc">${DISCIPLINES.map((d) => `<option>${d}</option>`).join('')}</select></div>
            <div class="row end"><button class="btn accent">[ SIGN UP FREE ]</button></div><p class="note" id="su-msg" role="status"></p></form></section>
          <section class="panel"><h2>LOG IN</h2><form class="panel-b" id="li-form">
            <div class="field"><label for="li-email">Email</label><input id="li-email" type="email" required autocomplete="email"></div>
            <div class="field"><label for="li-pass">Password</label><input id="li-pass" type="password" required autocomplete="current-password"></div>
            <div class="row end"><button type="button" class="btn small ghost" id="li-forgot">[ FORGOT PASSWORD ]</button><button class="btn accent">[ LOG IN ]</button></div><p class="note" id="li-msg" role="status"></p></form></section>
          ${summary}</div>`;
      $('#su-form').onsubmit = (e) => submit(e, $('#su-msg'), async () => {
        const r = await Store.signUp({ email: $('#su-email').value.trim(), password: $('#su-pass').value, name: $('#su-name').value.trim(), discipline: $('#su-disc').value });
        $('#su-msg').textContent = r.confirm ? 'Check your email and open the confirmation link, then log in here.' : 'Account created. You are signed in.';
      });
      $('#li-form').onsubmit = (e) => submit(e, $('#li-msg'), async () => { await Store.signIn($('#li-email').value.trim(), $('#li-pass').value); toast('SIGNED IN'); });
      $('#li-forgot').onclick = () => submit(null, $('#li-msg'), async () => {
        const email = $('#li-email').value.trim(); if (!email) throw new Error('Enter your email first.');
        await Store.resetPassword(email); $('#li-msg').textContent = 'If that email has an account, a reset link is on its way.';
      });
    }
    main.onclick = (e) => { const b = e.target.closest('[data-del]'); if (b && confirm('Delete this setup from your garage?')) Store.update((gar) => { gar.setups = gar.setups.filter((x) => x.id !== b.dataset.del); gar.bookmarks = gar.bookmarks.filter((x) => x !== b.dataset.del); }); };
    $('#g-export').onclick = () => T.download('pitwall-garage.json', Store.garage);
    $('#g-import').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        if (file.size > 1_000_000) throw new Error();
        const data = JSON.parse(await file.text());
        if (Array.isArray(data)) { const c = await T.importSetups(file); if (c) toast(`IMPORTED ${c} SETUPS`); return; }
        if (!data || typeof data !== 'object' || !('setups' in data || 'profile' in data)) throw new Error();
        // Only known garage parts are taken; setups are cleaned the same way as a setup import.
        const blob = new Blob([JSON.stringify(Array.isArray(data.setups) ? data.setups : [])]);
        await T.importSetups(new File([blob], 'setups.json'));
        Store.update((gar) => {
          if (Array.isArray(data.bookmarks)) gar.bookmarks = [...new Set([...gar.bookmarks, ...data.bookmarks.filter((x) => typeof x === 'string').slice(0, 500)])];
          if (data.notes && typeof data.notes === 'object') gar.notes = Store.merge(gar.notes, data.notes);
          if (data.logs && typeof data.logs === 'object') gar.logs = Store.merge(gar.logs, data.logs);
        });
        toast('GARAGE IMPORTED');
      } catch { toast('NOT A PITWALL GARAGE FILE'); }
    };
  }
  async function submit(e, msg, fn) {
    e?.preventDefault(); msg.textContent = ''; msg.classList.remove('bad');
    const btn = e?.submitter; if (btn) btn.disabled = true;
    try { await fn(); } catch (err) { msg.textContent = err.message || 'Something went wrong. Try again.'; msg.classList.add('bad'); }
    finally { if (btn) btn.disabled = false; }
  }

  const PAGES = { home, club100, f1, ac, iracing, karting, account };
  (PAGES[page] ?? home)();
  // The account page follows sign-in, sign-out and sync; other pages only refresh the header and footer (shell.js).
  if (page === 'account') { let last = ''; Store.on((g, s) => { const k = `${s.user?.id}|${s.sync}|${s.recovery}|${g.updated}`; if (k !== last) { last = k; if (!main.contains(document.activeElement) || !document.activeElement.matches('input,textarea,select')) account(); } }); }
  if (location.hash === '#support') location.replace(CFG.SPONSOR_URL);   // old Discord links to the Support window
})();
