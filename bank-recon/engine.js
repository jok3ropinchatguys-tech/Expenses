/* Smart Bank Reconciliation — deterministic matching engine, exceptions, BRS and journal suggestions. */
(function (g) {
  'use strict';
  const SBR = g.SBR;

  SBR.DEFAULT_MATCH_CFG = {
    dateTol: 1, refDateMax: 45, narrThreshold: 0.5, highMin: 80, medMin: 50,
    autoMin: 'Medium', // matches below this confidence become Suggested (need review)
    rules: { exact: true, amountRef: true, amountDate: true, narrationOnly: false, partial: true, multi: true },
    splitWindow: 7, maxSplit: 4,
  };
  const RANK = { High: 3, Medium: 2, Low: 1 };
  SBR.confRank = (c) => RANK[c] || 0;

  const ACTIVE_STATUS = ['Auto', 'Approved', 'Manual'];
  SBR.isActiveMatch = (m) => ACTIVE_STATUS.includes(m.status);
  SBR.matchedIds = function (matches) {
    const b = new Set(), k = new Set();
    matches.forEach((m) => { if (SBR.isActiveMatch(m)) { m.bankIds.forEach((i) => b.add(i)); m.bookIds.forEach((i) => k.add(i)); } });
    return { bank: b, book: k };
  };

  function confOf(score, cfg) { return score >= cfg.highMin ? 'High' : score >= cfg.medMin ? 'Medium' : 'Low'; }

  /* Run the engine. Keeps Approved/Manual matches, replaces Auto/Suggested.
     Returns { matches, ambiguities, partials, signMismatches, log } */
  SBR.runMatching = function (s, cfgIn) {
    const cfg = Object.assign({}, SBR.DEFAULT_MATCH_CFG, cfgIn || {});
    cfg.rules = Object.assign({}, SBR.DEFAULT_MATCH_CFG.rules, (cfgIn && cfgIn.rules) || {});
    const kept = (s.matches || []).filter((m) => m.status === 'Approved' || m.status === 'Manual' || m.status === 'Rejected' || m.status === 'Undone');
    const lockedIds = SBR.matchedIds(kept);
    const rejected = new Set();
    kept.filter((m) => m.status === 'Rejected').forEach((m) => rejected.add(pairKey(m.bankIds, m.bookIds)));
    const bank = SBR.active(s.bankTxns).filter((t) => !lockedIds.bank.has(t.id));
    const book = SBR.active(s.bookTxns).filter((t) => !lockedIds.book.has(t.id));
    const usedB = new Set(), usedK = new Set();
    const out = []; const ambiguities = []; let seq = 1;
    const now = new Date().toISOString();
    const mk = (b, k, o) => ({
      id: 'M-' + Date.now().toString(36) + '-' + (seq++), bankIds: b, bookIds: k, method: o.method, rule: o.rule, confidence: o.confidence, score: o.score,
      reasons: o.reasons || [], status: o.status, bankTotal: o.bankTotal, bookTotal: o.bookTotal, variance: o.variance || 0,
      dateDiff: o.dateDiff === undefined ? null : o.dateDiff, remarks: '', createdAt: now, createdBy: 'Matching engine', flags: o.flags || [],
    });
    const statusFor = (conf, flags) => (flags.includes('ref-conflict') || RANK[conf] < RANK[cfg.autoMin] ? 'Suggested' : 'Auto');

    const group = (list) => { const m = {}; list.forEach((t) => { (m[t.dir + '|' + t.amt] = m[t.dir + '|' + t.amt] || []).push(t); }); return m; };

    // Generic mutual-best stage
    function stage(name, scoreFn, build, acceptFn) {
      const gb = group(bank.filter((t) => !usedB.has(t.id))), gk = group(book.filter((t) => !usedK.has(t.id)));
      const cands = [];
      Object.keys(gb).forEach((key) => {
        const ks = gk[key]; if (!ks) return;
        gb[key].forEach((b) => ks.forEach((k) => {
          if (rejected.has(pairKey([b.id], [k.id]))) return;
          const r = scoreFn(b, k); if (r) cands.push({ b, k, r });
        }));
      });
      const bestB = {}, bestK = {};
      cands.forEach((c) => { if (!bestB[c.b.id] || c.r.score > bestB[c.b.id]) bestB[c.b.id] = c.r.score; if (!bestK[c.k.id] || c.r.score > bestK[c.k.id]) bestK[c.k.id] = c.r.score; });
      const topB = {}, topK = {};
      cands.forEach((c) => {
        if (c.r.score === bestB[c.b.id]) (topB[c.b.id] = topB[c.b.id] || []).push(c);
        if (c.r.score === bestK[c.k.id]) (topK[c.k.id] = topK[c.k.id] || []).push(c);
      });
      const ambB = (id) => new Set(topB[id].map((c) => SBR.sig(c.k))).size > 1;
      const ambK = (id) => new Set(topK[id].map((c) => SBR.sig(c.b))).size > 1;
      const sorted = cands.filter((c) => c.r.score === bestB[c.b.id] && c.r.score === bestK[c.k.id]).sort((x, y) => y.r.score - x.r.score || (x.b.rowNo - y.b.rowNo) || (x.k.rowNo - y.k.rowNo));
      sorted.forEach((c) => {
        if (usedB.has(c.b.id) || usedK.has(c.k.id)) return;
        if (ambB(c.b.id) || ambK(c.k.id)) return;
        if (acceptFn && !acceptFn(c)) return;
        const m = build(c);
        out.push(m); usedB.add(c.b.id); usedK.add(c.k.id);
      });
      // record ambiguities among the still-unused
      Object.keys(topB).forEach((id) => {
        if (usedB.has(id)) return;
        if (ambB(id)) {
          const ids = topB[id].map((c) => c.k.id).filter((x) => !usedK.has(x));
          if (ids.length > 1) ambiguities.push({ side: 'bank', id, otherIds: ids, stage: name });
        }
      });
      Object.keys(topK).forEach((id) => {
        if (usedK.has(id)) return;
        if (ambK(id)) {
          const ids = topK[id].map((c) => c.b.id).filter((x) => !usedB.has(x));
          if (ids.length > 1) ambiguities.push({ side: 'book', id, otherIds: ids, stage: name });
        }
      });
    }
    const dd = (b, k) => (b.date && k.date ? Math.abs(SBR.daysBetween(b.date, k.date)) : null);
    const refHit = (b, k) => SBR.refsIntersect(b.refs, k.refs);
    const refConflict = (b, k) => b.refs.length > 0 && k.refs.length > 0 && !refHit(b, k) && (b.ref || k.ref);
    const narr = (b, k) => (b.nd && k.nd ? SBR.similarity(b.desc, k.desc) : 0);

    // Rule 1 — Exact: amount + date + reference
    if (cfg.rules.exact) stage('exact', (b, k) => {
      if (dd(b, k) !== 0 || !refHit(b, k)) return null;
      const n = narr(b, k); return { score: 95 + n * 5, n };
    }, (c) => mk([c.b.id], [c.k.id], { method: 'Exact (Amount + Date + Reference)', rule: 1, confidence: 'High', score: Math.round(c.r.score), reasons: ['Same amount', 'Same date', 'Reference matches'], status: 'Auto', bankTotal: c.b.amt, bookTotal: c.k.amt, dateDiff: 0 }));

    // Rule 2 — Amount + reference (date may differ)
    if (cfg.rules.amountRef) stage('amountRef', (b, k) => {
      if (!refHit(b, k)) return null;
      const d = dd(b, k);
      if (d !== null && d > cfg.refDateMax) return null;
      const n = narr(b, k);
      let sc = 60 + (d === null ? 0 : d <= cfg.dateTol ? 35 - 6 * d : 0) + (n >= cfg.narrThreshold ? 10 : 0);
      return { score: sc, d, n };
    }, (c) => {
      const d = c.r.d; const conf = confOf(c.r.score, cfg); const reasons = ['Same amount', 'Reference matches'];
      if (d === null) reasons.push('Date unavailable on one side'); else if (d > cfg.dateTol) reasons.push('Date differs by ' + d + ' day(s) — beyond tolerance, reference governs'); else reasons.push('Date within tolerance (' + d + ' day)');
      return mk([c.b.id], [c.k.id], { method: 'Amount + Reference', rule: 2, confidence: conf, score: Math.round(c.r.score), reasons, status: statusFor(conf, []), bankTotal: c.b.amt, bookTotal: c.k.amt, dateDiff: d });
    });

    // Rule 3 — Amount + date (+ narration as supporting evidence only)
    if (cfg.rules.amountDate) stage('amountDate', (b, k) => {
      const d = dd(b, k); if (d === null || d > cfg.dateTol) return null;
      const n = narr(b, k);
      const conflict = refConflict(b, k);
      let sc = 15 + (35 - 6 * d) + (n >= cfg.narrThreshold ? 25 : n >= cfg.narrThreshold / 2 ? 10 : 0) - (conflict ? 30 : 0);
      return { score: sc, d, n, conflict };
    }, (c) => {
      const conf = c.r.conflict ? 'Low' : confOf(c.r.score, cfg);
      const reasons = ['Same amount', c.r.d === 0 ? 'Same date' : 'Date differs by ' + c.r.d + ' day(s) (within tolerance)', c.r.n >= cfg.narrThreshold ? 'Narration supports (' + Math.round(c.r.n * 100) + '% similar)' : 'No narration support', 'Only candidate on both sides'];
      const flags = c.r.conflict ? ['ref-conflict'] : [];
      if (c.r.conflict) reasons.push('Both sides carry different references — review required');
      return mk([c.b.id], [c.k.id], { method: 'Amount + Date' + (c.r.n >= cfg.narrThreshold ? ' + Narration' : ''), rule: 3, confidence: conf, score: Math.round(c.r.score), reasons, status: statusFor(conf, flags), bankTotal: c.b.amt, bookTotal: c.k.amt, dateDiff: c.r.d, flags });
    });

    // Rule 4 — narration-based (optional; always a suggestion, never auto-reconciled)
    if (cfg.rules.narrationOnly) stage('narration', (b, k) => {
      const d = dd(b, k); if (d !== null && d > cfg.refDateMax) return null;
      const n = narr(b, k); if (n < 0.8) return null;
      return { score: n * 40, d, n };
    }, (c) => mk([c.b.id], [c.k.id], { method: 'Narration similarity (suggestion only)', rule: 4, confidence: 'Low', score: Math.round(c.r.score), reasons: ['Same amount', 'Narration ' + Math.round(c.r.n * 100) + '% similar', 'Narration alone is never proof — review required'], status: 'Suggested', bankTotal: c.b.amt, bookTotal: c.k.amt, dateDiff: c.r.d, flags: ['narration-only'] }));

    // Rule 7 — multiple-transaction matching (always Suggested)
    if (cfg.rules.multi) {
      const tryOne = (anchors, pool, anchorIsBank) => {
        const sugB = new Set(), sugK = new Set();
        out.forEach((m) => { if (m.status === 'Suggested') { m.bankIds.forEach((i) => sugB.add(i)); m.bookIds.forEach((i) => sugK.add(i)); } });
        anchors.forEach((a) => {
          if (anchorIsBank ? usedB.has(a.id) || sugB.has(a.id) : usedK.has(a.id) || sugK.has(a.id)) return;
          const cand = pool.filter((p) => !(anchorIsBank ? usedK.has(p.id) || sugK.has(p.id) : usedB.has(p.id) || sugB.has(p.id)) && p.dir === a.dir && p.amt < a.amt && (!a.date || !p.date || Math.abs(SBR.daysBetween(a.date, p.date)) <= cfg.splitWindow));
          if (cand.length < 2) return;
          cand.sort((x, y) => (x.date || '').localeCompare(y.date || ''));
          const lim = cand.slice(0, 30); const sols = [];
          const dfs = (i, left, chosen) => {
            if (sols.length > 3) return;
            if (left === 0 && chosen.length >= 2) { sols.push(chosen.slice()); return; }
            if (chosen.length >= cfg.maxSplit || i >= lim.length) return;
            for (let j = i; j < lim.length; j++) { if (lim[j].amt <= left) { chosen.push(lim[j]); dfs(j + 1, left - lim[j].amt, chosen); chosen.pop(); } }
          };
          dfs(0, a.amt, []);
          if (sols.length !== 1) return;
          const sol = sols[0];
          const d = sol.map((p) => (a.date && p.date ? Math.abs(SBR.daysBetween(a.date, p.date)) : 0));
          const ev = sol.some((p) => SBR.refsIntersect(a.refs, p.refs)) || sol.some((p) => SBR.similarity(a.desc, p.desc) >= cfg.narrThreshold);
          const m = mk(anchorIsBank ? [a.id] : sol.map((p) => p.id), anchorIsBank ? sol.map((p) => p.id) : [a.id], {
            method: anchorIsBank ? 'One bank entry ↔ multiple book entries' : 'Multiple bank entries ↔ one book entry', rule: 7, confidence: ev ? 'Medium' : 'Low', score: ev ? 55 : 30,
            reasons: ['Amounts of ' + sol.length + ' entries add up exactly to ' + SBR.fmtMoney(a.amt), 'Unique combination found within ' + cfg.splitWindow + ' days', 'Aggregation matches always need your confirmation'],
            status: 'Suggested', bankTotal: anchorIsBank ? a.amt : SBR.sum(sol, (p) => p.amt), bookTotal: anchorIsBank ? SBR.sum(sol, (p) => p.amt) : a.amt, dateDiff: Math.max.apply(null, d), flags: ['aggregate'],
          });
          if (rejected.has(pairKey(m.bankIds, m.bookIds))) return;
          out.push(m);
        });
      };
      tryOne(bank.filter((t) => !usedB.has(t.id)), book.filter((t) => !usedK.has(t.id)), true);
      tryOne(book.filter((t) => !usedK.has(t.id)), bank.filter((t) => !usedB.has(t.id)), false);
    }

    const result = { matches: kept.concat(out), ambiguities };
    // Partials & sign mismatches among leftovers (informational — never reconciled)
    const sugged = SBR.matchedIds(out.filter((m) => m.status === 'Suggested').map((m) => Object.assign({}, m, { status: 'Auto' })));
    const leftB = bank.filter((t) => !usedB.has(t.id)), leftK = book.filter((t) => !usedK.has(t.id));
    result.partials = []; result.signMismatches = [];
    if (cfg.rules.partial) {
      leftB.forEach((b) => {
        const cs = leftK.filter((k) => k.dir === b.dir && k.amt !== b.amt && (refHit(b, k) || (narr(b, k) >= cfg.narrThreshold && dd(b, k) !== null && dd(b, k) <= cfg.dateTol + 2)));
        if (cs.length && cs.length <= 3) cs.forEach((k) => result.partials.push({ bankId: b.id, bookId: k.id, bankAmt: b.amt, bookAmt: k.amt, diff: b.amt - k.amt, byRef: refHit(b, k) }));
      });
    }
    leftB.forEach((b) => {
      leftK.forEach((k) => {
        if (k.dir !== b.dir && k.amt === b.amt && (refHit(b, k) || (dd(b, k) !== null && dd(b, k) <= cfg.dateTol + 2 && narr(b, k) >= 0.3))) result.signMismatches.push({ bankId: b.id, bookId: k.id, amt: b.amt });
      });
    });
    void sugged;
    return result;
  };
  function pairKey(b, k) { return b.slice().sort().join('+') + '~' + k.slice().sort().join('+'); }
  SBR.pairKey = pairKey;

  /* ---------------- Exceptions ---------------- */
  SBR.buildExceptions = function (s) {
    const ex = []; const state = s.exceptionState || {};
    const byId = {}; (s.bankTxns || []).concat(s.bookTxns || []).forEach((t) => (byId[t.id] = t));
    const push = (type, label, severity, bankIds, bookIds, detail, amount) => {
      const key = type + ':' + bankIds.slice().sort().join(',') + ':' + bookIds.slice().sort().join(',');
      const st = state[key] || {};
      ex.push({ key, type, label, severity, bankIds, bookIds, detail, amount: amount || 0, status: st.status || 'Open', remark: st.remark || '' });
    };
    const mIds = SBR.matchedIds(s.matches || []);
    // duplicates
    [['bank', s.bankTxns], ['book', s.bookTxns]].forEach(([src, list]) => {
      const act = SBR.active(list || []); const groups = {};
      act.forEach((t) => { const k = SBR.sig(t); (groups[k] = groups[k] || []).push(t); });
      const refg = {};
      act.forEach((t) => { if (t.ref) { const rr = SBR.extractRefs(t.ref, ''); if (rr.length) { const k = t.dir + '|' + t.amt + '|' + rr.join(','); (refg[k] = refg[k] || []).push(t); } } });
      const seen = new Set();
      Object.values(groups).concat(Object.values(refg)).forEach((l) => {
        if (l.length < 2) return; const ids = l.map((t) => t.id).sort(); const k = ids.join(','); if (seen.has(k)) return; seen.add(k);
        push('duplicate', 'Duplicate ' + (src === 'bank' ? 'bank' : 'book') + ' entry', 'High', src === 'bank' ? ids : [], src === 'book' ? ids : [], l.length + ' entries with same date/amount/reference (' + SBR.fmtMoney(l[0].amt) + ' ' + l[0].dir + '). Verify whether genuine or posted twice.', l[0].amt);
      });
    });
    // invalid dates / amounts
    (s.bankTxns || []).concat(s.bookTxns || []).forEach((t) => {
      const b = t.source === 'bank';
      if (t.issues.includes('invalid-date') || t.issues.includes('blank-date')) push('invalid-date', 'Invalid / missing date', 'Medium', b ? [t.id] : [], b ? [] : [t.id], 'Row ' + t.rowNo + ': date "' + (t.dateRaw || '(blank)') + '" could not be read.', t.amt);
      if (t.issues.includes('invalid-amount')) push('invalid-amount', 'Invalid amount (excluded)', 'High', b ? [t.id] : [], b ? [] : [t.id], 'Row ' + t.rowNo + ': amount could not be read (debit "' + t.debitRaw + '", credit "' + t.creditRaw + '").', 0);
    });
    // partial / mismatches
    const eng = s.engineInfo || {};
    (eng.partials || []).forEach((p) => {
      if (mIds.bank.has(p.bankId) || mIds.book.has(p.bookId)) return;
      push(p.byRef ? 'amount-mismatch' : 'partial', p.byRef ? 'Amount mismatch (same reference)' : 'Possible partial payment', 'High', [p.bankId], [p.bookId], 'Bank ' + SBR.fmtMoney(p.bankAmt) + ' vs book ' + SBR.fmtMoney(p.bookAmt) + ' — difference ' + SBR.fmtMoney(Math.abs(p.diff)) + '. Not reconciled automatically; use Manual Match to approve a split or record the variance.', Math.abs(p.diff));
    });
    (eng.signMismatches || []).forEach((p) => {
      if (mIds.bank.has(p.bankId) || mIds.book.has(p.bookId)) return;
      push('sign-mismatch', 'Debit/credit direction mismatch', 'High', [p.bankId], [p.bookId], 'Same amount ' + SBR.fmtMoney(p.amt) + ' but opposite direction (' + byId[p.bankId].dir + ' in bank, ' + byId[p.bookId].dir + ' in books). Likely posted to the wrong side in books.', p.amt);
    });
    (eng.ambiguities || []).forEach((a) => {
      if (a.side === 'bank') { if (!mIds.bank.has(a.id)) push('multiple', 'Multiple possible matches', 'Medium', [a.id], a.otherIds.filter((i) => !mIds.book.has(i)), 'Bank entry has ' + a.otherIds.length + ' equally likely book candidates. Choose manually.', byId[a.id] ? byId[a.id].amt : 0); }
      else if (!mIds.book.has(a.id)) push('multiple', 'Multiple possible matches', 'Medium', a.otherIds.filter((i) => !mIds.bank.has(i)), [a.id], 'Book entry has ' + a.otherIds.length + ' equally likely bank candidates. Choose manually.', byId[a.id] ? byId[a.id].amt : 0);
    });
    (s.matches || []).filter((m) => m.status === 'Suggested' || SBR.isActiveMatch(m)).forEach((m) => {
      if (m.flags && m.flags.includes('ref-conflict')) push('ref-mismatch', 'Reference mismatch', 'Medium', m.bankIds, m.bookIds, 'Amount and date agree but the references on the two sides differ.', m.bankTotal);
      if (m.variance) push('variance', 'Approved with amount variance', 'High', m.bankIds, m.bookIds, 'Match approved with a difference of ' + SBR.fmtMoney(Math.abs(m.variance)) + ' carried to the BRS.', Math.abs(m.variance));
    });
    // balances
    const bi = SBR.bankBalanceCheck(s);
    if (bi.hasBalances) {
      if (bi.openingGap) push('balance', 'Opening balance discrepancy', 'High', [], [], 'Entered bank opening differs from the statement-implied opening by ' + SBR.fmtMoney(Math.abs(bi.openingGap)) + '.', Math.abs(bi.openingGap));
      if (bi.closingGap) push('balance', 'Closing balance discrepancy', 'High', [], [], 'Statement closing ' + SBR.fmtMoney(bi.stmtClosing) + ' vs computed ' + SBR.fmtMoney(bi.computedClosing) + '.', Math.abs(bi.closingGap));
    }
    const bk = SBR.bookBalanceCheck(s);
    if (bk.ledgerClosing !== null && bk.closingGap) push('balance', 'Book closing balance discrepancy', 'High', [], [], 'Tally closing ' + SBR.fmtMoney(bk.ledgerClosing) + ' vs computed ' + SBR.fmtMoney(bk.computedClosing) + '.', Math.abs(bk.closingGap));
    return ex;
  };

  /* ---------------- Classification ---------------- */
  SBR.CLASSES = {
    bank: [
      { v: 'bank-charges', label: 'Bank charges not recorded', je: true, dir: 'out' },
      { v: 'interest', label: 'Interest credited', je: true, dir: 'in' },
      { v: 'direct-debit', label: 'Direct debit', je: true, dir: 'out' },
      { v: 'direct-credit', label: 'Customer deposit / receipt not recorded', je: true, dir: 'in' },
      { v: 'bank-error', label: 'Bank error (to raise with bank)', je: false },
      { v: 'other', label: 'Other pending transaction', je: false },
    ],
    book: [
      { v: 'cheque-issued', label: 'Cheque issued, not presented', dir: 'out' },
      { v: 'deposit-transit', label: 'Deposit recorded, not credited', dir: 'in' },
      { v: 'payment-pending', label: 'Payment pending / not yet debited', dir: 'out' },
      { v: 'wrong-date', label: 'Recorded with incorrect date', dir: null },
      { v: 'missing-bank', label: 'Missing bank transaction', dir: null },
      { v: 'book-error', label: 'Error in books (to correct)', dir: null },
      { v: 'other', label: 'Other', dir: null },
    ],
  };
  SBR.classLabel = (src, v) => { const c = SBR.CLASSES[src].find((x) => x.v === v); return c ? c.label : 'Unclassified'; };
  // keyword-based HINT only — never applied automatically
  SBR.suggestClass = function (t) {
    const d = (t.desc || '').toUpperCase();
    if (t.source === 'bank') {
      if (t.dir === 'out' && /(CHARGE|CHRG|CHG|FEE|SMS|GST|AMC|COMMISSION|PENAL)/.test(d)) return 'bank-charges';
      if (t.dir === 'in' && /(INT\.? ?PD|INTEREST|INT CR|INT\.CR|CREDIT INTEREST)/.test(d)) return 'interest';
      if (t.dir === 'out' && /(NACH|ECS|ACH D|EMI|MANDATE|DIRECT DEBIT|AUTO DEBIT|SI )/.test(d)) return 'direct-debit';
      if (t.dir === 'in' && /(CASH DEP|CHQ DEP|CLG DEP|DEPOSIT)/.test(d)) return 'direct-credit';
      return 'other';
    }
    if (t.dir === 'out' && (/(CHQ|CHEQUE|CHECK)/.test(d) || /cheque|payment/i.test(t.voucherType))) return 'cheque-issued';
    if (t.dir === 'in' && /(DEPOSIT|CHQ|CHEQUE|RECEIPT)/.test(d + ' ' + t.voucherType.toUpperCase())) return 'deposit-transit';
    return 'other';
  };

  /* ---------------- Status helpers ---------------- */
  SBR.statusMaps = function (s) {
    const bank = {}, book = {};
    (s.matches || []).forEach((m) => {
      if (!SBR.isActiveMatch(m) && m.status !== 'Suggested') return;
      m.bankIds.forEach((i) => { if (!bank[i] || SBR.isActiveMatch(m)) bank[i] = m; });
      m.bookIds.forEach((i) => { if (!book[i] || SBR.isActiveMatch(m)) book[i] = m; });
    });
    return { bank, book };
  };
  SBR.unmatched = function (s) {
    const ids = SBR.matchedIds(s.matches || []);
    return { bank: SBR.active(s.bankTxns || []).filter((t) => !ids.bank.has(t.id)), book: SBR.active(s.bookTxns || []).filter((t) => !ids.book.has(t.id)) };
  };

  /* ---------------- Stats ---------------- */
  SBR.stats = function (s, range) {
    const inR = (t) => !range || (t.date && (!range.from || t.date >= range.from) && (!range.to || t.date <= range.to));
    const bankA = SBR.active(s.bankTxns || []).filter(inR), bookA = SBR.active(s.bookTxns || []).filter(inR);
    const ids = SBR.matchedIds(s.matches || []);
    const mb = bankA.filter((t) => ids.bank.has(t.id)), mk = bookA.filter((t) => ids.book.has(t.id));
    const total = bankA.length + bookA.length;
    const ex = SBR.buildExceptions(s);
    const brs = SBR.buildBRS(s);
    return {
      bankTotal: bankA.length, bookTotal: bookA.length, matchedBank: mb.length, matchedBook: mk.length,
      matchedPairs: (s.matches || []).filter(SBR.isActiveMatch).length,
      unmatchedBank: bankA.length - mb.length, unmatchedBook: bookA.length - mk.length,
      completion: total ? Math.round(((mb.length + mk.length) / total) * 1000) / 10 : 0,
      difference: brs.difference, pendingSuggestions: (s.matches || []).filter((m) => m.status === 'Suggested').length,
      awaitingApproval: (s.matches || []).filter((m) => m.status === 'Auto').length,
      openExceptions: ex.filter((e) => e.status === 'Open').length, unclassified: brs.unclassifiedCount,
      bankAll: bankA, bookAll: bookA, matchedBankIds: ids.bank, matchedBookIds: ids.book,
    };
  };

  /* ---------------- BRS ---------------- */
  // Reconciling items = unmatched txns (+ manual prior-period items). Effects are computed arithmetically;
  // classification only groups/labels them and gates "review complete".
  SBR.buildBRS = function (s, startFrom) {
    startFrom = startFrom || s.brsStart || 'bank';
    const um = SBR.unmatched(s);
    const manual = (s.manualItems || []).map((m) => ({ id: m.id, source: m.side === 'bank-not-in-books' ? 'bank' : 'book', dir: m.dir, amt: m.amt, desc: m.label, date: m.date || null, manual: true, cls: m.cls || 'other', refs: [], ref: '' }));
    const ub = um.bank.concat(manual.filter((m) => m.source === 'bank')), uk = um.book.concat(manual.filter((m) => m.source === 'book'));
    const cl = s.classif || {};
    const clsOf = (t) => (t.manual ? t.cls : (cl[t.id] && cl[t.id].cls) || '');
    const bi = SBR.bankBalanceCheck(s), bk = SBR.bookBalanceCheck(s);
    const stmtClosing = s.bankClosingStmt !== null && s.bankClosingStmt !== undefined ? s.bankClosingStmt : bi.hasBalances ? bi.stmtClosing : bi.computedClosing;
    const bookClosing = bk.ledgerClosing !== null ? bk.ledgerClosing : bk.computedClosing;
    const sgn = (t) => (t.dir === 'in' ? t.amt : -t.amt);
    const ubankNet = SBR.sum(ub, sgn), ubookNet = SBR.sum(uk, sgn);
    const variance = SBR.sum((s.matches || []).filter(SBR.isActiveMatch), (m) => m.variance || 0);
    // group lines
    const grp = (list, src) => {
      const groups = {};
      list.forEach((t) => { const c = clsOf(t) || 'unclassified'; const k = c + '|' + t.dir; (groups[k] = groups[k] || { cls: c, dir: t.dir, items: [] }).items.push(t); });
      return Object.keys(groups).map((k) => {
        const g2 = groups[k]; const def = SBR.CLASSES[src].find((x) => x.v === g2.cls);
        const dirTxt = g2.dir === 'in' ? 'receipts / credits' : 'payments / debits';
        const label = g2.cls === 'unclassified' ? 'Unclassified ' + dirTxt + ' — pending review' : (def && def.dir) || (def && def.je) ? SBR.classLabel(src, g2.cls) : SBR.classLabel(src, g2.cls) + ' (' + dirTxt + ')';
        return { cls: g2.cls, dir: g2.dir, label, items: g2.items, net: SBR.sum(g2.items, sgn) };
      });
    };
    const bankGroups = grp(ub, 'bank'), bookGroups = grp(uk, 'book');
    const unclassifiedCount = ub.concat(uk).filter((t) => !clsOf(t)).length;
    const lines = [];
    let start, derivedLabel, actualLabel, derived, actual, startLabel;
    if (startFrom === 'bank') {
      startLabel = 'Balance as per bank statement';
      start = stmtClosing;
      lines.push({ kind: 'start', label: startLabel, amount: start, note: 'Closing balance of the bank statement (credit balance positive)' });
      // book entries not on bank: receipts add, payments deduct
      bookGroups.forEach((g2) => lines.push({ kind: 'item', label: (g2.net >= 0 ? 'Add: ' : 'Less: ') + g2.label, amount: g2.net, items: g2.items, sub: 'Entries in books, not in bank' + (g2.cls === 'unclassified' ? ' (unclassified)' : ''), unclassified: g2.cls === 'unclassified' }));
      // bank entries not in books: reverse sign
      bankGroups.forEach((g2) => lines.push({ kind: 'item', label: (g2.net >= 0 ? 'Less: ' : 'Add: ') + g2.label, amount: -g2.net, items: g2.items, sub: 'Entries in bank, not in books' + (g2.cls === 'unclassified' ? ' (unclassified)' : ''), unclassified: g2.cls === 'unclassified' }));
      if (variance) lines.push({ kind: 'item', label: (variance > 0 ? 'Less: ' : 'Add: ') + 'Approved amount variance on matched items', amount: -variance, items: [], sub: 'Matches approved with a difference' });
      derived = start + ubookNet - ubankNet - variance;
      derivedLabel = 'Balance as per books (derived)'; actualLabel = 'Balance as per books (Tally closing)'; actual = bookClosing;
    } else {
      startLabel = 'Balance as per books (cash book / Tally)';
      start = bookClosing;
      lines.push({ kind: 'start', label: startLabel, amount: start, note: 'Closing balance of the bank ledger (debit balance positive)' });
      bankGroups.forEach((g2) => lines.push({ kind: 'item', label: (g2.net >= 0 ? 'Add: ' : 'Less: ') + g2.label, amount: g2.net, items: g2.items, sub: 'Entries in bank, not in books' + (g2.cls === 'unclassified' ? ' (unclassified)' : ''), unclassified: g2.cls === 'unclassified' }));
      bookGroups.forEach((g2) => lines.push({ kind: 'item', label: (g2.net >= 0 ? 'Less: ' : 'Add: ') + g2.label, amount: -g2.net, items: g2.items, sub: 'Entries in books, not in bank' + (g2.cls === 'unclassified' ? ' (unclassified)' : ''), unclassified: g2.cls === 'unclassified' }));
      if (variance) lines.push({ kind: 'item', label: (variance > 0 ? 'Add: ' : 'Less: ') + 'Approved amount variance on matched items', amount: variance, items: [], sub: 'Matches approved with a difference' });
      derived = start + ubankNet + variance - ubookNet;
      derivedLabel = 'Balance as per bank statement (derived)'; actualLabel = 'Balance as per bank statement'; actual = stmtClosing;
    }
    lines.push({ kind: 'derived', label: derivedLabel, amount: derived });
    lines.push({ kind: 'actual', label: actualLabel, amount: actual });
    const difference = derived - actual;
    // Data-integrity issues: these are NOT reconciling items; they must be fixed or explained.
    const explain = [];
    if (bi.hasBalances && bi.openingGap) explain.push({ label: 'Opening balance entered (' + SBR.fmtMoney(s.bankOpening) + ') differs from the statement-implied opening (' + SBR.fmtMoney(bi.impliedOpening) + ')', amount: bi.openingGap });
    if (stmtClosing - bi.computedClosing) explain.push({ label: 'Bank statement closing (' + SBR.fmtMoney(stmtClosing) + ') does not agree with opening + credits − debits (' + SBR.fmtMoney(bi.computedClosing) + ')', amount: stmtClosing - bi.computedClosing });
    if (bookClosing - bk.computedClosing) explain.push({ label: 'Tally closing (' + SBR.fmtMoney(bookClosing) + ') does not agree with opening + debits − credits (' + SBR.fmtMoney(bk.computedClosing) + ')', amount: bookClosing - bk.computedClosing });
    const openingDiff = s.bankOpening - s.bookOpening;
    const pending = (s.matches || []).filter((m) => m.status === 'Suggested').length;
    const awaiting = (s.matches || []).filter((m) => m.status === 'Auto').length;
    const exOpen = SBR.buildExceptions(s).filter((e) => e.status === 'Open' && e.severity === 'High').length;
    const checklist = [
      { ok: difference === 0, label: 'Arithmetic difference is nil', detail: difference === 0 ? '' : SBR.fmtMoney(difference) + ' unexplained' },
      { ok: explain.length === 0, label: 'Opening / closing balances agree with the files', detail: explain.length ? explain.length + ' discrepancy(ies)' : '' },
      { ok: unclassifiedCount === 0, label: 'Every reconciling item is classified', detail: unclassifiedCount ? unclassifiedCount + ' unclassified' : '' },
      { ok: pending === 0, label: 'No suggested matches awaiting decision', detail: pending ? pending + ' pending' : '' },
      { ok: awaiting === 0, label: 'Automatic matches reviewed & approved', detail: awaiting ? awaiting + ' not yet approved' : '', soft: true },
      { ok: exOpen === 0, label: 'High-severity exceptions resolved or noted', detail: exOpen ? exOpen + ' open' : '' },
    ];
    const hardOk = checklist.filter((c) => !c.soft).every((c) => c.ok);
    const status = difference !== 0 || explain.length ? 'NOT RECONCILED' : hardOk && awaiting === 0 ? 'RECONCILED' : 'BALANCED — REVIEW PENDING';
    return {
      startFrom, lines, start, derived, actual, difference, explain, openingDiff, checklist, status, unclassifiedCount,
      stmtClosing, bookClosing, bankComputedClosing: bi.computedClosing, bookComputedClosing: bk.computedClosing,
      bankCredits: bi.inSum, bankDebits: bi.outSum, bookReceipts: bk.inSum, bookPayments: bk.outSum, variance,
      ubankNet, ubookNet, unmatchedBank: ub, unmatchedBook: uk, bankGroups, bookGroups,
    };
  };

  /* ---------------- Journal suggestions ---------------- */
  SBR.buildJournals = function (s, settings) {
    const cl = s.classif || {}; const js = s.journals || {};
    const acct = s.accountSnapshot || {}; const bankLedger = acct.ledgerName || 'Bank A/c';
    const L = (settings && settings.ledgers) || {};
    const um = SBR.unmatched(s).bank; const out = [];
    um.forEach((t) => {
      const c = cl[t.id] && cl[t.id].cls; const def = SBR.CLASSES.bank.find((x) => x.v === c);
      if (!def || !def.je) return;
      let dr, cr, reason;
      if (c === 'bank-charges') { dr = L.charges || 'Bank Charges'; cr = bankLedger; reason = 'Charge debited by bank but not recorded in books.'; }
      else if (c === 'interest') { dr = bankLedger; cr = L.interest || 'Interest Income'; reason = 'Interest credited by bank but not recorded in books.'; }
      else if (c === 'direct-debit') { dr = L.suspense || 'Suspense A/c'; cr = bankLedger; reason = 'Direct debit by bank; party/expense ledger to be identified.'; }
      else { dr = bankLedger; cr = L.suspense || 'Suspense A/c'; reason = 'Receipt in bank not recorded in books; party ledger to be identified.'; }
      const st = js[t.id] || {};
      const e = st.edit || {};
      out.push({
        txnId: t.id, status: st.status || 'Pending', date: e.date || t.date, drLedger: e.drLedger || dr, crLedger: e.crLedger || cr,
        amount: e.amount !== undefined ? e.amount : t.amt, narration: e.narration || ('As per bank statement: ' + (t.desc || '') + (t.ref ? ' [' + t.ref + ']' : '')),
        reason, cls: c, suggestedLedger: c === 'bank-charges' ? dr : c === 'interest' ? cr : (c === 'direct-debit' ? dr : cr), bankRow: t.rowNo,
      });
    });
    return out;
  };

  /* ---------------- Match actions ---------------- */
  SBR.validateManual = function (s, bankIds, bookIds) {
    const byId = {}; s.bankTxns.concat(s.bookTxns).forEach((t) => (byId[t.id] = t));
    const bs = bankIds.map((i) => byId[i]), ks = bookIds.map((i) => byId[i]);
    const ids = SBR.matchedIds(s.matches || []);
    const warnings = [], errors = [];
    if (!bs.length || !ks.length) errors.push('Select at least one bank and one book transaction.');
    bs.forEach((t) => { if (ids.bank.has(t.id)) errors.push('Bank row ' + t.rowNo + ' is already matched.'); });
    ks.forEach((t) => { if (ids.book.has(t.id)) errors.push('Book row ' + t.rowNo + ' is already matched.'); });
    const bTot = SBR.sum(bs, SBR.signed), kTot = SBR.sum(ks, SBR.signed);
    const diff = bTot - kTot;
    if (bs.length && ks.length && (bs.some((t) => t.dir !== bs[0].dir) || ks.some((t) => t.dir !== ks[0].dir))) warnings.push('Selected entries mix receipts and payments on one side.');
    if (bs.length && ks.length && bs[0].dir !== ks[0].dir) warnings.push('Bank and book entries are in opposite directions (receipt vs payment).');
    if (diff !== 0) warnings.push('Totals differ by ' + SBR.fmtMoney(Math.abs(diff)) + '. Different amounts cannot be reconciled unless you explicitly accept the variance (it will be carried on the BRS).');
    const dates = bs.concat(ks).map((t) => t.date).filter(Boolean).sort();
    let spread = null;
    if (dates.length > 1) { spread = SBR.daysBetween(dates[dates.length - 1], dates[0]); if (spread > 7) warnings.push('Dates are ' + spread + ' days apart.'); }
    if (bs.length > 1 || ks.length > 1) warnings.push('Aggregation (split) match — please confirm the combination is genuine.');
    return { errors, warnings, bankTotal: bTot, bookTotal: kTot, diff, spread, bs, ks };
  };
})(typeof window !== 'undefined' ? window : globalThis);
