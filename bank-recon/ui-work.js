/* Smart Bank Reconciliation — reconciliation workspace: results tabs, manual matching, exceptions, BRS, journals, audit. */
(function (g) {
  'use strict';
  const SBR = g.SBR; const UI = g.UI; const React = g.React; const html = UI.html;
  const { useState, useMemo, useEffect } = React;
  const { Icon, Btn, Card, Badge, Modal, Field, DataTable, FilterBar, Empty } = UI;
  const fm = SBR.fmtMoney; const fD = (d) => UI.fmtD(d);
  const sgnTxt = (dir, amt) => (dir === 'in' ? '+' : '−') + fm(amt);
  const amtCell = (dir, amt) => html`<span className=${dir === 'in' ? 'pos' : 'neg'}>${sgnTxt(dir, amt)}</span>`;
  const userName = () => (SBR.Store.state.profile && SBR.Store.state.profile.name) || 'You';
  const ctxOf = () => ({ user: userName(), settings: SBR.Store.state.settings });

  UI.useDerived = function (s) {
    return useMemo(() => {
      if (!s) return null;
      const um = SBR.unmatched(s); const ex = SBR.buildExceptions(s); const brs = SBR.buildBRS(s); const stats = SBR.stats(s);
      const byId = {}; s.bankTxns.concat(s.bookTxns).forEach((t) => (byId[t.id] = t));
      return { um, ex, brs, stats, byId, sm: SBR.statusMaps(s) };
    }, [s]);
  };

  function TextCell({ value, onSave, placeholder, disabled }) {
    const [v, setV] = useState(value || '');
    useEffect(() => setV(value || ''), [value]);
    return html`<input className="inp sm cell-in" value=${v} placeholder=${placeholder} disabled=${disabled} onChange=${(e) => setV(e.target.value)} onBlur=${() => { if (v !== (value || '')) onSave(v); }} onKeyDown=${(e) => { if (e.key === 'Enter') e.target.blur(); }} />`;
  }

  /* ============ Workspace ============ */
  UI.Workspace = function Workspace({ sid, initialTab, tabs, embedded, goto }) {
    const st = UI.useStore(); const s = st.sessions[sid];
    const [tab, setTab] = useState(initialTab || 'matched');
    const [selBank, setSelBank] = useState(new Set()); const [selBook, setSelBook] = useState(new Set());
    const [mm, setMM] = useState(null); const [detail, setDetail] = useState(null);
    useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab, sid]);
    const d = UI.useDerived(s);
    if (!s) return html`<${Empty} title="No session selected" text="Open a reconciliation from History or start a new one." />`;
    const ro = s.status === 'Completed';
    const guard = () => { if (ro) { UI.toast('This reconciliation is completed and locked. Create a revision to change it.', 'warn'); return true; } return false; };
    const upd = (fn) => { if (guard()) return; SBR.act.updateSession(sid, fn); };
    const all = tabs || ['matched', 'bank', 'book', 'exceptions', 'brs', 'journals', 'audit'];
    const labels = { matched: 'Matched', bank: 'Unmatched Bank', book: 'Unmatched Book', exceptions: 'Exceptions', brs: 'BRS', journals: 'Journal Entries', audit: 'Audit Trail' };
    const counts = { matched: d.stats.matchedPairs + (s.matches.filter((m) => m.status === 'Suggested').length ? ' +' + s.matches.filter((m) => m.status === 'Suggested').length : ''), bank: d.um.bank.length, book: d.um.book.length, exceptions: d.ex.filter((e) => e.status === 'Open').length, journals: SBR.buildJournals(s, st.settings).length };
    const openMM = (b, k) => { if (guard()) return; setMM({ bank: new Set(b || []), book: new Set(k || []) }); };
    const common = { s, d, st, upd, ro, guard, sid, selBank, setSelBank, selBook, setSelBook, openMM, setDetail };
    return html`<div className="ws">
      ${s.isSample ? html`<div className="banner warn"><${Icon} n="flask" s=${16} /> <b>Sample / dummy data.</b> This session was generated from built-in test data for demonstration. It is not real financial information.</div>` : null}
      ${ro ? html`<div className="banner info"><${Icon} n="lock" s=${16} /> This reconciliation is <b>Completed</b> and locked (revision ${s.rev}). To change anything, create a new revision — the completed version is preserved.
        <${Btn} sm kind="navy" onClick=${() => { const id = SBR.act.reviseSession(sid, userName()); if (id) { UI.toast('Revision created', 'ok'); goto && goto('workspace', id); } }}>Create revision</${Btn}></div>` : null}
      <div className="tabs" role="tablist">${all.map((k) => html`<button key=${k} role="tab" aria-selected=${tab === k} className=${'tab' + (tab === k ? ' on' : '')} onClick=${() => setTab(k)}>${labels[k]}${counts[k] !== undefined && counts[k] !== 0 ? html`<span className="cnt">${counts[k]}</span>` : null}</button>`)}</div>
      ${(selBank.size || selBook.size) && (tab === 'bank' || tab === 'book') ? html`<div className="selbar"><b>${selBank.size}</b> bank + <b>${selBook.size}</b> book selected <${Btn} kind="primary" sm icon="link" onClick=${() => openMM(selBank, selBook)}>Manual match…</${Btn}><${Btn} sm onClick=${() => { setSelBank(new Set()); setSelBook(new Set()); }}>Clear selection</${Btn}></div>` : null}
      ${tab === 'matched' ? html`<${MatchedTab} ...${common} />` : null}
      ${tab === 'bank' ? html`<${UnmatchedTab} ...${common} src="bank" />` : null}
      ${tab === 'book' ? html`<${UnmatchedTab} ...${common} src="book" />` : null}
      ${tab === 'exceptions' ? html`<${ExceptionsTab} ...${common} />` : null}
      ${tab === 'brs' ? html`<${BRSPanel} ...${common} goto=${goto} />` : null}
      ${tab === 'journals' ? html`<${JournalTab} ...${common} />` : null}
      ${tab === 'audit' ? html`<${AuditTab} ...${common} />` : null}
      ${mm ? html`<${ManualMatch} ...${common} init=${mm} onClose=${() => setMM(null)} onDone=${() => { setMM(null); setSelBank(new Set()); setSelBook(new Set()); }} />` : null}
      ${detail ? html`<${MatchDetail} ...${common} mid=${detail} onClose=${() => setDetail(null)} />` : null}
    </div>`;
  };

  /* ============ Matched tab ============ */
  function MatchedTab({ s, d, upd, ro, sid, setDetail, st }) {
    const [f, setF] = useState(UI.emptyFilter());
    const [showHist, setShowHist] = useState(false);
    const rows = useMemo(() => {
      const list = s.matches.filter((m) => (showHist ? true : SBR.isActiveMatch(m) || m.status === 'Suggested'));
      return list.map((m) => {
        const b = m.bankIds.map((i) => d.byId[i]).filter(Boolean), k = m.bookIds.map((i) => d.byId[i]).filter(Boolean);
        const fb = b[0], fk = k[0];
        return { m, id: m.id, b, k, date: (fb && fb.date) || (fk && fk.date), bdate: fb && fb.date, kdate: fk && fk.date, bdesc: fb ? fb.desc + (b.length > 1 ? '  (+' + (b.length - 1) + ' more)' : '') : '', kdesc: fk ? fk.desc + (k.length > 1 ? '  (+' + (k.length - 1) + ' more)' : '') : '', desc: b.concat(k).map((t) => t.desc).join(' '), ref: b.concat(k).map((t) => t.ref + ' ' + t.voucherNo).join(' '),
          bref: b.map((t) => t.ref).filter(Boolean).join(', '), kvno: k.map((t) => t.voucherNo).filter(Boolean).join(', '), amt: m.bankTotal, dir: fb ? fb.dir : fk ? fk.dir : 'in', bamt: SBR.sum(b, SBR.signed), kamt: SBR.sum(k, SBR.signed), status: m.status, conf: m.confidence, dd: m.dateDiff };
      }).filter((r) => UI.passFilter(f, r) && (!f.status || r.status === f.status) && (!f.conf || r.conf === f.conf));
    }, [s.matches, d.byId, f, showHist]);
    const autoCount = s.matches.filter((m) => m.status === 'Auto').length;
    const act = (fn, msg) => () => { upd(fn); msg && UI.toast(msg, 'ok'); };
    const cols = [
      { key: 'bdate', label: 'Bank Date', cls: 'nw', render: (r) => fD(r.bdate), sort: (r) => r.bdate || '' },
      { key: 'bdesc', label: 'Bank Narration', w: 190, render: (r) => html`<span className="clip" title=${r.bdesc}>${r.bdesc}</span>` },
      { key: 'bref', label: 'Bank Reference' },
      { key: 'bamt', label: 'Bank Amount', align: 'right', render: (r) => r.b.length ? amtCell(r.b[0].dir, SBR.sum(r.b, (t) => t.amt)) : '' },
      { key: 'kdate', label: 'Book Date', cls: 'nw', render: (r) => fD(r.kdate), sort: (r) => r.kdate || '' },
      { key: 'kvno', label: 'Voucher No.' },
      { key: 'kdesc', label: 'Book Narration', w: 190, render: (r) => html`<span className="clip" title=${r.kdesc}>${r.kdesc}</span>` },
      { key: 'kamt', label: 'Book Amount', align: 'right', render: (r) => r.k.length ? amtCell(r.k[0].dir, SBR.sum(r.k, (t) => t.amt)) : '' },
      { key: 'dd', label: 'Date Diff', align: 'right', render: (r) => (r.dd === null || r.dd === undefined ? '—' : r.dd + ' d') },
      { key: 'method', label: 'Match Method', sort: (r) => r.m.method, render: (r) => html`<span title=${r.m.reasons.join(' • ')}>${r.m.method}</span>` },
      { key: 'conf', label: 'Confidence', render: (r) => html`<${Badge} tone=${UI.confTone(r.conf)} title="Confidence is an indication for review, not proof">${r.conf}</${Badge}>` },
      { key: 'status', label: 'Match Status', render: (r) => html`<${Badge} tone=${UI.statusTone(r.status)}>${UI.statusLabel(r.status)}</${Badge}>${r.m.variance ? html` <${Badge} tone="red">variance ${fm(Math.abs(r.m.variance))}</${Badge}>` : null}` },
      { key: 'act', label: 'Actions', sortable: false, stop: true, render: (r) => html`<div className="acts">
        ${r.status === 'Auto' || r.status === 'Suggested' ? html`<${Btn} sm kind="ok" disabled=${ro} onClick=${act((x) => SBR.approveMatch(x, r.id, userName()), 'Match approved')} title="Approve / confirm this match">${r.status === 'Suggested' ? 'Confirm' : 'Approve'}</${Btn}>` : null}
        ${r.status === 'Suggested' ? html`<${Btn} sm disabled=${ro} onClick=${act((x) => SBR.rejectMatch(x, r.id, userName()), 'Suggestion rejected')}>Reject</${Btn}>` : null}
        ${SBR.isActiveMatch(r.m) ? html`<${Btn} sm icon="undo" disabled=${ro} onClick=${act((x) => SBR.undoMatch(x, r.id, userName()), 'Match undone — both sides are unmatched again')} title="Undo this match">Undo</${Btn}>` : null}
        <${Btn} sm icon="eye" onClick=${() => setDetail(r.id)} title="Details & remarks"></${Btn}></div>` },
    ];
    return html`<${Card} pad=${false} title="Matched transactions" sub="Auto-matched items still need your approval. Suggested items (aggregations, weak or conflicting evidence) are NOT counted as reconciled until you confirm them."
      right=${html`<div className="acts"><label className="chk-l"><input type="checkbox" checked=${showHist} onChange=${(e) => setShowHist(e.target.checked)} /> Include undone / rejected</label>
        <${Btn} sm kind="ok" disabled=${ro || !autoCount} onClick=${() => { upd((x) => SBR.approveAll(x, 'Medium', userName())); UI.toast('Approved all High/Medium automatic matches', 'ok'); }}>Approve all automatic (High/Medium)</${Btn}>
        <${Btn} sm icon="refresh" disabled=${ro} onClick=${() => { upd((x) => SBR.reconcile(x, userName())); UI.toast('Matching re-run. Approved and manual matches were preserved.', 'ok'); }}>Re-run engine</${Btn}></div>`}>
      <div className="card-b tight"><${FilterBar} f=${f} setF=${setF} showStatus showConf statuses=${[['Auto', 'Auto-matched'], ['Approved', 'Approved'], ['Manual', 'Manual'], ['Suggested', 'Suggested'], ['Rejected', 'Rejected'], ['Undone', 'Undone']]} /></div>
      <${DataTable} cols=${cols} rows=${rows} rowKey=${(r) => r.id} defaultSort=${{ key: 'bdate', dir: 'asc' }} rowClass=${(r) => (r.status === 'Suggested' ? 'row-sug' : r.status === 'Undone' || r.status === 'Rejected' ? 'row-dim' : '')} onRowClick=${(r) => setDetail(r.id)} empty=${s.matches.length ? 'No matches for these filters.' : 'No matches yet — run the matching engine (New Reconciliation → Step 5).'} />
    </${Card}>`;
  }

  /* ============ Match detail ============ */
  function MatchDetail({ s, d, mid, onClose, upd, ro }) {
    const m = s.matches.find((x) => x.id === mid); if (!m) return null;
    const [rem, setRem] = useState(m.remarks || '');
    const list = (ids) => ids.map((i) => d.byId[i]).filter(Boolean);
    const tbl = (rows, title) => html`<div><h4>${title}</h4><table className="tbl mini"><thead><tr><th>Row</th><th>Date</th><th>Narration</th><th>Reference</th><th className="r">Amount</th></tr></thead><tbody>${rows.map((t) => html`<tr key=${t.id}><td>${t.rowNo}</td><td>${fD(t.date)}</td><td>${t.desc}${t.voucherNo ? html`<div className="muted sm">${t.voucherType} ${t.voucherNo}</div>` : null}</td><td>${t.ref}</td><td className="r num">${amtCell(t.dir, t.amt)}</td></tr>`)}</tbody></table></div>`;
    return html`<${Modal} title=${'Match ' + m.id} onClose=${onClose} wide footer=${html`<${Btn} onClick=${onClose}>Close</${Btn}><${Btn} kind="primary" disabled=${ro} onClick=${() => { upd((x) => { const mm = x.matches.find((y) => y.id === mid); mm.remarks = rem; SBR.log(x, 'Remark added', mid + ': ' + rem, userName()); }); UI.toast('Remark saved', 'ok'); onClose(); }}>Save remark</${Btn}>`}>
      <div className="grid2">${tbl(list(m.bankIds), 'Bank')}${tbl(list(m.bookIds), 'Book')}</div>
      <div className="kv"><div><span>Method</span><b>${m.method}</b></div><div><span>Confidence</span><b><${Badge} tone=${UI.confTone(m.confidence)}>${m.confidence}</${Badge}> ${m.score ? '(score ' + m.score + ')' : ''}</b></div><div><span>Status</span><b><${Badge} tone=${UI.statusTone(m.status)}>${UI.statusLabel(m.status)}</${Badge}></b></div><div><span>Amounts</span><b>Bank ${fm(m.bankTotal)} · Book ${fm(m.bookTotal)}${m.variance ? ' · variance ' + fm(m.variance) : ''}</b></div></div>
      <h4>Why this match?</h4><ul className="reasons">${m.reasons.map((r, i) => html`<li key=${i}>${r}</li>`)}</ul>
      <p className="muted sm">Confidence is an indication for review, not proof of reconciliation. Created ${m.createdAt.slice(0, 16).replace('T', ' ')} by ${m.createdBy}${m.approvedBy ? '; approved by ' + m.approvedBy : ''}.</p>
      <${Field} label="Remarks"><textarea className="inp" rows="2" value=${rem} disabled=${ro} onChange=${(e) => setRem(e.target.value)}></textarea></${Field}>
    </${Modal}>`;
  }

  /* ============ Unmatched tabs ============ */
  function UnmatchedTab({ s, d, st, upd, ro, src, selBank, setSelBank, selBook, setSelBook, openMM }) {
    const [f, setF] = useState(UI.emptyFilter());
    const list = src === 'bank' ? d.um.bank : d.um.book; const sel = src === 'bank' ? selBank : selBook; const setSel = src === 'bank' ? setSelBank : setSelBook;
    const cl = s.classif || {}; const opts = SBR.CLASSES[src];
    const rows = useMemo(() => list.map((t) => ({ t, id: t.id, date: t.date, desc: t.desc, ref: t.ref, vno: t.voucherNo, amt: t.amt, dir: t.dir, cls: (cl[t.id] && cl[t.id].cls) || '' })).filter((r) => UI.passFilter(f, r) && (!f.status || (f.status === 'unclassified' ? !r.cls : r.cls === f.status))), [list, f, s.classif]);
    const setCls = (id, patch) => upd((x) => { x.classif[id] = Object.assign({}, x.classif[id], patch); if (patch.cls !== undefined) SBR.log(x, 'Item classified', (src === 'bank' ? 'Bank' : 'Book') + ' row ' + (d.byId[id] || {}).rowNo + ' → ' + SBR.classLabel(src, patch.cls), userName()); });
    const suggestions = list.filter((t) => !(cl[t.id] && cl[t.id].cls));
    const sugFor = (id) => s.matches.find((m) => m.status === 'Suggested' && (src === 'bank' ? m.bankIds : m.bookIds).includes(id));
    const cols = [
      { key: 'date', label: 'Date', cls: 'nw', render: (r) => fD(r.date) || html`<${Badge} tone="red">invalid</${Badge}>`, sort: (r) => r.date || '' },
      { key: 'desc', label: 'Narration', w: 240, render: (r) => html`<span className="clip" title=${r.desc}>${r.desc}</span>${r.t.voucherType ? html`<div className="muted sm">${r.t.voucherType} ${r.t.voucherNo}</div>` : null}` },
      { key: 'ref', label: 'Reference' },
      { key: 'dir', label: 'Type', render: (r) => (src === 'bank' ? (r.dir === 'in' ? 'Credit' : 'Debit') : r.dir === 'in' ? 'Receipt (Dr)' : 'Payment (Cr)') },
      { key: 'amt', label: 'Amount', align: 'right', render: (r) => amtCell(r.dir, r.amt) },
      { key: 'sug', label: 'Engine note', sortable: false, render: (r) => { const m = sugFor(r.id); return m ? html`<${Badge} tone="orange" title=${m.reasons.join(' • ')}>Suggested match ${m.id.slice(-4)}</${Badge}>` : ''; } },
      { key: 'cls', label: 'Classification', sortable: false, stop: true, w: 210, render: (r) => { const hint = SBR.suggestClass(r.t); return html`<div><select className=${'inp sm' + (r.cls ? '' : ' unc')} value=${r.cls} disabled=${ro} onChange=${(e) => setCls(r.id, { cls: e.target.value })}><option value="">Unclassified</option>${opts.map((o) => html`<option key=${o.v} value=${o.v}>${o.label}</option>`)}</select>${!r.cls && !ro ? html`<button className="linkbtn" onClick=${() => setCls(r.id, { cls: hint })}>Suggest: ${SBR.classLabel(src, hint)} — apply</button>` : null}</div>`; } },
      { key: 'remark', label: src === 'bank' ? 'Remarks / proposed accounting action' : 'Remarks / follow-up', sortable: false, stop: true, w: 220, render: (r) => html`<${TextCell} value=${(cl[r.id] && cl[r.id].remark) || ''} disabled=${ro} placeholder=${src === 'bank' ? 'e.g. Pass journal for bank charges' : 'e.g. Cheque with party, follow up'} onSave=${(v) => setCls(r.id, { remark: v })} />` },
      { key: 'find', label: '', sortable: false, stop: true, render: (r) => html`<${Btn} sm icon="link" disabled=${ro} onClick=${() => openMM(src === 'bank' ? [r.id] : [], src === 'book' ? [r.id] : [])} title="Find / make a manual match">Match</${Btn}>` },
    ];
    const total = SBR.sum(list, SBR.signed);
    const reasonsHelp = src === 'bank' ? 'Typical reasons: bank charges not recorded, interest credited, direct debit, customer deposit not recorded, other pending transactions.' : 'Typical reasons: cheques issued but not cleared, deposits not credited, payment pending, wrong date in books, missing bank transaction.';
    return html`<${Card} pad=${false} title=${src === 'bank' ? 'Unmatched bank transactions' : 'Unmatched book transactions'} sub=${reasonsHelp}
      right=${html`<div className="acts"><span className="muted sm">Net ${sgnTxt(total >= 0 ? 'in' : 'out', Math.abs(total))}</span><${Btn} sm disabled=${ro || !suggestions.length} onClick=${() => { upd((x) => { suggestions.forEach((t) => { x.classif[t.id] = Object.assign({}, x.classif[t.id], { cls: SBR.suggestClass(t) }); }); SBR.log(x, 'Bulk classification', 'Applied suggested classification to ' + suggestions.length + ' ' + src + ' item(s); user to review', userName()); }); UI.toast('Suggested classifications applied — please review each one', 'ok'); }}>Apply all suggested classifications</${Btn}></div>`}>
      <div className="card-b tight"><div className="muted sm" style=${{ marginBottom: 8 }}>Classification drives how each item appears on the BRS. Nothing is treated as a timing difference until you classify it.</div>
        <${FilterBar} f=${f} setF=${setF} showStatus statuses=${[['unclassified', 'Unclassified']].concat(opts.map((o) => [o.v, o.label]))} /></div>
      <${DataTable} cols=${cols} rows=${rows} rowKey=${(r) => r.id} selectable selected=${sel} onSelect=${setSel} defaultSort=${{ key: 'date', dir: 'asc' }} empty=${list.length ? 'No transactions for these filters.' : 'Everything on this side is matched. '} />
    </${Card}>`;
  }

  /* ============ Manual match ============ */
  function ManualMatch({ s, d, init, onClose, onDone }) {
    const [bs, setBs] = useState(new Set(init.bank)); const [ks, setKs] = useState(new Set(init.book));
    const [qb, setQb] = useState(''); const [qk, setQk] = useState('');
    const [remark, setRemark] = useState(''); const [acc, setAcc] = useState(false); const [errs, setErrs] = useState([]);
    const v = SBR.validateManual(s, Array.from(bs), Array.from(ks));
    const rank = (list, target, dateRef) => list.slice().sort((a, b) => {
      const sc = (t) => (target !== null && t.amt === target ? 0 : 1) * 1e6 + (dateRef && t.date ? Math.abs(SBR.daysBetween(t.date, dateRef)) : 999) * 10 + (t.amt || 0) % 7;
      return sc(a) - sc(b);
    });
    const selB = d.um.bank.filter((t) => bs.has(t.id)), selK = d.um.book.filter((t) => ks.has(t.id));
    const refDate = (selB[0] || selK[0] || {}).date; const tgtB = selK.length ? SBR.sum(selK, (t) => t.amt) : null; const tgtK = selB.length ? SBR.sum(selB, (t) => t.amt) : null;
    const lb = rank(d.um.bank.filter((t) => !qb || (t.desc + ' ' + t.ref + ' ' + fm(t.amt)).toLowerCase().includes(qb.toLowerCase())), tgtB, refDate).slice(0, 80);
    const lk = rank(d.um.book.filter((t) => !qk || (t.desc + ' ' + t.ref + ' ' + t.voucherNo + ' ' + fm(t.amt)).toLowerCase().includes(qk.toLowerCase())), tgtK, refDate).slice(0, 80);
    const tog = (set, setter, id) => { const n = new Set(set); n.has(id) ? n.delete(id) : n.add(id); setter(n); };
    const row = (t, set, setter) => html`<label key=${t.id} className=${'pick' + (set.has(t.id) ? ' on' : '')}><input type="checkbox" checked=${set.has(t.id)} onChange=${() => tog(set, setter, t.id)} /><span className="pk-d">${fD(t.date) || 'no date'}</span><span className="pk-n clip" title=${t.desc}>${t.desc}${t.ref ? ' · ' + t.ref : ''}${t.voucherNo ? ' · ' + t.voucherNo : ''}</span><span className="num">${amtCell(t.dir, t.amt)}</span></label>`;
    const confirm = () => {
      const r = SBR.act.__manual(s.id, Array.from(bs), Array.from(ks), { remark, acceptVariance: acc });
      if (r.ok) { UI.toast('Manual match recorded', 'ok'); onDone(); } else setErrs(r.errors);
    };
    const canGo = v.errors.length === 0 && bs.size > 0 && ks.size > 0 && (v.diff === 0 || (acc && remark.trim()));
    return html`<${Modal} title="Manual match" wide onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Cancel</${Btn}><${Btn} kind="primary" icon="check" disabled=${!canGo} onClick=${confirm}>Confirm match</${Btn}>`}>
      <p className="muted sm">Select one or more bank transactions and one or more book transactions. Totals must agree unless you explicitly accept and explain a variance. Lists are sorted by closeness of amount and date to your selection.</p>
      <div className="grid2">
        <div><h4>Bank (unmatched) <span className="muted sm">${bs.size} selected</span></h4><input className="inp" placeholder="Search narration, reference or amount" value=${qb} onChange=${(e) => setQb(e.target.value)} /><div className="picklist">${lb.map((t) => row(t, bs, setBs))}${lb.length === 0 ? html`<p className="muted sm pad">No unmatched bank entries.</p>` : null}</div></div>
        <div><h4>Book (unmatched) <span className="muted sm">${ks.size} selected</span></h4><input className="inp" placeholder="Search narration, voucher or amount" value=${qk} onChange=${(e) => setQk(e.target.value)} /><div className="picklist">${lk.map((t) => row(t, ks, setKs))}${lk.length === 0 ? html`<p className="muted sm pad">No unmatched book entries.</p>` : null}</div></div>
      </div>
      <div className="proposal"><h4>Proposed match</h4>
        <div className="kv"><div><span>Bank total (net)</span><b className="num">${fm(v.bankTotal)}</b></div><div><span>Book total (net)</span><b className="num">${fm(v.bookTotal)}</b></div><div><span>Amount difference</span><b className=${'num ' + (v.diff ? 'neg' : 'pos')}>${fm(v.diff)}</b></div><div><span>Date spread</span><b>${v.spread === null ? '—' : v.spread + ' day(s)'}</b></div></div>
        ${v.errors.concat(errs).map((e, i) => html`<div key=${'e' + i} className="banner err sm"><${Icon} n="alert" s=${14} /> ${e}</div>`)}
        ${v.warnings.map((e, i) => html`<div key=${'w' + i} className="banner warn sm"><${Icon} n="alert" s=${14} /> ${e}</div>`)}
        ${v.diff !== 0 && bs.size && ks.size ? html`<label className="chk-l"><input type="checkbox" checked=${acc} onChange=${(e) => setAcc(e.target.checked)} /> I accept the variance of ${fm(Math.abs(v.diff))}; carry it to the BRS as a reconciling item</label>` : null}
        <${Field} label=${'Remarks' + (v.diff !== 0 ? ' (required for a variance)' : ' (optional)')}><input className="inp" value=${remark} onChange=${(e) => setRemark(e.target.value)} placeholder="Why are these entries the same transaction?" /></${Field}>
      </div></${Modal}>`;
  }
  SBR.act.__manual = function (sid, b, k, o) {
    let res = { ok: false, errors: ['Unknown error'] };
    SBR.Store.set((st) => {
      const s0 = st.sessions[sid]; const s = Object.assign({}, s0, { matches: s0.matches.map((m) => Object.assign({}, m)), audit: s0.audit });
      res = SBR.manualMatch(s, b, k, o, userName()); if (!res.ok) return st;
      return Object.assign({}, st, { sessions: Object.assign({}, st.sessions, { [sid]: s }) });
    });
    return res;
  };

  /* ============ Exceptions ============ */
  function ExceptionsTab({ s, d, upd, ro, openMM }) {
    const [q, setQ] = useState(''); const [sev, setSev] = useState(''); const [stt, setStt] = useState(''); const [typ, setTyp] = useState(''); const [showVal, setShowVal] = useState(true);
    const types = Array.from(new Set(d.ex.map((e) => e.label)));
    const rows = d.ex.filter((e) => (!q || (e.label + e.detail).toLowerCase().includes(q.toLowerCase())) && (!sev || e.severity === sev) && (!stt || e.status === stt) && (!typ || e.label === typ));
    const setState = (e, status, remark) => upd((x) => { x.exceptionState[e.key] = { status, remark: remark !== undefined ? remark : (x.exceptionState[e.key] || {}).remark || '' }; SBR.log(x, 'Exception ' + status.toLowerCase(), e.label + ' — ' + e.detail.slice(0, 120), userName()); });
    const rowsTxt = (ids) => ids.map((i) => (d.byId[i] ? d.byId[i].rowNo : i)).join(', ');
    const um = new Set(d.um.bank.concat(d.um.book).map((t) => t.id));
    const cols = [
      { key: 'label', label: 'Exception', w: 180, render: (e) => html`<b>${e.label}</b>` },
      { key: 'severity', label: 'Severity', render: (e) => html`<${Badge} tone=${e.severity === 'High' ? 'red' : 'amber'}>${e.severity}</${Badge}>` },
      { key: 'detail', label: 'Details', w: 340 },
      { key: 'amount', label: 'Amount', align: 'right', render: (e) => (e.amount ? fm(e.amount) : '') },
      { key: 'bank', label: 'Bank rows', sort: (e) => e.bankIds.length, render: (e) => rowsTxt(e.bankIds) },
      { key: 'book', label: 'Book rows', sort: (e) => e.bookIds.length, render: (e) => rowsTxt(e.bookIds) },
      { key: 'status', label: 'Status', render: (e) => html`<${Badge} tone=${e.status === 'Open' ? 'red' : e.status === 'Resolved' ? 'green' : 'grey'}>${e.status}</${Badge}>` },
      { key: 'remark', label: 'Remark', sortable: false, stop: true, w: 160, render: (e) => html`<${TextCell} value=${e.remark} disabled=${ro} placeholder="Add remark" onSave=${(v) => setState(e, e.status, v)} />` },
      { key: 'act', label: 'Actions', sortable: false, stop: true, render: (e) => html`<div className="acts">${e.status === 'Open' ? html`<${Btn} sm kind="ok" disabled=${ro} onClick=${() => setState(e, 'Resolved')}>Resolve</${Btn}><${Btn} sm disabled=${ro} onClick=${() => setState(e, 'Ignored')}>Ignore</${Btn}>` : html`<${Btn} sm disabled=${ro} onClick=${() => setState(e, 'Open')}>Reopen</${Btn}>`}${e.bankIds.length && e.bookIds.length && e.bankIds.concat(e.bookIds).every((i) => um.has(i)) ? html`<${Btn} sm icon="link" disabled=${ro} onClick=${() => openMM(e.bankIds, e.bookIds)}>Match…</${Btn}>` : null}</div>` },
    ];
    return html`<div>
      <${Card} pad=${false} title="Exceptions" sub="Duplicates, amount / reference / direction mismatches, invalid data, multiple possible matches and balance discrepancies. Resolve or consciously ignore each one.">
        <div className="card-b tight filters"><div className="search"><${Icon} n="search" s=${15} /><input className="inp" placeholder="Search exceptions" value=${q} onChange=${(e) => setQ(e.target.value)} /></div>
          <select className="inp" value=${typ} onChange=${(e) => setTyp(e.target.value)}><option value="">All exception types</option>${types.map((t) => html`<option key=${t}>${t}</option>`)}</select>
          <select className="inp" value=${sev} onChange=${(e) => setSev(e.target.value)}><option value="">Any severity</option><option>High</option><option>Medium</option></select>
          <select className="inp" value=${stt} onChange=${(e) => setStt(e.target.value)}><option value="">Any status</option><option>Open</option><option>Resolved</option><option>Ignored</option></select></div>
        <${DataTable} cols=${cols} rows=${rows} rowKey=${(e) => e.key} defaultSort=${{ key: 'severity', dir: 'asc' }} empty=${d.ex.length ? 'No exceptions for these filters.' : 'No exceptions detected.'} />
      </${Card}>
      <${Card} title="Data validation findings" right=${html`<${Btn} sm onClick=${() => setShowVal(!showVal)}>${showVal ? 'Hide' : 'Show'}</${Btn}>`}>${showVal ? html`<${UI.ValidationList} items=${s.validation} />` : null}</${Card}>
    </div>`;
  }
  UI.ValidationList = ({ items }) => items.length === 0 ? html`<p className="muted">No findings — the files passed all checks.</p>` : html`<ul className="vlist">${items.map((v) => html`<li key=${v.id} className=${v.severity}><${Badge} tone=${v.severity === 'error' ? 'red' : v.severity === 'warning' ? 'amber' : 'grey'}>${v.severity}</${Badge}><span className="vs">${v.source === 'bank' ? 'Bank' : v.source === 'book' ? 'Book' : 'Both'}</span><span>${v.message}</span></li>`)}</ul>`;

  /* ============ BRS ============ */
  function BRSPanel({ s, d, upd, ro, sid, goto }) {
    const [showItems, setShowItems] = useState({}); const [fin, setFin] = useState(false); const [reason, setReason] = useState('');
    const [mi, setMi] = useState({ side: 'book-not-in-bank', dir: 'out', amt: 0, label: '', date: '' });
    const brs = SBR.buildBRS(s); const a = s.accountSnapshot || {};
    const tone = brs.status === 'RECONCILED' ? 'green' : brs.status === 'NOT RECONCILED' ? 'red' : 'amber';
    const exp = async (fmt) => { try { const r = await SBR.exportReport(s, 'brs', fmt, ctxOf()); if (r.ok) UI.toast('BRS exported: ' + r.filename, 'ok'); else if (r.cancelled) UI.toast('Download cancelled', 'warn'); else UI.toast('Export failed: ' + (r.error || ''), 'err'); } catch (e) { UI.toast('Export failed: ' + e.message, 'err'); } };
    const finalize = () => { upd((x) => { x.status = 'Completed'; x.completedAt = new Date().toISOString(); SBR.log(x, 'Reconciliation finalised', 'Status ' + brs.status + '; difference ' + fm(brs.difference) + (reason ? '; note: ' + reason : ''), userName()); }); setFin(false); UI.toast('Reconciliation marked Completed (locked). Reports can be exported at any time.', 'ok'); };
    const addMI = () => { if (!mi.amt || !mi.label.trim()) { UI.toast('Enter a description and a non-zero amount', 'warn'); return; } upd((x) => { x.manualItems.push({ id: SBR.uid('MI'), side: mi.side, dir: mi.dir, amt: Math.abs(mi.amt), label: mi.label.trim(), date: mi.date || null, cls: 'other' }); SBR.log(x, 'Reconciling item added', mi.label + ' ' + fm(mi.amt), userName()); }); setMi({ side: mi.side, dir: mi.dir, amt: 0, label: '', date: '' }); };
    return html`<div className="brs-wrap">
      <div className=${'banner ' + (tone === 'green' ? 'ok' : tone === 'red' ? 'err' : 'warn')}><${Icon} n=${tone === 'green' ? 'check' : 'alert'} s=${16} /> <b>${brs.status}</b> — arithmetic difference <b>₹${fm(brs.difference)}</b>${brs.status === 'BALANCED — REVIEW PENDING' ? '. The numbers tie out, but review items below are still open — a nil difference alone does not mean the books are reconciled.' : ''}</div>
      <div className="grid-brs">
      <${Card} title="Bank Reconciliation Statement" sub="Statement as of ${SBR.fmtDate(s.periodTo)}"
        right=${html`<div className="acts"><div className="seg"><button className=${brs.startFrom === 'bank' ? 'on' : ''} onClick=${() => upd((x) => { x.brsStart = 'bank'; })}>Start from bank</button><button className=${brs.startFrom === 'book' ? 'on' : ''} onClick=${() => upd((x) => { x.brsStart = 'book'; })}>Start from books</button></div>
        <${Btn} sm icon="download" onClick=${() => exp('xlsx')}>Excel</${Btn}><${Btn} sm icon="download" onClick=${() => exp('pdf')}>PDF</${Btn}><${Btn} sm icon="download" onClick=${() => exp('csv')}>CSV</${Btn}></div>`}>
        <div className="brs-head">
          <div><span>Company Name</span><b>${s.companyName || '—'}</b></div><div><span>Bank Name</span><b>${a.bank || '—'}</b></div><div><span>Account Identifier</span><b>${a.name || ''} ${a.masked ? '(' + a.masked + ')' : ''}</b></div>
          <div><span>Reconciliation Period</span><b>${fD(s.periodFrom)} to ${fD(s.periodTo)}</b></div><div><span>Statement Date</span><b>${fD(s.periodTo)}</b></div>
          <div><span>Opening Balance</span><b className="num">Bank ${fm(s.bankOpening)} · Books ${fm(s.bookOpening)}</b></div><div><span>Closing Balance</span><b className="num">Bank ${fm(brs.stmtClosing)} · Books ${fm(brs.bookClosing)}</b></div><div><span>Sign convention</span><b>${brs.startFrom === 'bank' ? 'Bank credit balance +; books debit balance +' : 'Books debit balance +; bank credit balance +'}. Amounts in INR.</b></div>
        </div>
        <table className="tbl brs"><thead><tr><th>Particulars</th><th className="r">Amount (₹)</th></tr></thead><tbody>
          ${brs.lines.map((l, i) => html`<${React.Fragment} key=${i}><tr className=${'brs-' + l.kind + (l.unclassified ? ' unc-row' : '')}><td>${l.kind === 'item' ? html`<span className="ind">${l.label}</span>` : html`<b>${l.label}</b>`}${l.sub ? html`<div className="muted sm ind">${l.sub}${l.items && l.items.length ? ' · ' + l.items.length + ' item(s)' : ''} ${l.items && l.items.length ? html`<button className="linkbtn" onClick=${() => setShowItems(Object.assign({}, showItems, { [i]: !showItems[i] }))}>${showItems[i] ? 'hide' : 'show'}</button>` : null}</div>` : null}${l.note ? html`<div className="muted sm">${l.note}</div>` : null}</td><td className="r num">${fm(l.amount)}</td></tr>
          ${showItems[i] ? l.items.map((t) => html`<tr key=${t.id} className="brs-sub"><td><span className="ind2">${fD(t.date)} · ${t.desc} ${t.ref ? '· ' + t.ref : ''} ${t.manual ? html`<${Badge} tone="navy">manual item</${Badge}>` : null}</span></td><td className="r num muted">${sgnTxt(t.dir, t.amt)}</td></tr>`) : null}</${React.Fragment}>`)}
          <tr className=${'brs-diff ' + (brs.difference ? 'bad' : '')}><td><b>Difference (derived − actual)</b><div className="muted sm">Must be nil. Never forced to zero.</div></td><td className="r num"><b>${fm(brs.difference)}</b></td></tr>
        </tbody></table>
        ${brs.explain.length ? html`<div className="banner err sm" style=${{ marginTop: 12 }}><${Icon} n="alert" s=${14} /><div><b>Data-integrity gaps (must be fixed or explained)</b>${brs.explain.map((e, i) => html`<div key=${i}>${e.label}: <b className="num">₹${fm(e.amount)}</b></div>`)}</div></div>` : null}
        ${brs.openingDiff ? html`<p className="muted sm">Bank opening (₹${fm(s.bankOpening)}) and book opening (₹${fm(s.bookOpening)}) differ by ₹${fm(Math.abs(brs.openingDiff))}. Genuine prior-period reconciling items belong in “Other reconciling items” below.</p>` : null}
      </${Card}>
      <div>
        <${Card} title="Review checklist" sub="Required before the reconciliation is considered complete">
          <ul className="check">${brs.checklist.map((c, i) => html`<li key=${i} className=${c.ok ? 'ok' : c.soft ? 'soft' : 'open'}><${Icon} n=${c.ok ? 'check' : 'alert'} s=${15} /> <span>${c.label}${c.detail ? html` <em>— ${c.detail}</em>` : null}</span></li>`)}</ul>
          <div className="acts" style=${{ marginTop: 10 }}>${ro ? html`<${Badge} tone="green">Completed ${s.completedAt ? s.completedAt.slice(0, 10) : ''}</${Badge}>` : html`<${Btn} kind="primary" icon="lock" onClick=${() => setFin(true)}>Finalise reconciliation…</${Btn}>`}</div>
        </${Card}>
        <${Card} title="Other reconciling items" sub="Prior-period or approved items not in the files (e.g. a cheque issued last month, still uncleared). They affect the statement exactly like unmatched entries.">
          ${(s.manualItems || []).length === 0 ? html`<p className="muted sm">None added.</p>` : html`<table className="tbl mini"><tbody>${s.manualItems.map((m) => html`<tr key=${m.id}><td>${m.label}<div className="muted sm">${m.side === 'bank-not-in-books' ? 'In bank, not in books' : 'In books, not in bank'}</div></td><td className="r num">${sgnTxt(m.dir, m.amt)}</td><td><${Btn} sm icon="trash" disabled=${ro} onClick=${() => upd((x) => { x.manualItems = x.manualItems.filter((y) => y.id !== m.id); SBR.log(x, 'Reconciling item removed', m.label, userName()); })}></${Btn}></td></tr>`)}</tbody></table>`}
          <div className="mi-form">
            <select className="inp sm" value=${mi.side} onChange=${(e) => setMi({ ...mi, side: e.target.value })}><option value="book-not-in-bank">In books, not in bank</option><option value="bank-not-in-books">In bank, not in books</option></select>
            <select className="inp sm" value=${mi.dir} onChange=${(e) => setMi({ ...mi, dir: e.target.value })}><option value="out">Payment / debit out</option><option value="in">Receipt / credit in</option></select>
            <${UI.MoneyInput} value=${mi.amt} onChange=${(v) => setMi({ ...mi, amt: v })} placeholder="Amount" />
            <input className="inp sm" placeholder="Description" value=${mi.label} onChange=${(e) => setMi({ ...mi, label: e.target.value })} />
            <${Btn} sm kind="navy" disabled=${ro} onClick=${addMI}>Add item</${Btn}></div>
        </${Card}>
      </div></div>
      ${fin ? html`<${Modal} title="Finalise reconciliation" onClose=${() => setFin(false)} footer=${html`<${Btn} onClick=${() => setFin(false)}>Cancel</${Btn}><${Btn} kind="primary" disabled=${brs.status !== 'RECONCILED' && !reason.trim()} onClick=${finalize}>Mark as Completed</${Btn}>`}>
        <p>Status: <b>${brs.status}</b> · difference ₹${fm(brs.difference)}</p>
        <ul className="check">${brs.checklist.map((c, i) => html`<li key=${i} className=${c.ok ? 'ok' : 'open'}><${Icon} n=${c.ok ? 'check' : 'alert'} s=${15} /> ${c.label} ${c.detail ? '— ' + c.detail : ''}</li>`)}</ul>
        ${brs.status !== 'RECONCILED' ? html`<${Field} label="Items remain open. Record why you are finalising anyway (required)"><textarea className="inp" rows="3" value=${reason} onChange=${(e) => setReason(e.target.value)} placeholder="e.g. Remaining differences agreed with auditor; will clear next month"></textarea></${Field}>` : null}
        <p className="muted sm">Completing locks this version. You can later create a revision; the completed version is never overwritten.</p></${Modal}>` : null}
    </div>`;
  }

  /* ============ Journal entries ============ */
  function JournalTab({ s, d, st, upd, ro }) {
    const list = SBR.buildJournals(s, st.settings); const [edit, setEdit] = useState(null);
    const setStatus = (j, status) => upd((x) => { x.journals[j.txnId] = Object.assign({}, x.journals[j.txnId], { status }); SBR.log(x, 'Journal suggestion ' + status.toLowerCase(), j.narration.slice(0, 90) + ' (₹' + fm(j.amount) + ')', userName()); });
    const exp = async (fmt, only) => { try { const r = await SBR.exportReport(s, 'journals', fmt, ctxOf()); if (r.ok) UI.toast('Exported ' + r.filename + (only ? ' (see “Approved (export)” sheet)' : ''), 'ok'); else if (!r.cancelled) UI.toast('Export failed', 'err'); } catch (e) { UI.toast('Export failed: ' + e.message, 'err'); } };
    const uncl = d.um.bank.filter((t) => !(s.classif[t.id] && s.classif[t.id].cls)).length;
    const cols = [
      { key: 'date', label: 'Date', render: (j) => fD(j.date) },
      { key: 'drLedger', label: 'Debit Ledger' }, { key: 'crLedger', label: 'Credit Ledger' },
      { key: 'amount', label: 'Amount', align: 'right', render: (j) => fm(j.amount) },
      { key: 'narration', label: 'Narration', w: 240, render: (j) => html`<span className="clip" title=${j.narration}>${j.narration}</span>` },
      { key: 'reason', label: 'Reason for suggestion', w: 220 },
      { key: 'status', label: 'Status', render: (j) => html`<${Badge} tone=${j.status === 'Approved' ? 'green' : j.status === 'Rejected' ? 'grey' : 'amber'}>${j.status}</${Badge}>` },
      { key: 'act', label: 'Actions', sortable: false, stop: true, render: (j) => html`<div className="acts"><${Btn} sm kind="ok" disabled=${ro || j.status === 'Approved'} onClick=${() => setStatus(j, 'Approved')}>Approve</${Btn}><${Btn} sm icon="edit" disabled=${ro} onClick=${() => setEdit(j)}>Edit</${Btn}><${Btn} sm disabled=${ro || j.status === 'Rejected'} onClick=${() => setStatus(j, 'Rejected')}>Reject</${Btn}>${j.status !== 'Pending' ? html`<${Btn} sm disabled=${ro} onClick=${() => setStatus(j, 'Pending')}>Reset</${Btn}>` : null}</div>` },
    ];
    return html`<div><div className="banner info"><${Icon} n="info" s=${16} /> <span><b>Suggestions only.</b> Nothing is posted to Tally or any accounting system. Entries appear only for bank items you have classified as charges, interest, direct debits or unrecorded receipts — never for ordinary timing differences such as uncleared cheques. ${uncl ? uncl + ' unmatched bank item(s) are still unclassified.' : ''}</span></div>
      <${Card} pad=${false} title="Suggested journal entries" right=${html`<div className="acts"><${Btn} sm kind="ok" disabled=${ro || !list.some((j) => j.status === 'Pending')} onClick=${() => upd((x) => { list.filter((j) => j.status === 'Pending').forEach((j) => { x.journals[j.txnId] = Object.assign({}, x.journals[j.txnId], { status: 'Approved' }); }); SBR.log(x, 'Journal suggestions approved in bulk', list.filter((j) => j.status === 'Pending').length + ' entries', userName()); })}>Approve all pending</${Btn}>
        <${Btn} sm icon="download" disabled=${!list.some((j) => j.status === 'Approved')} onClick=${() => exp('xlsx', true)}>Export approved (Excel)</${Btn}><${Btn} sm icon="download" disabled=${!list.some((j) => j.status === 'Approved')} onClick=${() => exp('csv', true)}>CSV</${Btn}></div>`}>
        <${DataTable} cols=${cols} rows=${list} rowKey=${(j) => j.txnId} defaultSort=${{ key: 'date', dir: 'asc' }} empty="No journal suggestions yet. Classify unmatched bank items (charges, interest, direct debit, unrecorded receipt) to generate them." /></${Card}>
      ${edit ? html`<${JEEdit} j=${edit} onClose=${() => setEdit(null)} onSave=${(e) => { upd((x) => { x.journals[edit.txnId] = Object.assign({}, x.journals[edit.txnId], { edit: e }); SBR.log(x, 'Journal suggestion edited', e.narration.slice(0, 80), userName()); }); setEdit(null); }} />` : null}</div>`;
  }
  function JEEdit({ j, onClose, onSave }) {
    const [e, setE] = useState({ date: j.date || '', drLedger: j.drLedger, crLedger: j.crLedger, amount: j.amount, narration: j.narration });
    return html`<${Modal} title="Edit journal suggestion" onClose=${onClose} footer=${html`<${Btn} onClick=${onClose}>Cancel</${Btn}><${Btn} kind="primary" onClick=${() => onSave(e)}>Save</${Btn}>`}>
      <div className="form-grid"><${Field} label="Date"><input type="date" className="inp" value=${e.date} onChange=${(x) => setE({ ...e, date: x.target.value })} /></${Field}><${Field} label="Amount"><${UI.MoneyInput} value=${e.amount} onChange=${(v) => setE({ ...e, amount: Math.abs(v) })} /></${Field}>
        <${Field} label="Debit ledger"><input className="inp" value=${e.drLedger} onChange=${(x) => setE({ ...e, drLedger: x.target.value })} /></${Field}><${Field} label="Credit ledger"><input className="inp" value=${e.crLedger} onChange=${(x) => setE({ ...e, crLedger: x.target.value })} /></${Field}>
        <${Field} label="Narration" className="span2"><textarea className="inp" rows="2" value=${e.narration} onChange=${(x) => setE({ ...e, narration: x.target.value })}></textarea></${Field}></div></${Modal}>`;
  }

  /* ============ Audit ============ */
  function AuditTab({ s, d }) {
    const rows = (s.audit || []).slice().reverse().map((a, i) => Object.assign({ n: i }, a));
    const mrows = s.matches.slice().reverse();
    return html`<div><${Card} pad=${false} title="Audit trail" sub="Every import, engine run, match, approval, undo, classification and export-relevant action. Source files and original amounts are never modified.">
      <${DataTable} cols=${[{ key: 'ts', label: 'Time (UTC)', render: (a) => a.ts.slice(0, 19).replace('T', ' ') }, { key: 'user', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'detail', label: 'Detail', w: 480 }]} rows=${rows} rowKey=${(a) => a.id} defaultSort=${{ key: 'ts', dir: 'desc' }} pageSize=${10} /></${Card}>
      <${Card} pad=${false} title="Matching decision history" sub="All match records, including undone and rejected.">
        <${DataTable} cols=${[{ key: 'id', label: 'Match ID' }, { key: 'status', label: 'Status', render: (m) => html`<${Badge} tone=${UI.statusTone(m.status)}>${UI.statusLabel(m.status)}</${Badge}>` }, { key: 'method', label: 'Method' }, { key: 'confidence', label: 'Confidence', render: (m) => html`<${Badge} tone=${UI.confTone(m.confidence)}>${m.confidence}</${Badge}>` }, { key: 'rows', label: 'Rows', render: (m) => 'B ' + m.bankIds.map((i) => (d.byId[i] || {}).rowNo).join(',') + ' ↔ K ' + m.bookIds.map((i) => (d.byId[i] || {}).rowNo).join(',') }, { key: 'bankTotal', label: 'Bank ₹', align: 'right', render: (m) => fm(m.bankTotal) }, { key: 'bookTotal', label: 'Book ₹', align: 'right', render: (m) => fm(m.bookTotal) }, { key: 'createdBy', label: 'By' }, { key: 'remarks', label: 'Remarks' }]} rows=${mrows} rowKey=${(m) => m.id} pageSize=${10} /></${Card}></div>`;
  }
})(window);
