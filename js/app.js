// PITWALL // ONE app: game switcher, fuel and pit strategy, setup vault, stint planner and converters.
// Plain browser JS (no build step) so the website and the desktop app run the same files. Everything is stored in
// this browser's localStorage; nothing is sent anywhere.
(function () {
  const PW = window.PW, CFG = window.PW_CONFIG, BUILTIN = window.PW_SETUPS;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
  const n = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '—');
  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.append(el); setTimeout(() => el.remove(), 1800); }

  const GAMES = [
    { id: 'F1 25', label: 'F1 25', unit: 'kg', fuel: { mode: 'laps', distance: 29, lapTime: '1:30.000', burn: 1.7, tank: 110, margin: 3, formation: true, overtime: 0 } },
    { id: 'Assetto Corsa', label: 'ASSETTO CORSA', unit: 'L', fuel: { mode: 'time', distance: 60, lapTime: '2:18.500', burn: 2.9, tank: 120, margin: 5, formation: true, overtime: 0 } },
    { id: 'iRacing', label: 'IRACING', unit: 'L', overtime: true, fuel: { mode: 'time', distance: 45, lapTime: '1:47.200', burn: 3.1, tank: 100, margin: 5, formation: false, overtime: 1 } },
    { id: 'Karting', label: 'KARTING / TRACKDAY', unit: 'L', fuel: { mode: 'laps', distance: 20, lapTime: '0:52.000', burn: 0.08, tank: 9, margin: 15, formation: true, overtime: 0 } },
  ];
  const TOOLS = [['fuel', 'FUEL & STRATEGY'], ['vault', 'SETUP VAULT'], ['stints', 'STINT PLANNER'], ['convert', 'CONVERTERS']];
  const state = { game: load('pw.game', 'F1 25'), tool: load('pw.tool', 'fuel'), lastStintLaps: 0, setupId: null };
  const game = () => GAMES.find((g) => g.id === state.game) ?? GAMES[0];

  // ---------------------------------------------------------------- shell
  function tabs(el, items, current, onPick) {
    el.innerHTML = items.map(([id, label]) => `<button role="tab" data-id="${esc(id)}" aria-selected="${id === current}">${esc(label)}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) onPick(b.dataset.id); };
  }
  function render() {
    tabs($('#games'), GAMES.map((g) => [g.id, g.label]), state.game, (id) => { state.game = id; save('pw.game', id); state.setupId = null; render(); });
    tabs($('#tools'), TOOLS, state.tool, (id) => { state.tool = id; save('pw.tool', id); render(); });
    ({ fuel: renderFuel, vault: renderVault, stints: renderStints, convert: renderConvert })[state.tool]?.();
  }

  // ---------------------------------------------------------------- fuel and pit strategy
  function renderFuel() {
    const g = game(), v = { ...g.fuel, ...load(`pw.fuel.${g.id}`, {}) };
    $('#main').innerHTML = `<div class="grid g-2">
      <section class="panel"><h2>INPUTS · ${esc(g.label)}</h2><div class="panel-b" id="fuel-form">
        <div class="field"><label>Race length</label><div class="seg" role="group" aria-label="Race length"><button data-mode="laps" aria-pressed="${v.mode === 'laps'}">LAPS</button><button data-mode="time" aria-pressed="${v.mode === 'time'}">TIMED</button></div></div>
        <div class="field"><label for="f-distance">${v.mode === 'time' ? 'Race duration (minutes)' : 'Race distance (laps)'}</label><input id="f-distance" inputmode="decimal" value="${esc(v.distance)}"></div>
        <div class="field"><label for="f-lap">Average lap time<small>m:ss.mmm</small></label><input id="f-lap" value="${esc(v.lapTime)}" spellcheck="false"></div>
        <div class="field"><label for="f-burn">Fuel per lap (${g.unit})</label><input id="f-burn" inputmode="decimal" value="${esc(v.burn)}"></div>
        <div class="field"><label for="f-tank">Usable tank (${g.unit})<small>0 = no stop planning</small></label><input id="f-tank" inputmode="decimal" value="${esc(v.tank)}"></div>
        <div class="field"><label for="f-margin">Safety margin (%)</label><input id="f-margin" inputmode="decimal" value="${esc(v.margin)}"></div>
        <div class="field"><label for="f-formation">Formation / pace lap<small>+1 lap of fuel</small></label><input type="checkbox" id="f-formation" ${v.formation ? 'checked' : ''}></div>
        ${g.overtime ? `<div class="field"><label for="f-overtime">Green-white-checkered / overtime<small>extra laps</small></label><input id="f-overtime" inputmode="numeric" value="${esc(v.overtime)}"></div>` : ''}
      </div></section>
      <section class="panel"><h2>LIVE READOUT <span class="faint" id="f-state"></span></h2><div id="fuel-out"></div></section></div>`;
    const form = $('#fuel-form');
    const read = () => ({ mode: $('[data-mode][aria-pressed="true"]', form).dataset.mode, distance: $('#f-distance').value, lapTime: $('#f-lap').value, burn: $('#f-burn').value,
      tank: $('#f-tank').value, margin: $('#f-margin').value, formation: $('#f-formation').checked, overtime: $('#f-overtime')?.value ?? 0 });
    const update = () => {
      const x = read(); save(`pw.fuel.${g.id}`, x);
      $('#f-lap').classList.toggle('invalid', !(PW.parseLapTime(x.lapTime) > 0));
      const r = PW.fuelPlan(x);
      state.lastStintLaps = r?.stintLaps ?? 0;
      $('#fuel-out').innerHTML = !r ? `<div class="panel-b dim">Enter a race length, a lap time and fuel per lap.</div>` : `<div class="readout">
        <div class="cell"><div class="k">Total laps</div><div class="v">${r.totalLaps}</div></div>
        <div class="cell"><div class="k">Minimum fuel</div><div class="v">${n(r.minFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell key"><div class="k">Safe race fuel</div><div class="v">${n(r.safeFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell"><div class="k">Pit stops</div><div class="v">${r.stops}</div></div>
        <div class="cell"><div class="k">Laps per stint</div><div class="v">${r.stintLaps}</div></div>
        <div class="cell"><div class="k">Start fuel</div><div class="v">${n(r.startFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell"><div class="k">Race time (est.)</div><div class="v">${PW.formatDuration(r.raceTime)}</div></div>
        <div class="cell"><div class="k">Race laps</div><div class="v">${r.raceLaps}<small>+${r.totalLaps - r.raceLaps} buffer</small></div></div></div>
        <div class="panel-b"><div class="k faint mono" style="font-size:10px;letter-spacing:.12em">STINTS (LAPS)</div>
        <div class="stints">${r.stints.map((s) => `<div style="flex:${s}">${s}</div>`).join('')}</div>
        <p class="note">${x.mode === 'time' ? 'Timed race: counts the laps that fit, plus the lap in progress when time runs out. ' : ''}Fuel figures include the formation${g.overtime ? ' and overtime' : ''} buffer; the safe load adds your margin. Always confirm with in-game fuel readouts.</p></div>`;
    };
    form.oninput = update;
    form.onclick = (e) => { const b = e.target.closest('[data-mode]'); if (!b) return; const x = read(); x.mode = b.dataset.mode; save(`pw.fuel.${g.id}`, x); renderFuel(); };
    update();
  }

  // ---------------------------------------------------------------- setup vault
  const mine = () => load('pw.setups.v1', []);
  const all = () => [...BUILTIN, ...mine().map((s) => ({ ...s, mine: true }))];
  const setupText = (s) => [`PITWALL // ONE · ${s.game} · ${s.track} · ${s.car} · ${s.condition}`, s.notes ? `Note: ${s.notes}` : null,
    ...Object.entries(s.sections).flatMap(([sec, rows]) => [`-- ${sec}`, ...Object.entries(rows).map(([k, v]) => `${k.padEnd(22, '.')} ${v}`)]), 'murmurone.co.uk'].filter(Boolean).join('\n');
  function renderVault() {
    const g = game(), list = all().filter((s) => s.game === g.id);
    const f = load('pw.vault.filter', {});
    const opts = (key) => ['', ...new Set(list.map((s) => s[key]))].map((o) => `<option value="${esc(o)}" ${f[key] === o ? 'selected' : ''}>${o ? esc(o) : `All ${key === 'car' ? 'classes' : key === 'track' ? 'tracks' : 'conditions'}`}</option>`).join('');
    $('#main').innerHTML = `<div class="grid g-split">
      <section class="panel"><div class="panel-h">SETUPS · ${esc(g.label)} <span class="row"><button class="btn small" id="v-add">[ + ADD CUSTOM SETUP ]</button></span></div>
        <div class="filters"><select id="v-track" aria-label="Track">${opts('track')}</select><select id="v-car" aria-label="Car class">${opts('car')}</select><select id="v-cond" aria-label="Condition">${opts('condition')}</select>
          <input id="v-q" placeholder="Search" value="${esc(f.q ?? '')}" aria-label="Search setups"></div>
        <div class="list" id="v-list"></div>
        <div class="panel-b row"><button class="btn small" id="v-export">[ EXPORT JSON ]</button><label class="btn small" for="v-import">[ IMPORT JSON ]</label><input type="file" id="v-import" accept="application/json,.json" hidden></div></section>
      <section class="panel" id="v-sheet"></section></div>
      <aside class="drawer" id="v-drawer" hidden aria-label="Add custom setup"></aside>`;
    const draw = () => {
      const q = $('#v-q').value.trim().toLowerCase(), fl = { track: $('#v-track').value, car: $('#v-car').value, condition: $('#v-cond').value, q };
      save('pw.vault.filter', fl);
      const shown = list.filter((s) => (!fl.track || s.track === fl.track) && (!fl.car || s.car === fl.car) && (!fl.condition || s.condition === fl.condition)
        && (!q || `${s.track} ${s.car} ${s.notes ?? ''}`.toLowerCase().includes(q)));
      if (!shown.some((s) => s.id === state.setupId)) state.setupId = shown[0]?.id ?? null;
      $('#v-list').innerHTML = shown.length ? shown.map((s) => `<button data-id="${esc(s.id)}" aria-current="${s.id === state.setupId}"><span class="t">${esc(s.track)}</span>
        <span class="row"><span class="badge ${s.condition === 'Wet' ? 'wet' : ''}">${esc(s.condition.toUpperCase())}</span>${s.mine ? '<span class="badge mine">MINE</span>' : ''}</span><span class="m">${esc(s.car)}</span></button>`).join('')
        : '<div class="panel-b dim">No setups match. Clear a filter or add your own.</div>';
      sheet();
    };
    const sheet = () => {
      const s = all().find((x) => x.id === state.setupId);
      $('#v-sheet').innerHTML = !s ? '<div class="panel-b dim">Pick a setup.</div>' : `<div class="panel-h">${esc(s.track.toUpperCase())} · ${esc(s.car.toUpperCase())} · ${esc(s.condition.toUpperCase())}
        <span class="row"><button class="btn small accent" id="v-copy">[ COPY SETUP ]</button>${s.mine ? '<button class="btn small" id="v-del">[ DELETE ]</button>' : ''}</span></div>
        ${s.notes ? `<div class="panel-b dim" style="border-bottom:1px solid var(--line)">${esc(s.notes)}</div>` : ''}
        <table class="sheet-section">${Object.entries(s.sections).map(([sec, rows]) => `<tr class="sec"><th colspan="2">${esc(sec)}</th></tr>${Object.entries(rows).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}`).join('')}</table>
        <p class="note panel-b">${s.mine ? 'Your setup, saved in this browser.' : 'Starter baseline: a sensible place to start, not a tuned setup. Check the ranges your car allows.'}</p>`;
      $('#v-copy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(setupText(s)); toast('SETUP COPIED'); } catch { toast('COPY BLOCKED BY THE BROWSER'); } });
      $('#v-del')?.addEventListener('click', () => { if (!confirm('Delete this custom setup from this browser?')) return; save('pw.setups.v1', mine().filter((x) => x.id !== s.id)); state.setupId = null; renderVault(); });
    };
    $('#main .filters').oninput = draw;
    $('#v-list').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { state.setupId = b.dataset.id; draw(); } };
    $('#v-add').onclick = () => openDrawer(g);
    $('#v-export').onclick = () => {
      const data = mine(); if (!data.length) return toast('NO CUSTOM SETUPS YET');
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: 'pitwall-setups.json' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('#v-import').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        if (file.size > 1_000_000) throw new Error('too large');
        const rows = JSON.parse(await file.text());
        const ok = (Array.isArray(rows) ? rows : []).filter(validSetup).slice(0, 500).map((s) => ({ ...cleanSetup(s), id: `mine-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }));
        if (!ok.length) throw new Error('no setups');
        save('pw.setups.v1', [...mine(), ...ok]); toast(`IMPORTED ${ok.length}`); renderVault();
      } catch { toast('NOT A PITWALL SETUP FILE'); }
    };
    draw();
  }
  const str = (v, max = 120) => String(v ?? '').slice(0, max);
  const validSetup = (s) => s && typeof s === 'object' && GAMES.some((g) => g.id === s.game) && typeof s.track === 'string' && s.sections && typeof s.sections === 'object';
  const cleanSetup = (s) => ({ game: s.game, track: str(s.track, 60), car: str(s.car, 60) || 'Custom', condition: s.condition === 'Wet' ? 'Wet' : 'Dry', notes: str(s.notes, 400),
    sections: Object.fromEntries(Object.entries(s.sections).slice(0, 20).map(([k, rows]) => [str(k, 40), Object.fromEntries(Object.entries(rows && typeof rows === 'object' ? rows : {}).slice(0, 40).map(([a, b]) => [str(a, 40), str(b, 60)]))])) });
  function openDrawer(g) {
    const template = BUILTIN.find((s) => s.game === g.id) ?? BUILTIN[0];
    const d = $('#v-drawer'); d.hidden = false;
    d.innerHTML = `<div class="panel-h">ADD CUSTOM SETUP · ${esc(g.label)} <button class="btn small" id="d-close">[ CLOSE ]</button></div><form class="panel-b" id="d-form">
      <div class="field"><label for="d-track">Track</label><input id="d-track" required maxlength="60"></div>
      <div class="field"><label for="d-car">Car / class</label><input id="d-car" required maxlength="60" value="${esc(template.car)}"></div>
      <div class="field"><label for="d-cond">Condition</label><select id="d-cond"><option>Dry</option><option>Wet</option></select></div>
      <div class="field"><label for="d-notes">Notes</label><input id="d-notes" maxlength="400"></div>
      ${Object.entries(template.sections).map(([sec, rows]) => `<p class="mono" style="color:var(--accent);font-size:10px;letter-spacing:.12em;margin:14px 0 4px">${esc(sec.toUpperCase())}</p>
        ${Object.keys(rows).map((k) => `<div class="field"><label>${esc(k)}</label><input data-sec="${esc(sec)}" data-key="${esc(k)}" maxlength="60"></div>`).join('')}`).join('')}
      <div class="row end" style="margin-top:12px"><button class="btn accent" type="submit">[ SAVE TO THIS BROWSER ]</button></div></form>`;
    $('#d-close').onclick = () => { d.hidden = true; };
    $('#d-form').onsubmit = (e) => {
      e.preventDefault();
      const sections = {};
      for (const el of d.querySelectorAll('[data-sec]')) if (el.value.trim()) (sections[el.dataset.sec] ??= {})[el.dataset.key] = el.value.trim();
      const s = cleanSetup({ game: g.id, track: $('#d-track').value.trim(), car: $('#d-car').value.trim(), condition: $('#d-cond').value, notes: $('#d-notes').value.trim(), sections });
      s.id = `mine-${Date.now()}`;
      save('pw.setups.v1', [...mine(), s]); state.setupId = s.id; d.hidden = true; toast('SETUP SAVED'); renderVault();
    };
  }

  // ---------------------------------------------------------------- stint planner
  function renderStints() {
    const v = { raceMinutes: 360, drivers: 'Driver 1\nDriver 2\nDriver 3', maxStintMinutes: 60, lapTime: game().fuel.lapTime, fuelStintLaps: state.lastStintLaps || 0, pitLossSeconds: 70, tyresEvery: 2, ...load('pw.stint', {}) };
    $('#main').innerHTML = `<div class="grid g-2">
      <section class="panel"><h2>ENDURANCE STINTS</h2><div class="panel-b" id="s-form">
        <div class="field"><label for="s-race">Race duration (minutes)</label><input id="s-race" inputmode="decimal" value="${esc(v.raceMinutes)}"></div>
        <div class="field"><label for="s-drivers">Driver order<small>one per line</small></label><textarea id="s-drivers">${esc(v.drivers)}</textarea></div>
        <div class="field"><label for="s-max">Max stint (minutes)</label><input id="s-max" inputmode="decimal" value="${esc(v.maxStintMinutes)}"></div>
        <div class="field"><label for="s-lap">Average lap time</label><input id="s-lap" value="${esc(v.lapTime)}"></div>
        <div class="field"><label for="s-fuel">Laps per fuel stint<small>0 = no fuel limit</small></label><input id="s-fuel" inputmode="numeric" value="${esc(v.fuelStintLaps)}"></div>
        <div class="field"><label for="s-pit">Pit stop loss (seconds)</label><input id="s-pit" inputmode="decimal" value="${esc(v.pitLossSeconds)}"></div>
        <div class="field"><label for="s-tyres">Change tyres every N stints<small>0 = never</small></label><input id="s-tyres" inputmode="numeric" value="${esc(v.tyresEvery)}"></div>
        <div class="row" style="margin-top:8px"><button class="btn small" id="s-usefuel">[ USE FUEL STINT FROM STRATEGY TAB ]</button></div>
      </div></section>
      <section class="panel"><h2>PLAN</h2><div id="s-out"></div></section></div>`;
    const read = () => ({ raceMinutes: $('#s-race').value, drivers: $('#s-drivers').value, maxStintMinutes: $('#s-max').value, lapTime: $('#s-lap').value, fuelStintLaps: Number($('#s-fuel').value) || 0, pitLossSeconds: $('#s-pit').value, tyresEvery: Number($('#s-tyres').value) || 0 });
    const update = () => {
      const x = read(); save('pw.stint', x);
      const p = PW.stintPlan({ ...x, drivers: x.drivers.split('\n'), tyresEvery: x.tyresEvery || 1e9 });
      $('#s-out').innerHTML = !p ? '<div class="panel-b dim">Enter a race duration, drivers and a maximum stint.</div>' : `<table><tr><th>#</th><th>Driver</th><th>Start</th><th>End</th><th>Laps</th><th>Stop</th></tr>
        ${p.stints.map((s) => `<tr><td class="num">${s.n}</td><td>${esc(s.driver)}</td><td class="num">${PW.formatDuration(s.start)}</td><td class="num">${PW.formatDuration(s.end)}</td><td class="num">${s.laps ?? '—'}</td>
        <td class="num">${s.n === 1 ? 'START' : `FUEL${s.tyres ? ' + TYRES' : ''}`}</td></tr>`).join('')}</table>
        <div class="readout" style="border-left:0">${Object.entries(p.perDriver).map(([d, t]) => `<div class="cell"><div class="k">${esc(d)}</div><div class="v" style="font-size:20px">${PW.formatDuration(t)}</div></div>`).join('')}
        <div class="cell key"><div class="k">Pit stops</div><div class="v" style="font-size:20px">${p.stops}</div></div></div>`;
    };
    $('#s-form').oninput = update;
    $('#s-usefuel').onclick = () => { if (!state.lastStintLaps) return toast('RUN THE FUEL CALCULATOR FIRST'); $('#s-fuel').value = state.lastStintLaps; update(); };
    update();
  }

  // ---------------------------------------------------------------- converters
  function renderConvert() {
    const v = { a: '1:30.000', b: '1:30.650', laps: 20, ref: '1:30.000', pct: 107, tank: game().fuel.tank, fuelPct: 50, fuelAmt: 40, mins: 60, lap2: game().fuel.lapTime, ...load('pw.convert', {}) };
    $('#main').innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))" id="c-form">
      <section class="panel"><h2>LAP DELTA</h2><div class="panel-b">
        <div class="field"><label for="c-a">Your lap</label><input id="c-a" value="${esc(v.a)}"></div><div class="field"><label for="c-b">Compare lap</label><input id="c-b" value="${esc(v.b)}"></div>
        <div class="field"><label for="c-laps">Over laps</label><input id="c-laps" value="${esc(v.laps)}"></div><div id="c-delta"></div></div></section>
      <section class="panel"><h2>TARGET PACE</h2><div class="panel-b">
        <div class="field"><label for="c-ref">Reference lap</label><input id="c-ref" value="${esc(v.ref)}"></div><div class="field"><label for="c-pct">Percentage (%)<small>107 = qualifying rule</small></label><input id="c-pct" value="${esc(v.pct)}"></div><div id="c-pace"></div></div></section>
      <section class="panel"><h2>FUEL % ⇄ AMOUNT</h2><div class="panel-b">
        <div class="field"><label for="c-tank">Tank capacity</label><input id="c-tank" value="${esc(v.tank)}"></div><div class="field"><label for="c-fpct">Fuel (%)</label><input id="c-fpct" value="${esc(v.fuelPct)}"></div>
        <div class="field"><label for="c-famt">Fuel amount</label><input id="c-famt" value="${esc(v.fuelAmt)}"></div><div id="c-fuel"></div></div></section>
      <section class="panel"><h2>LAPS IN A TIMED RACE</h2><div class="panel-b">
        <div class="field"><label for="c-mins">Duration (minutes)</label><input id="c-mins" value="${esc(v.mins)}"></div><div class="field"><label for="c-lap2">Lap time</label><input id="c-lap2" value="${esc(v.lap2)}"></div><div id="c-laps-out"></div></div></section></div>`;
    const out = (k, val) => `<div class="cell" style="border:0;padding:10px 0 0"><div class="k">${k}</div><div class="v" style="font-size:22px">${val}</div></div>`;
    const update = () => {
      const x = { a: $('#c-a').value, b: $('#c-b').value, laps: $('#c-laps').value, ref: $('#c-ref').value, pct: $('#c-pct').value, tank: $('#c-tank').value, fuelPct: $('#c-fpct').value, fuelAmt: $('#c-famt').value, mins: $('#c-mins').value, lap2: $('#c-lap2').value };
      save('pw.convert', x);
      const d = PW.lapDelta(x.a, x.b, x.laps);
      $('#c-delta').innerHTML = d ? out('Per lap', `${d.perLap >= 0 ? '+' : ''}${n(d.perLap, 3)} s`) + out(`Over ${esc(x.laps)} laps`, `${d.total >= 0 ? '+' : ''}${n(d.total, 2)} s`) + out('Pace', `${d.pct >= 0 ? '+' : ''}${n(d.pct, 2)} %`) : '<p class="note">Enter two lap times.</p>';
      const ref = PW.parseLapTime(x.ref), pct = Number(x.pct);
      $('#c-pace').innerHTML = ref > 0 && pct > 0 ? out('Target lap', PW.formatLapTime((ref * pct) / 100)) : '<p class="note">Enter a reference lap and a percentage.</p>';
      const tank = Number(x.tank);
      $('#c-fuel').innerHTML = tank > 0 ? out(`${esc(x.fuelPct)}% of tank`, n((tank * Number(x.fuelPct)) / 100, 2)) + out(`${esc(x.fuelAmt)} is`, `${n((Number(x.fuelAmt) / tank) * 100, 1)} %`) : '<p class="note">Enter the tank capacity.</p>';
      const lap = PW.parseLapTime(x.lap2), mins = Number(x.mins);
      $('#c-laps-out').innerHTML = lap > 0 && mins > 0 ? out('Laps to the flag', `${Math.floor((mins * 60) / lap) + 1}`) : '<p class="note">Enter a duration and a lap time.</p>';
    };
    $('#c-form').oninput = update;
    update();
  }

  // ---------------------------------------------------------------- links, support, desktop
  const links = [...CFG.SOCIALS, ['Discord', CFG.DISCORD_URL]];
  $('#foot-links').innerHTML = `<span>Built by Harry Chappell Racing · @harrychappellracing</span>${links.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}`;
  $('#discord').href = CFG.DISCORD_URL;
  $('#download').href = CFG.DOWNLOAD_URL;
  const dlg = $('#support-dialog');
  $('#support').onclick = () => {
    $('#support-state').textContent = CFG.DONATION_URL ? '' : 'The support link is coming soon.';
    $('#support-go').hidden = !CFG.DONATION_URL; if (CFG.DONATION_URL) $('#support-go').href = CFG.DONATION_URL;
    dlg.showModal();
  };
  dlg.querySelector('[data-close]').onclick = () => dlg.close();
  if (location.hash === '#support') $('#support').click();   // the Discord bot links here

  // In the desktop app (preload exposes pitwallDesktop): custom title bar buttons and the always-on-top pin.
  const desk = window.pitwallDesktop;
  if (desk) {
    document.body.classList.add('desktop');
    $('#pin').hidden = false; $('#win-controls').hidden = false;
    const showPin = (on) => { $('#pin').classList.toggle('on', on); $('#pin').textContent = on ? '[ PINNED ON TOP ]' : '[ PIN ON TOP ]'; };
    desk.isPinned().then(showPin);
    $('#pin').onclick = async () => showPin(await desk.togglePin());
    $('#win-controls').onclick = (e) => { const b = e.target.closest('[data-win]'); if (b) desk.window(b.dataset.win); };
  }
  render();
})();
