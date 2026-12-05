/* Smart Bank Reconciliation — report model + Excel / CSV / PDF renderers + file saving. */
(function (g) {
  'use strict';
  const SBR = g.SBR;
  const fm = SBR.fmtMoney;

  SBR.REPORTS = [
    { key: 'brs', title: 'Complete Bank Reconciliation Statement', desc: 'BRS with reconciling items, checklist, unmatched items and matched pairs.' },
    { key: 'matched', title: 'Matched Transactions Report', desc: 'Every match with method, confidence, status and approver.' },
    { key: 'unmatchedBank', title: 'Unmatched Bank Transactions', desc: 'Bank entries with no book counterpart, with classification and remarks.' },
    { key: 'unmatchedBook', title: 'Unmatched Book Transactions', desc: 'Tally entries not found in the bank statement.' },
    { key: 'exceptions', title: 'Exception Report', desc: 'Duplicates, mismatches, invalid data and balance discrepancies.' },
    { key: 'journals', title: 'Suggested Journal Entries', desc: 'Suggested entries with approval status (export approved entries).' },
    { key: 'monthly', title: 'Monthly Reconciliation Summary', desc: 'Month-wise counts, values and match percentage.' },
    { key: 'audit', title: 'Audit Trail', desc: 'Every matching decision and action with timestamp and user.' },
  ];

  function meta(s, ctx) {
    const a = s.accountSnapshot || {};
    return [
      ['Company', s.companyName || ''], ['Bank', a.bank || ''], ['Account', (a.name || '') + (a.masked ? ' (' + a.masked + ')' : '')],
      ['Period', SBR.fmtDate(s.periodFrom) + ' to ' + SBR.fmtDate(s.periodTo)], ['Financial year', s.fy || ''],
      ['Session', s.id + ' · rev ' + s.rev + ' · ' + s.status], ['Generated', new Date().toLocaleString('en-IN')],
      ['Prepared by', (ctx && ctx.user) || 'You'],
    ].concat(s.isSample ? [['NOTE', 'SAMPLE / DUMMY DATA — not real financial information']] : []);
  }
  const C = {
    text: (h, k, w) => ({ h, k, t: 'text', w: w || 22 }), money: (h, k) => ({ h, k, t: 'money', w: 16 }),
    date: (h, k) => ({ h, k, t: 'date', w: 12 }), int: (h, k) => ({ h, k, t: 'int', w: 10 }),
  };
  const dirTxt = (t) => (t.dir === 'in' ? 'Receipt / Credit' : 'Payment / Debit');
  const byId = (s) => { const m = {}; s.bankTxns.concat(s.bookTxns).forEach((t) => (m[t.id] = t)); return m; };

  SBR.buildReport = function (s, key, ctx) {
    const rep = { key, meta: meta(s, ctx), summary: [], sheets: [], title: (SBR.REPORTS.find((r) => r.key === key) || {}).title };
    const idm = byId(s); const cl = s.classif || {};
    const brs = SBR.buildBRS(s);
    const um = SBR.unmatched(s);
    const bankCols = [C.date('Date', 'date'), C.text('Narration', 'desc', 44), C.text('Reference', 'ref'), C.text('Type', 'dir'), C.money('Amount (INR)', 'amt'), C.text('Classification', 'cls', 30), C.text('Suggested classification (hint)', 'hint', 30), C.text('Remarks / proposed action', 'remark', 36), C.int('Source row', 'row')];
    const bankRows = (list, src) => list.map((t) => ({ date: t.date, desc: t.desc, ref: t.ref || t.voucherNo, dir: dirTxt(t), amt: t.amt, cls: cl[t.id] && cl[t.id].cls ? SBR.classLabel(src, cl[t.id].cls) : 'Unclassified', hint: SBR.classLabel(src, SBR.suggestClass(t)), remark: ((cl[t.id] && cl[t.id].remark) || '') + (cl[t.id] && cl[t.id].action ? ' | Action: ' + cl[t.id].action : ''), row: t.rowNo }));
    const matchRows = () => {
      const rows = [];
      s.matches.filter((m) => SBR.isActiveMatch(m) || m.status === 'Suggested').forEach((m) => {
        const n = Math.max(m.bankIds.length, m.bookIds.length);
        for (let i = 0; i < n; i++) {
          const b = idm[m.bankIds[i]], k = idm[m.bookIds[i]];
          rows.push({
            bdate: b && b.date, bnarr: b && b.desc, bref: b && b.ref, bamt: b ? SBR.signed(b) : null, kdate: k && k.date, kvno: k && k.voucherNo, knarr: k && k.desc, kamt: k ? SBR.signed(k) : null,
            diff: i === 0 ? m.dateDiff : null, method: i === 0 ? m.method : '', conf: i === 0 ? m.confidence : '', status: i === 0 ? (m.status === 'Auto' ? 'Auto-matched (not yet approved)' : m.status) : '', remarks: i === 0 ? m.remarks : '', mid: m.id,
          });
        }
      });
      return rows;
    };
    const matchCols = [C.date('Bank Date', 'bdate'), C.text('Bank Narration', 'bnarr', 36), C.text('Bank Ref', 'bref'), C.money('Bank Amount (+in/−out)', 'bamt'), C.date('Book Date', 'kdate'), C.text('Voucher No', 'kvno', 12), C.text('Book Narration', 'knarr', 36), C.money('Book Amount (+in/−out)', 'kamt'), C.int('Date diff (days)', 'diff'), C.text('Match Method', 'method', 30), C.text('Confidence', 'conf', 12), C.text('Status', 'status', 24), C.text('Remarks', 'remarks', 30), C.text('Match ID', 'mid', 18)];
    const exRows = () => SBR.buildExceptions(s).map((e) => ({ type: e.label, sev: e.severity, status: e.status, bank: e.bankIds.map((i) => idm[i] ? 'row ' + idm[i].rowNo : i).join(', '), book: e.bookIds.map((i) => idm[i] ? 'row ' + idm[i].rowNo : i).join(', '), amt: e.amount, detail: e.detail, remark: e.remark }));
    const exCols = [C.text('Exception', 'type', 32), C.text('Severity', 'sev', 10), C.text('Status', 'status', 12), C.text('Bank rows', 'bank', 16), C.text('Book rows', 'book', 16), C.money('Amount (INR)', 'amt'), C.text('Details', 'detail', 70), C.text('Remark', 'remark', 30)];
    const jeRows = (onlyApproved) => SBR.buildJournals(s, ctx && ctx.settings).filter((j) => !onlyApproved || j.status === 'Approved').map((j) => ({ date: j.date, dr: j.drLedger, cr: j.crLedger, amt: j.amount, narr: j.narration, reason: j.reason, status: j.status }));
    const jeCols = [C.date('Date', 'date'), C.text('Debit Ledger', 'dr', 26), C.text('Credit Ledger', 'cr', 26), C.money('Amount (INR)', 'amt'), C.text('Narration', 'narr', 50), C.text('Reason for suggestion', 'reason', 50), C.text('Status', 'status', 12)];
    const auditRows = () => (s.audit || []).map((a) => ({ ts: a.ts.replace('T', ' ').slice(0, 19), user: a.user, action: a.action, detail: a.detail }));
    const auditCols = [C.text('Timestamp (UTC)', 'ts', 20), C.text('User', 'user', 16), C.text('Action', 'action', 26), C.text('Detail', 'detail', 100)];
    const brsLines = () => {
      const rows = [];
      brs.lines.forEach((l) => {
        rows.push({ part: l.label, note: l.note || l.sub || '', amt: l.amount, bold: l.kind !== 'item' });
        if (l.items && l.items.length) l.items.slice(0, 200).forEach((t) => rows.push({ part: '      ' + (t.date ? SBR.fmtDate(t.date) + '  ' : '') + (t.desc || '').slice(0, 70), note: (t.ref || t.voucherNo || '') + ' · ' + dirTxt(t), amt: null }));
      });
      rows.push({ part: 'DIFFERENCE (derived − actual)', note: brs.status, amt: brs.difference, bold: true });
      return rows;
    };
    const brsCols = [C.text('Particulars', 'part', 70), C.text('Reference / note', 'note', 42), C.money('Amount (INR)', 'amt')];
    const summaryStats = SBR.stats(s);

    if (key === 'brs') {
      rep.summary = [['Reconciliation status', brs.status, 'text'], ['Statement starts from', brs.startFrom === 'bank' ? 'Balance as per bank statement' : 'Balance as per books', 'text'], ['Balance as per bank statement', brs.stmtClosing, 'money'], ['Balance as per books (Tally)', brs.bookClosing, 'money'], ['Unmatched bank items (net)', brs.ubankNet, 'money'], ['Unmatched book items (net)', brs.ubookNet, 'money'], ['Approved variances', brs.variance, 'money'], ['Arithmetic difference', brs.difference, 'money'], ['Completion %', summaryStats.completion, 'text']];
      rep.sheets.push({ name: 'BRS', cols: brsCols, rows: brsLines() });
      rep.sheets.push({ name: 'Review Checklist', cols: [C.text('Check', 'l', 50), C.text('Result', 'r', 12), C.text('Detail', 'd', 40)], rows: brs.checklist.map((c) => ({ l: c.label, r: c.ok ? 'OK' : 'OPEN', d: c.detail })).concat(brs.explain.map((e) => ({ l: 'Integrity: ' + e.label, r: 'OPEN', d: fm(e.amount) }))) });
      rep.sheets.push({ name: 'Unmatched Bank', cols: bankCols, rows: bankRows(um.bank, 'bank') });
      rep.sheets.push({ name: 'Unmatched Book', cols: bankCols, rows: bankRows(um.book, 'book') });
      rep.sheets.push({ name: 'Matched', cols: matchCols, rows: matchRows() });
    } else if (key === 'matched') {
      const r = matchRows(); rep.summary = [['Matched pairs/groups', s.matches.filter(SBR.isActiveMatch).length, 'int'], ['Suggestions awaiting review', s.matches.filter((m) => m.status === 'Suggested').length, 'int'], ['Auto-matched, not yet approved', s.matches.filter((m) => m.status === 'Auto').length, 'int'], ['Total matched value (bank side)', SBR.sum(s.matches.filter(SBR.isActiveMatch), (m) => m.bankTotal), 'money']];
      rep.sheets.push({ name: 'Matched', cols: matchCols, rows: r });
    } else if (key === 'unmatchedBank') {
      rep.summary = [['Unmatched bank transactions', um.bank.length, 'int'], ['Receipts / credits', SBR.sum(um.bank.filter((t) => t.dir === 'in'), (t) => t.amt), 'money'], ['Payments / debits', SBR.sum(um.bank.filter((t) => t.dir === 'out'), (t) => t.amt), 'money']];
      rep.sheets.push({ name: 'Unmatched Bank', cols: bankCols, rows: bankRows(um.bank, 'bank') });
    } else if (key === 'unmatchedBook') {
      rep.summary = [['Unmatched book transactions', um.book.length, 'int'], ['Receipts (debits in bank ledger)', SBR.sum(um.book.filter((t) => t.dir === 'in'), (t) => t.amt), 'money'], ['Payments (credits in bank ledger)', SBR.sum(um.book.filter((t) => t.dir === 'out'), (t) => t.amt), 'money']];
      rep.sheets.push({ name: 'Unmatched Book', cols: bankCols, rows: bankRows(um.book, 'book') });
    } else if (key === 'exceptions') {
      const r = exRows(); rep.summary = [['Exceptions', r.length, 'int'], ['Open', r.filter((x) => x.status === 'Open').length, 'int'], ['High severity', r.filter((x) => x.sev === 'High').length, 'int']];
      rep.sheets.push({ name: 'Exceptions', cols: exCols, rows: r });
      rep.sheets.push({ name: 'Validation Findings', cols: [C.text('Severity', 'sev', 10), C.text('Source', 'src', 14), C.text('Finding', 'msg', 110), C.int('Rows affected', 'n')], rows: s.validation.map((v) => ({ sev: v.severity, src: v.source, msg: v.message, n: v.ids.length })) });
    } else if (key === 'journals') {
      const all = jeRows(false), ap = jeRows(true);
      rep.summary = [['Suggested entries', all.length, 'int'], ['Approved', ap.length, 'int'], ['Approved amount', SBR.sum(ap, (x) => x.amt), 'money'], ['IMPORTANT', 'Suggestions only. Nothing has been posted to Tally or any accounting system.', 'text']];
      rep.sheets.push({ name: 'All Suggestions', cols: jeCols, rows: all });
      rep.sheets.push({ name: 'Approved (export)', cols: jeCols, rows: ap });
    } else if (key === 'monthly') {
      const ids = SBR.matchedIds(s.matches); const months = {};
      const add = (t, src) => { const k = t.date ? SBR.monthKey(t.date) : 'No date'; const m = months[k] = months[k] || { month: k, bankN: 0, bookN: 0, mb: 0, mk: 0, bin: 0, bout: 0, kin: 0, kout: 0 }; if (src === 'bank') { m.bankN++; if (ids.bank.has(t.id)) m.mb++; if (t.dir === 'in') m.bin += t.amt; else m.bout += t.amt; } else { m.bookN++; if (ids.book.has(t.id)) m.mk++; if (t.dir === 'in') m.kin += t.amt; else m.kout += t.amt; } };
      SBR.active(s.bankTxns).forEach((t) => add(t, 'bank')); SBR.active(s.bookTxns).forEach((t) => add(t, 'book'));
      const rows = Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).map((m) => ({ month: m.month, bankN: m.bankN, bookN: m.bookN, mb: m.mb, mk: m.mk, ub: m.bankN - m.mb, uk: m.bookN - m.mk, pct: m.bankN + m.bookN ? Math.round(((m.mb + m.mk) / (m.bankN + m.bookN)) * 1000) / 10 : 0, bin: m.bin, bout: m.bout, kin: m.kin, kout: m.kout }));
      rep.summary = [['Completion %', summaryStats.completion, 'text'], ['Matched transactions', summaryStats.matchedBank + summaryStats.matchedBook, 'int'], ['Unmatched transactions', summaryStats.unmatchedBank + summaryStats.unmatchedBook, 'int']];
      rep.sheets.push({ name: 'Monthly Summary', cols: [C.text('Month', 'month', 12), C.int('Bank txns', 'bankN'), C.int('Book txns', 'bookN'), C.int('Matched bank', 'mb'), C.int('Matched book', 'mk'), C.int('Unmatched bank', 'ub'), C.int('Unmatched book', 'uk'), C.text('Matched %', 'pct', 10), C.money('Bank receipts', 'bin'), C.money('Bank payments', 'bout'), C.money('Book receipts', 'kin'), C.money('Book payments', 'kout')], rows });
    } else if (key === 'audit') {
      rep.summary = [['Audit entries', (s.audit || []).length, 'int'], ['Match records (all statuses)', s.matches.length, 'int']];
      rep.sheets.push({ name: 'Audit Trail', cols: auditCols, rows: auditRows() });
      rep.sheets.push({ name: 'Match Decisions', cols: [C.text('Match ID', 'id', 18), C.text('Status', 'st', 12), C.text('Method', 'm', 34), C.text('Confidence', 'c', 12), C.money('Bank total', 'bt'), C.money('Book total', 'kt'), C.money('Variance', 'v'), C.text('Created by', 'by', 18), C.text('Remarks', 'r', 40)], rows: s.matches.map((m) => ({ id: m.id, st: m.status, m: m.method, c: m.confidence, bt: m.bankTotal, kt: m.bookTotal, v: m.variance || 0, by: m.createdBy, r: m.remarks })) });
    }
    rep.filename = 'SBR_' + key + '_' + (s.accountSnapshot && s.accountSnapshot.name ? s.accountSnapshot.name.replace(/[^A-Za-z0-9]+/g, '-') : 'account') + '_' + s.periodFrom + '_' + s.periodTo;
    return rep;
  };

  /* ---------- Excel ---------- */
  const NAVY = '0F1B33', ORANGE = 'F97316', GREY = 'F4F5F7';
  const thin = { style: 'thin', color: { rgb: 'D9DCE1' } };
  const border = { top: thin, bottom: thin, left: thin, right: thin };
  SBR.toXlsx = function (rep) {
    const X = g.XLSX; const wb = X.utils.book_new();
    // Summary sheet
    const sum = [];
    sum.push([{ v: rep.title, t: 's', s: { font: { bold: true, sz: 16, color: { rgb: NAVY } } } }]);
    sum.push([{ v: 'Smart Bank Reconciliation', t: 's', s: { font: { color: { rgb: ORANGE }, bold: true } } }]);
    sum.push([]);
    rep.meta.forEach((m) => sum.push([{ v: m[0], t: 's', s: { font: { bold: true }, fill: { fgColor: { rgb: GREY } }, border } }, { v: m[1], t: 's', s: { border } }]));
    sum.push([]);
    if (rep.summary.length) sum.push([{ v: 'SUMMARY TOTALS', t: 's', s: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: NAVY } } } }, { v: '', t: 's', s: { fill: { fgColor: { rgb: NAVY } } } }]);
    rep.summary.forEach((m) => {
      let cell;
      if (m[2] === 'money') cell = { v: m[1] / 100, t: 'n', z: '#,##0.00;[Red]-#,##0.00', s: { border, alignment: { horizontal: 'right' } } };
      else if (m[2] === 'int') cell = { v: m[1], t: 'n', z: '0', s: { border, alignment: { horizontal: 'right' } } };
      else cell = { v: String(m[1]), t: 's', s: { border } };
      sum.push([{ v: m[0], t: 's', s: { font: { bold: true }, border } }, cell]);
    });
    const ws0 = X.utils.aoa_to_sheet(sum); ws0['!cols'] = [{ wch: 38 }, { wch: 60 }];
    X.utils.book_append_sheet(wb, ws0, 'Summary');
    rep.sheets.forEach((sh) => {
      const aoa = [];
      aoa.push([{ v: rep.title + ' — ' + sh.name, t: 's', s: { font: { bold: true, sz: 13, color: { rgb: NAVY } } } }]);
      aoa.push([{ v: (rep.meta[0][1] || '') + ' | ' + rep.meta[2][1] + ' | ' + rep.meta[3][1] + ' | Generated ' + rep.meta[6][1], t: 's', s: { font: { color: { rgb: '6B7280' } } } }]);
      if (rep.meta[8]) aoa.push([{ v: rep.meta[8][1], t: 's', s: { font: { bold: true, color: { rgb: 'B91C1C' } } } }]); else aoa.push([]);
      aoa.push([]);
      aoa.push(sh.cols.map((c) => ({ v: c.h, t: 's', s: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: NAVY } }, alignment: { horizontal: c.t === 'money' ? 'right' : 'left', vertical: 'center', wrapText: true }, border } })));
      const hdrRow = aoa.length;
      sh.rows.forEach((r, ri) => {
        aoa.push(sh.cols.map((c) => {
          const v = r[c.k]; const base = { border, font: r.bold ? { bold: true } : undefined, fill: ri % 2 ? { fgColor: { rgb: 'FAFAFB' } } : undefined };
          if (v === null || v === undefined || v === '') return { v: '', t: 's', s: base };
          if (c.t === 'money') return { v: v / 100, t: 'n', z: '#,##0.00;[Red]-#,##0.00', s: Object.assign({}, base, { alignment: { horizontal: 'right' } }) };
          if (c.t === 'date') return { v: SBR.dayNum(v) + 25569, t: 'n', z: 'dd-mm-yyyy', s: Object.assign({}, base, { alignment: { horizontal: 'left' } }) };
          if (c.t === 'int') return typeof v === 'number' ? { v, t: 'n', z: '0', s: base } : { v: String(v), t: 's', s: base };
          return { v: String(v), t: 's', s: Object.assign({}, base, { alignment: { wrapText: false } }) };
        }));
      });
      // totals row for money columns
      const moneyIdx = sh.cols.map((c, i) => (c.t === 'money' ? i : -1)).filter((i) => i >= 0);
      if (moneyIdx.length && sh.rows.length && sh.name !== 'BRS') {
        const tr = sh.cols.map((c, i) => { if (i === 0) return { v: 'Total', t: 's', s: { font: { bold: true }, fill: { fgColor: { rgb: GREY } }, border } }; if (moneyIdx.includes(i)) { const tot = SBR.sum(sh.rows, (r) => r[c.k] || 0) / 100; const col = X.utils.encode_col(i); return { v: tot, t: 'n', z: '#,##0.00;[Red]-#,##0.00', f: 'SUBTOTAL(109,' + col + (hdrRow + 1) + ':' + col + (hdrRow + sh.rows.length) + ')', s: { font: { bold: true }, fill: { fgColor: { rgb: GREY } }, border, alignment: { horizontal: 'right' } } }; } return { v: '', t: 's', s: { fill: { fgColor: { rgb: GREY } }, border } }; });
        aoa.push(tr);
      }
      const ws = X.utils.aoa_to_sheet(aoa);
      ws['!cols'] = sh.cols.map((c) => ({ wch: c.w || 16 }));
      if (sh.rows.length) ws['!autofilter'] = { ref: X.utils.encode_range({ r: hdrRow - 1, c: 0 }, { r: hdrRow - 1 + sh.rows.length, c: sh.cols.length - 1 }) };
      ws['!views'] = [{ state: 'frozen', ySplit: hdrRow }];
      ws['!freeze'] = { xSplit: 0, ySplit: hdrRow };
      X.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    });
    const out = X.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };

  /* ---------- CSV ---------- */
  const cellTxt = (c, v) => { if (v === null || v === undefined) return ''; if (c.t === 'money') return (v / 100).toFixed(2); if (c.t === 'date') return SBR.fmtDate(v); return String(v); };
  const esc = (x) => { x = String(x); return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  SBR.toCSV = function (rep) {
    const L = []; L.push([rep.title]); rep.meta.forEach((m) => L.push(m)); L.push([]);
    rep.summary.forEach((m) => L.push([m[0], m[2] === 'money' ? (m[1] / 100).toFixed(2) : m[1]]));
    rep.sheets.forEach((sh) => { L.push([]); L.push(['## ' + sh.name]); L.push(sh.cols.map((c) => c.h)); sh.rows.forEach((r) => L.push(sh.cols.map((c) => cellTxt(c, r[c.k])))); });
    return new Blob(['﻿' + L.map((r) => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  };

  /* ---------- PDF ---------- */
  const pdfSafe = (x) => String(x == null ? '' : x).replace(/[—–]/g, '-').replace(/↔/g, '<->').replace(/₹/g, 'Rs.').replace(/…/g, '...').replace(/−/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/·/g, '|').replace(/[^\x00-\xff]/g, '?');
  SBR.toPDF = function (rep) {
    const { jsPDF } = g.jspdf; const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const W = doc.internal.pageSize.getWidth(); let y = 40;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(15, 27, 51); doc.text(pdfSafe(rep.title), 40, y); y += 16;
    doc.setFontSize(9); doc.setTextColor(249, 115, 22); doc.text('Smart Bank Reconciliation', 40, y); y += 12;
    doc.setTextColor(60, 60, 60); doc.setFont('helvetica', 'normal');
    const half = Math.ceil(rep.meta.length / 2);
    rep.meta.slice(0, half).forEach((m, i) => { doc.text(pdfSafe(m[0] + ': ' + m[1]), 40, y + i * 11); });
    rep.meta.slice(half).forEach((m, i) => { doc.text(pdfSafe(m[0] + ': ' + m[1]), W / 2, y + i * 11); });
    y += half * 11 + 8;
    const head = { fillColor: [15, 27, 51], textColor: 255, fontSize: 8 };
    if (rep.summary.length) {
      doc.autoTable({ startY: y, head: [['Summary', 'Value']], body: rep.summary.map((m) => [pdfSafe(m[0]), pdfSafe(m[2] === 'money' ? fm(m[1]) : m[1])]), headStyles: head, styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' } }, tableWidth: 420, margin: { left: 40 } });
      y = doc.lastAutoTable.finalY + 14;
    }
    rep.sheets.forEach((sh) => {
      if (!sh.rows.length) return;
      if (y > doc.internal.pageSize.getHeight() - 100) { doc.addPage(); y = 40; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(15, 27, 51); doc.text(pdfSafe(sh.name), 40, y); y += 6;
      const money = sh.cols.map((c, i) => (c.t === 'money' ? i : -1)).filter((i) => i >= 0);
      const cs = {}; money.forEach((i) => (cs[i] = { halign: 'right', cellWidth: 62 }));
      sh.cols.forEach((c, i) => { if (c.t === 'date') cs[i] = { cellWidth: 52 }; if (c.t === 'int') cs[i] = { cellWidth: 40, halign: 'right' }; });
      doc.autoTable({ startY: y, head: [sh.cols.map((c) => pdfSafe(c.h))], body: sh.rows.map((r) => sh.cols.map((c) => pdfSafe(cellTxt(c, r[c.k]).replace(/^( +)/, (m) => m)))), headStyles: head, styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' }, columnStyles: cs, margin: { left: 40, right: 40 }, alternateRowStyles: { fillColor: [250, 250, 251] }, didParseCell: (d) => { if (d.section === 'body' && sh.rows[d.row.index] && sh.rows[d.row.index].bold) d.cell.styles.fontStyle = 'bold'; } });
      y = doc.lastAutoTable.finalY + 18;
    });
    const n = doc.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(120); doc.text(pdfSafe(rep.title + ' | ' + rep.meta[0][1] + ' | Page ' + i + ' of ' + n), 40, doc.internal.pageSize.getHeight() - 20); }
    return doc.output('blob');
  };

  /* ---------- Saving ---------- */
  SBR.saveFile = async function (name, blob) {
    try {
      if (g.claude && g.claude.use) {
        const d = await g.claude.use('downloads');
        if (d) {
          try { await d.save({ filename: name, data: blob }); return { ok: true }; }
          catch (e) { if (e && /declin|cancel|denied/i.test(String(e.code || '') + ' ' + String(e.message || ''))) return { ok: false, cancelled: true }; try { await d.save({ filename: name, data: new Uint8Array(await blob.arrayBuffer()) }); return { ok: true }; } catch (e2) { /* fall through */ } }
        }
      }
    } catch (e) { /* fall through to anchor */ }
    try {
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000); return { ok: true, fallback: true };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  SBR.exportReport = async function (s, key, fmt, ctx) {
    const rep = SBR.buildReport(s, key, ctx);
    let blob, ext;
    if (fmt === 'xlsx') { blob = SBR.toXlsx(rep); ext = '.xlsx'; } else if (fmt === 'csv') { blob = SBR.toCSV(rep); ext = '.csv'; } else { blob = SBR.toPDF(rep); ext = '.pdf'; }
    const r = await SBR.saveFile(rep.filename + ext, blob);
    r.filename = rep.filename + ext; return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
