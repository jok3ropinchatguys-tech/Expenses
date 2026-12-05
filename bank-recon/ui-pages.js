/* Smart Bank Reconciliation — shell, dashboard, accounts, history, explorer, reports, settings. */
(function (g) {
  'use strict';
  const SBR = g.SBR; const UI = g.UI; const React = g.React; const html = UI.html;
  const { useState, useMemo, useEffect, useRef } = React;
  const { Icon, Btn, Card, Badge, Modal, Field, DataTable, FilterBar, Empty, Stat } = UI;
  const fm = SBR.fmtMoney; const fD = (d) => UI.fmtD(d);
  const userName = () => (SBR.Store.state.profile && SBR.Store.state.profile.name) || 'You';
  const ctxOf = () => ({ user: userName(), settings: SBR.Store.state.settings });
  const timeAgo = (iso) => { if (!iso) return '—'; const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : iso.slice(0, 10); };
  const sessLabel = (s) => (s.accountSnapshot && s.accountSnapshot.name ? s.accountSnapshot.name : 'Account') + ' · ' + fD(s.periodFrom) + ' – ' + fD(s.periodTo) + (s.rev > 1 ? ' · rev ' + s.rev : '') + (s.isSample ? ' · SAMPLE' : '');

  /* ============ Onboarding ============ */
  UI.Onboarding = function Onboarding() {
    const [f, setF] = useState({ name: '', email: '', company: '', gstin: '' });
    const ok = f.name.trim() && f.company.trim();
    return html`<${Modal} title="Create your account" footer=${html`<${Btn} kind="primary" disabled=${!ok} onClick=${() => SBR.act.createProfile({ name: f.name.trim(), email: f.email.trim() }, { name: f.company.trim(), gstin: f.gstin.trim(), address: '' })}>Create account & start</${Btn}>`}>
      <p className="muted">Welcome to <b>Smart Bank Reconciliation</b>. This creates a <b>local profile in this browser</b> — there is no server, login or password, and you should never enter bank credentials or OTPs anywhere in this app.</p>
      <div className="form-grid one"><${Field} label="Your name"><input className="inp" value=${f.name} onChange=${(e) => setF({ ...f, name: e.target.value })} autoFocus /></${Field}>
        <${Field} label="Email (optional)"><input className="inp" value=${f.email} onChange=${(e) => setF({ ...f, email: e.target.value })} /></${Field}>
        <${Field} label="Company name"><input className="inp" value=${f.company} onChange=${(e) => setF({ ...f, company: e.target.value })} /></${Field}>
        <${Field} label="GSTIN (optional)"><input className="inp" value=${f.gstin} onChange=${(e) => setF({ ...f, gstin: e.target.value })} /></${Field}></div></${Modal}>`;
  };

  /* ============ Shell ============ */
  const NAV = [['dashboard', 'Dashboard', 'dashboard'], ['new', 'New Reconciliation', 'plus'], ['history', 'Reconciliation History', 'history'], ['accounts', 'Bank Accounts', 'bank'], ['explorer', 'Transaction Explorer', 'search'], ['reports', 'Reports', 'report'], ['settings', 'Settings', 'settings']];
  UI.Shell = function Shell({ page, goto, children }) {
    const st = UI.useStore(); const [menu, setMenu] = useState(null); const col = st.ui.collapsed;
    const co = st.companies.find((c) => c.id === st.ui.companyId) || st.companies[0]; const accs = st.accounts.filter((a) => a.status === 'Active' && (!co || a.companyId === co.id));
    const sess = st.sessions[st.activeSessionId];
    const notes = useMemo(() => {
      const n = []; if (!sess) return n; const d = SBR.stats(sess);
      if (d.pendingSuggestions) n.push({ t: d.pendingSuggestions + ' suggested match(es) awaiting your decision', go: ['workspace', sess.id, 'matched'] });
      if (d.awaitingApproval) n.push({ t: d.awaitingApproval + ' automatic match(es) not yet approved', go: ['workspace', sess.id, 'matched'] });
      if (d.unclassified) n.push({ t: d.unclassified + ' reconciling item(s) unclassified', go: ['workspace', sess.id, 'bank'] });
      if (d.openExceptions) n.push({ t: d.openExceptions + ' open exception(s)', go: ['workspace', sess.id, 'exceptions'] });
      return n;
    }, [sess]);
    const p = SBR.Store.persist; const fys = []; for (let y = 2022; y <= new Date().getFullYear() + 1; y++) fys.push(y + '-' + String(y + 1).slice(2));
    return html`<div className=${'app' + (col ? ' collapsed' : '')} onClick=${() => menu && setMenu(null)}>
      <aside className="side"><div className="brand"><span className="logo">S</span><span className="brand-t">Smart Bank<br/>Reconciliation</span></div>
        <nav aria-label="Main">${NAV.map((n) => html`<button key=${n[0]} className=${'nav' + (page === n[0] || (page === 'workspace' && n[0] === 'history') ? ' on' : '')} onClick=${() => goto(n[0])} title=${n[1]}><${Icon} n=${n[2]} /><span className="nav-t">${n[1]}</span></button>`)}</nav>
        <div className="side-foot"><div className=${'stor ' + (p.status === 'ok' ? 'ok' : 'bad')} title=${p.status === 'ok' ? 'Data is saved in this browser only. Export session files for backup.' : 'Browser storage is unavailable or full: your work will be lost when this page closes. Download session files.'}><i></i><span className="nav-t">${p.status === 'ok' ? (p.savedAt ? 'Saved in browser ' + timeAgo(p.savedAt) : 'Browser storage on') : 'Not saved — export your session'}</span></div>
          <button className="nav" onClick=${() => SBR.act.setUI({ collapsed: !col })} title="Collapse sidebar"><${Icon} n="menu" /><span className="nav-t">Collapse</span></button></div></aside>
      <div className="main"><header className="top"><div className="top-l"><span className="chip" title="Financial year"><b>FY</b><select value=${st.ui.fy} onChange=${(e) => SBR.act.setUI({ fy: e.target.value })} aria-label="Financial year">${fys.map((f) => html`<option key=${f}>${f}</option>`)}</select></span>
        <span className="chip" title="Company"><${Icon} n="bank" s=${14} /><select value=${co ? co.id : ''} onChange=${(e) => SBR.act.setUI({ companyId: e.target.value })} aria-label="Company">${st.companies.length ? st.companies.map((c) => html`<option key=${c.id} value=${c.id}>${c.name}</option>`) : html`<option>No company</option>`}</select></span>
        <span className="chip" title="Bank account"><${Icon} n="link" s=${14} /><select value=${st.ui.accountId || ''} onChange=${(e) => SBR.act.setUI({ accountId: e.target.value })} aria-label="Bank account"><option value="">${accs.length ? 'All bank accounts' : 'No bank account'}</option>${accs.map((a) => html`<option key=${a.id} value=${a.id}>${a.name}</option>`)}</select></span></div>
        <div className="top-r"><div className="pop-wrap"><button className="icon-btn" aria-label="Notifications" onClick=${(e) => { e.stopPropagation(); setMenu(menu === 'n' ? null : 'n'); }}><${Icon} n="bell" />${notes.length ? html`<span className="dot">${notes.length}</span>` : null}</button>
          ${menu === 'n' ? html`<div className="pop" onClick=${(e) => e.stopPropagation()}><h4>Notifications</h4>${notes.length ? notes.map((n, i) => html`<button key=${i} className="pop-i" onClick=${() => { setMenu(null); goto(n.go[0], n.go[1], n.go[2]); }}>${n.t}</button>`) : html`<p className="muted sm">You are all caught up.</p>`}</div>` : null}</div>
          <div className="pop-wrap"><button className="avatar" aria-label="User profile" onClick=${(e) => { e.stopPropagation(); setMenu(menu === 'u' ? null : 'u'); }}>${(st.profile && st.profile.name ? st.profile.name[0] : 'U').toUpperCase()}</button>
          ${menu === 'u' ? html`<div className="pop" onClick=${(e) => e.stopPropagation()}><h4>${st.profile ? st.profile.name : 'Guest'}</h4><p className="muted sm">${st.profile ? (st.profile.role || 'Owner') + (st.profile.email ? ' · ' + st.profile.email : '') : ''}<br/>Local profile — stored only in this browser.</p><button className="pop-i" onClick=${() => { setMenu(null); goto('settings', null, 'company'); }}>Edit profile & company</button><button className="pop-i" onClick=${() => { setMenu(null); goto('settings', null, 'data'); }}>Backup & storage</button></div>` : null}</div></div></header>
        <main className="page">${children}</main></div></div>`;
  };

  /* ============ Dashboard ============ */
  const rangeFor = (k, fy, custom) => {
    const t = SBR.today(); const [y, m] = t.split('-').map(Number); const pad = (n) => String(n).padStart(2, '0'); const last = (yy, mm) => new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    if (k === 'month') return { from: y + '-' + pad(m) + '-01', to: y + '-' + pad(m) + '-' + last(y, m) };
    if (k === 'prev') { const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; return { from: py + '-' + pad(pm) + '-01', to: py + '-' + pad(pm) + '-' + last(py, pm) }; }
    if (k === 'fy') return SBR.fyRange(fy);
    if (k === 'custom') return { from: custom.from || '', to: custom.to || '' };
    return null;
  };
  UI.Dashboard = function Dashboard({ goto }) {
    const st = UI.useStore(); const ids = st.order.filter((id) => st.sessions[id]);
    const [sid, setSid] = useState(null); const [fk, setFk] = useState('all'); const [custom, setCustom] = useState({ from: '', to: '' });
    const cur = st.sessions[sid && st.sessions[sid] ? sid : st.activeSessionId && st.sessions[st.activeSessionId] ? st.activeSessionId : ids[0]];
    const range = rangeFor(fk, st.ui.fy, custom); const stats = useMemo(() => (cur ? SBR.stats(cur, range) : null), [cur, fk, custom, st.ui.fy]);
    const d = UI.useDerived(cur || null);
    const months = useMemo(() => { if (!stats) return []; const m = {}; const add = (t, matched) => { const k = t.date ? SBR.monthKey(t.date) : 'n/a'; m[k] = m[k] || { l: k === 'n/a' ? 'No date' : new Date(k + '-01T00:00:00Z').toLocaleString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' }), key: k, m: 0, u: 0 }; matched ? m[k].m++ : m[k].u++; }; stats.bankAll.forEach((t) => add(t, stats.matchedBankIds.has(t.id))); stats.bookAll.forEach((t) => add(t, stats.matchedBookIds.has(t.id))); return Object.values(m).sort((a, b) => a.key.localeCompare(b.key)); }, [stats]);
    const analysis = useMemo(() => { if (!cur || !d) return []; const cl0 = cur.classif || {}; const m = {}; d.um.bank.forEach((t) => { const k = 'Bank · ' + (cl0[t.id] && cl0[t.id].cls ? SBR.classLabel('bank', cl0[t.id].cls) : 'Unclassified'); m[k] = (m[k] || 0) + t.amt; }); d.um.book.forEach((t) => { const k = 'Book · ' + (cl0[t.id] && cl0[t.id].cls ? SBR.classLabel('book', cl0[t.id].cls) : 'Unclassified'); m[k] = (m[k] || 0) + t.amt; }); return Object.keys(m).map((k) => ({ l: k, v: m[k], c: k.endsWith('Unclassified') ? '#0F1B33' : '#F97316' })).sort((a, b) => b.v - a.v).slice(0, 7); }, [d, cur && cur.classif]);
    const loadSample = () => { const s = SBR.sampleSession('standard', { companyId: st.ui.companyId, companyName: (st.companies.find((c) => c.id === st.ui.companyId) || {}).name ? (st.companies.find((c) => c.id === st.ui.companyId).name) + ' — SAMPLE' : 'Sample Company (dummy data)' }); SBR.log(s, 'Sample data loaded', 'Built-in dummy data covering the 15 test scenarios. Not real financial information.', userName()); s.step = 6; SBR.act.addSession(s, true); setSid(s.id); UI.toast('Sample session loaded — clearly labelled as dummy data', 'ok'); };
    if (!cur) return html`<div><${PageHead} title="Dashboard" sub="Overview of your bank reconciliation." />
      <${Card}><${Empty} icon="dashboard" title="No reconciliation data yet" text="Nothing is shown here until you import a bank statement and a Tally ledger. No placeholder figures are displayed." action=${html`<div className="acts center"><${Btn} kind="primary" icon="plus" onClick=${() => goto('new')}>Start a new reconciliation</${Btn}><${Btn} icon="flask" onClick=${loadSample}>Load labelled sample data</${Btn}></div>`} /></${Card}>
      ${st.accounts.length === 0 ? html`<div className="banner info"><${Icon} n="info" s=${16} /> First, <button className="linkbtn" onClick=${() => goto('accounts')}>add a bank account</button> — no full account number is needed.</div>` : null}</div>`;
    const brs = d.brs; const cl = cur.classif || {};
    const donut = [{ l: 'Matched (bank)', v: stats.matchedBank, c: '#F97316' }, { l: 'Matched (book)', v: stats.matchedBook, c: '#FDBA74' }, { l: 'Unmatched (bank)', v: stats.unmatchedBank, c: '#0F1B33' }, { l: 'Unmatched (book)', v: stats.unmatchedBook, c: '#94A3B8' }];
    const lastBank = cur.files.bank, lastBook = cur.files.book; const recent = (cur.audit || []).slice(-6).reverse();
    const pend = [stats.pendingSuggestions && stats.pendingSuggestions + ' suggested matches to decide', stats.awaitingApproval && stats.awaitingApproval + ' automatic matches to approve', stats.unclassified && stats.unclassified + ' unclassified reconciling items', stats.openExceptions && stats.openExceptions + ' open exceptions'].filter(Boolean);
    return html`<div><${PageHead} title="Dashboard" sub=${sessLabel(cur)} right=${html`<div className="acts"><select className="inp" value=${cur.id} onChange=${(e) => { setSid(e.target.value); SBR.act.setActive(e.target.value); }} aria-label="Reconciliation">${ids.map((i) => html`<option key=${i} value=${i}>${sessLabel(st.sessions[i])}</option>`)}</select>
        <div className="seg">${[['all', 'Session period'], ['month', 'Current month'], ['prev', 'Previous month'], ['fy', 'Current FY'], ['custom', 'Custom']].map((o) => html`<button key=${o[0]} className=${fk === o[0] ? 'on' : ''} onClick=${() => setFk(o[0])}>${o[1]}</button>`)}</div>
        ${fk === 'custom' ? html`<input type="date" className="inp" value=${custom.from} onChange=${(e) => setCustom({ ...custom, from: e.target.value })} /><input type="date" className="inp" value=${custom.to} onChange=${(e) => setCustom({ ...custom, to: e.target.value })} />` : null}</div>`} />
      ${cur.isSample ? html`<div className="banner warn"><${Icon} n="flask" s=${16} /> You are viewing <b>sample / dummy data</b>. Start a new reconciliation to use your own files.</div>` : null}
      ${range && stats.bankTotal + stats.bookTotal === 0 ? html`<div className="banner info"><${Icon} n="info" s=${16} /> No transactions of this reconciliation fall in the selected date range.</div>` : null}
      <div className="bento stats7">
        <${Stat} label="Total Bank Transactions" value=${stats.bankTotal} icon="bank" /><${Stat} label="Total Book Transactions" value=${stats.bookTotal} icon="file" />
        <${Stat} label="Matched Transactions" value=${stats.matchedPairs} sub=${stats.matchedBank + ' bank · ' + stats.matchedBook + ' book entries'} tone="good" />
        <${Stat} label="Unmatched Bank" value=${stats.unmatchedBank} tone=${stats.unmatchedBank ? 'warn' : ''} onClick=${() => goto('workspace', cur.id, 'bank')} /><${Stat} label="Unmatched Book" value=${stats.unmatchedBook} tone=${stats.unmatchedBook ? 'warn' : ''} onClick=${() => goto('workspace', cur.id, 'book')} />
        <${Stat} label="Amount Difference" value=${'₹' + fm(brs.difference)} sub=${brs.status} tone=${brs.difference ? 'bad' : 'good'} onClick=${() => goto('workspace', cur.id, 'brs')} /><${Stat} label="Completion" value=${stats.completion + '%'} sub="of entries matched" tone="good" /></div>
      <div className="bento charts">
        <${Card} title="Matched vs unmatched" sub="Entries on both sides"><${UI.Donut} parts=${donut} center=${stats.completion + '%'} sub="matched" /></${Card}>
        <${Card} title="Monthly reconciliation trend" sub="Entries by transaction month"><${UI.StackBars} data=${months} keys=${['m', 'u']} colors=${['#F97316', '#0F1B33']} labels=${['Matched', 'Unmatched']} /></${Card}>
        <${Card} title="Bank balance vs book balance" sub="Closing balances (₹)"><${UI.HBars} data=${[{ l: 'Bank statement', v: brs.stmtClosing, c: '#0F1B33' }, { l: 'Books (Tally)', v: brs.bookClosing, c: '#F97316' }, { l: 'Difference', v: brs.stmtClosing - brs.bookClosing, c: '#94A3B8' }]} fmt=${fm} />
          <p className="muted sm">Difference before reconciling items. After reconciling items, the arithmetic difference is ₹${fm(brs.difference)}.</p></${Card}>
        <${Card} title="Unmatched transaction analysis" sub="Value by classification (₹)"><${UI.HBars} data=${analysis} fmt=${fm} /></${Card}></div>
      <div className="bento recent">
        <${Card} title="Recent activity"><ul className="act-list">
          <li><span>Latest reconciliation</span><b>${sessLabel(cur)}</b><em>${cur.status} · ${timeAgo(cur.processedAt || cur.createdAt)}</em></li>
          <li><span>Last uploaded statement</span><b>${lastBank ? lastBank.name : '—'}</b><em>${lastBank ? timeAgo(lastBank.uploadedAt) : ''}</em></li>
          <li><span>Last uploaded Tally ledger</span><b>${lastBook ? lastBook.name : '—'}</b><em>${lastBook ? timeAgo(lastBook.uploadedAt) : ''}</em></li>
          <li><span>Pending</span><b>${pend.length ? pend.join(' · ') : 'Nothing pending'}</b><em></em></li></ul>
          <${Btn} sm onClick=${() => goto(cur.status === 'Completed' ? 'workspace' : 'new', cur.id)}>${cur.status === 'Completed' ? 'Open reconciliation' : 'Continue reconciliation'}</${Btn}></${Card}>
        <${Card} title="Recent matching activity">${recent.length ? html`<ul className="act-list">${recent.map((a) => html`<li key=${a.id}><span>${a.ts.slice(5, 16).replace('T', ' ')}</span><b>${a.action}</b><em className="clip">${a.detail}</em></li>`)}</ul>` : html`<p className="muted">No activity yet.</p>`}</${Card}></div></div>`;
  };
  function PageHead({ title, sub, right }) { return html`<div className="page-h"><div><h1>${title}</h1>${sub ? html`<p className="muted">${sub}</p>` : null}</div><div>${right}</div></div>`; }
  UI.PageHead = PageHead;

  /* ============ Bank accounts ============ */
  const maskAcc = (v) => { v = (v || '').trim(); const dig = v.replace(/\D/g, ''); if (/^\d{8,}$/.test(v.replace(/[\s-]/g, ''))) return 'XXXX' + dig.slice(-4); return v.slice(0, 20); };
  UI.Accounts = function Accounts({ goto }) {
    const st = UI.useStore(); const [edit, setEdit] = useState(null); const [showArch, setShowArch] = useState(false);
    const list = st.accounts.filter((a) => showArch || a.status === 'Active');
    return html`<div><${PageHead} title="Bank Accounts" sub="Multiple accounts per company. Full account numbers are never required — use a masked or custom identifier." right=${html`<${Btn} kind="primary" icon="plus" onClick=${() => setEdit({ companyId: st.ui.companyId || (st.companies[0] || {}).id, bank: '', name: '', masked: '', type: 'Current', branch: '', ifsc: '', opening: 0, ledgerName: '', currency: 'INR', status: 'Active' })}>Add bank account</${Btn}>`} />
      <${Card} pad=${false} right=${html`<label className="chk-l"><input type="checkbox" checked=${showArch} onChange=${(e) => setShowArch(e.target.checked)} /> Show archived</label>`}>
        <${DataTable} rowKey=${(a) => a.id} rows=${list} empty="No bank accounts yet. Add one to start reconciling." cols=${[
          { key: 'name', label: 'Account', render: (a) => html`<b>${a.name}</b><div className="muted sm">${a.bank}${a.branch ? ' · ' + a.branch : ''}</div>` }, { key: 'masked', label: 'Identifier' }, { key: 'type', label: 'Type' }, { key: 'ifsc', label: 'IFSC' },
          { key: 'opening', label: 'Opening balance', align: 'right', render: (a) => fm(a.opening) }, { key: 'ledgerName', label: 'Tally ledger' }, { key: 'currency', label: 'Currency' },
          { key: 'status', label: 'Status', render: (a) => html`<${Badge} tone=${a.status === 'Active' ? 'green' : 'grey'}>${a.status}</${Badge}>${st.settings.defaultAccountId === a.id ? html` <${Badge} tone="orange">default</${Badge}>` : null}` },
          { key: 'act', label: 'Actions', sortable: false, render: (a) => html`<div className="acts"><${Btn} sm kind="primary" disabled=${a.status !== 'Active'} onClick=${() => { SBR.act.setUI({ accountId: a.id, companyId: a.companyId }); goto('new'); }}>Reconcile</${Btn}><${Btn} sm icon="edit" onClick=${() => setEdit(a)}>Edit</${Btn}><${Btn} sm icon="archive" onClick=${() => { SBR.act.archiveAccount(a.id, a.status === 'Active'); UI.toast(a.status === 'Active' ? 'Account archived' : 'Account restored', 'ok'); }}>${a.status === 'Active' ? 'Archive' : 'Restore'}</${Btn}><${Btn} sm onClick=${() => { SBR.act.setSettings({ defaultAccountId: a.id }); SBR.act.setUI({ accountId: a.id }); }}>Select</${Btn}></div>` }]} /></${Card}>
      ${edit ? html`<${AccountForm} a=${edit} companies=${st.companies} onClose=${() => setEdit(null)} />` : null}</div>`;
  };
  function AccountForm({ a, companies, onClose }) {
    const [f, setF] = useState(a); const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const ifscBad = f.ifsc && !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(f.ifsc.trim());
    const ok = f.bank.trim() && f.name.trim() && f.companyId;
    return html`<${Modal} title=${a.id ? 'Edit bank account' : 'Add bank account'} onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Cancel</${Btn}><${Btn} kind="primary" disabled=${!ok} onClick=${() => { SBR.act.saveAccount(Object.assign({}, f, { masked: maskAcc(f.masked), ifsc: (f.ifsc || '').toUpperCase().trim(), ledgerName: f.ledgerName.trim() || f.name.trim() })); UI.toast('Bank account saved', 'ok'); onClose(); }}>Save account</${Btn}>`}>
      <div className="form-grid"><${Field} label="Company"><select className="inp" value=${f.companyId} onChange=${set('companyId')}>${companies.map((c) => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select></${Field}>
        <${Field} label="Bank name"><input className="inp" value=${f.bank} onChange=${set('bank')} placeholder="e.g. HDFC Bank" /></${Field}>
        <${Field} label="Account display name"><input className="inp" value=${f.name} onChange=${set('name')} placeholder="e.g. HDFC Current A/c" /></${Field}>
        <${Field} label="Account identifier (masked)" hint="Type only the last 4 digits or a nickname. Anything that looks like a full number is auto-masked."><input className="inp" value=${f.masked} onChange=${set('masked')} placeholder="XXXX1234" /></${Field}>
        <${Field} label="Account type"><select className="inp" value=${f.type} onChange=${set('type')}>${['Current', 'Savings', 'Overdraft / CC', 'Other'].map((t) => html`<option key=${t}>${t}</option>`)}</select></${Field}>
        <${Field} label="Branch"><input className="inp" value=${f.branch} onChange=${set('branch')} /></${Field}>
        <${Field} label="IFSC" hint=${ifscBad ? 'Format looks unusual (e.g. HDFC0001234)' : ''}><input className=${'inp' + (ifscBad ? ' bad' : '')} value=${f.ifsc} onChange=${set('ifsc')} /></${Field}>
        <${Field} label="Opening balance (₹)"><${UI.MoneyInput} value=${f.opening} onChange=${(v) => setF({ ...f, opening: v })} /></${Field}>
        <${Field} label="Ledger name in Tally"><input className="inp" value=${f.ledgerName} onChange=${set('ledgerName')} placeholder="Exactly as in Tally" /></${Field}>
        <${Field} label="Currency"><select className="inp" value=${f.currency} onChange=${set('currency')}><option>INR</option></select></${Field}>
        <${Field} label="Status"><select className="inp" value=${f.status} onChange=${set('status')}><option>Active</option><option>Archived</option></select></${Field}></div>
      <p className="muted sm"><${Icon} n="lock" s=${13} /> Never enter internet-banking passwords, OTPs or full account numbers.</p></${Modal}>`;
  }

  /* ============ History ============ */
  UI.History = function History({ goto }) {
    const st = UI.useStore(); const [sel, setSel] = useState(new Set()); const [rep, setRep] = useState(null); const [cmp, setCmp] = useState(false); const [del, setDel] = useState(null); const fileRef = useRef(null);
    const rows = st.order.map((id) => st.sessions[id]).filter(Boolean).map((s) => { const x = SBR.stats(s); return { s, id: s.id, x, acct: (s.accountSnapshot && s.accountSnapshot.name) || '', period: s.periodFrom, files: [(s.files.bank || {}).name, (s.files.book || {}).name].filter(Boolean).join(' + '), matched: x.matchedPairs, unmatched: x.unmatchedBank + x.unmatchedBook, diff: x.difference, proc: s.processedAt || s.createdAt, status: s.status }; });
    const exportSession = async (s) => { const blob = new Blob([JSON.stringify({ app: 'Smart Bank Reconciliation', exportedAt: new Date().toISOString(), session: SBR.dehydrate(s) })], { type: 'application/json' }); await UI.download('SBR_session_' + s.id + '.json', blob); };
    const cols = [
      { key: 'id', label: 'Session ID', render: (r) => html`<b>${r.id}</b>${r.s.isSample ? html` <${Badge} tone="orange">SAMPLE</${Badge}>` : null}${r.s.parentId ? html`<div className="muted sm">revision of ${r.s.parentId}</div>` : null}` },
      { key: 'acct', label: 'Bank account' }, { key: 'fy', label: 'FY', render: (r) => r.s.fy }, { key: 'period', label: 'Period', render: (r) => fD(r.s.periodFrom) + ' – ' + fD(r.s.periodTo) },
      { key: 'files', label: 'Imported files', w: 200, render: (r) => html`<span className="clip" title=${r.files}>${r.files}</span>` },
      { key: 'bankN', label: 'Bank txns', align: 'right', render: (r) => r.x.bankTotal, sort: (r) => r.x.bankTotal }, { key: 'bookN', label: 'Book txns', align: 'right', render: (r) => r.x.bookTotal, sort: (r) => r.x.bookTotal },
      { key: 'matched', label: 'Matched', align: 'right' }, { key: 'unmatched', label: 'Unmatched', align: 'right' }, { key: 'diff', label: 'Difference', align: 'right', render: (r) => fm(r.diff) },
      { key: 'proc', label: 'Processed', render: (r) => r.proc.slice(0, 10) + ' ' + r.proc.slice(11, 16) },
      { key: 'status', label: 'Status', render: (r) => html`<${Badge} tone=${r.status === 'Completed' ? 'green' : r.status === 'In Review' ? 'amber' : 'grey'}>${r.status}</${Badge}> <span className="muted sm">rev ${r.s.rev}</span>` },
      { key: 'act', label: 'Actions', sortable: false, stop: true, render: (r) => html`<div className="acts"><${Btn} sm onClick=${() => goto('workspace', r.id, 'matched')}>View</${Btn}>${r.s.status !== 'Completed' ? html`<${Btn} sm kind="primary" onClick=${() => goto('new', r.id)}>Continue</${Btn}>` : html`<${Btn} sm kind="navy" onClick=${() => { const id = SBR.act.reviseSession(r.id, userName()); if (id) { UI.toast('Revision ' + SBR.Store.state.sessions[id].rev + ' created', 'ok'); goto('workspace', id, 'matched'); } }}>Revise</${Btn}>`}<${Btn} sm icon="download" onClick=${() => setRep(r.s)}>Reports</${Btn}><${Btn} sm onClick=${() => goto('workspace', r.id, 'audit')}>Decisions</${Btn}><${Btn} sm onClick=${() => exportSession(r.s)} title="Download session file">.json</${Btn}>${r.s.status !== 'Completed' ? html`<${Btn} sm icon="trash" onClick=${() => setDel(r.s)} title="Delete draft"></${Btn}>` : null}</div>` }];
    const chosen = rows.filter((r) => sel.has(r.id));
    return html`<div><${PageHead} title="Reconciliation History" sub="Completed reconciliations are never overwritten — changes create a new revision." right=${html`<div className="acts"><input ref=${fileRef} type="file" accept=".json" style=${{ display: 'none' }} onChange=${async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const obj = JSON.parse(await f.text()); const id = SBR.act.importSessionFile(obj); UI.toast('Session loaded', 'ok'); goto('workspace', id, 'matched'); } catch (err) { UI.toast('Could not load: ' + err.message, 'err'); } }} />
        <${Btn} icon="upload" onClick=${() => fileRef.current.click()}>Load session file</${Btn}><${Btn} icon="split" disabled=${chosen.length !== 2} onClick=${() => setCmp(true)} title="Select exactly two sessions">Compare periods</${Btn}><${Btn} kind="primary" icon="plus" onClick=${() => goto('new')}>New reconciliation</${Btn}></div>`} />
      <${Card} pad=${false}><${DataTable} cols=${cols} rows=${rows} rowKey=${(r) => r.id} selectable selected=${sel} onSelect=${setSel} defaultSort=${{ key: 'proc', dir: 'desc' }} pageSize=${10} empty="No reconciliations stored yet." /></${Card}>
      ${rep ? html`<${ReportsModal} s=${rep} onClose=${() => setRep(null)} />` : null}
      ${cmp ? html`<${Compare} a=${chosen[0]} b=${chosen[1]} onClose=${() => setCmp(false)} />` : null}
      ${del ? html`<${UI.Confirm} title="Delete reconciliation" text=${'Delete ' + del.id + ' permanently from this browser? Download a session file first if you may need it.'} yes="Delete" onNo=${() => setDel(null)} onYes=${() => { SBR.act.deleteSession(del.id); setSel(new Set()); setDel(null); }} />` : null}</div>`;
  };
  function Compare({ a, b, onClose }) {
    const row = (l, f) => html`<tr><td>${l}</td><td className="r num">${f(a)}</td><td className="r num">${f(b)}</td></tr>`;
    return html`<${Modal} title="Compare reconciliation periods" onClose=${onClose} wide><table className="tbl"><thead><tr><th>Metric</th><th className="r">${fD(a.s.periodFrom)} – ${fD(a.s.periodTo)}<div className="muted sm">${a.id}</div></th><th className="r">${fD(b.s.periodFrom)} – ${fD(b.s.periodTo)}<div className="muted sm">${b.id}</div></th></tr></thead><tbody>
      ${row('Bank transactions', (r) => r.x.bankTotal)}${row('Book transactions', (r) => r.x.bookTotal)}${row('Matched entries (bank + book)', (r) => r.x.matchedBank + r.x.matchedBook)}${row('Unmatched bank', (r) => r.x.unmatchedBank)}${row('Unmatched book', (r) => r.x.unmatchedBook)}${row('Completion %', (r) => r.x.completion + '%')}${row('Closing balance — bank', (r) => fm(SBR.buildBRS(r.s).stmtClosing))}${row('Closing balance — books', (r) => fm(SBR.buildBRS(r.s).bookClosing))}${row('BRS difference', (r) => fm(r.diff))}${row('Open exceptions', (r) => r.x.openExceptions)}${row('Status', (r) => SBR.buildBRS(r.s).status)}</tbody></table></${Modal}>`;
  }

  /* ============ Reports ============ */
  function ReportsModal({ s, onClose }) { return html`<${Modal} title=${'Reports — ' + sessLabel(s)} onClose=${onClose} wide><${ReportGrid} s=${s} /></${Modal}>`; }
  function ReportGrid({ s }) {
    const [busy, setBusy] = useState('');
    const go = async (key, fmt) => { setBusy(key + fmt); try { const r = await SBR.exportReport(s, key, fmt, ctxOf()); if (r.ok) UI.toast('Saved ' + r.filename, 'ok'); else if (r.cancelled) UI.toast('Download cancelled', 'warn'); else UI.toast('Export failed: ' + (r.error || ''), 'err'); } catch (e) { UI.toast('Export failed: ' + e.message, 'err'); console.error(e); } setBusy(''); };
    return html`<div className="rep-grid">${SBR.REPORTS.map((r) => html`<div key=${r.key} className="rep"><h4>${r.title}</h4><p className="muted sm">${r.desc}</p><div className="acts">${['xlsx', 'pdf', 'csv'].map((f) => html`<${Btn} key=${f} sm icon="download" disabled=${!!busy} onClick=${() => go(r.key, f)} data-testid=${'rep-' + r.key + '-' + f}>${busy === r.key + f ? '…' : f === 'xlsx' ? 'Excel' : f.toUpperCase()}</${Btn}>`)}</div></div>`)}</div>`;
  }
  UI.Reports = function Reports({ goto }) {
    const st = UI.useStore(); const ids = st.order.filter((i) => st.sessions[i]); const [sid, setSid] = useState(st.activeSessionId); const s = st.sessions[sid] || st.sessions[ids[0]];
    if (!s) return html`<div><${PageHead} title="Reports" /><${Card}><${Empty} icon="report" title="No reconciliation to report on" text="Run a reconciliation first. Reports include company, account, period, generated date, summary totals and transaction details." action=${html`<${Btn} kind="primary" onClick=${() => goto('new')}>New reconciliation</${Btn}>`} /></${Card}></div>`;
    const noSave = !SBR.Store.persist || SBR.Store.persist.status !== 'ok';
    return html`<div><${PageHead} title="Reports" sub="Excel (formatted, multi-sheet), CSV and PDF." right=${html`<select className="inp" value=${s.id} onChange=${(e) => setSid(e.target.value)}>${ids.map((i) => html`<option key=${i} value=${i}>${sessLabel(st.sessions[i])}</option>`)}</select>`} />
      ${s.isSample ? html`<div className="banner warn"><${Icon} n="flask" s=${16} /> Reports for sample data are stamped “SAMPLE / DUMMY DATA”.</div>` : null}
      ${noSave ? html`<div className="banner warn"><${Icon} n="alert" s=${16} /> Browser storage is unavailable — download a session file from History to avoid losing work.</div>` : null}
      <${ReportGrid} s=${s} /></div>`;
  };

  /* ============ Transaction explorer ============ */
  UI.Explorer = function Explorer({ goto }) {
    const st = UI.useStore(); const ids = st.order.filter((i) => st.sessions[i]); const [sid, setSid] = useState(st.activeSessionId); const [src, setSrc] = useState('all'); const [f, setF] = useState(UI.emptyFilter());
    const s = st.sessions[sid] || st.sessions[ids[0]];
    const d = UI.useDerived(s || null);
    const rows = useMemo(() => { if (!s) return []; const mk = (t) => { const m = d.sm[t.source][t.id]; const status = t.excluded ? 'Excluded' : m ? (SBR.isActiveMatch(m) ? 'Matched' : 'Suggested') : 'Unmatched'; return { t, id: t.id, src: t.source, date: t.date, desc: t.desc, ref: t.ref, vno: t.voucherNo, amt: t.amt, dir: t.dir, status, m }; }; const all = (src !== 'book' ? s.bankTxns.map(mk) : []).concat(src !== 'bank' ? s.bookTxns.map(mk) : []); return all.filter((r) => UI.passFilter(f, r) && (!f.status || r.status === f.status)); }, [s, d, src, f]);
    if (!s) return html`<div><${PageHead} title="Transaction Explorer" /><${Card}><${Empty} icon="search" title="No transactions to explore" text="Import a statement and ledger to browse every transaction here." action=${html`<${Btn} kind="primary" onClick=${() => goto('new')}>New reconciliation</${Btn}>`} /></${Card}></div>`;
    const csv = () => { const lines = [['Source', 'Row', 'Date', 'Narration', 'Reference', 'Voucher', 'Type', 'Amount', 'Status']].concat(rows.map((r) => [r.src, r.t.rowNo, r.date || r.t.dateRaw, r.desc, r.ref, r.vno, r.dir === 'in' ? 'In' : 'Out', (r.amt / 100).toFixed(2), r.status])); const q = (x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; UI.download('SBR_transactions.csv', new Blob(['﻿' + lines.map((l) => l.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); };
    return html`<div><${PageHead} title="Transaction Explorer" sub="Every imported transaction exactly as read, with its reconciliation status." right=${html`<div className="acts"><select className="inp" value=${s.id} onChange=${(e) => setSid(e.target.value)}>${ids.map((i) => html`<option key=${i} value=${i}>${sessLabel(st.sessions[i])}</option>`)}</select><div className="seg">${[['all', 'Both'], ['bank', 'Bank'], ['book', 'Book']].map((o) => html`<button key=${o[0]} className=${src === o[0] ? 'on' : ''} onClick=${() => setSrc(o[0])}>${o[1]}</button>`)}</div><${Btn} icon="download" onClick=${csv}>CSV</${Btn}></div>`} />
      <${Card} pad=${false}><div className="card-b tight"><${FilterBar} f=${f} setF=${setF} showStatus statuses=${[['Matched', 'Matched'], ['Suggested', 'Suggested'], ['Unmatched', 'Unmatched'], ['Excluded', 'Excluded']]} /></div>
        <${DataTable} rows=${rows} rowKey=${(r) => r.id} defaultSort=${{ key: 'date', dir: 'asc' }} cols=${[
          { key: 'src', label: 'Source', render: (r) => (r.src === 'bank' ? 'Bank' : 'Book') }, { key: 'row', label: 'Row', render: (r) => r.t.rowNo, sort: (r) => r.t.rowNo, align: 'right' }, { key: 'date', label: 'Date', render: (r) => r.date ? fD(r.date) : html`<${Badge} tone="red">${r.t.dateRaw || 'blank'}</${Badge}>` },
          { key: 'desc', label: 'Narration', w: 280, render: (r) => html`<span className="clip" title=${r.desc}>${r.desc}</span>` }, { key: 'ref', label: 'Reference / voucher', render: (r) => r.ref || r.vno }, { key: 'dir', label: 'Type', render: (r) => (r.dir === 'in' ? 'Receipt/Cr' : 'Payment/Dr') },
          { key: 'amt', label: 'Amount', align: 'right', render: (r) => (r.t.excluded ? '—' : amt(r)) }, { key: 'status', label: 'Status', render: (r) => html`<${Badge} tone=${r.status === 'Matched' ? 'green' : r.status === 'Suggested' ? 'orange' : r.status === 'Excluded' ? 'red' : 'amber'} title=${r.t.issues.join(', ')}>${r.status}</${Badge}>` }]} /></${Card}></div>`;
    function amt(r) { return html`<span className=${r.dir === 'in' ? 'pos' : 'neg'}>${(r.dir === 'in' ? '+' : '−') + fm(r.amt)}</span>`; }
  };

  /* ============ Settings ============ */
  UI.Settings = function Settings({ goto, initialTab }) {
    const st = UI.useStore(); const [tab, setTab] = useState(initialTab || 'general'); useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
    const S = st.settings; const M = S.match; const set = (p) => SBR.act.setSettings(p); const setM = (p) => set({ match: Object.assign({}, M, p) });
    const tabs = [['general', 'General'], ['company', 'Company & profile'], ['matching', 'Matching'], ['ledgers', 'Conventions & ledgers'], ['data', 'Data & storage'], ['tests', 'Test suite']];
    return html`<div><${PageHead} title="Settings" /><div className="tabs">${tabs.map((t) => html`<button key=${t[0]} className=${'tab' + (tab === t[0] ? ' on' : '')} onClick=${() => setTab(t[0])}>${t[1]}</button>`)}</div>
      ${tab === 'general' ? html`<${Card} title="General"><div className="form-grid">
        <${Field} label="Default currency"><select className="inp" value=${S.currency} onChange=${(e) => set({ currency: e.target.value })}><option>INR</option></select></${Field}>
        <${Field} label="Date format"><select className="inp" value=${S.dateFormat} onChange=${(e) => set({ dateFormat: e.target.value })}><option>DD-MM-YYYY</option><option>MM-DD-YYYY</option><option>YYYY-MM-DD</option></select></${Field}>
        <${Field} label="Financial year"><select className="inp" value=${st.ui.fy} onChange=${(e) => SBR.act.setUI({ fy: e.target.value })}>${[2023, 2024, 2025, 2026, 2027].map((y) => html`<option key=${y}>${y + '-' + String(y + 1).slice(2)}</option>`)}</select></${Field}>
        <${Field} label="Default bank account"><select className="inp" value=${S.defaultAccountId || ''} onChange=${(e) => set({ defaultAccountId: e.target.value || null })}><option value="">None</option>${st.accounts.filter((a) => a.status === 'Active').map((a) => html`<option key=${a.id} value=${a.id}>${a.name}</option>`)}</select></${Field}>
        <${Field} label="Preferred report format"><select className="inp" value=${S.reportFormat} onChange=${(e) => set({ reportFormat: e.target.value })}><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF</option><option value="csv">CSV</option></select></${Field}>
        <${Field} label="BRS starts from"><select className="inp" value=${S.brsStart} onChange=${(e) => set({ brsStart: e.target.value })}><option value="bank">Balance as per bank statement</option><option value="book">Balance as per cash book</option></select></${Field}></div></${Card}>` : null}
      ${tab === 'company' ? html`<${CompanySettings} st=${st} />` : null}
      ${tab === 'matching' ? html`<${Card} title="Matching defaults" sub="Applied to new reconciliations. Each reconciliation keeps its own copy and can be tuned in Step 5."><div className="form-grid">
        <${Field} label="Date tolerance (days ±)"><input className="inp" type="number" min="0" max="30" value=${M.dateTol} onChange=${(e) => setM({ dateTol: Math.max(0, Math.min(30, +e.target.value || 0)) })} /></${Field}>
        <${Field} label="Reference match: max date gap (days)"><input className="inp" type="number" min="0" max="365" value=${M.refDateMax} onChange=${(e) => setM({ refDateMax: +e.target.value || 0 })} /></${Field}>
        <${Field} label=${'High confidence threshold (score ≥ ' + M.highMin + ')'}><input type="range" min="60" max="100" value=${M.highMin} onChange=${(e) => setM({ highMin: +e.target.value })} /></${Field}>
        <${Field} label=${'Medium confidence threshold (score ≥ ' + M.medMin + ')'}><input type="range" min="30" max="80" value=${M.medMin} onChange=${(e) => setM({ medMin: Math.min(+e.target.value, M.highMin - 5) })} /></${Field}>
        <${Field} label=${'Narration similarity threshold (' + Math.round(M.narrThreshold * 100) + '%)'}><input type="range" min="0.2" max="0.9" step="0.05" value=${M.narrThreshold} onChange=${(e) => setM({ narrThreshold: +e.target.value })} /></${Field}>
        <${Field} label="Auto-accept at or above"><select className="inp" value=${M.autoMin} onChange=${(e) => setM({ autoMin: e.target.value })}><option>High</option><option>Medium</option></select></${Field}>
        <${Field} label="Split matching window (days)"><input className="inp" type="number" min="0" max="60" value=${M.splitWindow} onChange=${(e) => setM({ splitWindow: +e.target.value || 0 })} /></${Field}></div>
        <div className="rules">${[['exact', 'Rule 1 · Exact (amount + date + reference)'], ['amountRef', 'Rule 2 · Amount + reference'], ['amountDate', 'Rule 3 · Amount + date'], ['narrationOnly', 'Rule 4 · Narration suggestions (never auto-reconciled)'], ['partial', 'Rule 6 · Partial-match flags'], ['multi', 'Rule 7 · Aggregation suggestions']].map((r) => html`<label key=${r[0]} className="chk-l"><input type="checkbox" checked=${!!M.rules[r[0]]} onChange=${(e) => setM({ rules: Object.assign({}, M.rules, { [r[0]]: e.target.checked }) })} /> ${r[1]}</label>`)}</div>
        <p className="muted sm">Confidence scoring: reference +60 · date same day +35 (−6 per day within tolerance) · narration support +25 · unique candidate +15 · conflicting references −30. It indicates how much review a match needs; it is not proof.</p></${Card}>` : null}
      ${tab === 'ledgers' ? html`<${Card} title="Debit / credit conventions & Tally ledger mapping"><div className="form-grid">
        <${Field} label="Tally debit means" hint="Applies to new reconciliations (changeable per reconciliation in Step 3)"><select className="inp" value=${S.bookDebitIsReceipt ? 'dr' : 'cr'} onChange=${(e) => set({ bookDebitIsReceipt: e.target.value === 'dr' })}><option value="dr">Receipt into bank (standard for a bank ledger)</option><option value="cr">Payment out of bank (reversed)</option></select></${Field}>
        <${Field} label="Ledger for bank charges"><input className="inp" value=${S.ledgers.charges} onChange=${(e) => set({ ledgers: { ...S.ledgers, charges: e.target.value } })} /></${Field}>
        <${Field} label="Ledger for interest income"><input className="inp" value=${S.ledgers.interest} onChange=${(e) => set({ ledgers: { ...S.ledgers, interest: e.target.value } })} /></${Field}>
        <${Field} label="Suspense / to-be-identified ledger"><input className="inp" value=${S.ledgers.suspense} onChange=${(e) => set({ ledgers: { ...S.ledgers, suspense: e.target.value } })} /></${Field}></div>
        <p className="muted sm">The bank ledger name per account is set under Bank Accounts → “Ledger name in Tally”. Journal entries are suggestions only; nothing is ever posted automatically.</p></${Card}>` : null}
      ${tab === 'data' ? html`<${DataSettings} st=${st} />` : null}
      ${tab === 'tests' ? html`<${TestSuite} />` : null}</div>`;
  };
  function CompanySettings({ st }) {
    const co = st.companies.find((c) => c.id === st.ui.companyId) || st.companies[0] || {}; const [f, setF] = useState({ name: co.name || '', gstin: co.gstin || '', address: co.address || '' }); const [p, setP] = useState({ name: (st.profile || {}).name || '', email: (st.profile || {}).email || '' });
    return html`<div className="grid2"><${Card} title="Company details"><div className="form-grid one"><${Field} label="Company name"><input className="inp" value=${f.name} onChange=${(e) => setF({ ...f, name: e.target.value })} /></${Field}><${Field} label="GSTIN"><input className="inp" value=${f.gstin} onChange=${(e) => setF({ ...f, gstin: e.target.value })} /></${Field}><${Field} label="Address"><textarea className="inp" rows="2" value=${f.address} onChange=${(e) => setF({ ...f, address: e.target.value })}></textarea></${Field}></div>
      <div className="acts"><${Btn} kind="primary" disabled=${!f.name.trim()} onClick=${() => { SBR.act.saveCompany(Object.assign({ id: co.id }, f)); UI.toast('Company saved', 'ok'); }}>Save company</${Btn}><${Btn} onClick=${() => { SBR.act.saveCompany(Object.assign({}, { name: 'New company', gstin: '', address: '' })); UI.toast('Company added — rename it above', 'ok'); }}>Add another company</${Btn}></div></${Card}>
      <${Card} title="User profile" sub="Local to this browser. Role-based access and authentication arrive with the future multi-user backend."><div className="form-grid one"><${Field} label="Name"><input className="inp" value=${p.name} onChange=${(e) => setP({ ...p, name: e.target.value })} /></${Field}><${Field} label="Email"><input className="inp" value=${p.email} onChange=${(e) => setP({ ...p, email: e.target.value })} /></${Field}></div><${Btn} kind="primary" onClick=${() => { SBR.Store.set((s) => ({ ...s, profile: { ...s.profile, ...p } })); UI.toast('Profile saved', 'ok'); }}>Save profile</${Btn}></${Card}></div>`;
  }
  function DataSettings({ st }) {
    const p = SBR.Store.persist; const [conf, setConf] = useState(false); const fr = useRef(null);
    const backup = () => UI.download('SBR_backup_' + SBR.today() + '.json', new Blob([SBR.Store.serialize()], { type: 'application/json' }));
    return html`<div><${Card} title="Where is my data?">
      <div className=${'banner ' + (p.status === 'ok' ? 'ok' : 'err')}><${Icon} n=${p.status === 'ok' ? 'check' : 'alert'} s=${16} /> ${p.status === 'ok' ? 'This page can keep data in this browser’s local storage (about ' + Math.round(p.bytes / 1024) + ' KB used). It is NOT a database: clearing browser data, using another browser/device, or a private window loses it.' : 'Browser storage is unavailable or full (' + (p.error || 'unknown') + '). Your work will be lost when this page closes — download session files or a backup.'}</div>
      <p className="muted sm">There is no server, account sync or cloud database. Source files are read locally and never uploaded. Use <b>session files</b> (History → .json) or a <b>full backup</b> to keep or move data, and reload them here.</p>
      <div className="acts"><${Btn} icon="download" onClick=${backup}>Download full backup</${Btn}><input ref=${fr} type="file" accept=".json" style=${{ display: 'none' }} onChange=${async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { SBR.act.importBackup(JSON.parse(await f.text())); UI.toast('Backup restored', 'ok'); } catch (err) { UI.toast('Could not restore: ' + err.message, 'err'); } }} /><${Btn} icon="upload" onClick=${() => fr.current.click()}>Restore backup (replaces current data)</${Btn}><${Btn} icon="trash" onClick=${() => setConf(true)}>Erase all local data</${Btn}></div></${Card}>
      <${Card} title="Future SaaS readiness"><p className="muted sm">Business logic (parsing, matching, BRS, exports) is separate from the UI and operates on plain JSON entities — Company, User, BankAccount, ReconciliationSession, BankTransaction, BookTransaction, MatchRecord, AuditLog — ready for a backend with multiple companies and users, role-based access, company-level isolation, secure authentication, API integrations and server-side audit history. Direct Tally integration is intentionally not required: this version works from file imports.</p></${Card}>
      ${conf ? html`<${UI.Confirm} title="Erase all local data" text="This deletes every company, account and reconciliation stored in this browser. Download a backup first if needed." yes="Erase everything" onNo=${() => setConf(false)} onYes=${() => { SBR.Store.reset(); setConf(false); }} />` : null}</div>`;
  }
  function TestSuite() {
    const [res, setRes] = useState(null);
    const pass = res ? res.filter((r) => r.pass).length : 0;
    return html`<${Card} title="Built-in test suite — expected vs actual" sub="Runs the real import → mapping → validation → matching → BRS pipeline on labelled dummy data covering all 15 scenarios plus accounting controls." right=${html`<div className="acts"><${Btn} icon="download" onClick=${() => UI.download('SAMPLE_bank_statement.csv', new Blob([SBR.rowsToCSV(SBR.makeSample('standard').bankRows)], { type: 'text/csv' }))}>Sample bank CSV</${Btn}><${Btn} icon="download" onClick=${() => UI.download('SAMPLE_tally_ledger.csv', new Blob([SBR.rowsToCSV(SBR.makeSample('standard').bookRows)], { type: 'text/csv' }))}>Sample Tally CSV</${Btn}><${Btn} kind="primary" icon="play" onClick=${() => setRes(SBR.runTests())}>Run tests</${Btn}></div>`}>
      ${res ? html`<div className=${'banner ' + (pass === res.length ? 'ok' : 'err')}><${Icon} n=${pass === res.length ? 'check' : 'alert'} s=${16} /> <b>${pass} / ${res.length} passed</b></div>
        <div className="tbl-scroll"><table className="tbl"><thead><tr><th>ID</th><th>Scenario</th><th>Expected</th><th>Actual</th><th>Result</th></tr></thead><tbody>${res.map((r) => html`<tr key=${r.id}><td><b>${r.id}</b></td><td>${r.scenario}</td><td>${r.expected}</td><td>${r.actual}</td><td><${Badge} tone=${r.pass ? 'green' : 'red'}>${r.pass ? 'PASS' : 'FAIL'}</${Badge}></td></tr>`)}</tbody></table></div>` : html`<p className="muted">Click “Run tests”. Sample data used here is generated in memory and does not touch your real sessions.</p>`}</${Card}>`;
  }
})(window);
