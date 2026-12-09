// PITWALL // ONE page shell: header (logo, actions, account), section nav, footer (account + free-access status,
// socials), the Follow & Race Hub strip, desktop title-bar controls, and small helpers shared by every page.
(function () {
  const CFG = window.PW_CONFIG, Store = window.PWStore;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };
  const n = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '—');
  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.append(el); setTimeout(() => el.remove(), 2000); }

  // Links work on the website (/f1/) and inside the desktop app (file://…/f1/index.html).
  const root = document.body.dataset.root || '.';
  const href = (page) => (location.protocol === 'file:' ? `${root}/${page ? `${page}/` : ''}index.html` : `/${page ? `${page}/` : ''}`);
  const ext = (url, label, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;

  const MARK = '<svg class="mark-svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="3" fill="#0E0F11" stroke="#22252A"/><path d="M7 15H24L33 41L50 10" fill="none" stroke="#F3F4F6" stroke-width="5" stroke-miterlimit="10"/><rect x="29" y="38" width="8" height="8" fill="#FF4D00"/><path d="M7 49h6v5H7zM19 49h6v5h-6zM31 49h6v5h-6zM43 49h6v5h-6zM13 54h6v5h-6zM25 54h6v5h-6zM37 54h6v5h-6zM49 54h6v5h-6z" fill="#F3F4F6"/><path d="M55 10v39" stroke="#FF4D00" stroke-width="3"/></svg>';
  const NAV = [['', 'HOME'], ['club100', 'CLUB100 JUNIOR'], ['f1', 'F1 25'], ['ac', 'ASSETTO CORSA'], ['iracing', 'IRACING'], ['karting', 'KARTING / TRACKDAY'], ['account', 'GARAGE']];
  const page = document.body.dataset.page || 'home';

  // The four direct action buttons. 'big' for the hub panels, compact elsewhere.
  const followStrip = (big = false) => `<div class="follow ${big ? 'big' : ''}">${CFG.ACTIONS.map((a) => ext(a.url, `[ ${a.label} ]`, `btn act act-${a.id}`)).join('')}</div>`;

  function header() {
    const bar = document.createElement('header'); bar.className = 'bar'; bar.id = 'titlebar';
    bar.innerHTML = `<a class="brand" href="${href('')}" aria-label="PITWALL // ONE home">${MARK}<span class="word"><span class="mark">PITWALL</span><span class="slash">//</span><span class="mark">ONE</span></span><span class="tag">× HARRY CHAPPELL RACING</span></a>
      <nav class="bar-actions" aria-label="Actions">
        <button class="btn ghost" id="pin" hidden title="Keep this window above your sim">[ PIN ON TOP ]</button>
        ${ext(CFG.SPONSOR_URL, '[ SPONSOR / RACE UPDATES ]', 'btn accent')}
        ${ext(CFG.DISCORD_URL, '[ DISCORD ]', 'btn ghost hide-narrow')}
        ${ext(CFG.DOWNLOAD_URL, '[ DOWNLOAD DESKTOP APP ]', 'btn ghost desktop-hide hide-narrow')}
        <a class="btn ghost" id="acct" href="${href('account')}">[ SIGN IN ]</a>
        <span class="win-controls" id="win-controls" hidden><button class="wc" data-win="min" aria-label="Minimise">&#x2013;</button><button class="wc" data-win="max" aria-label="Maximise">&#x25A1;</button><button class="wc close" data-win="close" aria-label="Close">&#x2715;</button></span>
      </nav>`;
    const nav = document.createElement('nav'); nav.className = 'tabs games'; nav.setAttribute('aria-label', 'Sections');
    nav.innerHTML = NAV.map(([p, label]) => `<a href="${href(p)}" ${(p || 'home') === page ? 'aria-current="page"' : ''}>${label}</a>`).join('');
    document.body.prepend(bar, nav);
  }

  function footer() {
    const f = document.createElement('footer'); f.className = 'foot';
    f.innerHTML = `<div class="foot-status"><span id="acct-status"></span><span class="free">FREE ACCESS · every tool is free · no paywall, no subscriptions</span></div>
      ${followStrip()}
      <div class="foot-links"><span>Built by Harry Chappell Racing · @harrychappellracing</span>${[...CFG.SOCIALS, ['Discord', CFG.DISCORD_URL]].map(([t, u]) => ext(u, t, '')).join('')}<span class="faint">murmurone.co.uk</span></div>`;
    document.body.append(f);
  }

  function accountStatus() {
    const s = Store.state, g = Store.garage, who = g.profile.name || s.user?.email || '';
    const label = { loading: 'syncing…', saving: 'saving…', synced: 'garage synced', error: 'sync failed, saved on this device', guest: '' }[s.sync];
    $('#acct').textContent = s.user ? `[ ${who.toUpperCase().slice(0, 18)} ]` : '[ SIGN IN / SIGN UP ]';
    $('#acct-status').innerHTML = s.user ? `ACCOUNT · signed in as ${esc(who)} · ${esc(label)}`
      : `ACCOUNT · guest · garage saved on this device only · <a href="${href('account')}">sign up to sync it</a>`;
  }

  // Sub-tabs inside a page, kept in the URL hash so cards and links can open a tool directly.
  function tabs(el, items, onPick) {
    const want = location.hash.slice(1), current = items.some(([id]) => id === want) ? want : items[0][0];
    el.innerHTML = `<div class="tabs tools" role="tablist">${items.map(([id, label]) => `<button role="tab" data-id="${id}" aria-selected="${id === current}">${esc(label)}</button>`).join('')}</div><div class="tool-body"></div>`;
    const body = el.querySelector('.tool-body');
    const show = (id) => { el.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.id === id))); onPick(id, body); };
    el.querySelector('.tabs').onclick = (e) => { const b = e.target.closest('[role=tab]'); if (!b) return; history.replaceState(null, '', `#${b.dataset.id}`); show(b.dataset.id); };
    show(current);
  }

  function desktop() {
    const desk = window.pitwallDesktop; if (!desk) return;
    document.body.classList.add('desktop');
    $('#pin').hidden = false; $('#win-controls').hidden = false;
    const showPin = (on) => { $('#pin').classList.toggle('on', on); $('#pin').textContent = on ? '[ PINNED ON TOP ]' : '[ PIN ON TOP ]'; };
    desk.isPinned().then(showPin);
    $('#pin').onclick = async () => showPin(await desk.togglePin());
    $('#win-controls').onclick = (e) => { const b = e.target.closest('[data-win]'); if (b) desk.window(b.dataset.win); };
  }

  window.PWUI = { $, esc, load, save, n, toast, href, ext, tabs, followStrip, MARK, page };
  header(); footer(); desktop();
  accountStatus(); Store.on(accountStatus);
})();
