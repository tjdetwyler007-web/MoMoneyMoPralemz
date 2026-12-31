/* CTRL + Fin — Supabase connection layer.
   Handles sign-in, the shared household, live data sync and the AI calls,
   and exposes them to app.js through window.claude.use(...). */
{
const C = window.OMP_CONFIG || {};
const gate = document.getElementById('gate');
const gBody = document.getElementById('gateBody');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let resolveReady; const ready = new Promise(r => resolveReady = r);
const api = {};
window.claude = { use: async name => { await ready; return api[name] ?? null; } };
window.OMP = {};
/* Two different purchases can share an id (same day, amount and shop). Make every id in a month unique:
   the 2nd copy becomes "<id>-2", the 3rd "<id>-3"… Same rule as the server's patch_items and the importer. */
function normTxIds(items) {
  const all = new Set(items.map(t => t?.id)), seen = new Set(); let changed = false;
  const out = items.map(t => { if (!t || t.id == null) return t; let id = String(t.id);
    if (seen.has(id)) { let n = 2; while (seen.has(id + '-' + n) || all.has(id + '-' + n)) n++; id = id + '-' + n; t = { ...t, id }; changed = true; }
    seen.add(id); return t; });
  return changed ? out : items;
}
function mergeItems(server, remove, upsert) {
  const rm = new Set(remove), up = new Map(upsert.map(t => [t.id, t])), out = [], seen = new Set();
  for (let t of normTxIds(server)) { if (t && t.id != null) { if (rm.has(t.id)) { seen.add(t.id); continue; } if (up.has(t.id)) t = up.get(t.id); seen.add(t.id); } out.push(t); }
  for (const t of upsert) if (!seen.has(t.id)) { out.push(t); seen.add(t.id); }
  return out;
}
window.OMP.normTxIds = normTxIds; window.OMP.mergeItems = mergeItems;

if (!C.SUPABASE_URL || /YOUR-PROJECT/.test(C.SUPABASE_URL) || !C.SUPABASE_ANON_KEY) {
  gBody.innerHTML = `<h2>Almost there</h2><p>Open <b>config.js</b> and paste your Supabase project URL and anon (publishable) key. See README step 4.</p>`;
} else if (new URLSearchParams(location.search).has('sample')) bootSample();
else boot();

/* a server error in plain words: known cases get a real explanation, the rest never show raw text */
function plain(er) { const m = String(er?.message || ''); console.warn(er);
  if (/network|fetch|timeout|offline/i.test(m)) return 'We couldn\'t connect. Check your internet and try again.';
  if (/different from the old|same.*password/i.test(m)) return 'Choose a password you haven\'t used here before.';
  if (/weak|at least|characters/i.test(m)) return 'Choose a longer password, at least 8 characters.';
  if (/invalid.*email|email.*invalid|validate email/i.test(m)) return 'That email address doesn\'t look right. Check it and try again.';
  if (/rate|too many|429/i.test(m)) return 'Too many tries. Wait a few minutes and try again.';
  if (/session|expired|jwt/i.test(m)) return 'Your sign-in has expired. Sign in again.';
  return 'That didn\'t work. Try again in a minute.'; }
function askNewPassword(sb) {
  look('');
  return new Promise(done => {
    gate.hidden = false;
    gBody.innerHTML = `<h2>Set a new password</h2><p>You opened a password-reset link. Choose your new password to finish signing in.</p>
      <form id="gReset"><input id="gNewPw" type="password" autocomplete="new-password" placeholder="New password (8+ characters)" required aria-label="New password">
      <button type="submit">Save password</button></form><p id="gResetMsg" class="small" role="status"></p>`;
    document.getElementById('gReset').addEventListener('submit', async e => {
      e.preventDefault(); const pw = document.getElementById('gNewPw').value, m = document.getElementById('gResetMsg');
      if (pw.length < 8) { m.textContent = 'Use at least 8 characters.'; return; }
      m.textContent = 'Saving…';
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) { m.textContent = plain(error); return; }
      try { history.replaceState(null, '', location.pathname); } catch {}
      done();
    });
  });
}

/* "Try it with sample numbers": an invented household that lives only in this browser tab. Nothing is sent or saved. */
async function bootSample() {
  const rows = Object.entries(sampleDocs()).map(([path, data]) => ({ path, data })), ok = { error: null, data: null };
  const q = { eq: () => q, like: () => q, maybeSingle: async () => ok, range: async () => ({ data: rows }), then: (f, e) => Promise.resolve(ok).then(f, e) };
  const ch = { on: () => ch, subscribe: () => ch };
  const fake = { from: () => ({ select: () => q, upsert: async () => ok, delete: () => q }), rpc: async () => ok, channel: () => ch };
  const no = async () => { throw { code: 'unavailable', message: 'Not available with sample numbers. Create an account to use this.' }; };
  api.db = await makeDb(fake, 'sample', 'sample');
  api.user = { id: async () => 'sample', me: async () => ({ id: 'sample', name: 'sample' }), isOwner: async () => true, canEdit: async () => true, can: async () => true, profiles: async () => ({}) };
  for (const k of ['prices', 'investors', 'rules', 'article', 'news', 'search', 'daily', 'fx', 'history', 'fundamentals']) window.OMP[k] = no;
  window.OMP.files = { upload: no, url: no, remove: no }; window.OMP.sample = true;
  const out = async up => { try { if (up) sessionStorage.setItem('omp-up', '1'); } catch {} location.href = location.pathname; };
  window.OMP.data = { household: () => ({ id: 'sample', name: 'Sample household' }), all: () => api.db.all(), filePaths: async () => [], removeFiles: async () => {}, wipe: p => api.db.wipe(p), deleteHousehold: async () => 'deleted', members: async () => null, signOut: async () => out(false) };
  document.getElementById('signOut')?.addEventListener('click', () => out(false));
  const bar = document.createElement('div'); bar.id = 'sampleBar'; bar.innerHTML = '<span><b>Sample numbers.</b> Tap around. Nothing is saved.</span><button type="button" class="pri">Create my account</button>';
  bar.querySelector('button').addEventListener('click', () => out(true)); document.querySelector('main').prepend(bar);
  gate.hidden = true; resolveReady();
}
function sampleDocs() {
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, now = new Date(), ago = n => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n)), today = iso(now), asOf = { asOf: ago(1), asOfAt: Date.now() };
  const docs = {
    'app/people': { list: [{ key: 'p1', name: 'Sam' }, { key: 'p2', name: 'Alex' }] }, 'app/members': { sample: { name: 'p1', email: '', since: ago(120) } },
    'app/settings': { income: { p1: 3900, p2: 3400 }, incomeEstimated: false, startDebt: 21000, rules: {},
      fixed: [['rent', 'Rent', 2300], ['phone', 'Phone', 110], ['internet', 'Internet', 75], ['ins', 'Car insurance', 165], ['hydro', 'Hydro', 85]].map(([id, name, amount]) => ({ id, name, amount })),
      plan: [{ id: 'attack', name: 'Extra to debt', amount: 500 }, { id: 'emergency', name: 'Emergency fund top-up', amount: 200 }, { id: 'house', name: 'Home fund / FHSA', amount: 400 }, { id: 'invest', name: 'Investing (TFSA / RRSP / FHSA)', amount: 200 }],
      catBudgets: { Groceries: 800, 'Eating out': 320, Transport: 300, Shopping: 250, Entertainment: 150, Health: 80, Other: 200 },
      setup: { v: 1, done: true, track: 'log', applies: { v: 2, debts: true, home: true, invest: true, taxes: false, corp: false, loans: true, share: true }, created: ago(120) } },
    'app/esopwho': { p1: 'no', p2: 'no' },
    'debts/card': { name: 'Visa', owner: 'p1', cat: 'card', kind: 'card', group: 'attack', balance: 4200, startBalance: 7000, rate: 20.99, payment: 126, ptype: 'minimum', limit: 9000, order: 1, ...asOf },
    'debts/student': { name: 'Student loan', owner: 'p2', cat: 'student', kind: 'loan', group: 'attack', balance: 11800, startBalance: 14000, rate: 5.5, payment: 210, ptype: 'amortizing', order: 2, ...asOf },
    'accounts/chq': { name: 'Joint chequing', owner: 'Joint', type: 'chequing', purpose: 'bills', balance: 3650, rate: 0, institution: '', updated: ago(1), ...asOf },
    'accounts/sav': { name: 'Savings', owner: 'Joint', type: 'savings', purpose: 'emergency', balance: 6200, rate: 2.5, institution: '', linkGoal: 'emergency', updated: ago(1), ...asOf },
    'goals/emergency': { name: 'Emergency fund', target: 15000, current: 6200, kind: 'emergency', order: 1 }, 'goals/house': { name: 'Home fund', target: 60000, current: 9400, order: 2 },
    'holdings/h1': { account: 'Sam FHSA', ticker: 'XEQT', market: 'TSX', cls: 'All-in-one', units: 150, price: 38, cost: 5100, priceAsOf: ago(1), currency: 'CAD' }, 'holdings/h2': { account: 'Alex TFSA', ticker: 'VFV', market: 'TSX', cls: 'US stocks', units: 24, price: 160, cost: 3300, priceAsOf: ago(1), currency: 'CAD' },
    'tasks/t1': { title: 'Compare car insurance quotes', done: false, phase: 1, order: 1, due: ago(-9) }, 'log/start': { at: Date.now() - 6 * 864e5, who: 'p1', text: 'weekly check-in', type: 'checkin' },
  };
  const shops = [['Corner grocer', 'Groceries', 82], ['Bus and subway', 'Transport', 16], ['Noodle place', 'Eating out', 38], ['Market', 'Groceries', 61], ['Movie night', 'Entertainment', 34], ['Gas', 'Transport', 58], ['Pharmacy', 'Health', 19], ['Coffee', 'Eating out', 9], ['Clothes', 'Shopping', 74]];
  for (let i = 95, n = 0; i >= 1; i--) { if (i % 7 === 3 && i > 3) continue; const [desc, cat, amt] = shops[n++ % shops.length], date = ago(i), k = date.slice(0, 7); (docs['txns/' + k] ||= { items: [] }).items.push({ id: 's' + i, date, desc, cat, amt: Math.round((amt * (.85 + (i * 37 % 30) / 100)) * 100) / 100, manual: true, pw: 'd:card', acct: 'Quick entry · Visa', at: Date.now() - i * 864e5 - 9e7, who: i % 2 ? 'p1' : 'p2' }); }
  for (let i = 110; i >= 1; i -= 5) docs['nwhist/' + ago(i)] = { cash: 9000, inv: 8600, debt: 17000, nw: Math.round(3390 - i * 42 + (i * 53 % 200)) };
  return docs;
}

async function boot() {
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
  window.OMP.sb = sb;
  /* a password-reset link signs you in; before anything else, ask for the new password */
  let recovering = /type=recovery/.test(location.hash) || new URLSearchParams(location.search).has('reset');
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') recovering = true; });
  let { data: { session } } = await sb.auth.getSession();
  { const m = location.hash.match(/[#&]join=([\w-]{3,40})/); if (m) { LS.set('omp-join', JSON.stringify({ c: m[1], at: Date.now() })); try { history.replaceState(null, '', location.pathname + location.search); } catch {} } }
  if (!session) { showWelcome(sb); session = await new Promise(res => sb.auth.onAuthStateChange((_e, s) => { if (s) res(s); })); }
  LS.set('omp-been', '1'); LS.del('omp-out');
  if (recovering) await askNewPassword(sb);
  const user = session.user;

  // Household membership
  let { data: mem } = await sb.from('members').select('household_id').eq('user_id', user.id).limit(1);
  let hid = mem?.[0]?.household_id;
  if (!hid) hid = await chooseHousehold(sb, user);
  else { const { data: any } = await sb.from('docs').select('path').eq('household_id', hid).limit(1); if (Array.isArray(any) && !any.length) hid = await chooseHousehold(sb, user, hid); }
  const { data: hh } = await sb.from('households').select('*').eq('id', hid).single();
  { const j = JOIN.read(); if (j) { JOIN.clear(); if (j.toUpperCase() !== String(hh?.join_code || '').toUpperCase()) await already(); } }
  window.OMP.household = hh;

  api.db = await makeDb(sb, hid, user.id);
  api.user = { id: async () => user.id, me: async () => ({ id: user.id, name: user.email }), isOwner: async () => true, canEdit: async () => true, can: async () => true, profiles: async () => ({}) };
  api.sample = makeSample(sb);
  window.OMP.prices = async (items) => { const r = await sb.functions.invoke('prices', { body: { items } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.investors = async (refresh) => { const r = await sb.functions.invoke('investors', { body: { refresh: !!refresh } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.rules = async (opts) => { const r = await sb.functions.invoke('rules', { body: opts || {} }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.article = async (url) => { const r = await sb.functions.invoke('prices', { body: { article: url } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.news = async (opts) => { const r = await sb.functions.invoke('prices', { body: { news: opts || {} } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.search = async (q) => { const r = await sb.functions.invoke('prices', { body: { search: String(q || '').slice(0, 60) } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.daily = async (ticker, market) => { const r = await sb.functions.invoke('prices', { body: { daily: { ticker, market } } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.fx = async (date) => { const r = await sb.functions.invoke('prices', { body: { fx: { date } } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.history = async (ticker, market) => { const r = await sb.functions.invoke('prices', { body: { history: { ticker, market } } }); if (r.error) throw await fnErr(r.error); return r.data; };
  window.OMP.fundamentals = async (ticker) => { const r = await sb.functions.invoke('investors', { body: { fundamentals: { ticker } } }); if (r.error) throw await fnErr(r.error); return r.data; };
  // Original documents, kept in a private Supabase Storage bucket under the household's folder.
  // Only signed-in members of this household can read them (see supabase/schema.sql).
  const BUCKET = 'documents';
  const storageErr = (e) => { const m = String(e?.message || e || ''); return new Error(/bucket not found|not found/i.test(m) ? 'We couldn\'t save the document. Try again later.' : /row-level|policy|unauthor/i.test(m) ? 'You don\'t have access to save documents here.' : 'The upload didn\'t work. Check your connection and try again.'); };
  window.OMP.files = {
    upload: async (file) => {
      const safe = String(file.name || 'document').replace(/[^\w.\-]+/g, '_').slice(-80);
      const path = `${hid}/${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
      const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
      if (error) throw storageErr(error);
      return path;
    },
    url: async (path, downloadName) => {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(path, 300, downloadName ? { download: downloadName } : undefined);
      if (error) throw storageErr(error);
      return data.signedUrl;
    },
    remove: async (path) => { const { error } = await sb.storage.from(BUCKET).remove([path]); if (error) throw storageErr(error); }
  };

  // Your data: download a copy, or delete it. Files are removed through Storage; the household
  // itself (and, if asked, the login) through delete_my_household() in schema.sql.
  /* sign out. If the server can't be reached, still sign out on this device; then the homepage opens */
  const leave = async () => { try { await sb.auth.signOut(); const { data } = await sb.auth.getSession(); if (data?.session) await sb.auth.signOut({ scope: 'local' }); } catch (e) { try { await sb.auth.signOut({ scope: 'local' }); } catch {} }
    LS.set('omp-out', '1'); try { sessionStorage.removeItem('omp-trail'); history.replaceState(null, '', location.pathname); } catch {} };
  window.OMP.data = {
    household: () => ({ id: hid, name: hh?.name || 'Our household' }),
    all: () => api.db.all(),
    filePaths: async () => {
      const out = new Set();
      try {
        const { data: top } = await sb.storage.from(BUCKET).list(hid, { limit: 1000 });
        for (const f of top || []) {
          if (f.id) { out.add(`${hid}/${f.name}`); continue; }
          const { data: sub } = await sb.storage.from(BUCKET).list(`${hid}/${f.name}`, { limit: 1000 });
          for (const g of sub || []) if (g.id) out.add(`${hid}/${f.name}/${g.name}`);
        }
      } catch (e) {}
      for (const d of Object.values(api.db.all())) if (typeof d?.path === 'string' && d.path.startsWith(hid + '/')) out.add(d.path);
      return [...out];
    },
    removeFiles: async (paths) => { for (let i = 0; i < paths.length; i += 100) { const { error } = await sb.storage.from(BUCKET).remove(paths.slice(i, i + 100)); if (error) throw storageErr(error); } },
    wipe: (prefix) => api.db.wipe(prefix),
    deleteHousehold: async (deleteLogin) => {
      const { data, error } = await sb.rpc('delete_my_household', { p_delete_login: !!deleteLogin });
      if (error) { const m = String(error.message || ''); throw new Error(/function|does not exist|schema cache/i.test(m) ? 'NEEDS_SQL' : m); }
      return data === 'left' ? 'left' : 'deleted';
    },
    /* who's in the household; null when security.sql hasn't been run yet */
    members: async () => { const { data, error } = await sb.rpc('household_members'); return error ? null : (data || []); },
    signOut: () => leave()
  };

  // Household card in Budget setup: invite code (works 7 days), who's in, remove someone (owner only)
  const showCode = (h) => {
    const code = document.getElementById('hhCode'), note = document.getElementById('hhCodeNote');
    if (code) code.textContent = h?.join_code || '';
    if (!note) return;
    const at = h?.join_code_at ? new Date(h.join_code_at) : null;
    if (!at) { note.textContent = ''; return; }
    const until = new Date(at.getTime() + 7 * 864e5), live = until > new Date();
    note.textContent = live ? 'Works until ' + until.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : 'Expired';
    if (code) code.style.opacity = live ? '' : '.45';
  };
  showCode(hh);
  const showMembers = async () => {
    const box = document.getElementById('hhMembers'); if (!box) return;
    const list = await window.OMP.data.members();
    if (!list || list.length < 2) { box.innerHTML = ''; return; }
    const owner = list.some(m => m.is_me && m.is_owner);
    box.innerHTML = '<p class="small" style="margin:0 0 4px">In this household</p>' + list.map(m => `<p class="small" style="margin:0 0 4px;display:flex;gap:8px;align-items:center">${esc0(m.email || 'Someone')}${m.is_me ? ' <span class="muted">(you)</span>' : ''}${m.is_owner ? ' <span class="muted">· set it up</span>' : ''}${owner && !m.is_me ? ` <button type="button" class="lbtn" data-rmmember="${esc0(m.user_id)}" data-rmname="${esc0(m.email || '')}">Remove</button>` : ''}</p>`).join('');
  };
  const esc0 = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  showMembers();
  /* send an invite as a link; a code that ran out is replaced first */
  window.OMP.invite = async () => { const live = hh?.join_code && hh.join_code_at && Date.now() - new Date(hh.join_code_at) < 6 * 864e5;
    if (!live) { const { data, error } = await sb.rpc('new_join_code'); if (error || !data) throw new Error('invite'); Object.assign(hh, Array.isArray(data) ? data[0] : data); showCode(hh); }
    const url = location.origin + location.pathname + '#join=' + encodeURIComponent(hh.join_code), text = 'Join our household on CTRL + Fin. The link works for 7 days.';
    if (navigator.share) { try { await navigator.share({ title: 'CTRL + Fin', text, url }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return ''; } }
    await navigator.clipboard.writeText(text + ' ' + url); return 'copied'; };
  document.addEventListener('click', async e => {
    const nb = e.target.closest?.('#hhNewCode');
    if (nb) { nb.disabled = true; const { data, error } = await sb.rpc('new_join_code'); nb.disabled = false; if (!error && data) { Object.assign(hh, data); showCode(data); } else { const n = document.getElementById('hhCodeNote'); if (n) n.textContent = 'Could not make a new code' + '. Try again in a minute.'; } return; }
    const rb = e.target.closest?.('[data-rmmember]');
    if (rb) {
      if (!confirm(`Remove ${rb.dataset.rmname || 'this person'} from the household? They lose access right away, and the invite code changes.`)) return;
      rb.disabled = true; const { error } = await sb.rpc('remove_member', { p_user: rb.dataset.rmmember });
      if (error) { rb.disabled = false; alert(plain(error)); return; }
      const { data: h2 } = await sb.from('households').select('*').eq('id', hid).single(); if (h2) { Object.assign(hh, h2); showCode(h2); }
      showMembers();
    }
  });
  const em = document.getElementById('hhEmail'); if (em) em.textContent = user.email || '';
  // Password sign-in: the home-screen app can't receive email links, and changing Supabase's
  // email templates needs custom SMTP, so a password is the simplest way into the app.
  const pwU = document.getElementById('pwUser'); if (pwU) pwU.value = user.email || '';
  document.getElementById('pwForm')?.addEventListener('submit', async e => {
    e.preventDefault(); const pw = document.getElementById('pwNew').value, out = document.getElementById('pwMsg');
    if (pw.length < 8) { out.textContent = 'Use at least 8 characters.'; return; }
    const { error } = await sb.auth.updateUser({ password: pw });
    out.textContent = error ? plain(error) : 'Password saved. Use it to sign in on the home-screen app.';
    if (!error) document.getElementById('pwNew').value = '';
  });
  document.getElementById('signOut')?.addEventListener('click', async () => { await leave(); location.reload(); });

  gate.hidden = true;
  resolveReady();
}

/* Privacy and terms are linked only once a contact address is set in config.js (CONTACT_EMAIL) */
const legal = () => C.CONTACT_EMAIL ? ' <a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms</a>' : '';
if (C.CONTACT_EMAIL) { const l = document.getElementById('legalLinks'); if (l) { l.hidden = false; l.innerHTML = legal() + ' · ' + esc(C.CONTACT_EMAIL); } }
/* the sign-in area has three looks: 'home' (the homepage), 'auth' (sign in or create account), 'su' (setting up) and '' (a plain card) */
function look(k) { gate.classList.remove('home', 'auth', 'su'); if (k) gate.classList.add(k); gate.scrollTop = 0; try { scrollTo(0, 0); } catch {} }
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
const MARK = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="23" fill="#141614"/><path d="M68 25H35A13 13 0 0 0 22 38V61A13 13 0 0 0 35 74H53M62 33V67M43 50.5H81" fill="none" stroke="#C5FA54" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const money = n => '$' + Math.round(n).toLocaleString('en-CA');
/* a real screen of the sample household; if the picture is missing its frame goes too */
const shot = (n, alt, phoneOnly) => `<div class="hw-shot">${phoneOnly ? `<img src="home-${n}-phone.webp" alt="${alt}" width="780" height="1500">` : `<picture><source media="(max-width:899px)" srcset="home-${n}-phone.webp" width="780" height="1500"><img src="home-${n}.webp" alt="${alt}" loading="lazy" width="1600" height="1000"></picture>`}</div>`;
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.closest?.('.hw-shot')) e.target.closest('.hw-shot').hidden = true; }, true);
/* what someone worked out on the homepage: kept on this device for a week, only once they tap the button, and used to fill in setup */
const EST = { read() { try { const e = JSON.parse(LS.get('omp-est') || 'null'); return e && Date.now() - e.at < 7 * 864e5 && e.pay > 0 ? e : null; } catch { return null; } }, save: e => LS.set('omp-est', JSON.stringify({ ...e, at: Date.now() })), clear: () => LS.del('omp-est') };
/* the days in this month, the same as the app uses, so the homepage, setup and Today agree */
const monthDays = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
const estDay = e => Math.max(0, Math.round((e.pay - e.bills - e.set) / monthDays()));
/* an invite link (…#join=CODE): kept on this device until it is used, for as long as a code works */
const JOIN = { read() { try { const j = JSON.parse(LS.get('omp-join') || 'null'); return j && Date.now() - j.at < 7 * 864e5 ? j.c : null; } catch { return null; } }, clear: () => LS.del('omp-join') };

/* Signed out: people who chose to sign out, and anyone new, see the homepage. Someone whose sign-in simply ran out,
   or who opened the home-screen icon for the first time, most likely has an account: sign-in comes first. */
/* an invite opened by someone who already has a household */
function already() { look('su'); return new Promise(done => { gBody.innerHTML = '<div class="sn"><div class="sn-top"><span class="sn-lo">CTRL + Fin</span></div><h2>You’re already in a household</h2><p class="muted">This login can only be in one at a time, so the invite wasn’t used. To join the other one, use a login that isn’t in a household yet.</p><div class="sn-go"><button type="button" class="pri" id="alGo">Open my household</button></div></div>'; const b = document.getElementById('alGo'); b.addEventListener('click', () => done()); b.focus(); }); }
/* after "Create account": one screen that says what to do, and what to do when it doesn't work */
function showCheck(sb, email, pw, again) {
  const e = EST.read(), join = JOIN.read(), opt = () => ({ emailRedirectTo: location.origin + location.pathname }); let wait = 0, tm = null, busy = false;
  look('su'); gBody.innerHTML = `<div class="sn"><div class="sn-top"><span class="sn-lo">CTRL + Fin</span></div><h2 tabindex="-1">Check your email</h2><p class="muted">${again ? 'This account still needs confirming.' : ''} We sent a link to <b class="sn-em">${esc(email)}</b>. Tap it and you’re in. No need to type your password again.</p>
    ${join || e ? `<p class="sn-note">${join ? 'Your invite is saved to your account' : `Your ${moneyS(estDay(e))} a day is saved to your account`}, so it’s there even if the link opens in another browser.</p>` : ''}
    <div class="sn-li"><div class="sn-r"><span>Nothing yet?<span class="small muted">Check your spam folder first</span></span><button type="button" class="sn-x" id="ckAgain">Send it again</button></div><div class="sn-r"><span>Wrong address?</span><button type="button" class="sn-x" id="ckWrong">Change it</button></div></div><p id="gMsg" class="small sn-msg" role="status"></p>
    <div class="sn-go"><button type="button" class="pri" id="ckDone">I’ve tapped the link</button></div></div>`;
  const $ = q => gBody.querySelector(q), msg = t => { const m = $('#gMsg'); if (m) m.textContent = t; };
  const me = $('.sn'), tick = () => { const b = $('#ckAgain'); if (!me.isConnected) return clearInterval(tm); const n = Math.ceil((wait - Date.now()) / 1000); b.disabled = n > 0; b.textContent = n > 0 ? `Again in ${n}s` : 'Send it again'; if (n <= 0) clearInterval(tm); };
  const hold = () => { wait = Date.now() + 60000; clearInterval(tm); tm = setInterval(tick, 1000); tick(); }; if (!again) hold();
  const enter = async quiet => { if (busy || !me.isConnected) return; busy = true; if (!quiet) msg('Checking…'); let error = null; try { ({ error } = await sb.auth.signInWithPassword({ email, password: pw })); } catch (x) { error = x; } busy = false; if (error && !quiet) msg(/confirm/i.test(error.message) ? 'Not confirmed yet. Tap the link in the email, then try again.' : plain(error)); };
  $('#ckDone').addEventListener('click', () => enter()); $('#ckWrong').addEventListener('click', () => { document.removeEventListener('visibilitychange', back); showSignIn(sb, 'up'); });
  $('#ckAgain').addEventListener('click', async () => { hold(); const { error } = await sb.auth.resend({ type: 'signup', email, options: opt() }); msg(error ? (/rate|429|too many/i.test(error.message) ? 'Too many emails were sent. Wait a few minutes and try again.' : plain(error)) : 'Sent again.'); });
  /* back from the mail app: if the link was tapped, open the app without another tap */
  const back = () => { if (!me.isConnected) return document.removeEventListener('visibilitychange', back); if (document.visibilityState === 'visible') enter(true); };
  document.addEventListener('visibilitychange', back); $('h2').focus({ preventScroll: true });
}
/* signed out, with an invite link */
function showInvite(sb) { look('su'); gBody.innerHTML = '<div class="sn"><div class="sn-top"><span class="sn-lo">CTRL + Fin</span></div><h2>You’re invited to share a household</h2><p class="muted">See the same budget, debts and goals together. Each of you signs in with your own login.</p><p class="sn-note">No bank passwords, SIN or account numbers, ever.</p><div class="sn-go"><button type="button" class="pri" id="ivUp">Create my login</button><button type="button" class="sn-x" id="ivIn">I already have a login</button><button type="button" class="sn-x" id="ivNo">Not now</button></div></div>';
  document.getElementById('ivUp').addEventListener('click', () => showSignIn(sb, 'up')); document.getElementById('ivIn').addEventListener('click', () => showSignIn(sb, 'in')); document.getElementById('ivNo').addEventListener('click', () => { JOIN.clear(); showHome(sb); }); }
function showWelcome(sb) {
  if (JOIN.read()) return showInvite(sb);
  try { if (sessionStorage.getItem('omp-up')) { sessionStorage.removeItem('omp-up'); return showSignIn(sb, 'up'); } } catch {}
  const icon = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!LS.get('omp-out') && (LS.get('omp-been') || icon)) return showSignIn(sb, 'in');
  showHome(sb);
}
/* any amount works. Past a million it is also said in words, so an extra zero is easy to spot; past ten million a day the big number is shortened */
const inWords = n => { const [d, w] = n >= 999.95e9 ? [1e12, 'trillion'] : n >= 999.95e6 ? [1e9, 'billion'] : [1e6, 'million'], x = n / d; return ['$' + x.toLocaleString('en-CA', { maximumFractionDigits: x < 10 ? 2 : 1 }), w]; };
const moneyS = n => n < 1e7 ? money(n) : inWords(n).join(' '), hintSay = (n, per) => n >= 1e6 ? `That’s ${inWords(n).join(' ')}${per}` : '';
const fitBox = (i, min) => { i.style.setProperty('--ch', Math.max(min, i.value.length)); };
function showHome(sb) {
  const v = { pay: 5200, bills: 2900, set: 620 }, ROW = [['pay', 'Take-home pay a month', 10000], ['bills', 'Rent and bills', 6000], ['set', 'Debt payments and savings', 2500]]; let touched = false;
  { const e = EST.read(); if (e) { Object.assign(v, { pay: e.pay, bills: e.bills, set: e.set }); touched = true; } }
  look('home');
  gBody.innerHTML = `<div class="hw">
    <div class="hw-mini" id="hwMini" hidden><span><b data-hwn></b> a day</span><button type="button" class="hw-ink" data-hw="start">Get started</button></div>
    <section class="hw-hero"><div class="hw-top"><span class="hw-logo">${MARK}CTRL + Fin</span><button type="button" class="hw-nav hw-wide" data-hw="how">How it works</button><button type="button" class="hw-nav hw-wide" data-hw="priv">Your privacy</button><button type="button" class="hw-nav" id="wlIn">Sign in</button><button type="button" class="hw-ink hw-wide" data-hw="start">Get started</button></div>
      <div class="hw-cols"><div class="hw-ask"><h1>What can you spend today?</h1><p class="hw-wide hw-lead">Three numbers are enough to find out.</p>
        <div class="hw-rows">${ROW.map(([k, l, max]) => `<div class="hw-row"><label for="hw-${k}">${l}</label><input id="hw-${k}" type="text" inputmode="numeric" autocomplete="off" data-hwt="${k}" value="${money(v[k])}" aria-describedby="hwe-${k}"><input type="range" min="0" max="${max}" step="${k === 'set' ? 10 : 50}" value="${v[k]}" data-hwr="${k}" aria-label="${l}"><p class="hw-hint" id="hwe-${k}"></p></div>`).join('')}</div><p class="hw-note" id="hwNote"></p></div>
      <div class="hw-ans"><div class="hw-a1">You can spend</div><div class="hw-n" id="hwN" aria-hidden="true"></div><div class="hw-a2" id="hwLine"></div><p class="hw-ex" id="hwEx"></p><p class="sr-only" id="hwSay" aria-live="polite"></p></div>
      <div class="hw-go"><button type="button" class="hw-ink" id="wlStart"></button><button type="button" class="hw-out" id="wlTry">Look around with sample numbers</button><p class="hw-wide">Nothing you type here is saved until you create an account. No bank passwords, SIN or account numbers, ever.</p></div></div></section>
    <section class="hw-sec" id="hwHow"><div><h2>It moves as you spend.</h2><p>Log a coffee in two taps, or upload a statement. Your number, your limits and your card balances follow.</p></div>${shot('today', 'The Today page of a sample household: what they can spend today, category limits and what to do next')}</section>
    <section class="hw-sec hw-flip"><div><h2>See the month your cards are gone.</h2><p>Compare payoff plans, see what each one costs in interest, and pick the one you can live with.</p></div>${shot('plan', 'The Plan page of a sample household: the date their cards are paid off and what they owe')}</section>
    <section class="hw-sec"><div><h2>Watch what you own pull ahead.</h2><p>Cash, TFSA, RRSP, FHSA, pensions and employer shares, minus what you owe. One line that should climb.</p></div>${shot('wealth', 'The Wealth page of a sample household: net worth rising over the last few months')}</section>
    <section class="hw-end" id="hwPriv"><h2>Your numbers stay yours.</h2><div><p>No bank passwords. The app never asks for your SIN or account numbers.</p><p>Warren, the coach, uses Claude AI to answer questions and read statements. Your data never trains AI.</p><p>Made for Ontario households. Education, not financial advice.${legal()}</p><button type="button" class="hw-ink" data-hw="start">Get started</button></div></section></div>`;
  const $ = q => gBody.querySelector(q); let sayT;
  const draw = () => { const left = v.pay - v.bills - v.set, day = estDay(v), short = Math.round(-left), n = money(day), none = !(v.pay > 0);
    gBody.querySelectorAll('[data-hwn]').forEach(e => e.textContent = moneyS(day)); const big = !none && day >= 1e7, bw = big ? inWords(day) : null; $('#hwN').innerHTML = none ? '$?' : big ? `${bw[0]}<small>${bw[1]}</small>` : n; $('#hwN').dataset.len = none ? 2 : big ? 'w' : n.length;
    ROW.forEach(([k]) => { $(`#hwe-${k}`).textContent = hintSay(v[k], ' a month'); fitBox($(`[data-hwt="${k}"]`), 7); });
    const line = none ? 'Add your take-home pay to see it.' : left < 0 ? `a day. You’re about ${moneyS(short)} short each month.` : day === 0 ? 'a day. Your bills and plans use it all.' : 'a day, and still cover everything.';
    $('#hwLine').textContent = line; $('#hwEx').textContent = big ? `${n} to the dollar` : ''; $('#wlStart').textContent = !touched ? 'Get started' : left < 0 && !none ? 'See how to close the gap' : 'Keep my number';
    $('#hwNote').textContent = touched ? 'An estimate: what’s left after these, spread over the month.' : 'An example. Change the amounts to make it yours.';
    clearTimeout(sayT); if (touched) sayT = setTimeout(() => { const say = $('#hwSay'); if (say) say.textContent = none ? line : `You can spend ${n} ${line}`; }, 700); };
  const paint = r => r.style.setProperty('--p', Math.min(100, 100 * r.value / r.max) + '%');
  gBody.querySelectorAll('[data-hwr]').forEach(r => { paint(r); r.addEventListener('input', () => { touched = true; v[r.dataset.hwr] = +r.value; $(`[data-hwt="${r.dataset.hwr}"]`).value = money(+r.value); paint(r); draw(); }); });
  gBody.querySelectorAll('[data-hwt]').forEach(t => { const k = t.dataset.hwt;
    t.addEventListener('focus', () => { const x = t.value; setTimeout(() => { if (t.value === x) t.select(); }, 0); }); t.addEventListener('keydown', e => { if (e.key === 'Enter') t.blur(); });
    t.addEventListener('input', () => { touched = true; v[k] = (+t.value.replace(/\.\d*$/, '').replace(/\D/g, '') || 0); const r = $(`[data-hwr="${k}"]`); r.value = v[k]; paint(r); draw(); });
    t.addEventListener('blur', () => { t.value = money(v[k]); draw(); }); });
  const start = () => { if (touched && v.pay > 0) EST.save(v); else EST.clear(); showSignIn(sb, 'up'); };
  $('#wlStart').addEventListener('click', start);
  $('#wlTry').addEventListener('click', () => { location.href = location.pathname + '?sample=1'; });
  $('#wlIn').addEventListener('click', () => showSignIn(sb, 'in'));
  gBody.querySelectorAll('[data-hw]').forEach(b => b.addEventListener('click', () => b.dataset.hw === 'start' ? start() : $(b.dataset.hw === 'how' ? '#hwHow' : '#hwPriv').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })));
  /* on a phone the number stays at the top once the first screen has scrolled away */
  if (window.IntersectionObserver) new IntersectionObserver(([e]) => { const m = document.getElementById('hwMini'); if (m) m.hidden = e.isIntersecting; }, { root: gate }).observe($('.hw-ans'));
  draw();
}
function showSignIn(sb, startMode) {
  // Two ways in: email + password (works everywhere, including the iPhone home-screen app),
  // or an email that carries a link (opens Safari) and, if the template includes it, a code.
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true, est = EST.read();
  look('auth');
  gBody.innerHTML = `<div class="au"><div class="au-l"><button type="button" class="hw-logo" id="gHome" aria-label="CTRL + Fin, to the homepage">${MARK}<span>CTRL + Fin</span></button><h1>One clear number a day, and a plan for the rest.</h1><div class="au-ph" aria-hidden="true">${shot('today', '', 1)}${shot('wealth', '', 1)}</div></div>
  <div class="au-r"><div class="au-f"><h2 id="gTitle"></h2><p class="small" id="gEst" hidden></p>
  ${C.GOOGLE_SIGNIN ? `<button type="button" id="gGoogle"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continue with Google</span></button><p class="small muted g-or"><span>or use your email</span></p>` : ''}
  <form id="gPwForm" class="form" style="grid-template-columns:minmax(0,1fr)">
    <label>Email<input id="gEmail" type="email" required autocomplete="username" inputmode="email"></label>
    <label for="gPw">Password</label><div class="pw-row"><input id="gPw" type="password" autocomplete="current-password"><button type="button" class="ghost" id="gShow" aria-pressed="false">Show</button></div>
    <p id="gUpNote" class="small muted" style="margin:0" hidden>At least 8 characters. You'll use this email and password to sign in on any device, including the home-screen app. Education, not financial or tax advice.${legal() ? ' By creating an account you accept these:' + legal() : ''}</p>
    <button class="pri" type="submit" id="gSubmit">Sign in</button>
  </form>
  <p id="gMsg" class="small muted" role="status"></p>
  <details id="gOther" style="margin-top:6px"><summary class="small">Forgot your password, or other ways to sign in</summary>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="ghost" id="gForgot">Reset my password</button><button type="button" class="ghost" id="gSendLink">Email me a sign-in link${standalone ? ' (opens Safari)' : ''}</button></div>
  <form id="gCodeForm" class="form" style="grid-template-columns:minmax(0,1fr);margin-top:12px" hidden><label>Code from the email (if it has one)<input id="gOtp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" style="letter-spacing:.3em;font-size:22px;text-align:center"></label><button type="button" class="ghost" id="gPaste">Paste code</button><button class="pri" type="submit">Sign in with code</button></form>
  </details>
  <div class="au-sw"><button type="button" class="ghost" id="gTabUp">I’m new here</button><button type="button" class="ghost" id="gTabIn">I already have an account</button></div></div></div></div>`;
  document.getElementById('gHome').addEventListener('click', () => showHome(sb));
  document.getElementById('gShow').addEventListener('click', e => { const i = document.getElementById('gPw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; e.target.textContent = on ? 'Hide' : 'Show'; e.target.setAttribute('aria-pressed', on); });
  let mode = 'in';
  const setMode = m => { mode = m; const up = m === 'up';
    document.getElementById('gTabIn').hidden = !up; document.getElementById('gTabUp').hidden = up;
    document.getElementById('gTitle').textContent = up ? 'Create your account' : LS.get('omp-been') ? 'Welcome back' : 'Sign in';
    { const e = document.getElementById('gEst'); e.hidden = !(up && est); if (est) e.textContent = estDay(est) > 0 ? `Your ${moneyS(estDay(est))} a day comes with you.` : 'Your numbers come with you.'; }
    document.getElementById('gUpNote').hidden = !up; document.getElementById('gOther').hidden = up;
    document.getElementById('gPw').autocomplete = up ? 'new-password' : 'current-password';
    document.getElementById('gSubmit').textContent = up ? 'Create account' : 'Sign in'; document.getElementById('gMsg').textContent = ''; };
  document.getElementById('gTabIn').addEventListener('click', () => setMode('in'));
  document.getElementById('gTabUp').addEventListener('click', () => setMode('up'));
  setMode(startMode === 'up' ? 'up' : 'in');
  const msg = t => document.getElementById('gMsg').textContent = t;
  document.getElementById('gGoogle')?.addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; msg('Opening Google…');
    let error; try { ({ error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } })); } catch (x) { error = x; }
    if (error) { b.disabled = false; msg('Google sign-in did not open. Use your email instead, or try again in a minute.'); } });
  const emailVal = () => document.getElementById('gEmail').value.trim();
  /* email sending limits (Supabase or the mail service): say it plainly instead of a raw error */
  const mailBusy = er => er && (er.status === 429 || /rate limit|too many|over_email_send/i.test((er.code || '') + ' ' + (er.message || '')));
  const BUSY = 'Too many sign-in emails were sent in the last little while. Wait a few minutes and try again.';
  document.getElementById('gPwForm').addEventListener('submit', async e => {
    e.preventDefault(); const pw = document.getElementById('gPw').value;
    if (mode === 'up') {
      const email = emailVal(); if (!email) return msg('Type your email.');
      if (pw.length < 8) return msg('Use at least 8 characters for the password.');
      msg('Creating your account…');
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin + location.pathname, data: { ...(est ? { est: { pay: est.pay, bills: est.bills, set: est.set } } : {}), ...(JOIN.read() ? { join: JOIN.read() } : {}) } } });
      if (error) return msg(mailBusy(error) ? BUSY : /already|registered|exists/i.test(error.message) ? 'That email already has an account. Sign in instead.' : plain(error));
      if (data?.user && Array.isArray(data.user.identities) && !data.user.identities.length) { setMode('in'); return msg('That email already has an account. Sign in with your password.'); }
      if (!data?.session) return showCheck(sb, email, pw);
      return; // signed in straight away: the app opens
    }
    if (!pw) return msg('Type your password. New here? Tap I’m new here.');
    msg('Signing in…');
    const { error } = await sb.auth.signInWithPassword({ email: emailVal(), password: pw });
    if (error && /confirm/i.test(error.message)) return showCheck(sb, emailVal(), pw, true);
    if (error) msg(/invalid/i.test(error.message) ? 'Email or password is wrong. New here? Tap I’m new here.' : plain(error));
  });
  document.getElementById('gSendLink').addEventListener('click', async () => {
    const email = emailVal(); if (!email) return msg('Type your email first.');
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } });
    if (error) return msg(mailBusy(error) ? BUSY : /signup|not allowed|not found|no user/i.test(error.message) ? 'There\'s no account for that email yet. Tap I’m new here.' : plain(error));
    document.getElementById('gCodeForm').hidden = false;
    msg(`Sent to ${email}. Tap the link in the email${standalone ? ' (it opens in Safari)' : ' on this device'}, or type the code if the email shows one.`);
  });
  document.getElementById('gForgot').addEventListener('click', async () => {
    const email = emailVal(); if (!email) return msg('Type your email first.');
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '?reset=1' });
    msg(error ? (mailBusy(error) ? BUSY : plain(error)) : 'Check your email and tap the link. It will ask you for a new password.');
  });
  const otp = document.getElementById('gOtp');
  const tidy = () => { const d = (otp.value.match(/\d{6,10}/) || [otp.value.replace(/\D/g, '')])[0].slice(0, 10); if (otp.value !== d) otp.value = d; if (d.length >= 6 && !otp.dataset.sent) { otp.dataset.sent = '1'; document.getElementById('gCodeForm').requestSubmit(); } };
  otp.addEventListener('input', () => { delete otp.dataset.sent; tidy(); });
  otp.addEventListener('paste', () => setTimeout(tidy, 0));
  document.getElementById('gPaste').addEventListener('click', async () => {
    try { otp.value = await navigator.clipboard.readText(); delete otp.dataset.sent; tidy(); if (!otp.value) msg('No code found on the clipboard.'); }
    catch { otp.focus(); msg('Tap the box, then tap Paste.'); }
  });
  document.getElementById('gCodeForm').addEventListener('submit', async e => {
    e.preventDefault(); const token = otp.value.replace(/\D/g, '');
    if (token.length < 6) return msg('Type the code from the email (at least 6 digits).');
    msg('Checking…');
    const { error } = await sb.auth.verifyOtp({ email: emailVal(), token, type: 'email' });
    if (error) { delete otp.dataset.sent; msg(/expired|invalid/i.test(error.message) ? 'That code is wrong or expired. Ask for a new one.' : plain(error)); }
  });
}

/* ---------- a new household: name, pay, bills, debts, then the number ----------
   One question a screen. The daily number sits on top from the pay step on and gets more exact with every answer.
   existing: a household that was created but whose setup never saved (the app would otherwise open empty). */
const BILLN = ['Rent', 'Mortgage', 'Phone', 'Internet', 'Hydro', 'Heating gas', 'Car insurance', 'Home or tenant insurance', 'Gym', 'Streaming', 'Childcare', 'Other'];
const FREQ = [[String(52 / 12), 'Weekly'], [String(26 / 12), 'Every 2 weeks'], ['2', 'Twice a month'], ['1', 'Monthly']];
const DKIND = { card: ['Card', 'Credit card', 'attack', 'minimum', 'card'], loan: ['Loan', 'Loan', 'steady', 'amortizing', 'other'], loc: ['Line of credit', 'Line of credit', 'later', 'interest-only', 'loc'] };
const num0 = v => Math.max(0, +String(v ?? '').replace(/[^\d.]/g, '') || 0);
const segs = (name, opts, on) => `<div class="sn-seg" role="radiogroup" aria-label="${esc(name)}">${opts.map(([v, l]) => `<label><input type="radio" name="${esc(name)}" value="${esc(v)}" ${String(on) === String(v) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`;
const sumBar = (inc, bills, debt, left) => { const P = [['Bills', bills, 'var(--rt2)'], ['Debts', debt, 'var(--rt3)'], ['Left', Math.max(0, left), 'var(--rt1)']].filter(x => x[1] > 0);
  return `<div class="sn-bar" role="img" aria-label="${esc(P.map(x => x[0] + ' ' + money(x[1])).join(', '))}">${P.map(x => `<i style="flex:${x[1]};background:${x[2]}"></i>`).join('')}</div><div class="sn-lg">${P.map(x => `<span><i style="background:${x[2]}"></i>${x[0]} ${money(x[1])}</span>`).join('')}</div>`; };

function chooseHousehold(sb, user, existing) {
  look('su');
  return new Promise(resolve => {
    let madeId = existing || null; const DK = 'omp-su-' + user.id, me0 = user.user_metadata || {}, est = EST.read() || (me0.est && +me0.est.pay > 0 ? me0.est : null);
    const F = { at: 0, n1: '', two: false, n2: '', pay: { p1: est ? { amt: est.pay, f: '1' } : { amt: '', f: String(26 / 12) }, p2: { amt: '', f: String(26 / 12) } }, bills: [['Rent', ''], ['Phone', ''], ['Internet', '']], debts: [], none: false, seenBills: false, seenDebts: false, pick: '' };
    try { const d = JSON.parse(LS.get(DK) || 'null'); if (d && Date.now() - d.t < 7 * 864e5) Object.assign(F, d.F); } catch {}
    const keep = () => LS.set(DK, JSON.stringify({ t: Date.now(), F }));
    const $ = q => gBody.querySelector(q), ppl = () => [{ key: 'p1', name: F.n1 }, ...(F.two && F.n2 ? [{ key: 'p2', name: F.n2 }] : [])];
    const payD = d => { const p = num0(d.pay); return p > 0 ? p : d.k === 'card' ? Math.max(10, Math.round(num0(d.bal) * .03)) : 0; };
    /* the same sum the app does, so the number never jumps when the app opens */
    const sums = () => { const inc = ppl().reduce((a, p) => a + Math.round(num0(F.pay[p.key].amt) * +F.pay[p.key].f), 0), real = F.bills.reduce((a, b) => a + num0(b[1]), 0), guess = !real && est?.bills > 0 ? +est.bills : 0, bills = real || guess, debt = F.debts.filter(d => num0(d.bal) > 0).reduce((a, d) => a + payD(d), 0), left = inc - bills - debt; return { inc, bills, guess, debt, left, day: Math.round(left / monthDays()) }; };
    const numCard = () => '<div class="sn-num" id="snNum" aria-live="polite"></div>';
    const AMT = '#snPay,[data-pay],[data-b],[data-d][data-k=bal],[data-d][data-k=pay]';
    const hints = () => gBody.querySelectorAll(AMT).forEach(i => { fitBox(i, 9); const t = hintSay(num0(i.value), i.dataset.pay || i.id === 'snPay' ? ' each pay' : i.dataset.k === 'bal' ? '' : ' a month'), row = i.closest('label'); let e = row.nextElementSibling; if (!e?.classList.contains('sn-hint')) e = null; if (!t) return e?.remove(); if (!e) { row.insertAdjacentHTML('afterend', '<p class="sn-hint"></p>'); e = row.nextElementSibling; } e.textContent = t; });
    const draw = note => { const b = $('#snNum'); if (!b) return; const s = sums(); if (!s.inc) { b.innerHTML = '<div class="sn-n">$— <small>a day</small></div><p class="small muted">Add your pay to see what you can spend.</p>'; return; }
      b.innerHTML = `<div class="sn-n">${s.left < 0 ? '$0' : moneyS(s.day)} <small>a day</small></div>${sumBar(s.inc, s.bills, s.debt, s.left)}${s.left < 0 ? `<p class="small neg">You’re about ${moneyS(-s.left)} short each month.</p>` : note ? `<p class="small muted">${note}</p>` : ''}`; };
    const msg = t => { const m = $('#gMsg'); if (m) m.textContent = t; };
    const page = (i, html, go, o = {}) => { F.at = i; keep(); gBody.innerHTML = `<div class="sn"><div class="sn-top">${o.back ? '<button type="button" class="sn-x" id="snBack">‹ Back</button>' : '<span class="sn-lo">CTRL + Fin</span>'}${o.later ? `<button type="button" class="sn-x" id="snLater">${o.later}</button>` : ''}</div>${html}<p id="gMsg" class="small sn-msg" role="alert"></p><div class="sn-go"><button type="button" class="pri" id="snNext">${go}</button>${o.foot || ''}</div></div>`;
      gate.scrollTop = 0; $('#snBack')?.addEventListener('click', () => { o.save?.(); o.back(); }); $('#snLater')?.addEventListener('click', e => { o.save?.(); (o.onLater || (() => create(true, e.currentTarget)))(); });
      $('#snNext').addEventListener('click', e => { o.save?.(); keep(); o.next(e.currentTarget); }); gBody.querySelectorAll('input:not([type=radio])').forEach(n => n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#snNext').click(); } }));
      if (o.save) { let kt; gBody.querySelector('.sn').addEventListener('input', () => { msg(''); clearTimeout(kt); kt = setTimeout(() => { if (F.at === i && gBody.querySelector('.sn')) { o.save(); keep(); } }, 250); }); }
      gBody.querySelector('.sn').addEventListener('input', hints); hints(); const h = $('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };

    const you = () => { page(0, `<h2>Hi. What should we call you?</h2>${existing ? '<p class="muted">Your account is ready, but its setup wasn’t saved. Let’s finish it.</p>' : ''}<label class="sn-f">Your first name<input id="gName1" maxlength="24" autocomplete="given-name" value="${esc(F.n1)}"></label>
        <div class="sn-lb">Whose money is this?</div>${segs('who', [['1', 'Just mine'], ['2', 'Two of us']], F.two ? '2' : '1')}<label class="sn-f" id="snTwo" ${F.two ? '' : 'hidden'}>Your partner’s first name<input id="gName2" maxlength="24" autocomplete="off" value="${esc(F.n2)}"><span class="small muted">You can invite them once you’re set up.</span></label>`, 'Next', {
        save: () => { F.n1 = $('#gName1').value.trim().slice(0, 24); F.two = $('input[name=who]:checked').value === '2'; F.n2 = $('#gName2').value.trim().slice(0, 24); },
        next: () => { if (!F.n1) { $('#gName1').focus(); return msg('Enter your first name.'); } if (F.two && !F.n2) { $('#gName2').focus(); return msg('Enter your partner’s first name, or choose Just mine.'); } if (F.two && F.n2.toLowerCase() === F.n1.toLowerCase()) return msg('Use two different names.'); payP(); },
        foot: existing ? '' : '<button type="button" class="sn-x" id="snCode">I have an invite code</button>' });
      gBody.querySelectorAll('input[name=who]').forEach(r => r.addEventListener('change', () => { $('#snTwo').hidden = r.value !== '2'; if (r.value === '2') $('#gName2').focus(); }));
      $('#snCode')?.addEventListener('click', code); };

    const payP = () => { const P = ppl(), two = P.length > 1;
      page(1, `${numCard()}<h2>What lands in your account${two ? 's' : ''} on payday?</h2><p class="muted">After tax. A guess is fine.${est && !two ? ' We filled in your homepage number.' : ''}</p>${P.map(p => `<label class="sn-f">${two ? esc(p.name) : 'Each pay'}<input type="text" inputmode="decimal" autocomplete="off" class="sn-big" data-pay="${p.key}" placeholder="$" value="${esc(F.pay[p.key].amt || '')}"></label>${segs('f-' + p.key, FREQ, F.pay[p.key].f)}`).join('')}`, 'Next', {
        back: you, later: 'Finish later', save: read, next: () => billsP() });
      function read() { P.forEach(p => { F.pay[p.key] = { amt: num0($(`[data-pay=${p.key}]`).value) || '', f: $(`input[name="f-${p.key}"]:checked`)?.value || '1' }; }); }
      const up = () => { read(); draw(sums().guess ? 'Uses your homepage estimate for bills. It gets closer with each answer.' : 'Before bills. It gets closer with each answer.'); };
      gBody.querySelector('.sn').addEventListener('input', up); up(); };

    const billsP = () => { const read = () => gBody.querySelectorAll('[data-b]').forEach(i => { F.bills[+i.dataset.b][1] = i.value.trim(); });
      const go = focus => { page(2, `${numCard()}<h2>What goes out every month?</h2><p class="muted">${est?.bills > 0 ? `You guessed ${money(est.bills)}. List the real ones and they replace it.` : 'Fill in the ones you know. Leave the rest blank.'}</p>
          <div class="sn-li">${F.bills.map(([n, v], i) => `<label><span>${esc(n)}</span><input type="text" inputmode="decimal" autocomplete="off" data-b="${i}" placeholder="$" value="${esc(v)}" aria-label="${esc(n)}, a month"></label>`).join('')}</div>
          <div class="sn-lb">Add another</div><div class="sn-ch">${BILLN.filter(n => !F.bills.some(b => b[0] === n)).map(n => `<button type="button" data-add="${esc(n)}">${esc(n)}</button>`).join('')}</div>`, 'Next', { back: payP, later: 'Finish later', save: read, next: () => { F.seenBills = true; debtsP(); } });
        gBody.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => { read(); F.bills.push([b.dataset.add, '']); go(F.bills.length - 1); })); if (focus != null) $(`[data-b="${focus}"]`)?.focus();
        const up = () => { read(); draw(sums().guess ? 'Uses your homepage estimate for bills.' : ''); }; gBody.querySelector('.sn').addEventListener('input', up); up(); };
      go(); };

    const debtsP = () => { const read = () => gBody.querySelectorAll('[data-d]').forEach(i => { F.debts[+i.dataset.d][i.dataset.k] = i.value.trim(); });
      const go = focus => { const card = F.debts.some(d => d.k === 'card');
        page(3, `${numCard()}<h2>Do you owe anything?</h2><p class="muted">Cards you don’t pay off each month, loans and lines of credit. Leave out a mortgage you listed as a bill.</p><div class="sn-ch sn-k">${Object.entries(DKIND).map(([k, x]) => `<button type="button" data-k2="${k}">+ ${x[0]}</button>`).join('')}<button type="button" data-none aria-pressed="${F.none}">${F.none ? '✓ ' : ''}None</button></div>
          ${F.debts.map((d, i) => `<fieldset class="sn-d"><legend class="sr-only">${esc(DKIND[d.k][1])} ${i + 1}</legend><div class="sn-dh"><input data-d="${i}" data-k="name" maxlength="40" autocomplete="off" aria-label="Name" placeholder="${DKIND[d.k][1]}" value="${esc(d.name)}"><button type="button" class="sn-x" data-rm="${i}" aria-label="Remove ${esc(d.name || DKIND[d.k][1])}">Remove</button></div>
            ${[['bal', 'You owe', '$'], ['pay', 'You pay a month', '$'], ['rate', 'Interest rate, if you know it', '%']].map(([k, l, p]) => `<label><span>${l}</span><input type="text" inputmode="decimal" autocomplete="off" data-d="${i}" data-k="${k}" placeholder="${p}" value="${esc(d[k])}"></label>`).join('')}</fieldset>`).join('')}
          ${card ? '<p class="small muted">No rate on a card? We use 20.99% until you add it. No payment? We use 3% of what you owe.</p>' : ''}`, 'See my number', { back: billsP, later: 'Finish later', save: read, next: () => { const bad = F.debts.findIndex(d => !num0(d.bal) && (d.name || d.pay || d.rate)), np = F.debts.findIndex(d => num0(d.bal) > 0 && d.k !== 'card' && !num0(d.pay));
            if (bad >= 0) { $(`[data-d="${bad}"][data-k=bal]`).focus(); return msg('Add what you owe, or remove it.'); } if (np >= 0) { $(`[data-d="${np}"][data-k=pay]`).focus(); return msg('Add what you pay on it a month.'); }
            F.debts = F.debts.filter(d => num0(d.bal) > 0); F.none = !F.debts.length; F.seenDebts = true; sums().inc ? reveal() : pickP(); } });
        gBody.querySelectorAll('[data-k2]').forEach(b => b.addEventListener('click', () => { read(); F.none = false; F.debts.push({ k: b.dataset.k2, name: '', bal: '', pay: '', rate: '' }); go(F.debts.length - 1); }));
        gBody.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { read(); F.debts.splice(+b.dataset.rm, 1); go(); }));
        $('[data-none]').addEventListener('click', () => { read(); if (F.debts.some(d => num0(d.bal) > 0)) return msg('Remove the debts below first.'); F.debts = []; F.none = !F.none; go(); });
        if (focus != null) { const x = $(`[data-d="${focus}"][data-k=bal]`); x?.focus(); x?.scrollIntoView({ block: 'center' }); }
        const up = () => { read(); draw(); }; gBody.querySelector('.sn').addEventListener('input', up); up(); };
      go(); };

    const row = (a, b) => `<div class="sn-r"><span>${a}</span><b>${b}</b></div>`;
    const reveal = () => { const s = sums(), short = s.left < 0;
      page(4, `<div class="sn-rv"><p class="muted">${esc(F.n1)}, ${short ? 'you’re short about' : F.two ? 'you two can spend' : 'you can spend'}</p><h2 class="sn-hu" data-len="${moneyS(short ? -s.left : s.day).length > 7 ? "l" : ""}">${moneyS(short ? -s.left : s.day)}</h2><p class="sn-af">${short ? 'a month. You’re not stuck: next, pick where to start.' : 'a day, and still cover everything.'}</p></div>
        <div class="sn-li">${row('Pay', money(s.inc))}${row(s.guess ? 'Bills, your estimate' : 'Bills', '− ' + money(s.bills))}${row('Debt payments', '− ' + money(s.debt))}${row(short ? 'Short each month' : 'Left for the month', money(Math.abs(s.left)))}</div>${short ? '' : `<p class="small muted">Spread over the ${monthDays()} days this month. It moves as you spend.</p>`}`, 'What’s next?', { back: debtsP, next: () => pickP() }); };

    /* what they want to work on. A suggested amount only when there is something left to use */
    const top = () => F.debts.map((d, i) => ({ d, i, r: d.rate !== '' ? num0(d.rate) : d.k === 'card' ? 20.99 : 0 })).filter(x => num0(x.d.bal) > 0).sort((a, b) => b.r - a.r)[0];
    const extra = () => { const s = sums(); if (s.left < 100) return 0; const want = est?.set > s.debt ? est.set - s.debt : s.left * .1; return Math.min(Math.floor(s.left / 25) * 25, Math.max(25, Math.round(want / 25) * 25)); };
    const clears = (x, more) => { let b = num0(x.d.bal), m = 0; const p = payD(x.d) + more, r = x.r / 1200; if (p <= b * r) return ''; while (b > .5 && m < 360) { b = b * (1 + r) - p; m++; } if (m >= 360) return ''; const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' }); };
    const pickP = () => { const t = top(), x = extra(), nm = t && (t.d.name || DKIND[t.d.k][1]), my = t && !t.d.name ? 'my ' + nm.toLowerCase() : nm, when = t && x ? clears(t, x) : '', s = sums();
      const O = [...(t ? [['debt', `Pay off ${my}`, when ? `${money(x)} more a month clears it by ${when}` : x ? `Put ${money(x)} more a month on it` : 'See how long it takes, and what helps']] : []), ['cushion', 'Build a safety cushion', x ? `Start with $1,000, at ${money(x)} a month` : 'Start with $1,000'], ['home', 'Save for a home', x ? `Put ${money(x)} a month aside` : 'See what you could afford'], ['spend', 'Get my spending under control', 'Limits based on what’s left'], ['look', 'Just look around', '']];
      if (!O.some(o => o[0] === F.pick)) F.pick = O[0][0];
      page(5, `<h2>What do you want to work on first?</h2><p class="muted">Pick one. The others are there when you want them.</p><div class="sn-op" role="radiogroup" aria-label="What to work on first">${O.map(([k, l, d]) => `<label><input type="radio" name="pick" value="${k}" ${F.pick === k ? 'checked' : ''}><span><b>${esc(l)}</b>${d ? `<span class="small muted">${esc(d)}</span>` : ''}</span></label>`).join('')}</div><p class="small muted" id="snAfter" aria-live="polite"></p>`, 'Start with this', {
        back: () => s.inc ? reveal() : debtsP(), later: 'Skip', onLater: () => { F.pick = 'look'; create(false, $('#snLater')); }, save: () => { F.pick = $('input[name=pick]:checked')?.value || 'look'; }, next: b => create(false, b) });
      const after = () => { const k = $('input[name=pick]:checked')?.value; $('#snAfter').textContent = x && ['debt', 'cushion', 'home'].includes(k) ? `That leaves ${moneyS((s.left - x) / monthDays())} a day. You can change the amount any time.` : ''; };
      gBody.querySelectorAll('input[name=pick]').forEach(r => r.addEventListener('change', after)); after(); };

    const create = async (later, btn) => {
      if (btn) btn.disabled = true; msg('Setting things up…');
      const fail = t => { if (btn) btn.disabled = false; msg(t); };
      if (!madeId) { const { data, error } = await sb.rpc('create_household', { p_name: 'Our household' }); if (error) return fail(plain(error)); madeId = (Array.isArray(data) ? data[0] : data).id; }
      const P = ppl(), s = sums(), today = new Date(), iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`, pick = later ? '' : F.pick, x = later ? 0 : extra(), t = top(), D = F.debts.filter(d => num0(d.bal) > 0), amt = k => pick === k ? x : 0;
      const fixed = s.guess ? [{ id: 'est-bills', name: 'Rent and bills (estimate)', amount: s.guess }] : F.bills.filter(b => num0(b[1]) > 0).map(([n, v]) => ({ id: 'b-' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: n, amount: Math.round(num0(v) * 100) / 100 }));
      const did = later ? { pay: s.inc > 0, bills: F.seenBills && !s.guess, debts: F.seenDebts } : { pay: s.inc > 0, bills: !s.guess, debts: true };
      const docs = { 'app/people': { list: P }, 'app/members': { [user.id]: { name: 'p1', email: String(user.email || '').slice(0, 80), since: iso } },
        'app/settings': { income: Object.fromEntries(P.map(p => [p.key, Math.round(num0(F.pay[p.key].amt) * +F.pay[p.key].f)])), incomeEstimated: !(s.inc > 0), fixed, rules: {}, startDebt: D.reduce((a, d) => a + num0(d.bal), 0),
          plan: [{ id: 'attack', name: 'Extra to debt', amount: amt('debt') }, { id: 'emergency', name: 'Emergency fund top-up', amount: amt('cushion') }, ...(pick === 'home' ? [{ id: 'house', name: 'Home fund / FHSA', amount: x }] : []), { id: 'invest', name: 'Investing (TFSA / RRSP / FHSA)', amount: 0 }],
          setup: { v: 2, track: 'log', applies: { v: 2, debts: D.length > 0, loans: D.length > 0, home: pick === 'home', invest: false, share: false, taxes: false, corp: false }, created: iso, first: pick, billsDone: did.bills, noDebts: did.debts && !D.length, done: did.pay && did.bills && did.debts } },
        'goals/emergency': { name: 'Emergency fund', target: pick === 'cushion' ? 1000 : 0, current: 0, kind: 'emergency' }, 'app/esopwho': Object.fromEntries(P.map(p => [p.key, 'no'])) };
      if (pick === 'home') { docs['goals/house'] = { name: 'Home fund', target: 0, current: 0 }; for (const p of P) docs['goals/fhsa-' + p.key] = { name: `${p.name} FHSA`, target: 8000, current: 0 }; }
      D.forEach((d, i) => { const K = DKIND[d.k], bal = num0(d.bal), first = pick === 'debt' && t?.d === d; docs['debts/su' + (i + 1)] = { name: (d.name || K[1]).slice(0, 40), owner: P.length > 1 ? 'Joint' : 'p1', cat: K[4], kind: d.k, group: first ? 'attack' : K[2], balance: bal, startBalance: bal, rate: d.rate !== '' ? num0(d.rate) : null, ptype: K[3], payment: payD(d), estPayment: !num0(d.pay), coPay: 0, coPayer: '', limit: null, variable: d.k === 'loc', convertDate: '', note: '', order: first ? 1 : 50 }; });
      const rows = Object.entries(docs).map(([path, d]) => ({ household_id: madeId, path, data: d })); let e2 = null;
      for (let i = 0; i < 3; i++) { ({ error: e2 } = await sb.from('docs').upsert(rows)); if (!e2) break; if (i < 2) await new Promise(r => setTimeout(r, 800 * (i + 1))); }
      if (e2) return fail('Saving didn’t go through. Check your connection and try again. Your answers are kept.');
      finish(madeId);
    };
    const finish = id => { EST.clear(); JOIN.clear(); LS.del(DK); if (me0.est || me0.join) Promise.resolve(sb.auth.updateUser({ data: { est: null, join: null } })).catch(() => {}); resolve(id); };

    /* joining a household that already exists: one yes, then one question */
    const code = () => { page(6, `<h2>Join a household</h2><p class="muted">Ask for the link or the code. It’s in their app under Settings, Household.</p><label class="sn-f">Invite code<input id="gCode" autocomplete="off" autocapitalize="characters" maxlength="24"></label>`, 'Join', { back: you, next: b => { const c = $('#gCode').value.trim(); if (!c) return msg('Type the code.'); join(c, b); } }); $('#gCode').focus(); };
    const join = async (c, btn) => { btn.disabled = true; msg('Joining…'); const { data, error } = await sb.rpc('join_household', { p_code: c });
      if (error || !data) { btn.disabled = false; return msg(error ? plain(error) : 'That invite has expired or isn’t right. Invites work for 7 days. Ask for a new one.'); }
      await whoP(data); };
    const invited = c => page(7, `<h2>You’re invited to share a household</h2><p class="muted">You’ll both see the same budget, debts and goals, and each of you signs in with your own login.</p><div class="sn-li">${row('They’ll see', 'What you add')}${row('You’ll see', 'Everything already there')}</div>`, 'Join', { next: b => join(c, b), foot: '<button type="button" class="sn-x" id="snNo">Set up my own instead</button>' });
    const whoP = async hid => { let P = [], M = {}, inc = {};
      try { const { data } = await sb.from('docs').select('path,data').eq('household_id', hid).in('path', ['app/people', 'app/members', 'app/settings']); for (const d of data || []) d.path === 'app/people' ? P = d.data.list || [] : d.path === 'app/members' ? M = d.data || {} : inc = d.data.income || {}; } catch {}
      const used = Object.values(M).map(m => m?.name), free = P.filter(p => !used.includes(p.key)), it = free[0], host = P.find(p => used.includes(p.key));
      if (!P.length || (!it && P.length > 1)) return finish(hid); /* the app asks who they are */
      const had = +inc[it?.key] || 0, f0 = String(26 / 12);
      page(8, `<h2>You’re in${it ? ', ' + esc(it.name) : ''}. ${had ? 'Is this your pay?' : 'Add your pay?'}</h2><p class="muted">It makes the number right for both of you.${host ? ` ${esc(host.name)} will see it.` : ''}</p>${it ? '' : '<label class="sn-f">Your first name<input id="gName1" maxlength="24" autocomplete="given-name"></label>'}<label class="sn-f">Each pay, after tax<input type="text" inputmode="decimal" autocomplete="off" class="sn-big" id="snPay" placeholder="$" value="${had || ''}"></label>${segs('jf', FREQ, had ? '1' : f0)}`, 'Open our household', { later: 'Skip', onLater: () => finish(hid), foot: it ? `<button type="button" class="sn-x" id="snNot">I’m not ${esc(it.name)}</button>` : '', next: async b => {
          const nm = it ? it.name : $('#gName1').value.trim().slice(0, 24); if (!nm) { $('#gName1').focus(); return msg('Enter your first name.'); } if (!it && P.some(p => p.name.toLowerCase() === nm.toLowerCase())) return msg(`${nm} is already in this household. Use a different name.`);
          b.disabled = true; msg('Saving…'); const key = it?.key || ['p2', 'p3', 'p4'].find(k => !P.some(p => p.key === k)), v = Math.round(num0($('#snPay').value) * +$('input[name=jf]:checked').value), put = (path, fields) => sb.rpc('merge_fields', { p_hid: hid, p_path: path, p_fields: fields });
          let e = null; if (!it) ({ error: e } = await put('app/people', { list: [...P, { key, name: nm }] })); if (!e) ({ error: e } = await put('app/members', { [user.id]: { name: key, email: String(user.email || '').slice(0, 80), since: new Date().toISOString().slice(0, 10) } })); if (!e && v > 0) ({ error: e } = await put('app/settings', { income: { ...inc, [key]: v } }));
          if (e) { b.disabled = false; return msg(plain(e)); } finish(hid); } });
      $('#snNot')?.addEventListener('click', () => finish(hid)); };

    const j = JOIN.read() || me0.join;
    if (j && !existing) { invited(j); $('#snNo').addEventListener('click', () => { JOIN.clear(); you(); }); }
    else [you, payP, billsP, debtsP, reveal, pickP][F.n1 && F.at <= 5 ? F.at : 0]();
  });
}

/* ---------- document store with the same API the app was written for ---------- */
async function makeDb(sb, hid, uid) {
  const cache = new Map(); // path -> data
  const listeners = new Set();
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('docs').select('path,data').eq('household_id', hid).range(from, from + 999);
    if (error) throw error; all.push(...data); if (data.length < 1000) break;
  }
  all.forEach(r => cache.set(r.path, r.data));
  const notify = () => listeners.forEach(l => { try { l(); } catch (e) { console.error(e); } });
  sb.channel('docs-' + hid).on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'household_id=eq.' + hid }, p => {
    if (p.eventType === 'DELETE') cache.delete(p.old.path); else cache.set(p.new.path, p.new.data);
    notify();
  }).subscribe();

  const meta = { fromCache: false, hasPendingWrites: false };
  const snap = (path) => { const d = cache.get(path); return { id: path.split('/').pop(), exists: d !== undefined, data: () => d === undefined ? undefined : structuredClone(d), metadata: meta }; };
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(o[k]) ? merge(o[k], v) : v; return o; };
  const err = (e) => ({ code: /quota/i.test(e?.message) ? 'quota_exceeded' : /permission|policy|rls/i.test(e?.message) ? 'invalid_argument' : 'unavailable', message: e?.message });
  /* Saves to the same document go to the server one after another, in the order they were made here (the screen
     still updates at once). Without this, a quick follow-up save can overtake the first one and be overwritten by it. */
  const lanes = new Map();
  /* reserve(path) takes this save's place in line right away (before the screen updates and anything reacts to it);
     the returned run(fn) sends it once every earlier save to that document has finished */
  const reserve = path => { const before = (lanes.get(path) || Promise.resolve()).catch(() => {}); let start; const ready = new Promise(r => { start = r; });
    const p = before.then(() => ready).then(fn => fn()); const tail = p.catch(() => {}); lanes.set(path, tail); tail.then(() => { if (lanes.get(path) === tail) lanes.delete(path); });
    return fn => { start(fn); return p; }; };
  const put = async (path, data) => {
    nextSeq(path); const run = reserve(path);
    const prev = cache.get(path); cache.set(path, data); notify();
    const { error } = await run(() => sb.from('docs').upsert({ household_id: hid, path, data }));
    if (error) { if (prev === undefined) cache.delete(path); else cache.set(path, prev); notify(); throw err(error); }
  };

  /* Updating some fields of a document sends only those fields; the server merges them into its latest copy
     (merge_fields), so a field someone else just changed on another device is never overwritten with an old value. */
  /* a server reply only replaces this device's copy if no newer save to the same document has started since */
  const wseq = new Map(), nextSeq = path => { const n = (wseq.get(path) || 0) + 1; wseq.set(path, n); return n; }, latest = (path, n) => wseq.get(path) === n;
  const putFields = async (path, fields) => {
    const seq = nextSeq(path), run = reserve(path);
    const prev = cache.get(path); cache.set(path, { ...(prev || {}), ...fields }); notify();
    let out = null, error = null;
    const r = await run(() => sb.rpc('merge_fields', { p_hid: hid, p_path: path, p_fields: fields }));
    if (r.error && (r.error.code === 'PGRST202' || r.error.code === '42883' || /merge_fields/i.test(r.error.message || ''))) {
      const f = await sb.from('docs').select('data').eq('household_id', hid).eq('path', path).maybeSingle();
      if (f.error) error = f.error; else { out = { ...(f.data?.data || prev || {}), ...fields }; const u = await sb.from('docs').upsert({ household_id: hid, path, data: out }); error = u.error; }
    } else { error = r.error; out = r.data; }
    if (error) { if (prev === undefined) cache.delete(path); else cache.set(path, prev); notify(); throw err(error); }
    if (out && typeof out === 'object' && !Array.isArray(out) && latest(path, seq)) { cache.set(path, out); notify(); }
  };

  /* Month transaction lists ("txns/YYYY-MM") are saved as changes, not as the whole list: what was removed and
     what was added or edited. The server applies them to its latest copy with the row locked (patch_items), so two
     people saving at once, or a quick add during a statement import, never wipe each other's entries. */
  const TXP = /(^|\/)txns\/\d{4}-\d{2}$/;
  const putItems = async (path, data) => {
    const seq = nextSeq(path), run = reserve(path);
    const prev = cache.get(path), base = normTxIds(prev?.items || []), next = normTxIds(data.items || []);
    const was = new Map(base.map(t => [t?.id, JSON.stringify(t)])), keep = new Set(next.map(t => t?.id));
    const remove = base.filter(t => t && t.id != null && !keep.has(t.id)).map(t => String(t.id));
    const upsert = next.filter(t => t && t.id != null && was.get(t.id) !== JSON.stringify(t));
    cache.set(path, { ...(prev || {}), ...data, items: next }); notify();
    if (!remove.length && !upsert.length && prev !== undefined) { run(() => Promise.resolve({ data: null })); return; }
    let out = null, error = null;
    const r = await run(() => sb.rpc('patch_items', { p_hid: hid, p_path: path, p_remove: remove, p_upsert: upsert }));
    if (r.error && (r.error.code === 'PGRST202' || r.error.code === '42883' || /patch_items/i.test(r.error.message || ''))) {
      /* the server function isn't installed yet: merge onto the freshest copy from here instead */
      const f = await sb.from('docs').select('data').eq('household_id', hid).eq('path', path).maybeSingle();
      if (f.error) error = f.error;
      else { out = mergeItems(f.data?.data?.items || [], remove, upsert); const u = await sb.from('docs').upsert({ household_id: hid, path, data: { ...(f.data?.data || {}), ...data, items: out } }); error = u.error; }
    } else { error = r.error; out = r.data; }
    if (error) { if (prev === undefined) cache.delete(path); else cache.set(path, prev); notify(); throw err(error); }
    if (Array.isArray(out) && latest(path, seq)) { cache.set(path, { ...(cache.get(path) || {}), items: out }); notify(); }
  };

  const doc = (path) => ({
    id: path.split('/').pop(), path,
    get: async () => snap(path),
    set: data => TXP.test(path) && data && Array.isArray(data.items) ? putItems(path, structuredClone(data)) : put(path, structuredClone(data)),
    update: async data => { if (!cache.has(path)) throw { code: 'invalid_argument', message: 'Document does not exist' }; return putFields(path, structuredClone(data)); }, // top-level fields replace (like Firestore update), so removing a key inside a map really removes it
    delete: async () => { const prev = cache.get(path); cache.delete(path); notify(); const { error } = await sb.from('docs').delete().eq('household_id', hid).eq('path', path); if (error) { if (prev !== undefined) cache.set(path, prev); notify(); throw err(error); } },
    onSnapshot: (next) => { let last = '\0first'; const l = () => { const s = snap(path); const key = JSON.stringify(cache.get(path)); if (key !== last) { last = key; next(s); } }; listeners.add(l); setTimeout(l, 0); return () => listeners.delete(l); },
    collection: sub => collection(path + '/' + sub),
  });
  const collection = (cpath, q = {}) => {
    const depth = cpath.split('/').length + 1;
    const run = () => {
      let docs = [...cache.keys()].filter(p => p.startsWith(cpath + '/') && p.split('/').length === depth).map(snap);
      for (const [f, op, v] of q.where || []) docs = docs.filter(d => { const x = d.data()?.[f]; return op === '==' ? x === v : op === '!=' ? x !== v : op === '<' ? x < v : op === '<=' ? x <= v : op === '>' ? x > v : op === '>=' ? x >= v : op === 'in' ? v.includes(x) : true; });
      if (q.order) { const [f, dir] = q.order; docs.sort((a, b) => { const x = a.data()?.[f], y = b.data()?.[f]; return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'desc' ? -1 : 1); }); }
      else docs.sort((a, b) => a.id < b.id ? -1 : 1);
      if (q.limit) docs = docs.slice(0, q.limit);
      return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: meta };
    };
    return {
      path: cpath,
      where: (f, op, v) => collection(cpath, { ...q, where: [...(q.where || []), [f, op, v]] }),
      orderBy: (f, dir = 'asc') => collection(cpath, { ...q, order: [f, dir] }),
      limit: n => collection(cpath, { ...q, limit: n }),
      get: async () => run(),
      onSnapshot: (next) => { let last = '\0first'; const l = () => { const s = run(); const key = JSON.stringify(s.docs.map(d => [d.id, cache.get(cpath + '/' + d.id)])); if (key !== last) { last = key; next(s); } }; listeners.add(l); setTimeout(l, 0); return () => listeners.delete(l); },
      doc: id => doc(cpath + '/' + (id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)))),
      add: async data => { const d = doc(cpath + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)); await d.set(data); return d; },
    };
  };
  const dump = () => Object.fromEntries([...cache.entries()].map(([k, v]) => [k, structuredClone(v)]));
  // Delete every document (or every one under a prefix, e.g. one corporation's "p/<id>/")
  const wipe = async (prefix) => {
    let q = sb.from('docs').delete().eq('household_id', hid);
    if (prefix) q = q.like('path', prefix + '%');
    const { error } = await q; if (error) throw err(error);
    for (const k of [...cache.keys()]) if (!prefix || k.startsWith(prefix)) cache.delete(k);
    notify();
  };
  return { doc, collection, all: dump, wipe };
}

/* ---------- AI calls through the "coach" edge function ---------- */
/* Warren's monthly answer count for this household, from the coach function */
function setUsage(u) { if (!u) return; window.OMP = window.OMP || {}; window.OMP.aiUsage = u; try { window.dispatchEvent(new CustomEvent('omp-usage', { detail: u })); } catch {} }
// The AI service's own errors, in words any household can use. The original stays in `detail` and the console.
function plainAI(msg) {
  const m = String(msg || '');
  if (/usage limit|regain access/i.test(m)) {
    const t = m.match(/(\d{4}-\d\d-\d\d) at (\d\d:\d\d) UTC/), d = t ? new Date(t[1] + 'T' + t[2] + ':00Z') : null;
    const on = d && !isNaN(d) ? d.toLocaleDateString('en-CA', { month: 'long', day: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }) : 'next month';
    return { code: 'resting', message: `Warren is resting until ${on.replace(/\.$/, '')}. The app's monthly AI budget is used up. Everything else still works.` };
  }
  if (/credit balance/i.test(m)) return { code: 'resting', message: 'Warren is resting. The app\'s AI credit has run out and needs a top-up. Everything else still works.' };
  if (/x-api-key|api key|ANTHROPIC_API_KEY/i.test(m)) return { code: 'setup', message: 'Warren can\'t connect: the app\'s AI key is missing or not working. Everything else still works.' };
  if (/^model:/i.test(m)) return { code: 'setup', message: 'Warren can\'t connect: the AI model set for the app isn\'t available. Everything else still works.' };
  return null;
}
async function fnErr(e) {
  let status = e?.context?.status, msg = e?.message;
  try { const b = await e.context.json(); msg = b.error || msg; if (b.usage) setUsage(b.usage); const p = plainAI(msg); if (p) { console.warn('Warren:', msg); return { ...p, detail: msg }; } if (b.code) return { code: b.code, message: msg }; } catch {}
  return { code: status === 429 ? 'rate_limited' : status === 401 || status === 403 ? 'not_granted' : 'unavailable', message: msg };
}
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
// Fix the usual ways an AI's JSON goes wrong: a note after it, trailing commas, or an answer cut off
// part-way (close the open strings/brackets and drop the half-written last item).
function repairJSON(src) {
  let t = String(src).replace(/\n_\((Answer shortened|Cut short)[^\n]*\)_\s*$/, '').trim();
  const attempt = x => { try { return JSON.parse(x.replace(/,\s*([}\]])/g, '$1')); } catch { return undefined; } };
  let r = attempt(t); if (r !== undefined) return r;
  // walk the text, remembering where each complete value ended
  const stack = []; let inStr = false, esc = false, lastSafe = -1, safeStack = [];
  for (let k = 0; k < t.length; k++) {
    const c = t[k];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']');
    else if (c === '}' || c === ']') { stack.pop(); lastSafe = k; safeStack = stack.slice(); if (!stack.length) break; }
    else if (c === ',') { lastSafe = k - 1; safeStack = stack.slice(); }
  }
  if (lastSafe < 0) return undefined;
  const cut = t.slice(0, lastSafe + 1).replace(/,\s*$/, '');
  return attempt(cut + safeStack.slice().reverse().join(''));
}

function makeSample(sb) {
  const call = async (input, opts = {}) => {
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const images = opts.images ? await Promise.all(opts.images.map(async b => ({ type: b.type || 'image/png', data: await b64(b) }))) : undefined;
    const r = await sb.functions.invoke('coach', { body: { messages, system: opts.system, web: !!opts.web, maxSearches: opts.maxSearches, tier: opts.modelTier === 'quick' ? 'quick' : 'default', maxTokens: opts.maxTokens, images, ...(opts.free ? { free: String(opts.free) } : {}) } });
    if (r.error) throw await fnErr(r.error);
    setUsage(r.data?.usage);
    const text = r.data?.text || '';
    if (!text.trim()) throw { code: 'unavailable', message: 'Warren returned an empty answer. Please try again' };
    if (opts.onText) opts.onText({ text, delta: text });
    return { text, truncated: false, sources: r.data?.sources || [] };
  };
  const sample = (input, opts) => call(input, opts);
  sample.usage = async () => { try { const r = await sb.functions.invoke('coach', { body: { usage: true } }); if (!r.error) setUsage(r.data?.usage); } catch {} return window.OMP?.aiUsage || null; };
  sample.json = async (input, opts = {}) => {
    const add = '\n\nRespond with JSON only. No prose, no code fences.';
    const inp = typeof input === 'string' ? input + add : input.map((m, i) => i === input.length - 1 ? { ...m, content: m.content + add } : m);
    const { text } = await call(inp, { ...opts, maxTokens: opts.maxTokens || 8000 });
    const s = text.replace(/```(?:json)?/g, '');
    const i = Math.min(...['[', '{'].map(c => { const k = s.indexOf(c); return k < 0 ? Infinity : k; }));
    const j = Math.max(s.lastIndexOf(']'), s.lastIndexOf('}'));
    try { return JSON.parse(s.slice(i, j + 1)); } catch { /* try to repair below */ }
    const fixed = repairJSON(s.slice(i));
    if (fixed !== undefined) { if (fixed && typeof fixed === 'object' && !Array.isArray(fixed)) fixed._repaired = true; return fixed; }
    throw { code: 'unavailable', message: 'AI returned unreadable data' };
  };
  sample.limits = async () => ({ images: true });
  return sample;
}
}
