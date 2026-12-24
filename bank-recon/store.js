/* Smart Bank Reconciliation — application state, persistence (localStorage if available) and actions.
   All state is plain JSON-serialisable data shaped for a future multi-company / multi-user backend:
   Company, User, BankAccount, ReconciliationSession{bankTxns, bookTxns, matches, audit}. */
(function (g) {
  'use strict';
  const SBR = g.SBR; const KEY = 'sbr.state.v1';

  SBR.DEFAULT_SETTINGS = {
    currency: 'INR', dateFormat: 'DD-MM-YYYY', reportFormat: 'xlsx', defaultAccountId: null,
    match: JSON.parse(JSON.stringify(SBR.DEFAULT_MATCH_CFG)),
    bookDebitIsReceipt: true, // Indian bank ledger: debit = money received in bank
    ledgers: { charges: 'Bank Charges', interest: 'Interest Income', suspense: 'Suspense A/c' },
    brsStart: 'bank',
  };
  const fyNow = () => SBR.fyOf(SBR.today());
  function initial() {
    return {
      v: 1, profile: null, // {id,name,email,role}
      companies: [], // {id,name,gstin,address,fyStart}
      accounts: [], // {id,companyId,bank,name,masked,type,branch,ifsc,opening,ledgerName,currency,status:'Active'|'Archived'}
      sessions: {}, order: [], activeSessionId: null,
      ui: { companyId: null, accountId: null, fy: fyNow(), collapsed: false },
      settings: JSON.parse(JSON.stringify(SBR.DEFAULT_SETTINGS)), seenNotes: {},
    };
  }
  const Store = (SBR.Store = {
    state: initial(), listeners: new Set(), persist: { status: 'unknown', savedAt: null, error: null, bytes: 0 }, timer: null,
    get() { return Store.state; },
    set(fn) { Store.state = fn(Store.state); Store.emit(); Store.schedule(); },
    ver: 0,
    emit() { Store.ver++; Store.listeners.forEach((l) => l()); },
    sub(l) { Store.listeners.add(l); return () => Store.listeners.delete(l); },
    schedule() { clearTimeout(Store.timer); Store.timer = setTimeout(Store.save, 600); },
    serialize() { const st = Store.state; return JSON.stringify(Object.assign({}, st, { sessions: Object.fromEntries(Object.entries(st.sessions).map(([k, v]) => [k, SBR.dehydrate(v)])) })); },
    save() {
      try {
        const txt = Store.serialize(); Store.persist.bytes = txt.length;
        g.localStorage.setItem(KEY, txt); Store.persist = { status: 'ok', savedAt: new Date().toISOString(), error: null, bytes: txt.length };
      } catch (e) { Store.persist = { status: g.localStorage ? 'failed' : 'unavailable', savedAt: Store.persist.savedAt, error: e && e.message, bytes: Store.persist.bytes }; }
      Store.emit();
    },
    load() {
      try {
        const txt = g.localStorage.getItem(KEY);
        if (txt) { Store.state = Store.revive(JSON.parse(txt)); Store.persist.status = 'ok'; } else Store.persist.status = 'ok';
      } catch (e) { Store.persist.status = 'unavailable'; Store.persist.error = e && e.message; }
    },
    revive(st) {
      const base = initial(); const out = Object.assign(base, st);
      out.settings = Object.assign(JSON.parse(JSON.stringify(SBR.DEFAULT_SETTINGS)), st.settings || {});
      out.settings.match = Object.assign({}, SBR.DEFAULT_MATCH_CFG, (st.settings && st.settings.match) || {}); out.settings.match.rules = Object.assign({}, SBR.DEFAULT_MATCH_CFG.rules, ((st.settings && st.settings.match) || {}).rules || {});
      out.ui = Object.assign(base.ui, st.ui || {});
      Object.keys(out.sessions).forEach((k) => SBR.rehydrate(out.sessions[k]));
      return out;
    },
    reset() { try { g.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } Store.state = initial(); Store.emit(); },
  });
  Store.load();

  /* ---- actions ---- */
  const A = (SBR.act = {});
  A.setUI = (p) => Store.set((st) => Object.assign({}, st, { ui: Object.assign({}, st.ui, p) }));
  A.setSettings = (p) => Store.set((st) => Object.assign({}, st, { settings: Object.assign({}, st.settings, p) }));
  A.createProfile = (profile, company) => Store.set((st) => {
    const cid = SBR.uid('C');
    return Object.assign({}, st, { profile: Object.assign({ id: SBR.uid('U'), role: 'Owner' }, profile), companies: [Object.assign({ id: cid }, company)], ui: Object.assign({}, st.ui, { companyId: cid }) });
  });
  A.saveCompany = (c) => Store.set((st) => {
    const exists = st.companies.some((x) => x.id === c.id);
    const companies = exists ? st.companies.map((x) => (x.id === c.id ? Object.assign({}, x, c) : x)) : st.companies.concat([Object.assign({ id: SBR.uid('C') }, c)]);
    return Object.assign({}, st, { companies, ui: Object.assign({}, st.ui, { companyId: st.ui.companyId || companies[0].id }) });
  });
  A.saveAccount = (a) => Store.set((st) => {
    const exists = st.accounts.some((x) => x.id === a.id);
    const acc = exists ? st.accounts.map((x) => (x.id === a.id ? Object.assign({}, x, a) : x)) : st.accounts.concat([Object.assign({ id: SBR.uid('BA'), status: 'Active', currency: 'INR' }, a)]);
    const id = exists ? a.id : acc[acc.length - 1].id;
    return Object.assign({}, st, { accounts: acc, ui: Object.assign({}, st.ui, { accountId: st.ui.accountId || id }) });
  });
  A.archiveAccount = (id, archived) => Store.set((st) => Object.assign({}, st, { accounts: st.accounts.map((x) => (x.id === id ? Object.assign({}, x, { status: archived ? 'Archived' : 'Active' }) : x)) }));
  A.addSession = (s, activate) => Store.set((st) => Object.assign({}, st, { sessions: Object.assign({}, st.sessions, { [s.id]: s }), order: st.order.includes(s.id) ? st.order : [s.id].concat(st.order), activeSessionId: activate === false ? st.activeSessionId : s.id }));
  A.setActive = (id) => Store.set((st) => Object.assign({}, st, { activeSessionId: id }));
  // Copy-on-write update: fn mutates the clone.
  A.updateSession = (id, fn) => Store.set((st) => {
    const s0 = st.sessions[id]; if (!s0) return st;
    const s = Object.assign({}, s0, { matches: (s0.matches || []).map((m) => Object.assign({}, m)), classif: Object.assign({}, s0.classif), journals: Object.assign({}, s0.journals), exceptionState: Object.assign({}, s0.exceptionState), manualItems: (s0.manualItems || []).slice(), config: Object.assign({}, s0.config, { match: Object.assign({}, s0.config.match, { rules: Object.assign({}, s0.config.match.rules) }) }), mapping: Object.assign({}, s0.mapping), files: Object.assign({}, s0.files), pdfAck: Object.assign({}, s0.pdfAck) });
    fn(s);
    return Object.assign({}, st, { sessions: Object.assign({}, st.sessions, { [id]: s }) });
  });
  A.deleteSession = (id) => Store.set((st) => {
    const sessions = Object.assign({}, st.sessions); delete sessions[id];
    return Object.assign({}, st, { sessions, order: st.order.filter((x) => x !== id), activeSessionId: st.activeSessionId === id ? (st.order.filter((x) => x !== id)[0] || null) : st.activeSessionId });
  });
  // Create a revision (new draft) of a session; the original is preserved untouched.
  A.reviseSession = (id, user) => {
    const st = Store.get(); const o = st.sessions[id]; if (!o) return null;
    const c = JSON.parse(JSON.stringify(SBR.dehydrate(o)));
    c.id = SBR.uid('S'); c.parentId = o.id; c.rev = (o.rev || 1) + 1; c.status = 'Draft'; c.step = 6; c.createdAt = new Date().toISOString(); c.completedAt = null;
    SBR.rehydrate(c); SBR.log(c, 'Revision created', 'Revision ' + c.rev + ' created from ' + o.id + ' (' + o.status + '). The original session is unchanged.', user);
    A.addSession(c, true); return c.id;
  };
  A.importSessionFile = (obj) => {
    const s = obj.session || obj; if (!s || !s.files || !s.id) throw new Error('This file is not a Smart Bank Reconciliation session export.');
    const st = Store.get(); if (st.sessions[s.id]) s.id = SBR.uid('S');
    SBR.rehydrate(s); SBR.log(s, 'Session file loaded', 'Imported from a downloaded session file.');
    A.addSession(s, true); return s.id;
  };
  A.importBackup = (obj) => { if (!obj || obj.v !== 1 || !obj.sessions) throw new Error('Not a full backup file.'); Store.set(() => Store.revive(obj)); };
  A.notify = (msg, kind) => { SBR.toastFn && SBR.toastFn(msg, kind); };
})(typeof window !== 'undefined' ? window : globalThis);
