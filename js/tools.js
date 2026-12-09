// PITWALL // ONE tools, each rendered into a container for one game: fuel and pit strategy, setup vault, endurance
// stint planner, converters and saved notes. Inputs persist per game; setups, bookmarks and notes live in the garage.
(function () {
  const PW = window.PW, Store = window.PWStore, BUILTIN = window.PW_SETUPS;
  const { $, esc, load, save, n, toast } = window.PWUI;

  const GAMES = {
    'F1 25': { label: 'F1 25', unit: 'kg', fuel: { mode: 'laps', distance: 29, lapTime: '1:30.000', burn: 1.7, tank: 110, margin: 3, formation: true, overtime: 0 } },
    'Assetto Corsa': { label: 'ASSETTO CORSA', unit: 'L', fuel: { mode: 'time', distance: 60, lapTime: '2:18.500', burn: 2.9, tank: 120, margin: 5, formation: true, overtime: 0 } },
    'iRacing': { label: 'IRACING', unit: 'L', overtime: true, pace: true, fuel: { mode: 'time', distance: 45, lapTime: '1:47.200', burn: 3.1, tank: 100, margin: 5, formation: true, overtime: 1 } },
    'Karting': { label: 'KARTING / TRACKDAY', unit: 'L', fuel: { mode: 'laps', distance: 20, lapTime: '0:52.000', burn: 0.08, tank: 9, margin: 15, formation: true, overtime: 0 } },
  };
  let lastStintLaps = 0;

  // ---------------------------------------------------------------- fuel and pit strategy
  function fuel(el, gameId) {
    const g = GAMES[gameId], v = { ...g.fuel, ...load(`pw.fuel.${gameId}`, {}) };
    el.innerHTML = `<div class="grid g-2">
      <section class="panel"><h2>INPUTS · ${esc(g.label)}</h2><div class="panel-b" id="fuel-form">
        <div class="field"><label>Race length</label><div class="seg" role="group" aria-label="Race length"><button data-mode="laps" aria-pressed="${v.mode === 'laps'}">LAPS</button><button data-mode="time" aria-pressed="${v.mode === 'time'}">TIMED</button></div></div>
        <div class="field"><label for="f-distance">${v.mode === 'time' ? 'Race duration (minutes)' : 'Race distance (laps)'}</label><input id="f-distance" inputmode="decimal" value="${esc(v.distance)}"></div>
        <div class="field"><label for="f-lap">Average lap time<small>m:ss.mmm</small></label><input id="f-lap" value="${esc(v.lapTime)}" spellcheck="false"></div>
        <div class="field"><label for="f-burn">Fuel per lap (${g.unit})</label><input id="f-burn" inputmode="decimal" value="${esc(v.burn)}"></div>
        <div class="field"><label for="f-tank">Usable tank (${g.unit})<small>0 = no stop planning</small></label><input id="f-tank" inputmode="decimal" value="${esc(v.tank)}"></div>
        <div class="field"><label for="f-margin">Safety margin (%)</label><input id="f-margin" inputmode="decimal" value="${esc(v.margin)}"></div>
        <div class="field"><label for="f-formation">${g.pace ? 'Pace lap' : 'Formation lap'}<small>+1 lap of fuel</small></label><input type="checkbox" id="f-formation" ${v.formation ? 'checked' : ''}></div>
        ${g.overtime ? `<div class="field"><label for="f-overtime">Green-white-checkered / overtime<small>extra laps</small></label><input id="f-overtime" inputmode="numeric" value="${esc(v.overtime)}"></div>` : ''}
      </div></section>
      <section class="panel"><h2>LIVE READOUT</h2><div id="fuel-out" aria-live="polite"></div></section></div>`;
    const form = $('#fuel-form', el);
    const read = () => ({ mode: $('[data-mode][aria-pressed="true"]', form).dataset.mode, distance: $('#f-distance', el).value, lapTime: $('#f-lap', el).value, burn: $('#f-burn', el).value,
      tank: $('#f-tank', el).value, margin: $('#f-margin', el).value, formation: $('#f-formation', el).checked, overtime: $('#f-overtime', el)?.value ?? 0 });
    const update = () => {
      const x = read(); save(`pw.fuel.${gameId}`, x);
      $('#f-lap', el).classList.toggle('invalid', !(PW.parseLapTime(x.lapTime) > 0));
      const r = PW.fuelPlan(x);
      lastStintLaps = r?.stintLaps ?? 0;
      $('#fuel-out', el).innerHTML = !r ? '<div class="panel-b dim">Enter a race length, a lap time and fuel per lap.</div>' : `<div class="readout">
        <div class="cell"><div class="k">Total laps</div><div class="v">${r.totalLaps}</div></div>
        <div class="cell"><div class="k">Minimum fuel</div><div class="v">${n(r.minFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell key"><div class="k">Safe race fuel</div><div class="v">${n(r.safeFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell"><div class="k">Pit stops</div><div class="v">${r.stops}</div></div>
        <div class="cell"><div class="k">Laps per stint</div><div class="v">${r.stintLaps}</div></div>
        <div class="cell"><div class="k">Start fuel</div><div class="v">${n(r.startFuel, 2)}<small>${g.unit}</small></div></div>
        <div class="cell"><div class="k">Race time (est.)</div><div class="v">${PW.formatDuration(r.raceTime)}</div></div>
        <div class="cell"><div class="k">Race laps</div><div class="v">${r.raceLaps}<small>+${r.totalLaps - r.raceLaps} buffer</small></div></div></div>
        <div class="panel-b"><div class="k-label">STINTS (LAPS)</div><div class="stints">${r.stints.map((s) => `<div style="flex:${s}">${s}</div>`).join('')}</div>
        <p class="note">${x.mode === 'time' ? 'Timed race: counts the laps that fit, plus the lap in progress when time runs out. ' : ''}Fuel figures include the ${g.pace ? 'pace' : 'formation'} lap${g.overtime ? ' and overtime' : ''} buffer; the safe load adds your margin. Always confirm with in-game fuel readouts.</p></div>`;
    };
    form.oninput = update;
    form.onclick = (e) => { const b = e.target.closest('[data-mode]'); if (!b) return; const x = read(); x.mode = b.dataset.mode; save(`pw.fuel.${gameId}`, x); fuel(el, gameId); };
    update();
  }

  // ---------------------------------------------------------------- setup vault
  const mine = () => Store.garage.setups;
  const allSetups = () => [...BUILTIN, ...mine().map((s) => ({ ...s, mine: true }))];
  const setupText = (s) => [`PITWALL // ONE · ${s.game} · ${s.track} · ${s.car} · ${s.condition}`, s.notes ? `Note: ${s.notes}` : null,
    ...Object.entries(s.sections).flatMap(([sec, rows]) => [`-- ${sec}`, ...Object.entries(rows).map(([k, v]) => `${k.padEnd(22, '.')} ${v}`)]), 'murmurone.co.uk'].filter(Boolean).join('\n');
  const str = (v, max = 120) => String(v ?? '').slice(0, max);
  const validSetup = (s) => s && typeof s === 'object' && Object.keys(GAMES).includes(s.game) && typeof s.track === 'string' && s.sections && typeof s.sections === 'object';
  const cleanSetup = (s) => ({ game: s.game, track: str(s.track, 60), car: str(s.car, 60) || 'Custom', condition: s.condition === 'Wet' ? 'Wet' : 'Dry', notes: str(s.notes, 400),
    sections: Object.fromEntries(Object.entries(s.sections).slice(0, 20).map(([k, rows]) => [str(k, 40), Object.fromEntries(Object.entries(rows && typeof rows === 'object' ? rows : {}).slice(0, 40).map(([a, b]) => [str(a, 40), str(b, 60)]))])) });
  const newId = () => `mine-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let picked = null;

  function vault(el, gameId) {
    const g = GAMES[gameId], fkey = `pw.vault.${gameId}`;
    const draw = () => {
      const list = allSetups().filter((s) => s.game === gameId), f = load(fkey, {});
      const opts = (key, all) => ['', ...new Set(list.map((s) => s[key]))].map((o) => `<option value="${esc(o)}" ${f[key] === o ? 'selected' : ''}>${o ? esc(o) : all}</option>`).join('');
      el.innerHTML = `<div class="grid g-split">
        <section class="panel"><div class="panel-h">SETUPS · ${esc(g.label)} <button class="btn small" id="v-add">[ + ADD CUSTOM SETUP ]</button></div>
          <div class="filters"><select id="v-track" aria-label="Track">${opts('track', 'All tracks')}</select><select id="v-car" aria-label="Car class">${opts('car', 'All classes')}</select><select id="v-cond" aria-label="Condition">${opts('condition', 'All conditions')}</select>
            <input id="v-q" placeholder="Search" value="${esc(f.q ?? '')}" aria-label="Search setups"><label class="check"><input type="checkbox" id="v-star" ${f.star ? 'checked' : ''}> Bookmarked only</label></div>
          <div class="list" id="v-list"></div>
          <div class="panel-b row"><button class="btn small" id="v-export">[ EXPORT JSON ]</button><label class="btn small" for="v-import">[ IMPORT JSON ]</label><input type="file" id="v-import" accept="application/json,.json" hidden></div></section>
        <section class="panel" id="v-sheet"></section></div>
        <aside class="drawer" id="v-drawer" hidden aria-label="Add custom setup"></aside>`;
      const refresh = () => {
        const q = $('#v-q', el).value.trim().toLowerCase(), fl = { track: $('#v-track', el).value, car: $('#v-car', el).value, condition: $('#v-cond', el).value, q, star: $('#v-star', el).checked };
        save(fkey, fl);
        const marks = Store.garage.bookmarks;
        const shown = list.filter((s) => (!fl.track || s.track === fl.track) && (!fl.car || s.car === fl.car) && (!fl.condition || s.condition === fl.condition)
          && (!q || `${s.track} ${s.car} ${s.notes ?? ''}`.toLowerCase().includes(q)) && (!fl.star || marks.includes(s.id)));
        if (!shown.some((s) => s.id === picked)) picked = shown[0]?.id ?? null;
        $('#v-list', el).innerHTML = shown.length ? shown.map((s) => `<button data-id="${esc(s.id)}" aria-current="${s.id === picked}"><span class="t">${marks.includes(s.id) ? '★ ' : ''}${esc(s.track)}</span>
          <span class="row"><span class="badge ${s.condition === 'Wet' ? 'wet' : ''}">${esc(s.condition.toUpperCase())}</span>${s.mine ? '<span class="badge mine">MINE</span>' : ''}</span><span class="m">${esc(s.car)}</span></button>`).join('')
          : '<div class="panel-b dim">No setups match. Clear a filter or add your own.</div>';
        sheet();
      };
      const sheet = () => {
        const s = allSetups().find((x) => x.id === picked), starred = s && Store.garage.bookmarks.includes(s.id);
        $('#v-sheet', el).innerHTML = !s ? '<div class="panel-b dim">Pick a setup.</div>' : `<div class="panel-h">${esc(s.track.toUpperCase())} · ${esc(s.car.toUpperCase())} · ${esc(s.condition.toUpperCase())}
          <span class="row"><button class="btn small" id="v-mark" aria-pressed="${starred}">[ ${starred ? '★ BOOKMARKED' : '☆ BOOKMARK'} ]</button><button class="btn small accent" id="v-copy">[ COPY SETUP ]</button>${s.mine ? '<button class="btn small" id="v-del">[ DELETE ]</button>' : '<button class="btn small" id="v-clone">[ SAVE A COPY ]</button>'}</span></div>
          ${s.notes ? `<div class="panel-b dim" style="border-bottom:1px solid var(--line)">${esc(s.notes)}</div>` : ''}
          <table class="sheet-section">${Object.entries(s.sections).map(([sec, rows]) => `<tr class="sec"><th colspan="2">${esc(sec)}</th></tr>${Object.entries(rows).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}`).join('')}</table>
          <p class="note panel-b">${s.mine ? `Your setup, in your garage${Store.state.user ? ' (synced to your account)' : ' on this device'}.` : 'Starter baseline: a sensible place to start, not a tuned setup. Check the ranges your car allows.'}</p>`;
        $('#v-copy', el)?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(setupText(s)); toast('SETUP COPIED'); } catch { toast('COPY BLOCKED BY THE BROWSER'); } });
        $('#v-mark', el)?.addEventListener('click', () => { Store.update((gar) => { gar.bookmarks = starred ? gar.bookmarks.filter((x) => x !== s.id) : [...gar.bookmarks, s.id]; }); refresh(); });
        $('#v-clone', el)?.addEventListener('click', () => { const c = { ...cleanSetup(s), id: newId(), notes: `Copy of the PITWALL baseline. ${s.notes ?? ''}`.trim() }; Store.update((gar) => gar.setups.push(c)); picked = c.id; toast('SAVED TO YOUR GARAGE'); draw(); });
        $('#v-del', el)?.addEventListener('click', () => { if (!confirm('Delete this custom setup from your garage?')) return; Store.update((gar) => { gar.setups = gar.setups.filter((x) => x.id !== s.id); gar.bookmarks = gar.bookmarks.filter((x) => x !== s.id); }); picked = null; draw(); });
      };
      $('.filters', el).oninput = refresh;
      $('#v-list', el).onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { picked = b.dataset.id; refresh(); } };
      $('#v-add', el).onclick = () => drawer(el, gameId, draw);
      $('#v-export', el).onclick = () => { const data = mine().filter((s) => s.game === gameId); if (!data.length) return toast('NO CUSTOM SETUPS FOR THIS GAME YET'); download(`pitwall-${gameId.toLowerCase().replace(/\W+/g, '-')}-setups.json`, data); };
      $('#v-import', el).onchange = async (e) => { const c = await importSetups(e.target.files[0]); if (c) { toast(`IMPORTED ${c}`); draw(); } };
      refresh();
    };
    draw();
  }
  function download(name, data) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function importSetups(file) {
    if (!file) return 0;
    try {
      if (file.size > 1_000_000) throw new Error('too large');
      const rows = JSON.parse(await file.text());
      const ok = (Array.isArray(rows) ? rows : Array.isArray(rows?.setups) ? rows.setups : []).filter(validSetup).slice(0, 500).map((s) => ({ ...cleanSetup(s), id: newId() }));
      if (!ok.length) throw new Error('no setups');
      Store.update((g) => g.setups.push(...ok));
      return ok.length;
    } catch { toast('NOT A PITWALL SETUP FILE'); return 0; }
  }
  function drawer(el, gameId, done) {
    const g = GAMES[gameId], template = BUILTIN.find((s) => s.game === gameId) ?? BUILTIN[0];
    const d = $('#v-drawer', el); d.hidden = false;
    d.innerHTML = `<div class="panel-h">ADD CUSTOM SETUP · ${esc(g.label)} <button class="btn small" id="d-close">[ CLOSE ]</button></div><form class="panel-b" id="d-form">
      <div class="field"><label for="d-track">Track</label><input id="d-track" required maxlength="60"></div>
      <div class="field"><label for="d-car">Car / class</label><input id="d-car" required maxlength="60" value="${esc(template.car)}"></div>
      <div class="field"><label for="d-cond">Condition</label><select id="d-cond"><option>Dry</option><option>Wet</option></select></div>
      <div class="field"><label for="d-notes">Notes</label><input id="d-notes" maxlength="400"></div>
      ${Object.entries(template.sections).map(([sec, rows]) => `<p class="k-label sec-label">${esc(sec.toUpperCase())}</p>
        ${Object.keys(rows).map((k) => `<div class="field"><label>${esc(k)}</label><input data-sec="${esc(sec)}" data-key="${esc(k)}" maxlength="60"></div>`).join('')}`).join('')}
      <div class="row end" style="margin-top:12px"><button class="btn accent" type="submit">[ SAVE TO MY GARAGE ]</button></div></form>`;
    $('#d-close', d).onclick = () => { d.hidden = true; };
    $('#d-track', d).focus();
    $('#d-form', d).onsubmit = (e) => {
      e.preventDefault();
      const sections = {};
      for (const inp of d.querySelectorAll('[data-sec]')) if (inp.value.trim()) (sections[inp.dataset.sec] ??= {})[inp.dataset.key] = inp.value.trim();
      const s = { ...cleanSetup({ game: gameId, track: $('#d-track', d).value.trim(), car: $('#d-car', d).value.trim(), condition: $('#d-cond', d).value, notes: $('#d-notes', d).value.trim(), sections }), id: newId() };
      Store.update((gar) => gar.setups.push(s)); picked = s.id; d.hidden = true; toast('SETUP SAVED TO YOUR GARAGE'); done();
    };
  }

  // ---------------------------------------------------------------- endurance stint planner
  function stints(el, gameId) {
    const v = { raceMinutes: 360, drivers: 'Driver 1\nDriver 2\nDriver 3', maxStintMinutes: 60, lapTime: GAMES[gameId].fuel.lapTime, fuelStintLaps: lastStintLaps || 0, pitLossSeconds: 70, tyresEvery: 2, ...load(`pw.stint.${gameId}`, {}) };
    el.innerHTML = `<div class="grid g-2">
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
      <section class="panel"><h2>PLAN</h2><div id="s-out" aria-live="polite"></div></section></div>`;
    const read = () => ({ raceMinutes: $('#s-race', el).value, drivers: $('#s-drivers', el).value, maxStintMinutes: $('#s-max', el).value, lapTime: $('#s-lap', el).value, fuelStintLaps: Number($('#s-fuel', el).value) || 0, pitLossSeconds: $('#s-pit', el).value, tyresEvery: Number($('#s-tyres', el).value) || 0 });
    const update = () => {
      const x = read(); save(`pw.stint.${gameId}`, x);
      const p = PW.stintPlan({ ...x, drivers: x.drivers.split('\n'), tyresEvery: x.tyresEvery || 1e9 });
      $('#s-out', el).innerHTML = !p ? '<div class="panel-b dim">Enter a race duration, drivers and a maximum stint.</div>' : `<table><tr><th>#</th><th>Driver</th><th>Start</th><th>End</th><th>Laps</th><th>Stop</th></tr>
        ${p.stints.map((s) => `<tr><td class="num">${s.n}</td><td>${esc(s.driver)}</td><td class="num">${PW.formatDuration(s.start)}</td><td class="num">${PW.formatDuration(s.end)}</td><td class="num">${s.laps ?? '—'}</td>
        <td class="num">${s.n === 1 ? 'START' : `FUEL${s.tyres ? ' + TYRES' : ''}`}</td></tr>`).join('')}</table>
        <div class="readout" style="border-left:0">${Object.entries(p.perDriver).map(([d, t]) => `<div class="cell"><div class="k">${esc(d)}</div><div class="v sm">${PW.formatDuration(t)}</div></div>`).join('')}
        <div class="cell key"><div class="k">Pit stops</div><div class="v sm">${p.stops}</div></div></div>`;
    };
    $('#s-form', el).oninput = update;
    $('#s-usefuel', el).onclick = () => { if (!lastStintLaps) return toast('RUN THE FUEL CALCULATOR FIRST'); $('#s-fuel', el).value = lastStintLaps; update(); };
    update();
  }

  // ---------------------------------------------------------------- converters
  function convert(el, gameId) {
    const g = GAMES[gameId], v = { a: '1:30.000', b: '1:30.650', laps: 20, ref: '1:30.000', pct: 107, tank: g.fuel.tank, fuelPct: 50, fuelAmt: 40, mins: 60, lap2: g.fuel.lapTime, ...load(`pw.convert.${gameId}`, {}) };
    el.innerHTML = `<div class="grid cards" id="c-form">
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
    const out = (k, val) => `<div class="cell bare"><div class="k">${k}</div><div class="v sm">${val}</div></div>`;
    const update = () => {
      const x = { a: $('#c-a', el).value, b: $('#c-b', el).value, laps: $('#c-laps', el).value, ref: $('#c-ref', el).value, pct: $('#c-pct', el).value, tank: $('#c-tank', el).value, fuelPct: $('#c-fpct', el).value, fuelAmt: $('#c-famt', el).value, mins: $('#c-mins', el).value, lap2: $('#c-lap2', el).value };
      save(`pw.convert.${gameId}`, x);
      const d = PW.lapDelta(x.a, x.b, x.laps), sign = (v) => (v >= 0 ? '+' : '');
      $('#c-delta', el).innerHTML = d ? out('Per lap', `${sign(d.perLap)}${n(d.perLap, 3)} s`) + out(`Over ${esc(x.laps)} laps`, `${sign(d.total)}${n(d.total, 2)} s`) + out('Pace', `${sign(d.pct)}${n(d.pct, 2)} %`) : '<p class="note">Enter two lap times.</p>';
      const ref = PW.parseLapTime(x.ref), pct = Number(x.pct);
      $('#c-pace', el).innerHTML = ref > 0 && pct > 0 ? out('Target lap', PW.formatLapTime((ref * pct) / 100)) : '<p class="note">Enter a reference lap and a percentage.</p>';
      const tank = Number(x.tank);
      $('#c-fuel', el).innerHTML = tank > 0 ? out(`${esc(x.fuelPct)}% of tank`, n((tank * Number(x.fuelPct)) / 100, 2)) + out(`${esc(x.fuelAmt)} is`, `${n((Number(x.fuelAmt) / tank) * 100, 1)} %`) : '<p class="note">Enter the tank capacity.</p>';
      const lap = PW.parseLapTime(x.lap2), mins = Number(x.mins);
      $('#c-laps-out', el).innerHTML = lap > 0 && mins > 0 ? out('Laps to the flag', `${Math.floor((mins * 60) / lap) + 1}`) : '<p class="note">Enter a duration and a lap time.</p>';
    };
    $('#c-form', el).oninput = update;
    update();
  }

  // ---------------------------------------------------------------- saved notes (garage.notes[key])
  function notes(el, key, title, sections) {
    const cur = Store.garage.notes[key] ?? {};
    el.innerHTML = `<div class="grid cards">${sections.map(([id, label, hint]) => `<section class="panel"><h2>${esc(label)}</h2><div class="panel-b">
      <textarea class="notes" data-id="${id}" placeholder="${esc(hint)}" aria-label="${esc(label)}">${esc(cur[id] ?? '')}</textarea></div></section>`).join('')}</div>
      <p class="note">${esc(title)} Saved in your garage${Store.state.user ? ' and synced to your account' : ' on this device; sign in to sync'}.</p>`;
    let t = null;
    el.oninput = (e) => { const ta = e.target.closest('textarea[data-id]'); if (!ta) return; clearTimeout(t); t = setTimeout(() => Store.update((g) => { g.notes[key] = { ...(g.notes[key] ?? {}), [ta.dataset.id]: ta.value.slice(0, 8000) }; }), 400); };
  }

  window.PWTools = { GAMES, fuel, vault, stints, convert, notes, download, importSetups, allSetups };
})();
