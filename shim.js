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
} else boot();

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

async function boot() {
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
  window.OMP.sb = sb;
  /* a password-reset link signs you in; before anything else, ask for the new password */
  let recovering = /type=recovery/.test(location.hash) || new URLSearchParams(location.search).has('reset');
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') recovering = true; });
  let { data: { session } } = await sb.auth.getSession();
  if (!session) { showWelcome(sb); session = await new Promise(res => sb.auth.onAuthStateChange((_e, s) => { if (s) res(s); })); }
  try { localStorage.setItem('omp-been', '1'); } catch {}
  if (recovering) await askNewPassword(sb);
  const user = session.user;

  // Household membership
  let { data: mem } = await sb.from('members').select('household_id').eq('user_id', user.id).limit(1);
  let hid = mem?.[0]?.household_id;
  if (!hid) hid = await chooseHousehold(sb, user);
  else { const { data: any } = await sb.from('docs').select('path').eq('household_id', hid).limit(1); if (Array.isArray(any) && !any.length) hid = await chooseHousehold(sb, user, hid); }
  const { data: hh } = await sb.from('households').select('*').eq('id', hid).single();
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
    signOut: async () => { try { await sb.auth.signOut(); } catch (e) {} }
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
  document.getElementById('signOut')?.addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

  gate.hidden = true;
  resolveReady();
}

/* first screen for someone who has never signed in on this device: what the app is, then Get started */
function showWelcome(sb) {
  let been = false; try { been = !!localStorage.getItem('omp-been'); } catch {}
  if (been) return showSignIn(sb, 'in');
  gBody.innerHTML = `<div class="welcome">
    <h2 style="margin:0 0 12px">One clear number a day, and a plan for the rest.</h2>
    <ul class="wl-list">
      <li><span>💵</span><div><b>See what you can spend today</b><div class="small muted">Your pay, bills and goals turned into one daily number.</div></div></li>
      <li><span>🗺️</span><div><b>A plan for debts, savings and retirement</b><div class="small muted">What to pay first, when you'll be debt-free, what to save where.</div></div></li>
      <li><span>🤖</span><div><b>Warren, your AI money coach</b><div class="small muted">Ask anything in plain words. Education, not financial advice.</div></div></li>
    </ul>
    <p class="small wl-promise">🔒 No bank passwords. Ever. The app never asks for your SIN or account numbers. Warren uses Claude AI to answer questions and read statements. Your data never trains AI.</p>
    <button type="button" class="pri" id="wlStart" style="width:100%">Get started</button>
    <button type="button" class="ghost" id="wlIn" style="width:100%;margin-top:8px">I already have an account</button>
    <p class="small muted" style="text-align:center;margin:10px 0 0">Made for Ontario households. Tax and benefit figures use Ontario rules.</p></div>`;
  document.getElementById('wlStart').addEventListener('click', () => showSignIn(sb, 'up'));
  document.getElementById('wlIn').addEventListener('click', () => showSignIn(sb, 'in'));
}
function showSignIn(sb, startMode) {
  // Two ways in: email + password (works everywhere, including the iPhone home-screen app),
  // or an email that carries a link (opens Safari) and, if the template includes it, a code.
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  gBody.innerHTML = `<div class="gtabs" role="tablist"><button type="button" role="tab" id="gTabIn" aria-selected="true">Sign in</button><button type="button" role="tab" id="gTabUp" aria-selected="false">Create account</button></div>
  <form id="gPwForm" class="form" style="grid-template-columns:minmax(0,1fr)">
    <label>Email<input id="gEmail" type="email" required autocomplete="username" inputmode="email"></label>
    <label>Password<input id="gPw" type="password" autocomplete="current-password"></label>
    <label id="gPw2Row" hidden>Type the password again<input id="gPw2" type="password" autocomplete="new-password"></label>
    <p id="gUpNote" class="small muted" style="margin:0" hidden>At least 8 characters. You'll use this email and password to sign in on any device, including the home-screen app. Education, not financial or tax advice.</p>
    <button class="pri" type="submit" id="gSubmit">Sign in</button>
  </form>
  <p id="gMsg" class="small muted" role="status"></p>
  <details id="gOther" style="margin-top:6px"><summary class="small">Forgot your password, or other ways to sign in</summary>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="ghost" id="gForgot">Reset my password</button><button type="button" class="ghost" id="gSendLink">Email me a sign-in link${standalone ? ' (opens Safari)' : ''}</button></div>
  <form id="gCodeForm" class="form" style="grid-template-columns:minmax(0,1fr);margin-top:12px" hidden><label>Code from the email (if it has one)<input id="gOtp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" style="letter-spacing:.3em;font-size:22px;text-align:center"></label><button type="button" class="ghost" id="gPaste">Paste code</button><button class="pri" type="submit">Sign in with code</button></form>
  </details>`;
  let mode = 'in';
  const setMode = m => { mode = m; const up = m === 'up';
    document.getElementById('gTabIn').setAttribute('aria-selected', String(!up)); document.getElementById('gTabUp').setAttribute('aria-selected', String(up));
    document.getElementById('gPw2Row').hidden = !up; document.getElementById('gUpNote').hidden = !up; document.getElementById('gOther').hidden = up;
    document.getElementById('gPw').autocomplete = up ? 'new-password' : 'current-password';
    document.getElementById('gSubmit').textContent = up ? 'Create account' : 'Sign in'; document.getElementById('gMsg').textContent = ''; };
  document.getElementById('gTabIn').addEventListener('click', () => setMode('in'));
  document.getElementById('gTabUp').addEventListener('click', () => setMode('up'));
  if (startMode === 'up') setMode('up');
  const msg = t => document.getElementById('gMsg').textContent = t;
  const emailVal = () => document.getElementById('gEmail').value.trim();
  /* email sending limits (Supabase or the mail service): say it plainly instead of a raw error */
  const mailBusy = er => er && (er.status === 429 || /rate limit|too many|over_email_send/i.test((er.code || '') + ' ' + (er.message || '')));
  const BUSY = 'Too many sign-in emails were sent in the last little while. Wait a few minutes and try again.';
  document.getElementById('gPwForm').addEventListener('submit', async e => {
    e.preventDefault(); const pw = document.getElementById('gPw').value;
    if (mode === 'up') {
      const email = emailVal(); if (!email) return msg('Type your email.');
      if (pw.length < 8) return msg('Use at least 8 characters for the password.');
      if (pw !== document.getElementById('gPw2').value) return msg('The two passwords don\'t match.');
      msg('Creating your account…');
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return msg(mailBusy(error) ? BUSY : /already|registered|exists/i.test(error.message) ? 'That email already has an account. Sign in instead.' : plain(error));
      if (data?.user && Array.isArray(data.user.identities) && !data.user.identities.length) { setMode('in'); return msg('That email already has an account. Sign in with your password.'); }
      if (!data?.session) { setMode('in'); return msg(`Account created. Confirm it from the email sent to ${email}, then sign in here with your password.`); }
      return; // signed in straight away: the app opens
    }
    if (!pw) return msg('Type your password. New here? Tap Create account.');
    msg('Signing in…');
    const { error } = await sb.auth.signInWithPassword({ email: emailVal(), password: pw });
    if (error) msg(/invalid/i.test(error.message) ? 'Email or password is wrong. New here? Tap Create account.' : /confirm/i.test(error.message) ? 'Confirm your email first: tap the link in the email we sent, then sign in here.' : plain(error));
  });
  document.getElementById('gSendLink').addEventListener('click', async () => {
    const email = emailVal(); if (!email) return msg('Type your email first.');
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } });
    if (error) return msg(mailBusy(error) ? BUSY : /signup|not allowed|not found|no user/i.test(error.message) ? 'There\'s no account for that email yet. Tap Create account.' : plain(error));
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

/* existing: a household that was created but whose setup never saved (the app would otherwise open empty) */
function chooseHousehold(sb, user, existing) {
  return new Promise(resolve => {
    let madeId = existing || null;
    const A = { v: 2, debts: false, home: false, invest: false, taxes: false, corp: false }; let track = 'log', n1 = '', n2 = '';
    const bar = k => `<div class="su-bar">${[1, 2, 3].map(i => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div><div class="small muted">Step ${k} of 3</div>`;
    const msg = t => { const m = document.getElementById('gMsg'); if (m) m.textContent = t; };
    const step1 = () => {
      gBody.innerHTML = `${bar(1)}<h2 style="margin:4px 0 6px">Who's in your household?</h2><p class="small muted" style="margin:0 0 10px">Names show everywhere in the app. A partner can join later with an invite code.</p>
      <div class="form" style="grid-template-columns:minmax(0,1fr)"><label>Your first name<input id="gName1" maxlength="24" autocomplete="given-name" placeholder="e.g. Sam" value="${esc(n1)}"></label>
      <label>Partner's first name (optional)<input id="gName2" maxlength="24" autocomplete="off" placeholder="Leave blank if it's just you" value="${esc(n2)}"></label></div>
      <button class="pri" id="gNext1" style="margin-top:12px;width:100%">Next</button>
      ${existing ? '<p class="small muted" style="margin-top:12px">Your account is ready but its setup wasn\'t saved. Let\'s finish it.</p>' : `<div class="card" style="margin-top:16px"><h3 style="margin:0 0 4px">Joining your partner?</h3><p class="small muted" style="margin:0 0 8px">Ask them for the invite code in Budget setup.</p>
      <form id="gJoin" class="form" style="grid-template-columns:minmax(0,1fr) auto"><input id="gCode" placeholder="Invite code" required><button type="submit">Join</button></form></div>`}
      <p id="gMsg" class="small muted" role="status"></p>`;
      document.getElementById('gNext1').addEventListener('click', () => {
        n1 = document.getElementById('gName1').value.trim().slice(0, 24); n2 = document.getElementById('gName2').value.trim().slice(0, 24);
        if (!n1) { document.getElementById('gName1').focus(); return msg('Enter your first name.'); }
        if (n2 && n2.toLowerCase() === n1.toLowerCase()) return msg('Use two different names.');
        step2();
      });
      if (!existing) wireJoin();
    };
    const step2 = () => {
      const opts = [['debts', '💳', 'Debts to pay off', 'Cards, loans, a line of credit or student loans'], ['home', '🏠', 'Saving for a first home', 'FHSA and a home fund'], ['invest', '📈', 'Investments, a share plan or a pension', 'Track what you own and what work adds'], ['taxes', '🧾', 'Tax returns to catch up on', 'Any year you still have to file'], ['corp', '💼', 'A corporation', 'You own one, or plan to']];
      gBody.innerHTML = `${bar(2)}<h2 style="margin:4px 0 6px">What applies to ${n2 ? 'you two' : 'you'}?</h2><p class="small muted" style="margin:0 0 10px">Pick any. We hide the rest, and you can change it any time.</p>
      <div class="su-opts">${opts.map(([k, ic, t, d]) => `<button type="button" class="su-opt${A[k] ? ' on' : ''}" data-ap="${k}" aria-pressed="${A[k]}"><span class="su-ic">${ic}</span><span><b>${t}</b><span class="small muted">${d}</span></span><span class="su-tick">✓</span></button>`).join('')}</div>
      <p class="small" style="margin:12px 0 0" aria-live="polite"><span class="muted">You'll see:</span> <b id="gSee"></b></p>
      <div class="row" style="gap:8px;margin-top:12px"><button type="button" class="ghost" id="gBack2">Back</button><button class="pri" id="gNext2" style="flex:1">Next</button></div>`;
      gBody.querySelectorAll('[data-ap]').forEach(b => b.addEventListener('click', () => { A[b.dataset.ap] = !A[b.dataset.ap]; b.classList.toggle('on', A[b.dataset.ap]); b.setAttribute('aria-pressed', A[b.dataset.ap]); see(); }));
      const see = () => { document.getElementById('gSee').textContent = ['Today', 'Plan', 'Spending', 'Accounts', ...(A.invest ? ['Invest'] : []), ...(A.taxes || new Date().getMonth() < 4 ? ['Taxes'] : [])].join(', '); }; see();
      document.getElementById('gBack2').addEventListener('click', step1); document.getElementById('gNext2').addEventListener('click', step3);
    };
    const step3 = () => {
      const T = [['log', '✍️', 'Log as I go', 'Tap + when you buy something.'], ['statements', '📄', 'Upload statements', 'Once a month, Warren reads your bank PDF and sorts it for you.'], ['budget', '🎯', 'Just a budget', 'No tracking. The app spreads your budget over the month.']];
      gBody.innerHTML = `${bar(3)}<h2 style="margin:4px 0 6px">How do you want to track spending?</h2><p class="small muted" style="margin:0 0 10px">Pick what feels easiest. You can switch any time, or mix them.</p>
      <div class="su-opts" role="radiogroup">${T.map(([k, ic, t, d]) => `<button type="button" role="radio" class="su-opt${track === k ? ' on' : ''}" data-tr="${k}" aria-checked="${track === k}"><span class="su-ic">${ic}</span><span><b>${t}</b><span class="small muted">${d}</span></span><span class="su-tick">✓</span></button>`).join('')}</div>
      <p class="small su-note">🔒 Statements are always optional. Everything works without them; they just save typing.</p>
      <div class="row" style="gap:8px;margin-top:12px"><button type="button" class="ghost" id="gBack3">Back</button><button class="pri" id="gCreate" style="flex:1">${n2 ? 'Create our plan' : 'Create my plan'}</button></div><p id="gMsg" class="small muted" role="status"></p>`;
      gBody.querySelectorAll('[data-tr]').forEach(b => b.addEventListener('click', () => { track = b.dataset.tr; gBody.querySelectorAll('[data-tr]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); }));
      document.getElementById('gBack3').addEventListener('click', step2);
      document.getElementById('gCreate').addEventListener('click', create);
    };
    const create = async () => {
      const btn = document.getElementById('gCreate'); if (btn) btn.disabled = true; msg('Setting things up…');
      if (!madeId) {
        const { data, error } = await sb.rpc('create_household', { p_name: 'Our household' });
        if (error) { if (btn) btn.disabled = false; return msg(plain(error)); }
        madeId = (Array.isArray(data) ? data[0] : data).id;
      }
      const h = { id: madeId };
      const ppl = [{ key: 'p1', name: n1 }, ...(n2 ? [{ key: 'p2', name: n2 }] : [])];
      const docs = { 'app/people': { list: ppl }, 'app/members': { [user.id]: { name: 'p1', email: String(user.email || '').slice(0, 80), since: new Date().toISOString().slice(0, 10) } },
        'app/settings': { income: Object.fromEntries(ppl.map(p => [p.key, 0])), incomeEstimated: true, fixed: [], plan: [{ id: 'attack', name: 'Extra to debt', amount: 0 }, { id: 'emergency', name: 'Emergency fund top-up', amount: 0 }, ...(A.home ? [{ id: 'house', name: 'Home fund / FHSA', amount: 0 }] : []), { id: 'invest', name: 'Investing (TFSA / RRSP / FHSA)', amount: 0 }], rules: {}, startDebt: 0,
          setup: { v: 1, track, applies: { ...A, loans: A.debts, share: A.invest }, created: new Date().toISOString().slice(0, 10) } },
        'goals/emergency': { name: 'Emergency fund', target: 0, current: 0, kind: 'emergency' } };
      if (A.home) { docs['goals/house'] = { name: 'Home fund', target: 0, current: 0 }; for (const p of ppl) docs['goals/fhsa-' + p.key] = { name: `${p.name} FHSA`, target: 8000, current: 0 }; }
      if (!A.invest) docs['app/esopwho'] = Object.fromEntries(ppl.map(p => [p.key, 'no']));
      const rows = Object.entries(docs).map(([path, d]) => ({ household_id: h.id, path, data: d }));
      let e2 = null;
      for (let i = 0; i < 3; i++) { ({ error: e2 } = await sb.from('docs').upsert(rows)); if (!e2) break; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
      if (e2) { if (btn) { btn.disabled = false; btn.textContent = 'Try again'; } return msg('Almost done, but saving your setup didn\'t go through. Check your connection and tap Try again. Your answers are kept.'); }
      resolve(h.id);
    };
    const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const wireJoin = () => document.getElementById('gJoin').addEventListener('submit', async e => {
      e.preventDefault(); const { data, error } = await sb.rpc('join_household', { p_code: document.getElementById('gCode').value });
      if (error) return msg(plain(error));
      if (!data) return msg('That invite code wasn\'t found or has expired. Codes work for 7 days. Ask for a new one in Budget setup → Household.');
      resolve(data);
    });
    step1();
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
async function fnErr(e) {
  let status = e?.context?.status, msg = e?.message;
  try { const b = await e.context.json(); msg = b.error || msg; if (b.usage) setUsage(b.usage); if (b.code) return { code: b.code, message: msg }; } catch {}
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
