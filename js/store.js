// PITWALL // ONE accounts and driver garage.
// The garage (profile, custom setups, bookmarks, notes, logs) always lives in this browser's localStorage, so every
// tool works without an account. Signed in (Supabase Auth, email + password) it also syncs to the account's pw_garage
// row, which row-level security limits to that account, so it follows the driver between the website and desktop app.
(function () {
  const CFG = window.PW_CONFIG;
  const KEY = 'pw.garage.v1';
  const EMPTY = () => ({ profile: { name: '', discipline: '', discord: '' }, setups: [], bookmarks: [], notes: {}, logs: {}, updated: 0 });
  const listeners = new Set();
  const state = { user: null, sync: 'guest', error: null, recovery: false, ready: false };   // sync: guest | loading | saving | synced | error
  let garage = load();

  function load() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem(KEY)); } catch { /* corrupt: start clean */ }
    g = { ...EMPTY(), ...(g && typeof g === 'object' ? g : {}) };
    try {   // custom setups from the first version of the site move into the garage once
      const old = JSON.parse(localStorage.getItem('pw.setups.v1') ?? '[]');
      if (Array.isArray(old) && old.length) { g.setups = [...g.setups, ...old.filter((o) => !g.setups.some((s) => s.id === o.id))]; localStorage.removeItem('pw.setups.v1'); }
    } catch { /* ignore */ }
    return g;
  }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(garage)); } catch { /* storage full or blocked */ } };
  const emit = () => listeners.forEach((f) => { try { f(garage, state); } catch (e) { console.error(e); } });

  // Arrays of records merge by id, objects key by key; b (the account copy) wins on conflicts.
  function merge(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.every((x) => x && typeof x === 'object' && 'id' in x) && b.every((x) => x && typeof x === 'object' && 'id' in x)) return [...b, ...a.filter((x) => !b.some((y) => y.id === x.id))];
      return [...new Set([...b, ...a])];
    }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      const out = { ...a }; for (const k of Object.keys(b)) out[k] = k in a ? merge(a[k], b[k]) : b[k]; return out;
    }
    return b ?? a;
  }

  const sb = window.supabase && CFG.SUPABASE_URL ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY,
    { auth: { storageKey: 'pitwall-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
  const redirect = () => (location.protocol === 'file:' ? CFG.SITE_URL : location.origin) + '/account/';

  let timer = null;
  function update(fn) {
    fn(garage); garage.updated = Date.now(); persist(); emit();
    if (state.user) { clearTimeout(timer); timer = setTimeout(push, 800); }
  }
  async function push() {
    if (!state.user || !sb) return;
    state.sync = 'saving'; emit();
    const { error } = await sb.from('pw_garage').upsert({ user_id: state.user.id, data: garage, updated_at: new Date().toISOString() });
    state.sync = error ? 'error' : 'synced'; state.error = error ? error.message : null; emit();
  }
  async function pull() {
    state.sync = 'loading'; emit();
    const { data, error } = await sb.from('pw_garage').select('data').eq('user_id', state.user.id).maybeSingle();
    if (error) { state.sync = 'error'; state.error = error.message; emit(); return; }
    if (data?.data) garage = { ...EMPTY(), ...merge(garage, data.data) };
    const meta = state.user.user_metadata ?? {};
    if (!garage.profile.name && meta.display_name) garage.profile.name = meta.display_name;
    if (!garage.profile.discipline && meta.discipline) garage.profile.discipline = meta.discipline;
    persist(); await push();   // writes the merged copy (and creates the row on first sign-in)
  }

  if (sb) {
    sb.auth.onAuthStateChange((event, session) => {
      const before = state.user?.id;
      state.user = session?.user ?? null; state.ready = true;
      if (event === 'PASSWORD_RECOVERY') state.recovery = true;
      if (!state.user) { state.sync = 'guest'; emit(); return; }
      // Supabase calls inside this callback can deadlock the client: run them on the next tick.
      if (state.user.id !== before) setTimeout(pull, 0); else emit();
    });
  } else state.ready = true;

  const need = () => { if (!sb) throw new Error('Accounts are unavailable right now. Your garage is still saved on this device.'); };
  window.PWStore = {
    get garage() { return garage; }, state, available: !!sb,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    update,
    async signUp({ email, password, name, discipline }) {
      need();
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect(), data: { display_name: name, discipline } } });
      if (error) throw error;
      update((g) => { if (name) g.profile.name = name; if (discipline) g.profile.discipline = discipline; });
      return { confirm: !data.session };
    },
    async signIn(email, password) { need(); const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
    async signOut() {
      need(); await sb.auth.signOut();
      garage = EMPTY(); persist(); emit();   // a shared computer keeps nothing of the account after sign-out
    },
    async resetPassword(email) { need(); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect() }); if (error) throw error; },
    async setPassword(password) { need(); const { error } = await sb.auth.updateUser({ password }); if (error) throw error; state.recovery = false; emit(); },
    async deleteCloudGarage() { need(); const { error } = await sb.from('pw_garage').delete().eq('user_id', state.user.id); if (error) throw error; },
    replace(next) { update((g) => { const n = { ...EMPTY(), ...next }; Object.keys(g).forEach((k) => delete g[k]); Object.assign(g, n); }); },
    merge,
  };
})();
