/* Smart Bank Reconciliation — core: money, dates, parsing, normalisation, validation.
   Pure logic, no DOM. All currency is held as integer paise (decimal-safe). */
(function (g) {
  'use strict';
  const SBR = (g.SBR = g.SBR || {});

  /* ---------------- Money ---------------- */
  // Parse a cell into integer paise. Returns {blank}|{invalid,raw}|{ok,paise,drcr?}
  SBR.parseMoney = function (v) {
    if (v === null || v === undefined) return { blank: true };
    if (typeof v === 'number') {
      if (!isFinite(v)) return { invalid: true, raw: String(v) };
      return { ok: true, paise: Math.round(+v.toFixed(2) * 100) };
    }
    let s = String(v).trim();
    if (s === '' || /^(-|--|—|–|nil|n\/a|na|null)$/i.test(s)) return { blank: true };
    let neg = false, drcr = null;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    const m = s.match(/\s*(dr|cr)\.?\s*$/i);
    if (m) { drcr = m[1].toLowerCase(); s = s.slice(0, m.index); }
    s = s.replace(/₹|rs\.?|inr/gi, '').replace(/[,\s]/g, '');
    if (/^-/.test(s)) { neg = !neg ? true : false; s = s.slice(1); }
    if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); }
    if (/^\+/.test(s)) s = s.slice(1);
    if (!/^\d*\.?\d*$/.test(s) || s === '' || s === '.') return { invalid: true, raw: String(v) };
    const [ip, fp = ''] = s.split('.');
    let paise = parseInt(ip || '0', 10) * 100;
    const f3 = (fp + '000').slice(0, 3);
    let frac = parseInt(f3.slice(0, 2), 10);
    if (parseInt(f3[2], 10) >= 5) frac += 1; // round half up on 3rd decimal
    paise += frac;
    return { ok: true, paise: neg ? -paise : paise, drcr };
  };

  SBR.fmtMoney = function (p, opts) {
    opts = opts || {};
    if (p === null || p === undefined || isNaN(p)) return '';
    const neg = p < 0;
    const a = Math.abs(Math.round(p));
    const rupees = Math.floor(a / 100), paise = a % 100;
    let r = String(rupees);
    if (r.length > 3) {
      const last3 = r.slice(-3);
      let rest = r.slice(0, -3);
      rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      r = rest + ',' + last3;
    }
    let out = r + '.' + String(paise).padStart(2, '0');
    if (opts.symbol) out = '₹' + out;
    return neg ? '-' + out : out;
  };
  SBR.sum = (arr, f) => arr.reduce((t, x) => t + (f ? f(x) : x), 0);

  /* ---------------- Dates ---------------- */
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  const pad = (n) => String(n).padStart(2, '0');
  function validYMD(y, m, d) {
    if (m < 1 || m > 12 || d < 1 || y < 1990 || y > 2100) return false;
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return d <= dim;
  }
  const iso = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
  SBR.serialToISO = function (n) {
    const ms = Math.round((n - 25569) * 86400 * 1000);
    const d = new Date(ms);
    return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  };
  // → {iso}|{blank}|{invalid,raw}
  SBR.parseDate = function (v, dayFirst) {
    if (dayFirst === undefined) dayFirst = true;
    if (v === null || v === undefined) return { blank: true };
    if (v instanceof Date) return { iso: iso(v.getFullYear(), v.getMonth() + 1, v.getDate()) };
    if (typeof v === 'number') {
      if (v > 20000 && v < 80000) return { iso: SBR.serialToISO(v) };
      return { invalid: true, raw: String(v) };
    }
    let s = String(v).trim();
    if (s === '' || s === '-') return { blank: true };
    if (/^\d{4}-\d{2}-\d{2}$/.test(s) && s.length === 10) {
      const [y, m, d] = s.split('-').map(Number);
      return validYMD(y, m, d) ? { iso: s } : { invalid: true, raw: s };
    }
    s = s.replace(/[T\s]+\d{1,2}:\d{2}(:\d{2})?(\s*[AP]M)?.*$/i, '').trim();
    let m;
    if ((m = s.match(/^(\d{1,2})[\/\-. ]([A-Za-z]{3,9})[\/\-. ,]+(\d{2,4})$/))) {
      const mo = MONTHS[m[2].toLowerCase().slice(0, 4)] || MONTHS[m[2].toLowerCase().slice(0, 3)];
      let y = +m[3]; if (y < 100) y += 2000;
      if (mo && validYMD(y, mo, +m[1])) return { iso: iso(y, mo, +m[1]) };
      return { invalid: true, raw: String(v) };
    }
    if ((m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/))) {
      const y = +m[1], mo = +m[2], d = +m[3];
      if (validYMD(y, mo, d)) return { iso: iso(y, mo, d) };
      return { invalid: true, raw: String(v) };
    }
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))) {
      let a = +m[1], b = +m[2], y = +m[3];
      if (y < 100) y += 2000;
      let d, mo;
      if (a > 12) { d = a; mo = b; } else if (b > 12) { d = b; mo = a; } else if (dayFirst) { d = a; mo = b; } else { d = b; mo = a; }
      if (validYMD(y, mo, d)) return { iso: iso(y, mo, d) };
      return { invalid: true, raw: String(v) };
    }
    return { invalid: true, raw: String(v) };
  };
  SBR.fmtDate = function (isoStr, fmt) {
    if (!isoStr) return '';
    const [y, m, d] = isoStr.split('-');
    if (fmt === 'YYYY-MM-DD') return isoStr;
    if (fmt === 'MM-DD-YYYY') return m + '-' + d + '-' + y;
    return d + '-' + m + '-' + y;
  };
  SBR.dayNum = (isoStr) => { const [y, m, d] = isoStr.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
  SBR.daysBetween = (a, b) => (a && b ? SBR.dayNum(a) - SBR.dayNum(b) : null);
  SBR.monthKey = (isoStr) => (isoStr ? isoStr.slice(0, 7) : '');
  SBR.today = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  SBR.fyOf = function (isoStr) { // "2025-26"
    const [y, m] = isoStr.split('-').map(Number);
    const s = m >= 4 ? y : y - 1;
    return s + '-' + String(s + 1).slice(2);
  };
  SBR.fyRange = function (fy) { const s = +fy.slice(0, 4); return { from: s + '-04-01', to: s + 1 + '-03-31' }; };
  SBR.uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------------- CSV / workbook reading ---------------- */
  SBR.parseCSV = function (text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = []; let row = [], cur = '', q = false;
    // delimiter sniff
    const first = text.split(/\r?\n/).slice(0, 5).join('\n');
    const cnt = (c) => (first.match(new RegExp(c === '|' ? '\\|' : c, 'g')) || []).length;
    let delim = ',';
    if (cnt('\t') > cnt(',') && cnt('\t') > 0) delim = '\t';
    else if (cnt(';') > cnt(',') * 1.5 && cnt(';') > 0) delim = ';';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        rows.push(row); row = [];
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  };

  // Read a File's bytes → {sheets:[{name, rows}], kind}
  SBR.readWorkbookBuffer = function (buf, filename) {
    const XLSX = g.XLSX;
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (ext === 'csv' || ext === 'txt' || ext === 'tsv') {
      const text = new TextDecoder('utf-8').decode(new Uint8Array(buf));
      return { kind: 'csv', sheets: [{ name: 'CSV', rows: SBR.parseCSV(text) }] };
    }
    const wb = XLSX.read(buf, { type: 'array', cellDates: false, cellNF: true, raw: true });
    const sheets = wb.SheetNames.map((name) => {
      const ws = wb.Sheets[name];
      const ref = ws['!ref'];
      const rows = [];
      if (ref) {
        const rg = XLSX.utils.decode_range(ref);
        for (let r = rg.s.r; r <= rg.e.r; r++) {
          const row = []; let any = false;
          for (let c = rg.s.c; c <= rg.e.c; c++) {
            const cell = ws[XLSX.utils.encode_cell({ r, c })];
            let val = '';
            if (cell && cell.v !== undefined && cell.v !== null) {
              if (cell.t === 'n' && cell.z && XLSX.SSF.is_date(cell.z)) val = SBR.serialToISO(cell.v);
              else if (cell.t === 'd' && cell.v instanceof Date) val = iso(cell.v.getFullYear(), cell.v.getMonth() + 1, cell.v.getDate());
              else val = cell.v;
            }
            if (val !== '' && String(val).trim() !== '') any = true;
            row.push(val);
          }
          if (any) rows.push(row);
        }
      }
      return { name, rows };
    });
    return { kind: ext, sheets };
  };

  /* ---------------- Header detection & auto-mapping ---------------- */
  const nk = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  SBR.FIELDS = {
    bank: [
      { key: 'date', label: 'Transaction Date', required: true, syn: ['date', 'txndate', 'transactiondate', 'trandate', 'postdate', 'postingdate', 'bookingdate', 'transdate', 'dateoftransaction'] },
      { key: 'valueDate', label: 'Value Date', syn: ['valuedate', 'valdate', 'valuedt', 'vdate'] },
      { key: 'desc', label: 'Description / Narration', required: true, syn: ['narration', 'description', 'particulars', 'transactiondescription', 'remarks', 'details', 'transactionremarks', 'transactiondetails', 'narrative'] },
      { key: 'ref', label: 'Reference Number', syn: ['reference', 'refno', 'chqrefno', 'chequeno', 'chequenumber', 'utr', 'utrno', 'transactionid', 'txnid', 'instrumentno', 'refnumber', 'referencenumber', 'chqno', 'chqrefnumber', 'chequerefno', 'instrno'] },
      { key: 'debit', label: 'Debit Amount', syn: ['debit', 'withdrawal', 'withdrawalamt', 'withdrawalamount', 'withdrawals', 'dr', 'debitamount', 'paidout', 'debits', 'withdrawalamtinr'] },
      { key: 'credit', label: 'Credit Amount', syn: ['credit', 'deposit', 'depositamt', 'depositamount', 'deposits', 'cr', 'creditamount', 'paidin', 'credits', 'depositamtinr'] },
      { key: 'amount', label: 'Amount (single column)', syn: ['amount', 'txnamount', 'transactionamount', 'amountinr'] },
      { key: 'drcr', label: 'Dr/Cr indicator', syn: ['drcr', 'crdr', 'dc', 'type', 'txntype', 'transactiontype', 'cr/dr'] },
      { key: 'balance', label: 'Balance', syn: ['balance', 'closingbalance', 'runningbalance', 'balanceamt', 'balanceinr', 'availablebalance'] },
    ],
    book: [
      { key: 'date', label: 'Date', required: true, syn: ['date', 'voucherdate', 'vchdate', 'txndate'] },
      { key: 'voucherNo', label: 'Voucher Number', syn: ['voucherno', 'vchno', 'vouchernumber', 'vchnumber', 'vch no.', 'voucher', 'no'] },
      { key: 'voucherType', label: 'Voucher Type', syn: ['vouchertype', 'vchtype', 'type'] },
      { key: 'ledger', label: 'Ledger Name', syn: ['ledgername', 'ledger', 'account', 'accountname'] },
      { key: 'desc', label: 'Particulars', required: true, syn: ['particulars', 'narration', 'description', 'details'] },
      { key: 'narration', label: 'Narration (optional extra)', syn: ['narration', 'remarks', 'note'] },
      { key: 'debit', label: 'Debit', syn: ['debit', 'debitamount', 'dr', 'debitamt', 'debits'] },
      { key: 'credit', label: 'Credit', syn: ['credit', 'creditamount', 'cr', 'creditamt', 'credits'] },
      { key: 'amount', label: 'Amount (single column)', syn: ['amount', 'value'] },
      { key: 'drcr', label: 'Dr/Cr indicator', syn: ['drcr', 'crdr', 'dc'] },
      { key: 'ref', label: 'Reference Number', syn: ['refno', 'reference', 'chequeno', 'instrno', 'instrumentno', 'chqno', 'utr', 'refnumber', 'referencenumber', 'chequenumber', 'bankref'] },
    ],
  };
  SBR.guessHeaderRow = function (rows, kind) {
    const fields = SBR.FIELDS[kind];
    let best = 0, bestScore = -1;
    for (let i = 0; i < Math.min(rows.length, 40); i++) {
      const cells = rows[i].map(nk);
      let score = 0;
      fields.forEach((f) => { if (cells.some((c) => c && f.syn.includes(c))) score += 2; });
      if (score === 0) { const textCells = rows[i].filter((c) => typeof c === 'string' && c.trim() && isNaN(+c)).length; score = textCells >= 3 ? 1 : 0; }
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best;
  };
  SBR.autoMap = function (headers, kind) {
    const map = {}; const used = new Set();
    const hk = headers.map(nk);
    // exact synonyms first (in field order), preferring earlier columns
    SBR.FIELDS[kind].forEach((f) => {
      for (let i = 0; i < hk.length; i++) {
        if (used.has(i) || !hk[i]) continue;
        if (f.syn.includes(hk[i])) { map[f.key] = i; used.add(i); break; }
      }
    });
    // partial matches
    SBR.FIELDS[kind].forEach((f) => {
      if (map[f.key] !== undefined) return;
      for (let i = 0; i < hk.length; i++) {
        if (used.has(i) || !hk[i]) continue;
        if (f.syn.some((s) => s.length > 3 && hk[i].includes(s))) { map[f.key] = i; used.add(i); break; }
      }
    });
    if (map.narration === map.desc) delete map.narration;
    return map;
  };

  /* ---------------- Reference & narration helpers ---------------- */
  const STOP = new Set('NEFT RTGS IMPS UPI CHQ CHEQUE CHEQ CLG CLEARING TRF TRANSFER BY TO FROM PAYMENT PMT DR CR INB MB ATM POS NACH ECS ACH IFT FT BRN PAID RECEIVED REC RECEIPT AC ACCOUNT LTD PVT PRIVATE LIMITED CO COMPANY INR RS THE AND OF FOR NO NUM REF REFNO TXN TRANSACTION DEBIT CREDIT ONLINE MOB MOBILE BANKING INTERNET NET CASH BANK A C'.split(' '));
  SBR.normDesc = function (s) {
    if (!s) return '';
    const t = String(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').split(' ').filter((w) => w && !STOP.has(w) && !/^\d{5,}$/.test(w) && !(w.length > 8 && /\d{4}/.test(w)));
    return t.join(' ');
  };
  const tokSet = (s) => new Set(SBR.normDesc(s).split(' ').filter((w) => w.length > 1));
  SBR.similarity = function (a, b) {
    const A = tokSet(a), B = tokSet(b);
    if (!A.size || !B.size) return 0;
    let inter = 0; A.forEach((x) => { if (B.has(x)) inter++; });
    const dice = (2 * inter) / (A.size + B.size);
    const contain = inter / Math.min(A.size, B.size);
    return Math.max(dice, contain * 0.85);
  };
  const looksDate8 = (t) => /^(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(19|20)\d\d$/.test(t) || /^(19|20)\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(t);
  const keyTok = (t) => (/^\d+$/.test(t) ? t.replace(/^0+/, '') : t);
  SBR.extractRefs = function (refField, desc) {
    const out = new Set();
    String(refField == null ? '' : refField).toUpperCase().split(/[^A-Z0-9]+/).forEach((t) => {
      if (t.length >= 3 && /\d/.test(t) && !/^0+$/.test(t)) out.add(keyTok(t));
    });
    String(desc == null ? '' : desc).toUpperCase().split(/[^A-Z0-9]+/).forEach((t) => {
      if (t.length >= 6 && (t.match(/\d/g) || []).length >= 5 && !looksDate8(t) && !/^0+$/.test(t)) out.add(keyTok(t));
    });
    return Array.from(out);
  };
  SBR.refsIntersect = (a, b) => a.length && b.length && a.some((x) => b.includes(x));

  /* ---------------- Normalisation ---------------- */
  function rowsOf(file) {
    const sh = file.sheets[file.sheetIndex || 0];
    return sh ? sh.rows : [];
  }
  const SUMMARY_RE = /^\s*(opening balance|closing balance|grand total|total|balance b\/?f|balance c\/?f|brought forward|carried forward)\b/i;
  const cellStr = (v) => (v === null || v === undefined ? '' : String(v).trim());

  // kind: 'bank'|'book'. cfg: {dayFirst, bookDebitIsReceipt}
  SBR.normalize = function (file, mapping, kind, cfg) {
    const rows = rowsOf(file);
    const start = (file.headerRow || 0) + 1;
    const txns = [];
    const prefix = kind === 'bank' ? 'B' : 'K';
    const get = (row, key) => (mapping[key] === undefined || mapping[key] === '' || mapping[key] === null ? undefined : row[mapping[key]]);
    for (let r = start; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.every((c) => cellStr(c) === '')) continue;
      const t = {
        id: prefix + '-' + String(r + 1).padStart(5, '0'), source: kind, rowNo: r + 1, rawIndex: r,
        date: null, dateRaw: cellStr(get(row, 'date')), valueDate: null, desc: '', ref: cellStr(get(row, 'ref')),
        voucherNo: cellStr(get(row, 'voucherNo')), voucherType: cellStr(get(row, 'voucherType')), ledger: cellStr(get(row, 'ledger')),
        dir: null, amt: 0, balance: null, issues: [], excluded: null,
        debitRaw: cellStr(get(row, 'debit')), creditRaw: cellStr(get(row, 'credit')),
      };
      let d = cellStr(get(row, 'desc'));
      if (kind === 'book') { const n = cellStr(get(row, 'narration')); if (n && n !== d) d = d ? d + ' | ' + n : n; }
      t.desc = d;
      const dp = SBR.parseDate(get(row, 'date'), cfg.dayFirst);
      if (dp.iso) t.date = dp.iso; else if (dp.invalid) t.issues.push('invalid-date'); else t.issues.push('blank-date');
      const vd = SBR.parseDate(get(row, 'valueDate'), cfg.dayFirst); if (vd.iso) t.valueDate = vd.iso;
      if (!t.desc) t.issues.push('missing-desc');
      // summary lines
      if (SUMMARY_RE.test(t.desc) || SUMMARY_RE.test(t.ledger) || SUMMARY_RE.test(cellStr(get(row, 'date')))) { t.excluded = 'summary-row'; }
      // balance
      const bp = SBR.parseMoney(get(row, 'balance')); if (bp.ok) t.balance = bp.paise;
      // amounts → inflow/outflow (bank perspective)
      let debit = 0, credit = 0, bad = false;
      const dpm = SBR.parseMoney(get(row, 'debit')), cpm = SBR.parseMoney(get(row, 'credit'));
      if (dpm.invalid || cpm.invalid) bad = true;
      if (dpm.ok) debit = dpm.paise; if (cpm.ok) credit = cpm.paise;
      const apm = SBR.parseMoney(get(row, 'amount'));
      if (mapping.amount !== undefined && mapping.amount !== '' && apm.invalid) bad = true;
      if (apm.ok && apm.paise !== 0 && !debit && !credit) {
        const ind = (cellStr(get(row, 'drcr')) || apm.drcr || '').toLowerCase();
        let isDebit;
        if (/^(d|dr|debit|w|wd|withdrawal)/.test(ind)) isDebit = true; else if (/^(c|cr|credit|dep|deposit)/.test(ind)) isDebit = false; else isDebit = apm.paise < 0;
        if (!ind && apm.paise >= 0) t.issues.push('no-drcr');
        if (isDebit) debit = Math.abs(apm.paise); else credit = Math.abs(apm.paise);
      }
      if (debit < 0 || credit < 0) { t.issues.push('negative-amount'); if (debit < 0) { credit += -debit; debit = 0; } if (credit < 0) { debit += -credit; credit = 0; } }
      if (bad) { t.issues.push('invalid-amount'); if (!t.excluded) t.excluded = 'invalid-amount'; }
      else if (debit === 0 && credit === 0) { t.issues.push('no-amount'); if (!t.excluded) t.excluded = 'no-amount'; }
      else if (debit && credit) {
        t.issues.push('both-sides');
      }
      const net = credit - debit; // bank perspective: credit positive
      const isDebitSideKind = kind === 'book';
      let signedIn; // + means money into bank
      if (kind === 'bank') signedIn = net;
      else signedIn = cfg.bookDebitIsReceipt === false ? credit - debit : debit - credit;
      t.dir = signedIn >= 0 ? 'in' : 'out';
      t.amt = Math.abs(signedIn);
      t.debit = debit; t.credit = credit;
      if (!bad && signedIn === 0 && (debit || credit)) { t.excluded = t.excluded || 'zero-net'; }
      void isDebitSideKind;
      t.refs = SBR.extractRefs(t.ref, t.desc);
      t.nd = SBR.normDesc(t.desc);
      txns.push(t);
    }
    return txns;
  };
  SBR.active = (txns) => txns.filter((t) => !t.excluded);
  SBR.signed = (t) => (t.dir === 'in' ? t.amt : -t.amt);

  /* ---------------- Validation ---------------- */
  // session: {bankTxns, bookTxns, periodFrom, periodTo, bankOpening, bookOpening, bankClosingStmt, bookClosingLedger}
  SBR.validate = function (s) {
    const out = [];
    const add = (severity, source, code, message, ids) => out.push({ id: out.length + 1, severity, source, code, message, ids: ids || [] });
    const srcName = { bank: 'Bank statement', book: 'Tally ledger' };
    ['bank', 'book'].forEach((src) => {
      const txns = src === 'bank' ? s.bankTxns : s.bookTxns;
      if (!txns || !txns.length) { add('error', src, 'empty', srcName[src] + ': no transaction rows were read. Check header row and column mapping.', []); return; }
      const by = (iss) => txns.filter((t) => t.issues.includes(iss));
      let x;
      if ((x = by('blank-date')).length) add('error', src, 'blank-date', x.length + ' row(s) with a blank date. They stay in the data and can still match on amount + reference.', x.map((t) => t.id));
      if ((x = by('invalid-date')).length) add('error', src, 'invalid-date', x.length + ' row(s) with an unreadable/invalid date (e.g. ' + x[0].dateRaw + '). Date-based matching is skipped for these rows.', x.map((t) => t.id));
      if ((x = by('invalid-amount')).length) add('error', src, 'invalid-amount', x.length + ' row(s) with an invalid amount. They are EXCLUDED from matching and totals until fixed in the source file.', x.map((t) => t.id));
      if ((x = txns.filter((t) => t.excluded === 'no-amount')).length) add('warning', src, 'no-amount', x.length + ' row(s) have no amount and are excluded (row ' + x.slice(0, 5).map((t) => t.rowNo).join(', ') + (x.length > 5 ? '…' : '') + ').', x.map((t) => t.id));
      if ((x = txns.filter((t) => t.excluded === 'summary-row')).length) add('info', src, 'summary-row', x.length + ' summary row(s) (opening/closing/total) detected and excluded from matching.', x.map((t) => t.id));
      if ((x = by('both-sides')).length) add('warning', src, 'both-sides', x.length + ' row(s) have both a debit and a credit amount; the net amount is used.', x.map((t) => t.id));
      if ((x = by('negative-amount')).length) add('warning', src, 'negative-amount', x.length + ' row(s) have negative amounts; the direction was reversed. Please verify.', x.map((t) => t.id));
      if ((x = by('no-drcr')).length) add('warning', src, 'no-drcr', x.length + ' row(s) use a single Amount column without a Dr/Cr indicator and were treated as credits/receipts. Verify mapping.', x.map((t) => t.id));
      const act = SBR.active(txns);
      if ((x = act.filter((t) => t.issues.includes('missing-desc'))).length) add('info', src, 'missing-desc', x.length + ' row(s) have no description; narration-based evidence is unavailable for them.', x.map((t) => t.id));
      // duplicate transaction IDs (same reference token + same amount/direction)
      const refKey = {};
      act.forEach((t) => { if (t.ref) { const k = t.dir + '|' + t.amt + '|' + SBR.extractRefs(t.ref, '').join(','); if (k.endsWith('|') ) return; (refKey[k] = refKey[k] || []).push(t); } });
      const dupIds = [];
      Object.values(refKey).forEach((l) => { if (l.length > 1) l.forEach((t) => dupIds.push(t.id)); });
      if (dupIds.length) add('warning', src, 'dup-ref', dupIds.length + ' row(s) share the same reference, amount and direction (possible duplicate transaction IDs).', dupIds);
      const sigs = {};
      act.forEach((t) => { (sigs[SBR.sig(t)] = sigs[SBR.sig(t)] || []).push(t); });
      const dsig = []; Object.values(sigs).forEach((l) => { if (l.length > 1) l.forEach((t) => dsig.push(t.id)); });
      const dsig2 = dsig.filter((id) => !dupIds.includes(id));
      if (dsig2.length) add('warning', src, 'dup-sig', dsig2.length + ' row(s) are identical in date, amount, direction and narration (possible duplicates).', dsig2);
      if (s.periodFrom && s.periodTo) {
        x = act.filter((t) => t.date && (t.date < s.periodFrom || t.date > s.periodTo));
        if (x.length) add('warning', src, 'out-of-period', x.length + ' transaction(s) fall outside the selected period ' + SBR.fmtDate(s.periodFrom) + ' to ' + SBR.fmtDate(s.periodTo) + '. They are kept in the reconciliation; check the period or the file.', x.map((t) => t.id));
      }
    });
    // Balance checks (bank)
    const bAct = SBR.active(s.bankTxns || []);
    if (bAct.length) {
      const bi = SBR.bankBalanceCheck(s);
      if (bi.hasBalances) {
        if (bi.openingGap !== 0) add('error', 'bank', 'opening-balance', 'Opening balance mismatch: entered ₹' + SBR.fmtMoney(s.bankOpening) + ' but the statement balance column implies an opening of ₹' + SBR.fmtMoney(bi.impliedOpening) + ' (difference ₹' + SBR.fmtMoney(bi.openingGap) + ').', []);
        if (bi.closingGap !== 0) add('error', 'bank', 'closing-balance', 'Closing balance mismatch: opening + credits − debits = ₹' + SBR.fmtMoney(bi.computedClosing) + ' but the statement shows ₹' + SBR.fmtMoney(bi.stmtClosing) + ' (difference ₹' + SBR.fmtMoney(bi.closingGap) + ').', []);
        if (bi.breaks.length) add('warning', 'bank', 'running-balance', bi.breaks.length + ' row(s) where the running balance does not follow from the previous balance and the amount (possible missing/edited rows).', bi.breaks);
      } else add('info', 'bank', 'no-balance', 'No Balance column mapped/readable: opening/closing integrity of the statement cannot be verified.', []);
    }
    const bk = SBR.bookBalanceCheck(s);
    if (bk.ledgerClosing !== null && bk.closingGap !== 0) add('error', 'book', 'book-closing', 'Book closing balance mismatch: opening + movements = ₹' + SBR.fmtMoney(bk.computedClosing) + ' but the closing balance entered/taken from Tally is ₹' + SBR.fmtMoney(bk.ledgerClosing) + ' (difference ₹' + SBR.fmtMoney(bk.closingGap) + ').', []);
    if (s.bankOpening !== s.bookOpening) add('warning', 'both', 'opening-diff', 'Bank opening (₹' + SBR.fmtMoney(s.bankOpening) + ') differs from book opening (₹' + SBR.fmtMoney(s.bookOpening) + '). Add prior-period reconciling items on the BRS, otherwise this difference will remain unexplained.', []);
    return out;
  };
  SBR.sig = (t) => [t.date || 'nodate', t.dir, t.amt, (t.refs || []).slice().sort().join(','), t.nd].join('|');

  // Bank balance integrity. Handles ascending or descending statements.
  SBR.bankBalanceCheck = function (s) {
    const act = SBR.active(s.bankTxns || []);
    const withBal = act.filter((t) => t.balance !== null);
    const inSum = SBR.sum(act.filter((t) => t.dir === 'in'), (t) => t.amt);
    const outSum = SBR.sum(act.filter((t) => t.dir === 'out'), (t) => t.amt);
    const computedClosing = s.bankOpening + inSum - outSum;
    const res = { hasBalances: false, inSum, outSum, computedClosing, stmtClosing: null, impliedOpening: null, openingGap: 0, closingGap: 0, breaks: [] };
    if (!withBal.length || withBal.length < act.length * 0.8) return res;
    res.hasBalances = true;
    // determine order by row sequence & dates
    const dated = act.filter((t) => t.date);
    let desc = false;
    if (dated.length > 1) desc = dated[0].date > dated[dated.length - 1].date;
    const chrono = desc ? act.slice().reverse() : act;
    const first = chrono.find((t) => t.balance !== null), last = chrono.slice().reverse().find((t) => t.balance !== null);
    res.impliedOpening = first.balance - SBR.signed(first);
    res.stmtClosing = last.balance;
    res.openingGap = s.bankOpening - res.impliedOpening;
    res.closingGap = res.stmtClosing - computedClosing;
    let prev = null;
    chrono.forEach((t) => {
      if (t.balance === null) return;
      if (prev !== null && prev + SBR.signed(t) !== t.balance) res.breaks.push(t.id);
      prev = t.balance;
    });
    return res;
  };
  SBR.bookBalanceCheck = function (s) {
    const act = SBR.active(s.bookTxns || []);
    const inSum = SBR.sum(act.filter((t) => t.dir === 'in'), (t) => t.amt);
    const outSum = SBR.sum(act.filter((t) => t.dir === 'out'), (t) => t.amt);
    const computedClosing = s.bookOpening + inSum - outSum;
    const led = s.bookClosingLedger === null || s.bookClosingLedger === undefined ? null : s.bookClosingLedger;
    return { inSum, outSum, computedClosing, ledgerClosing: led, closingGap: led === null ? 0 : led - computedClosing };
  };
})(typeof window !== 'undefined' ? window : globalThis);
