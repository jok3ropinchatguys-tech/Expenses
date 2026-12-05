/* Smart Bank Reconciliation — session model, pipeline, sample data (clearly labelled) and built-in test suite. */
(function (g) {
  'use strict';
  const SBR = g.SBR;

  SBR.newSession = function (o) {
    o = o || {};
    return {
      id: SBR.uid('S'), companyId: o.companyId || null, companyName: o.companyName || '', accountId: o.accountId || null, accountSnapshot: o.accountSnapshot || {},
      fy: o.fy || '', periodFrom: o.periodFrom || '', periodTo: o.periodTo || '', bankOpening: o.bankOpening || 0, bookOpening: o.bookOpening || 0,
      bankClosingStmt: null, bookClosingLedger: null,
      files: { bank: null, book: null }, mapping: { bank: {}, book: {} },
      config: { dayFirst: true, bookDebitIsReceipt: true, match: JSON.parse(JSON.stringify(SBR.DEFAULT_MATCH_CFG)) },
      bankTxns: [], bookTxns: [], validation: [], matches: [], engineInfo: {}, exceptionState: {}, classif: {}, journals: {}, manualItems: [], brsStart: 'bank',
      audit: [], status: 'Draft', step: 1, rev: 1, parentId: null, createdAt: new Date().toISOString(), processedAt: null, isSample: !!o.isSample,
      ackErrors: false, pdfAck: { bank: false, book: false },
    };
  };
  SBR.log = function (s, action, detail, user) {
    s.audit = (s.audit || []).concat([{ id: SBR.uid('A'), ts: new Date().toISOString(), user: user || 'You', action, detail: detail || '' }]);
    return s;
  };
  SBR.loadTxns = function (s) {
    const cfg = s.config;
    s.bankTxns = s.files.bank ? SBR.normalize(s.files.bank, s.mapping.bank, 'bank', cfg) : [];
    s.bookTxns = s.files.book ? SBR.normalize(s.files.book, s.mapping.book, 'book', cfg) : [];
    return s;
  };
  SBR.revalidate = function (s) { s.validation = SBR.validate(s); return s; };
  SBR.rehydrate = function (s) { SBR.loadTxns(s); SBR.revalidate(s); return s; };
  // Strip derived data before persisting (raw rows + mapping + decisions are the source of truth)
  SBR.dehydrate = function (s) { const c = Object.assign({}, s); delete c.bankTxns; delete c.bookTxns; delete c.validation; return c; };
  SBR.reconcile = function (s, user) {
    const before = (s.matches || []).filter((m) => m.status === 'Auto' || m.status === 'Suggested').length;
    const r = SBR.runMatching(s, s.config.match);
    s.matches = r.matches; s.engineInfo = { partials: r.partials, signMismatches: r.signMismatches, ambiguities: r.ambiguities };
    s.processedAt = new Date().toISOString();
    const auto = r.matches.filter((m) => m.status === 'Auto').length, sug = r.matches.filter((m) => m.status === 'Suggested').length;
    SBR.log(s, 'Matching engine run', 'Date tolerance ±' + s.config.match.dateTol + ' day(s). Result: ' + auto + ' automatic match(es), ' + sug + ' suggestion(s) awaiting review' + (before ? ' (replaced ' + before + ' earlier automatic/suggested record(s); approved & manual matches were kept)' : '') + '.', 'Matching engine');
    return s;
  };

  /* ---------- Match decisions (mutating helpers, call on a cloned session) ---------- */
  SBR.approveMatch = function (s, id, user, remark) {
    const m = s.matches.find((x) => x.id === id); if (!m) return;
    m.status = 'Approved'; m.approvedAt = new Date().toISOString(); m.approvedBy = user || 'You'; if (remark) m.remarks = remark;
    SBR.log(s, 'Match approved', id + ' (' + m.method + ', ' + m.confidence + ')', user);
  };
  SBR.rejectMatch = function (s, id, user) {
    const m = s.matches.find((x) => x.id === id); if (!m) return;
    m.status = 'Rejected'; SBR.log(s, 'Suggestion rejected', id + ' (' + m.method + ')', user);
  };
  SBR.undoMatch = function (s, id, user) {
    const m = s.matches.find((x) => x.id === id); if (!m) return;
    const was = m.status; m.status = 'Undone'; m.undoneAt = new Date().toISOString();
    SBR.log(s, 'Match undone', id + ' (was ' + was + ')', user);
  };
  SBR.manualMatch = function (s, bankIds, bookIds, o, user) {
    const v = SBR.validateManual(s, bankIds, bookIds);
    if (v.errors.length) return { ok: false, errors: v.errors };
    if (v.diff !== 0 && !o.acceptVariance) return { ok: false, errors: ['Totals differ — tick “accept variance” and add a remark to proceed.'] };
    if (v.diff !== 0 && !(o.remark || '').trim()) return { ok: false, errors: ['A remark is required when accepting an amount variance.'] };
    const m = {
      id: 'M-' + Date.now().toString(36) + '-m' + (s.matches.length + 1), bankIds, bookIds, method: bankIds.length > 1 || bookIds.length > 1 ? 'Manual (split / aggregation)' : 'Manual match', rule: 0, confidence: 'Manual', score: 0,
      reasons: ['Matched by user'], status: 'Manual', bankTotal: SBR.sum(v.bs, (t) => t.amt), bookTotal: SBR.sum(v.ks, (t) => t.amt), variance: v.diff, dateDiff: v.spread,
      remarks: o.remark || '', createdAt: new Date().toISOString(), createdBy: user || 'You', flags: v.diff ? ['variance'] : [],
    };
    s.matches = s.matches.concat([m]);
    SBR.log(s, 'Manual match', m.id + ': ' + bankIds.length + ' bank ↔ ' + bookIds.length + ' book' + (v.diff ? ', variance ' + SBR.fmtMoney(v.diff) : ''), user);
    return { ok: true, match: m };
  };
  SBR.approveAll = function (s, minConf, user) {
    let n = 0; const need = SBR.confRank(minConf || 'Medium');
    s.matches.forEach((m) => { if (m.status === 'Auto' && SBR.confRank(m.confidence) >= need) { m.status = 'Approved'; m.approvedAt = new Date().toISOString(); m.approvedBy = user || 'You'; n++; } });
    SBR.log(s, 'Bulk approval', n + ' automatic match(es) of ' + (minConf || 'Medium') + ' confidence or higher approved', user);
    return n;
  };

  /* ---------- Sample data ---------- */
  const rp = (r) => Math.round(r * 100);
  SBR.SAMPLE_HEADERS = {
    bank: ['Txn Date', 'Value Date', 'Narration', 'Chq/Ref No', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'],
    book: ['Date', 'Vch No.', 'Vch Type', 'Ledger', 'Particulars', 'Debit', 'Credit', 'Ref No.'],
  };
  // variant: 'standard' | 'opening' | 'closing'
  SBR.makeSample = function (variant) {
    variant = variant || 'standard';
    const BANKOPEN = 500000, BOOKOPEN = 500000;
    // [date, narration, ref, dir, amount, tag]
    const bank = [
      ['02-04-2025', 'NEFT-HDFCN25040200111-SHARMA TRADERS', 'HDFCN25040200111', 'in', 50000, 'S1'],
      ['03-04-2025', 'UPI/RETAIL SALE PROCEEDS', '', 'in', 12500, 'S11'],
      ['04-04-2025', 'NEFT-ICICN25040400888-PATEL LOGISTICS', 'ICICN25040400888', 'out', 31250, 'S1b'],
      ['05-04-2025', 'CHQ DEP CLG 000612', '000612', 'in', 20000, 'S2c'],
      ['08-04-2025', 'IMPS BESCOM ELECTRICITY BILL', '', 'out', 18400, 'S2'],
      ['10-04-2025', 'RTGS-SBIN25041000333-XYZ ENTERPRISES', '', 'in', 75000, 'S3'],
      ['11-04-2025', 'POS PURCHASE STATIONERY', '', 'out', 5500, 'S11b'],
      ['14-04-2025', 'NEFT-UTIB25041400444-OFFICE MART', 'UTIB25041400444', 'out', 7800, 'S7'],
      ['14-04-2025', 'NEFT-UTIB25041400444-OFFICE MART', 'UTIB25041400444', 'out', 7800, 'S7dup'],
      ['16-04-2025', 'UPI/CR/510123456789/RAVI KUMAR', '510123456789', 'in', 22000, 'S8'],
      ['18-04-2025', 'NEFT-ICIC25041800555-KAPOOR STEELS', 'ICIC25041800555', 'out', 30000, 'S9'],
      ['20-04-2025', 'NEFT-ABC CORP', '', 'in', 33000, 'S2b'],
      ['21-04-2025', 'NEFT-BANK25042100777-MEHTA AND CO REFUND', 'BANK25042100777', 'in', 12000, 'S13'],
      ['22-04-2025', 'NEFT CUSTOMER BATCH DEPOSIT', '', 'in', 50000, 'S10'],
      ['24-04-2025', 'ATM CASH WITHDRAWAL SELF', '', 'out', 6000, 'S10b'],
      ['24-04-2025', 'ATM CASH WITHDRAWAL SELF', '', 'out', 4000, 'S10c'],
      ['28-04-2025', 'DEBIT CARD ANNUAL FEE', '', 'out', 1180, 'S4'],
      ['31-04-2025', 'NEFT-AXIS25042900666-DEEPAK AGENCIES', 'AXIS25042900666', 'in', 28000, 'S12'],
      ['30-04-2025', 'SMS CHARGES Q4', '', 'out', 590, 'S4b'],
      ['30-04-2025', 'INTEREST CREDITED SB A/C', '', 'in', 1245.5, 'S5'],
    ];
    // [date, vno, type, particulars, dir(in=debit), amount, ref]
    const book = [
      ['02-04-2025', 'R/001', 'Receipt', 'Sharma Traders', 'in', 50000, 'HDFCN25040200111'],
      ['03-04-2025', 'R/002', 'Receipt', 'UPI collection retail counter', 'in', 12500, ''],
      ['03-04-2025', 'R/003', 'Receipt', 'Cheque deposit - Nair Stores', 'in', 20000, '612'],
      ['04-04-2025', 'P/001', 'Payment', 'Patel Logistics', 'out', 31250, 'ICICN25040400888'],
      ['07-04-2025', 'P/002', 'Payment', 'BESCOM electricity charges', 'out', 18400, ''],
      ['11-04-2025', 'P/003', 'Payment', 'Stationery purchase', 'out', 5500, ''],
      ['12-04-2025', 'R/004', 'Receipt', 'Advance from customer Mohan', 'in', 75000, 'SBIN25041000333'],
      ['14-04-2025', 'P/004', 'Payment', 'Office Mart', 'out', 7800, 'UTIB25041400444'],
      ['16-04-2025', 'R/005', 'Receipt', 'Ravi Kumar', 'in', 22000, '510123456789'],
      ['16-04-2025', 'R/006', 'Receipt', 'Ravi Kumar', 'in', 22000, '510123456789'],
      ['17-04-2025', 'R/007', 'Receipt', 'ABC Corp', 'in', 33000, ''],
      ['18-04-2025', 'P/005', 'Payment', 'Kapoor Steels', 'out', 60000, 'ICIC25041800555'],
      ['21-04-2025', 'P/006', 'Payment', 'Mehta and Co', 'out', 12000, 'BANK25042100777'],
      ['22-04-2025', 'R/008', 'Receipt', 'Receipt - Customer Anand', 'in', 30000, ''],
      ['22-04-2025', 'R/009', 'Receipt', 'Receipt - Customer Bhatt', 'in', 20000, ''],
      ['24-04-2025', 'C/001', 'Contra', 'Cash withdrawn from bank', 'out', 10000, ''],
      ['25-04-2025', 'P/007', 'Payment', 'Cheque to Verma Hardware', 'out', 40000, '000781'],
      ['29-04-2025', 'R/010', 'Receipt', 'Deepak Agencies', 'in', 28000, 'AXIS25042900666'],
      ['29-04-2025', 'R/011', 'Receipt', 'Cheque deposited - Joshi Bros (deposit in transit)', 'in', 15000, '000934'],
    ];
    // bank balance column (statement order). Balance for the invalid-date row follows file order.
    let bal = rp(BANKOPEN);
    const bankRows = [SBR.SAMPLE_HEADERS.bank.slice()];
    bank.forEach((r) => {
      const a = rp(r[4]); bal += r[3] === 'in' ? a : -a;
      bankRows.push([r[0], r[0], r[1], r[2], r[3] === 'out' ? (a / 100).toFixed(2) : '', r[3] === 'in' ? (a / 100).toFixed(2) : '', (bal / 100).toFixed(2)]);
    });
    if (variant === 'closing') bankRows[bankRows.length - 1][6] = ((bal - 100000) / 100).toFixed(2); // last balance wrong by ₹1,000
    const bookRows = [SBR.SAMPLE_HEADERS.book.slice()];
    book.forEach((r) => bookRows.push([r[0], r[1], r[2], 'HDFC Bank A/c', r[3], r[4] === 'in' ? r[5].toFixed(2) : '', r[4] === 'out' ? r[5].toFixed(2) : '', r[6]]));
    return { bankRows, bookRows, bankOpening: variant === 'opening' ? rp(BANKOPEN + 5000) : rp(BANKOPEN), bookOpening: rp(BOOKOPEN), variant };
  };
  SBR.rowsToCSV = (rows) => rows.map((r) => r.map((c) => { const s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');

  // Build a full session from raw rows through the same pipeline a user file goes through
  SBR.sessionFromRows = function (bankRows, bookRows, o) {
    o = o || {};
    const s = SBR.newSession(Object.assign({ fy: '2025-26', periodFrom: '2025-04-01', periodTo: '2025-04-30', companyName: 'Sample Company (dummy data)', accountSnapshot: { name: 'Sample HDFC Current A/c', ledgerName: 'HDFC Bank A/c', masked: 'XXXX1234', bank: 'HDFC Bank' } }, o));
    s.files.bank = { name: o.bankName || 'sample_bank_statement.csv', kind: 'csv', sheets: [{ name: 'CSV', rows: bankRows }], sheetIndex: 0, headerRow: 0, uploadedAt: new Date().toISOString() };
    s.files.book = { name: o.bookName || 'sample_tally_ledger.csv', kind: 'csv', sheets: [{ name: 'CSV', rows: bookRows }], sheetIndex: 0, headerRow: 0, uploadedAt: new Date().toISOString() };
    s.mapping.bank = SBR.autoMap(bankRows[0], 'bank'); s.mapping.book = SBR.autoMap(bookRows[0], 'book');
    if (o.match) Object.assign(s.config.match, o.match);
    SBR.loadTxns(s); SBR.revalidate(s); SBR.reconcile(s);
    return s;
  };
  SBR.sampleSession = function (variant, o) {
    const d = SBR.makeSample(variant);
    const s = SBR.sessionFromRows(d.bankRows, d.bookRows, Object.assign({ bankOpening: d.bankOpening, bookOpening: d.bookOpening, isSample: true }, o || {}));
    s.sampleVariant = variant;
    return s;
  };

  /* ---------- Built-in test suite (expected vs actual) ---------- */
  SBR.runTests = function () {
    const results = [];
    const T = (id, scenario, expected, fn) => {
      let actual, pass;
      try { const r = fn(); pass = !!r.pass; actual = r.actual; } catch (e) { pass = false; actual = 'Error: ' + e.message; }
      results.push({ id, scenario, expected, actual, pass });
    };
    const s = SBR.sampleSession('standard');
    const find = (list, re) => list.find((t) => re.test(t.desc) || re.test(t.ref));
    const findAll = (list, re) => list.filter((t) => re.test(t.desc) || re.test(t.ref));
    const mOf = (id, side) => s.matches.find((m) => (side === 'bank' ? m.bankIds : m.bookIds).includes(id) && m.status !== 'Undone' && m.status !== 'Rejected');
    const um = SBR.unmatched(s);
    const isUnm = (t) => um.bank.concat(um.book).some((x) => x.id === t.id);
    const B = s.bankTxns, K = s.bookTxns;

    T('S1', 'Exact date and amount match (with reference)', 'Matched · High · Exact (Amount + Date + Reference)', () => {
      const b = find(B, /HDFCN25040200111/), m = mOf(b.id, 'bank');
      return { pass: m && m.confidence === 'High' && m.rule === 1 && m.status === 'Auto', actual: m ? m.status + ' · ' + m.confidence + ' · ' + m.method : 'unmatched' };
    });
    T('S2', 'Same amount, different dates (±1 day)', 'Matched by Amount + Date, 1-day difference', () => {
      const b = find(B, /BESCOM/), m = mOf(b.id, 'bank');
      return { pass: m && m.rule === 3 && m.dateDiff === 1, actual: m ? m.method + ', diff ' + m.dateDiff + ' day' : 'unmatched' };
    });
    T('S2b', 'Date beyond tolerance (3 days): unmatched at ±1, matched at ±3', 'Unmatched at ±1; matched at ±3', () => {
      const b = find(B, /NEFT-ABC CORP/); const at1 = isUnm(b);
      const s3 = SBR.sampleSession('standard', { match: { dateTol: 3 } }); const b3 = s3.bankTxns.find((t) => /NEFT-ABC CORP/.test(t.desc));
      const m3 = s3.matches.find((m) => m.bankIds.includes(b3.id) && (SBR.isActiveMatch(m) || m.status === 'Suggested'));
      return { pass: at1 && !!m3, actual: (at1 ? 'unmatched at ±1' : 'matched at ±1') + '; ' + (m3 ? m3.status + ' at ±3' : 'unmatched at ±3') };
    });
    T('S3', 'Different narration, same UTR', 'Matched by Amount + Reference (date differs 2 days)', () => {
      const b = find(B, /SBIN25041000333/), m = mOf(b.id, 'bank');
      return { pass: m && m.rule === 2 && m.dateDiff === 2 && m.status === 'Auto', actual: m ? m.method + ' · ' + m.confidence + ' · diff ' + m.dateDiff + 'd' : 'unmatched' };
    });
    T('S4', 'Bank charges not entered in books', 'Charges (₹590, ₹1,180) unmatched on bank side; suggested class “bank charges”', () => {
      const a = find(B, /SMS CHARGES/), b = find(B, /ANNUAL FEE/);
      return { pass: isUnm(a) && isUnm(b) && SBR.suggestClass(a) === 'bank-charges' && SBR.suggestClass(b) === 'bank-charges', actual: [a, b].map((t) => (isUnm(t) ? 'unmatched' : 'matched') + '/' + SBR.suggestClass(t)).join(', ') };
    });
    T('S5', 'Interest credited but not recorded', 'Unmatched bank credit ₹1,245.50 suggested as interest; journal proposed only after classification', () => {
      const t = find(B, /INTEREST CREDITED/); const before = SBR.buildJournals(s).length;
      const c = JSON.parse(JSON.stringify(s)); c.classif[t.id] = { cls: 'interest' }; const after = SBR.buildJournals(c);
      return { pass: isUnm(t) && SBR.suggestClass(t) === 'interest' && before === 0 && after.length === 1 && after[0].drLedger === 'HDFC Bank A/c' && after[0].crLedger === 'Interest Income' && after[0].amount === 124550, actual: (isUnm(t) ? 'unmatched' : 'matched') + '; JE before classify=' + before + ', after=' + after.length };
    });
    T('S6', 'Cheque issued but not presented / deposit in transit', 'Book payment ₹40,000 and book receipt ₹15,000 unmatched; no journal entries created', () => {
      const a = find(K, /Verma Hardware/), b = find(K, /Joshi Bros/);
      const c = JSON.parse(JSON.stringify(s)); c.classif[a.id] = { cls: 'cheque-issued' }; c.classif[b.id] = { cls: 'deposit-transit' };
      return { pass: isUnm(a) && isUnm(b) && SBR.buildJournals(c).length === 0, actual: (isUnm(a) ? 'unmatched' : 'matched') + ' / ' + (isUnm(b) ? 'unmatched' : 'matched') + '; JEs=' + SBR.buildJournals(c).length };
    });
    const exs = SBR.buildExceptions(s);
    T('S7', 'Duplicate bank transaction', 'One copy matched, other left unmatched + duplicate exception', () => {
      const l = findAll(B, /UTIB25041400444/); const matched = l.filter((t) => !isUnm(t)).length;
      return { pass: l.length === 2 && matched === 1 && exs.some((e) => e.type === 'duplicate' && e.bankIds.length === 2), actual: matched + ' of 2 matched; duplicate exception: ' + exs.some((e) => e.type === 'duplicate' && e.bankIds.length === 2) };
    });
    T('S8', 'Duplicate book transaction', 'One copy matched, other left unmatched + duplicate exception', () => {
      const l = findAll(K, /510123456789/); const matched = l.filter((t) => !isUnm(t)).length;
      return { pass: l.length === 2 && matched === 1 && exs.some((e) => e.type === 'duplicate' && e.bookIds.length === 2), actual: matched + ' of 2 matched; duplicate exception: ' + exs.some((e) => e.type === 'duplicate' && e.bookIds.length === 2) };
    });
    T('S9', 'Partial payment (₹30,000 paid against ₹60,000)', 'Not reconciled; amount-mismatch exception raised', () => {
      const b = find(B, /KAPOOR/), k = find(K, /Kapoor/);
      return { pass: isUnm(b) && isUnm(k) && exs.some((e) => e.type === 'amount-mismatch' && e.bankIds.includes(b.id) && e.bookIds.includes(k.id)), actual: (isUnm(b) && isUnm(k) ? 'both unmatched' : 'matched') + '; exception: ' + exs.some((e) => e.type === 'amount-mismatch') };
    });
    T('S10', 'Multiple transactions matching one transaction (both directions)', 'Aggregate suggestions only (₹50,000 ↔ 30,000+20,000; 6,000+4,000 ↔ 10,000); not counted as matched', () => {
      const ag = s.matches.filter((m) => m.status === 'Suggested' && m.flags.includes('aggregate'));
      const one2many = ag.find((m) => m.bankIds.length === 1 && m.bookIds.length === 2 && m.bankTotal === 5000000);
      const many2one = ag.find((m) => m.bankIds.length === 2 && m.bookIds.length === 1 && m.bookTotal === 1000000);
      const b = find(B, /CUSTOMER BATCH/);
      return { pass: !!one2many && !!many2one && isUnm(b), actual: (one2many ? '1↔2 suggested' : 'no 1↔2') + '; ' + (many2one ? '2↔1 suggested' : 'no 2↔1') + '; counted unmatched: ' + isUnm(b) };
    });
    T('S11', 'Missing reference number', 'Matched by Amount + Date without reference (not High)', () => {
      const b = find(B, /STATIONERY/), m = mOf(b.id, 'bank');
      return { pass: m && m.rule === 3 && m.confidence !== 'High', actual: m ? m.method + ' · ' + m.confidence : 'unmatched' };
    });
    T('S12', 'Incorrect date format (31-04-2025)', 'Validation error raised; row still matched on UTR', () => {
      const t = find(B, /AXIS25042900666/); const m = mOf(t.id, 'bank');
      return { pass: t.date === null && t.issues.includes('invalid-date') && s.validation.some((v) => v.code === 'invalid-date') && m && m.rule === 2, actual: 'date=' + t.date + ', issue flagged=' + t.issues.includes('invalid-date') + ', ' + (m ? m.method : 'unmatched') };
    });
    T('S13', 'Debit/credit sign mismatch', 'Not matched; direction-mismatch exception', () => {
      const b = find(B, /MEHTA/), k = find(K, /Mehta/);
      return { pass: isUnm(b) && isUnm(k) && exs.some((e) => e.type === 'sign-mismatch'), actual: (isUnm(b) && isUnm(k) ? 'both unmatched' : 'matched') + '; exception: ' + exs.some((e) => e.type === 'sign-mismatch') };
    });
    T('S13b', 'Debit/credit convention is configurable', 'Reversing the Tally convention flips every book direction', () => {
      const c = JSON.parse(JSON.stringify(s)); c.config.bookDebitIsReceipt = false; SBR.loadTxns(c);
      const k1 = c.bookTxns.find((t) => /Sharma/.test(t.desc));
      return { pass: k1.dir === 'out' && K.find((t) => /Sharma/.test(t.desc)).dir === 'in', actual: 'default: in → flipped: ' + k1.dir };
    });
    const sOpen = SBR.sampleSession('opening');
    T('S14', 'Opening balance discrepancy', 'Validation error + exception + BRS flags integrity gap (status NOT RECONCILED)', () => {
      const brs = SBR.buildBRS(sOpen);
      return { pass: sOpen.validation.some((v) => v.code === 'opening-balance') && SBR.buildExceptions(sOpen).some((e) => e.label.startsWith('Opening')) && brs.explain.length > 0 && brs.status === 'NOT RECONCILED', actual: 'integrity gap ₹' + SBR.fmtMoney(brs.explain.length ? brs.explain[0].amount : 0) + ' · ' + brs.status };
    });
    const sClose = SBR.sampleSession('closing');
    T('S15', 'Closing balance mismatch', 'Validation error + non-zero BRS difference + NOT RECONCILED', () => {
      const brs = SBR.buildBRS(sClose);
      return { pass: sClose.validation.some((v) => v.code === 'closing-balance') && brs.difference !== 0 && brs.status === 'NOT RECONCILED', actual: 'difference ₹' + SBR.fmtMoney(brs.difference) + ' · ' + brs.status };
    });
    // Engine & accounting controls
    T('C1', 'No transaction matched more than once', 'Each bank/book id appears in at most one active match', () => {
      const seenB = new Set(), seenK = new Set(); let dup = 0;
      s.matches.filter(SBR.isActiveMatch).forEach((m) => { m.bankIds.forEach((i) => { if (seenB.has(i)) dup++; seenB.add(i); }); m.bookIds.forEach((i) => { if (seenK.has(i)) dup++; seenK.add(i); }); });
      return { pass: dup === 0, actual: dup + ' double-matched ids' };
    });
    T('C2', 'Amounts never differ in an engine match', 'All Auto/Suggested matches have equal bank and book totals', () => {
      const bad = s.matches.filter((m) => m.bankTotal !== m.bookTotal && m.status !== 'Manual');
      return { pass: bad.length === 0, actual: bad.length + ' mismatching match(es)' };
    });
    T('C3', 'Original amounts never altered', 'Normalised amounts equal raw file amounts', () => {
      const raw = s.files.bank.sheets[0].rows; const t = find(B, /SBIN25041000333/);
      const r = raw[t.rawIndex]; return { pass: SBR.parseMoney(r[5]).paise === t.amt, actual: 'raw ' + r[5] + ' = ' + SBR.fmtMoney(t.amt) };
    });
    T('C4', 'Undo match frees both sides; manual match validates totals', 'Undo restores unmatched; unequal manual match is refused unless variance accepted with remark', () => {
      const c = JSON.parse(JSON.stringify(s)); const m = c.matches.find((x) => x.status === 'Auto'); SBR.undoMatch(c, m.id);
      const freed = SBR.unmatched(c); const back = m.bankIds.every((i) => freed.bank.some((t) => t.id === i));
      const b = c.bankTxns.find((t) => /KAPOOR/.test(t.desc)), k = c.bookTxns.find((t) => /Kapoor/.test(t.desc));
      const r1 = SBR.manualMatch(c, [b.id], [k.id], {}); const r2 = SBR.manualMatch(c, [b.id], [k.id], { acceptVariance: true, remark: 'Part payment, balance outstanding' });
      return { pass: back && !r1.ok && r2.ok && r2.match.variance === 3000000, actual: 'undo freed=' + back + '; mismatched refused=' + !r1.ok + '; with variance accepted=' + r2.ok };
    });
    T('C5', 'BRS lists reconciling items; automatic matching alone never yields a “RECONCILED” status', 'Unmatched items listed; status ≠ RECONCILED while items unclassified/suggestions pending', () => {
      const brs = SBR.buildBRS(s); const nItems = brs.unmatchedBank.length + brs.unmatchedBook.length;
      return { pass: nItems > 0 && brs.status !== 'RECONCILED' && brs.unclassifiedCount === nItems, actual: nItems + ' reconciling items, ' + brs.unclassifiedCount + ' unclassified → ' + brs.status };
    });
    T('C6', 'BRS arithmetic ties out from both starting points', 'Derived − actual is identical in size from bank-start and book-start; equals opening difference only', () => {
      const a = SBR.buildBRS(s, 'bank'), b = SBR.buildBRS(s, 'book');
      const independent = (s.bankOpening - s.bookOpening);
      return { pass: a.difference === -b.difference && Math.abs(a.difference) === Math.abs(independent) , actual: 'bank-start diff ' + SBR.fmtMoney(a.difference) + '; book-start diff ' + SBR.fmtMoney(b.difference) + '; opening diff ' + SBR.fmtMoney(independent) };
    });
    T('C7', 'Prior-period reconciling item explains a genuine opening difference', 'Book opening ₹5,000 lower than bank opening → difference ₹5,000; adding a carried-forward uncleared payment of ₹5,000 clears it', () => {
      const d = SBR.makeSample('standard'); const c = SBR.sessionFromRows(d.bankRows, d.bookRows, { bankOpening: d.bankOpening, bookOpening: d.bookOpening - 500000 });
      const before = SBR.buildBRS(c).difference; c.manualItems = [{ id: 'MI-1', side: 'book-not-in-bank', dir: 'out', amt: 500000, label: 'Prior-period payment not presented' }];
      const after = SBR.buildBRS(c).difference;
      return { pass: before !== 0 && after === 0, actual: 'before ' + SBR.fmtMoney(before) + ' → after ' + SBR.fmtMoney(after) };
    });
    T('C8', 'Money parsing is decimal-safe', '"1,23,456.78" → 12345678 paise; "(500.5)" → −50050; 0.1+0.2 sums exactly', () => {
      const a = SBR.parseMoney('1,23,456.78').paise, b = SBR.parseMoney('(500.5)').paise, c = SBR.parseMoney(0.1).paise + SBR.parseMoney(0.2).paise;
      return { pass: a === 12345678 && b === -50050 && c === 30, actual: a + ', ' + b + ', ' + c };
    });
    T('C9', 'Date parsing handles formats', 'DD-MM-YYYY, DD/MM/YY, 5-Apr-2025, Excel serial, rejects 31-04-2025', () => {
      const p = SBR.parseDate; const ok = p('05-04-2025').iso === '2025-04-05' && p('5/4/25').iso === '2025-04-05' && p('5-Apr-2025').iso === '2025-04-05' && p(45752).iso === '2025-04-05' && !!p('31-04-2025').invalid;
      return { pass: ok, actual: [p('05-04-2025').iso, p('5/4/25').iso, p('5-Apr-2025').iso, p(45752).iso, p('31-04-2025').invalid ? 'invalid' : 'valid'].join(' | ') };
    });
    T('C10', 'Statement integrity checks pass on clean data', 'Clean sample: no opening/closing balance errors, difference nil, still not “RECONCILED”', () => {
      const brs = SBR.buildBRS(s);
      return { pass: !s.validation.some((v) => v.code === 'opening-balance' || v.code === 'closing-balance') && brs.difference === 0, actual: 'diff ' + SBR.fmtMoney(brs.difference) + ' · ' + brs.status };
    });
    return results;
  };
})(typeof window !== 'undefined' ? window : globalThis);
