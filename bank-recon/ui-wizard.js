/* Smart Bank Reconciliation — guided reconciliation wizard: setup, file import, column mapping, validation, matching. */
(function (g) {
  'use strict';
  const SBR = g.SBR; const UI = g.UI; const React = g.React; const html = UI.html;
  const { useState, useMemo, useEffect, useRef } = React;
  const { Icon, Btn, Card, Badge, Field, Empty } = UI;
  const fm = SBR.fmtMoney;
  const userName = () => (SBR.Store.state.profile && SBR.Store.state.profile.name) || 'You';
  const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

  const STEPS = ['Select account', 'Bank statement', 'Tally ledger', 'Validate', 'Reconcile', 'Review', 'Generate BRS'];

  /* ---- PDF extraction (best effort; always requires verification) ---- */
  function loadScript(src) { return new Promise((res, rej) => { if (document.querySelector('script[src="' + src + '"]')) return res(); const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(e); }); }
  async function extractPDF(buf, kind) {
    if (!g.pdfjsLib) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    const lib = g.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const doc = await lib.getDocument({ data: new Uint8Array(buf), disableWorker: true }).promise;
    const lines = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent(); const items = tc.items.filter((i) => i.str && i.str.trim()).map((i) => ({ s: i.str.trim(), x: i.transform[4], y: Math.round(i.transform[5]), w: i.width }));
      items.sort((a, b) => b.y - a.y || a.x - b.x); let cur = null;
      items.forEach((it) => { if (!cur || Math.abs(cur.y - it.y) > 3) { cur = { y: it.y, cells: [] }; lines.push(cur); } const last = cur.cells[cur.cells.length - 1]; if (last && it.x - (last.x + last.w) < 5) { last.s += ' ' + it.s; last.w = it.x + it.w - last.x; } else cur.cells.push({ s: it.s, x: it.x, w: it.w }); });
    }
    // locate header line using known synonyms
    const nk = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''); const syn = new Set([].concat.apply([], SBR.FIELDS[kind].map((f) => f.syn)));
    let hi = lines.findIndex((l) => l.cells.filter((c) => syn.has(nk(c.s))).length >= 3);
    let rows;
    if (hi >= 0) {
      const centers = lines[hi].cells.map((c) => c.x + c.w / 2);
      rows = [lines[hi].cells.map((c) => c.s)];
      lines.slice(hi + 1).forEach((l) => { const r = centers.map(() => ''); l.cells.forEach((c) => { const cx = c.x + c.w / 2; let bi = 0, bd = 1e9; centers.forEach((m, i) => { const d = Math.abs(m - cx); if (d < bd) { bd = d; bi = i; } }); r[bi] = r[bi] ? r[bi] + ' ' + c.s : c.s; }); rows.push(r); });
    } else { const mx = Math.max.apply(null, lines.map((l) => l.cells.length).concat([1])); rows = lines.map((l) => { const r = l.cells.map((c) => c.s); while (r.length < mx) r.push(''); return r; }); }
    const body = rows.slice(hi >= 0 ? 1 : 0); const good = body.filter((r) => r.some((c) => SBR.parseDate(c).iso) && r.some((c) => SBR.parseMoney(c).ok && /\d\.\d\d/.test(c))).length;
    return { rows, confidence: body.length ? good / body.length : 0, headerFound: hi >= 0, lines: body.length };
  }

  /* ---- read an uploaded File into the session ---- */
  async function ingestFile(sid, kind, file) {
    const buf = await file.arrayBuffer(); const ext = (file.name.split('.').pop() || '').toLowerCase();
    let wb, extra = {};
    if (ext === 'pdf') {
      const r = await extractPDF(buf, kind); wb = { kind: 'pdf', sheets: [{ name: 'PDF extract', rows: r.rows }] };
      extra = { pdfConfidence: r.confidence, pdfHeaderFound: r.headerFound };
    } else if (['xlsx', 'xls', 'csv', 'txt', 'tsv'].includes(ext)) wb = SBR.readWorkbookBuffer(buf, file.name);
    else throw new Error('Unsupported file type “.' + ext + '”. Please upload XLSX, XLS, CSV or PDF.');
    const rows0 = wb.sheets.find((s) => s.rows.length) ; if (!rows0) throw new Error('The file contains no readable rows.');
    const si = wb.sheets.indexOf(rows0); const hr = ext === 'pdf' ? 0 : SBR.guessHeaderRow(rows0.rows, kind);
    SBR.act.updateSession(sid, (s) => {
      s.files[kind] = Object.assign({ name: file.name, size: file.size, kind: wb.kind, sheets: wb.sheets, sheetIndex: si, headerRow: hr, uploadedAt: new Date().toISOString() }, extra);
      s.mapping[kind] = SBR.autoMap(rows0.rows[hr] || [], kind); s.pdfAck[kind] = false;
      SBR.loadTxns(s); SBR.revalidate(s); SBR.log(s, (kind === 'bank' ? 'Bank statement' : 'Tally ledger') + ' uploaded', file.name + ' · ' + rows0.rows.length + ' rows read from sheet “' + rows0.name + '”. Original rows preserved unchanged.', userName());
    });
  }
  function remap(sid, kind, fn, msg) { SBR.act.updateSession(sid, (s) => { fn(s); SBR.loadTxns(s); SBR.revalidate(s); if (msg) SBR.log(s, msg, '', userName()); }); }

  /* ---- Import step (bank or book) ---- */
  function ImportStep({ s, kind }) {
    const file = s.files[kind]; const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [drag, setDrag] = useState(false);
    const inp = useRef(null);
    const take = async (f) => { if (!f) return; setBusy(true); setErr(''); try { await ingestFile(s.id, kind, f); UI.toast('Read ' + f.name, 'ok'); } catch (e) { setErr(e.message || String(e)); } setBusy(false); };
    const fields = SBR.FIELDS[kind]; const map = s.mapping[kind] || {};
    const rows = file ? file.sheets[file.sheetIndex].rows : []; const header = file ? rows[file.headerRow] || [] : [];
    const txns = kind === 'bank' ? s.bankTxns : s.bookTxns;
    const needAmt = !(map.debit !== undefined && map.debit !== '' || map.credit !== undefined && map.credit !== '' || map.amount !== undefined && map.amount !== '');
    const missing = fields.filter((f) => f.required && (map[f.key] === undefined || map[f.key] === '')).map((f) => f.label).concat(needAmt ? ['Debit/Credit or Amount'] : []);
    const setMap = (key, v) => remap(s.id, kind, (x) => { x.mapping[kind] = Object.assign({}, x.mapping[kind]); if (v === '') delete x.mapping[kind][key]; else x.mapping[kind][key] = +v; });
    const colLabel = (i) => colName(i) + (header[i] !== undefined && header[i] !== '' ? ' — ' + String(header[i]).slice(0, 28) : '');
    return html`<div className="step-body">
      <${Card} title=${kind === 'bank' ? 'Upload bank statement' : 'Upload Tally bank ledger'} sub=${kind === 'bank' ? 'XLSX, XLS, CSV or PDF. Different bank formats are handled through column mapping.' : 'Excel or CSV export of the bank ledger from Tally Prime (or any accounting software).'}>
        <div className=${'drop' + (drag ? ' on' : '')} onDragOver=${(e) => { e.preventDefault(); setDrag(true); }} onDragLeave=${() => setDrag(false)} onDrop=${(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }} onClick=${() => inp.current && inp.current.click()} role="button" tabIndex="0" onKeyDown=${(e) => { if (e.key === 'Enter') inp.current.click(); }}>
          <${Icon} n="upload" s=${26} /><b>${busy ? 'Reading file…' : file ? 'Replace file' : 'Drop file here or click to browse'}</b><span className="muted sm">${kind === 'bank' ? '.xlsx · .xls · .csv · .pdf' : '.xlsx · .xls · .csv'} — your file is read in this browser only and is not uploaded anywhere.</span>
          <input ref=${inp} data-testid=${'file-' + kind} type="file" accept=${kind === 'bank' ? '.xlsx,.xls,.csv,.txt,.pdf' : '.xlsx,.xls,.csv,.txt'} style=${{ display: 'none' }} onChange=${(e) => { take(e.target.files[0]); e.target.value = ''; }} /></div>
        ${err ? html`<div className="banner err"><${Icon} n="alert" s=${16} /> ${err}</div>` : null}
        ${file && file.kind === 'pdf' ? html`<div className=${'banner ' + (file.pdfConfidence >= 0.9 ? 'warn' : 'err')}><${Icon} n="alert" s=${16} /><div><b>PDF extraction — confidence ${Math.round(file.pdfConfidence * 100)}%${file.pdfHeaderFound ? '' : ' (no header row recognised)'}.</b> Text extraction from PDFs is unreliable. Compare the table below with the original statement line by line. Prefer the bank's Excel/CSV download where possible.
          <label className="chk-l"><input type="checkbox" checked=${!!s.pdfAck[kind]} onChange=${(e) => SBR.act.updateSession(s.id, (x) => { x.pdfAck[kind] = e.target.checked; })} /> I have verified the extracted data against the PDF</label></div></div>` : null}
      </${Card}>
      ${file ? html`<${Card} title="Column mapping" sub=${file.name + ' · ' + rows.length + ' rows'} right=${html`<${Btn} sm icon="refresh" onClick=${() => remap(s.id, kind, (x) => { x.mapping[kind] = SBR.autoMap(rows[file.headerRow] || [], kind); }, 'Column mapping reset to auto-detected')}>Auto-detect again</${Btn}>`}>
        <div className="form-grid">
          ${file.sheets.length > 1 ? html`<${Field} label="Sheet"><select className="inp" value=${file.sheetIndex} onChange=${(e) => remap(s.id, kind, (x) => { const si = +e.target.value; x.files[kind] = Object.assign({}, x.files[kind], { sheetIndex: si, headerRow: SBR.guessHeaderRow(x.files[kind].sheets[si].rows, kind) }); x.mapping[kind] = SBR.autoMap(x.files[kind].sheets[si].rows[x.files[kind].headerRow] || [], kind); })}>${file.sheets.map((sh, i) => html`<option key=${i} value=${i}>${sh.name} (${sh.rows.length} rows)</option>`)}</select></${Field}>` : null}
          <${Field} label="Header row" hint="Row number (1-based) that holds the column titles"><input className="inp" type="number" min="1" max=${Math.min(rows.length, 200)} value=${file.headerRow + 1} onChange=${(e) => { const v = Math.max(1, Math.min(rows.length, +e.target.value || 1)) - 1; remap(s.id, kind, (x) => { x.files[kind] = Object.assign({}, x.files[kind], { headerRow: v }); x.mapping[kind] = SBR.autoMap(rows[v] || [], kind); }); }} /></${Field}>
          <${Field} label="Date format in file" hint="Used for text dates like 05/04/2025"><select className="inp" value=${s.config.dayFirst ? 'dmy' : 'mdy'} onChange=${(e) => remap(s.id, kind, (x) => { x.config = Object.assign({}, x.config, { dayFirst: e.target.value === 'dmy' }); })}><option value="dmy">DD/MM/YYYY (day first)</option><option value="mdy">MM/DD/YYYY (month first)</option></select></${Field}>
          ${kind === 'book' ? html`<${Field} label="Tally debit / credit meaning" hint="For a bank ledger, a debit normally means money received in the bank."><select className="inp" value=${s.config.bookDebitIsReceipt ? 'dr' : 'cr'} onChange=${(e) => remap(s.id, kind, (x) => { x.config = Object.assign({}, x.config, { bookDebitIsReceipt: e.target.value === 'dr' }); }, 'Tally convention changed')}><option value="dr">Debit = receipt in bank · Credit = payment (standard)</option><option value="cr">Credit = receipt in bank · Debit = payment (reversed)</option></select></${Field}>` : null}
        </div>
        <div className="map-grid">${fields.map((f) => html`<label key=${f.key} className=${'mapf' + (f.required && (map[f.key] === undefined) ? ' miss' : '')}><span>${f.label}${f.required ? ' *' : ''}</span><select className="inp sm" value=${map[f.key] === undefined ? '' : map[f.key]} onChange=${(e) => setMap(f.key, e.target.value)}><option value="">— not mapped —</option>${header.map((h, i) => html`<option key=${i} value=${i}>${colLabel(i)}</option>`)}</select></label>`)}</div>
        ${missing.length ? html`<div className="banner err sm"><${Icon} n="alert" s=${14} /> Map required fields: ${missing.join(', ')}</div>` : html`<div className="banner ok sm"><${Icon} n="check" s=${14} /> ${txns.filter((t) => !t.excluded).length} usable transactions · ${txns.filter((t) => t.excluded).length} excluded/flagged</div>`}
        <h4>File preview (first 20 rows after header)</h4>
        <div className="tbl-scroll"><table className="tbl mini preview"><thead><tr><th>#</th>${header.map((h, i) => html`<th key=${i}>${colName(i)}<div className=${'muted sm' + (Object.values(map).includes(i) ? ' mapped' : '')}>${String(h).slice(0, 24)}</div></th>`)}</tr></thead>
          <tbody>${rows.slice(file.headerRow + 1, file.headerRow + 21).map((r, ri) => html`<tr key=${ri}><td>${file.headerRow + ri + 2}</td>${header.map((h, i) => html`<td key=${i}>${r[i] === undefined ? '' : String(r[i])}</td>`)}</tr>`)}</tbody></table></div>
        <h4>How the app interprets these rows (verify)</h4>
        <div className="tbl-scroll"><table className="tbl mini"><thead><tr><th>Row</th><th>Date</th><th>Description</th><th>Reference</th><th>Direction</th><th className="r">Amount</th><th>Flags</th></tr></thead><tbody>${txns.slice(0, 8).map((t) => html`<tr key=${t.id}><td>${t.rowNo}</td><td>${t.date ? UI.fmtD(t.date) : html`<${Badge} tone="red">${t.dateRaw || 'blank'}</${Badge}>`}</td><td className="clip">${t.desc}</td><td>${t.ref || t.voucherNo}</td><td>${t.excluded ? '—' : t.dir === 'in' ? 'Money IN (receipt)' : 'Money OUT (payment)'}</td><td className="r num">${t.excluded ? '—' : fm(t.amt)}</td><td>${t.excluded ? html`<${Badge} tone="red">excluded: ${t.excluded}</${Badge}>` : t.issues.map((i) => html`<${Badge} key=${i} tone="amber">${i}</${Badge}>`)}</td></tr>`)}</tbody></table></div>
      </${Card}>` : null}
    </div>`;
  }

  /* ---- Step 1: setup ---- */
  function SetupStep({ s, setS, goto }) {
    const st = UI.useStore(); const accs = st.accounts.filter((a) => a.status === 'Active' && (!s.companyId || a.companyId === s.companyId));
    const fys = []; for (let y = 2022; y <= new Date().getFullYear() + 1; y++) fys.push(y + '-' + String(y + 1).slice(2));
    const months = (() => { const r = SBR.fyRange(s.fy || SBR.fyOf(SBR.today())); const out = []; let [y, m] = r.from.split('-').map(Number); for (let i = 0; i < 12; i++) { const last = new Date(Date.UTC(y, m, 0)).getUTCDate(); out.push({ l: new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }), from: y + '-' + String(m).padStart(2, '0') + '-01', to: y + '-' + String(m).padStart(2, '0') + '-' + last }); m++; if (m > 12) { m = 1; y++; } } return out; })();
    const pickAcc = (id) => { const a = st.accounts.find((x) => x.id === id); setS((x) => { x.accountId = id; x.accountSnapshot = a ? { name: a.name, bank: a.bank, masked: a.masked, ledgerName: a.ledgerName, branch: a.branch, ifsc: a.ifsc, type: a.type } : {}; if (a && !x.bankOpening && !x.bookOpening) { x.bankOpening = a.opening || 0; x.bookOpening = a.opening || 0; } }); };
    if (st.companies.length === 0) return html`<${Empty} icon="bank" title="Create a company first" text="Complete the profile setup to add your company." />`;
    if (accs.length === 0) return html`<${Empty} icon="bank" title="Add a bank account first" text="A reconciliation is always run for a specific bank account. Add one (no full account number needed) and come back." action=${html`<${Btn} kind="primary" onClick=${() => goto('accounts')}>Go to Bank Accounts</${Btn}>`} />`;
    return html`<div className="step-body"><${Card} title="Reconciliation setup" sub="Choose what you are reconciling.">
      <div className="form-grid">
        <${Field} label="Company"><select className="inp" value=${s.companyId || ''} onChange=${(e) => setS((x) => { x.companyId = e.target.value; x.companyName = (st.companies.find((c) => c.id === e.target.value) || {}).name || ''; x.accountId = null; x.accountSnapshot = {}; })}>${st.companies.map((c) => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select></${Field}>
        <${Field} label="Bank account"><select className="inp" value=${s.accountId || ''} onChange=${(e) => pickAcc(e.target.value)}><option value="">Select…</option>${accs.map((a) => html`<option key=${a.id} value=${a.id}>${a.name} (${a.masked || 'no id'})</option>`)}</select></${Field}>
        <${Field} label="Financial year"><select className="inp" value=${s.fy} onChange=${(e) => setS((x) => { x.fy = e.target.value; const r = SBR.fyRange(e.target.value); x.periodFrom = r.from; x.periodTo = r.to; })}>${fys.map((f) => html`<option key=${f}>${f}</option>`)}</select></${Field}>
        <${Field} label="Quick period"><select className="inp" value="" onChange=${(e) => { const m = months[+e.target.value]; if (m) setS((x) => { x.periodFrom = m.from; x.periodTo = m.to; }); }}><option value="">Pick a month…</option>${months.map((m, i) => html`<option key=${i} value=${i}>${m.l}</option>`)}</select></${Field}>
        <${Field} label="Period from"><input type="date" className="inp" value=${s.periodFrom} onChange=${(e) => setS((x) => { x.periodFrom = e.target.value; })} /></${Field}>
        <${Field} label="Period to"><input type="date" className="inp" value=${s.periodTo} onChange=${(e) => setS((x) => { x.periodTo = e.target.value; })} /></${Field}>
        <${Field} label="Opening balance — bank statement (₹)" hint="Balance at the start of the period as per the bank"><${UI.MoneyInput} value=${s.bankOpening} onChange=${(v) => setS((x) => { x.bankOpening = v; })} /></${Field}>
        <${Field} label="Opening balance — Tally ledger (₹)" hint="Debit balance positive. May differ if prior-period items are pending"><${UI.MoneyInput} value=${s.bookOpening} onChange=${(v) => setS((x) => { x.bookOpening = v; })} /></${Field}>
        <${Field} label="Closing balance per bank statement (₹, optional)" hint="If blank, the Balance column of the statement is used"><${UI.MoneyInput} value=${s.bankClosingStmt} allowNull onChange=${(v) => setS((x) => { x.bankClosingStmt = v; })} /></${Field}>
        <${Field} label="Closing balance per Tally ledger (₹, optional)" hint="If provided, it is checked against opening + movements"><${UI.MoneyInput} value=${s.bookClosingLedger} allowNull onChange=${(v) => setS((x) => { x.bookClosingLedger = v; })} /></${Field}>
      </div>
      ${s.periodFrom && s.periodTo && s.periodFrom > s.periodTo ? html`<div className="banner err sm"><${Icon} n="alert" s=${14} /> Period start is after the period end.</div>` : null}
    </${Card}></div>`;
  }

  /* ---- Step 4: validation ---- */
  function ValidateStep({ s }) {
    const errs = s.validation.filter((v) => v.severity === 'error').length, warns = s.validation.filter((v) => v.severity === 'warning').length;
    const bi = SBR.bankBalanceCheck(s), bk = SBR.bookBalanceCheck(s);
    return html`<div className="step-body"><div className="stats3"><${UI.Stat} label="Bank rows" value=${s.bankTxns.length} sub=${s.bankTxns.filter((t) => !t.excluded).length + ' usable'} /><${UI.Stat} label="Book rows" value=${s.bookTxns.length} sub=${s.bookTxns.filter((t) => !t.excluded).length + ' usable'} /><${UI.Stat} label="Errors / warnings" value=${errs + ' / ' + warns} tone=${errs ? 'bad' : warns ? 'warn' : 'good'} /></div>
      <${Card} title="Balance checks">
        <table className="tbl mini"><tbody>
          <tr><td>Bank: opening balance entered</td><td className="r num">${fm(s.bankOpening)}</td><td>${bi.hasBalances ? 'Statement implies ' + fm(bi.impliedOpening) : 'No balance column to verify'}</td><td>${bi.hasBalances ? html`<${Badge} tone=${bi.openingGap ? 'red' : 'green'}>${bi.openingGap ? 'Mismatch ' + fm(bi.openingGap) : 'OK'}</${Badge}>` : ''}</td></tr>
          <tr><td>Bank: closing = opening + credits − debits</td><td className="r num">${fm(bi.computedClosing)}</td><td>${bi.hasBalances ? 'Statement shows ' + fm(bi.stmtClosing) : ''}</td><td>${bi.hasBalances ? html`<${Badge} tone=${bi.closingGap ? 'red' : 'green'}>${bi.closingGap ? 'Mismatch ' + fm(bi.closingGap) : 'OK'}</${Badge}>` : ''}</td></tr>
          <tr><td>Books: closing = opening + debits − credits</td><td className="r num">${fm(bk.computedClosing)}</td><td>${bk.ledgerClosing !== null ? 'Tally shows ' + fm(bk.ledgerClosing) : 'Closing not provided'}</td><td>${bk.ledgerClosing !== null ? html`<${Badge} tone=${bk.closingGap ? 'red' : 'green'}>${bk.closingGap ? 'Mismatch ' + fm(bk.closingGap) : 'OK'}</${Badge}>` : ''}</td></tr>
        </tbody></table></${Card}>
      <${Card} title="Validation findings" sub="Source records are never modified or deleted. Fix the file and re-upload, or continue and handle the items as exceptions."><${UI.ValidationList} items=${s.validation} />
        ${errs ? html`<label className="chk-l ack"><input type="checkbox" checked=${!!s.ackErrors} onChange=${(e) => SBR.act.updateSession(s.id, (x) => { x.ackErrors = e.target.checked; })} /> I understand the errors above and want to continue. Affected rows will appear in Exceptions.</label>` : null}</${Card}></div>`;
  }

  /* ---- Step 5: reconcile ---- */
  function ReconcileStep({ s, setS, next }) {
    const m = s.config.match; const [custom, setCustom] = useState(![0, 1, 2, 3].includes(m.dateTol));
    const setM = (patch) => setS((x) => { x.config.match = Object.assign({}, x.config.match, patch); });
    const setRule = (k, v) => setS((x) => { x.config.match = Object.assign({}, x.config.match, { rules: Object.assign({}, x.config.match.rules, { [k]: v }) }); });
    const ran = !!s.processedAt; const auto = s.matches.filter((x) => x.status === 'Auto').length, sug = s.matches.filter((x) => x.status === 'Suggested').length;
    const run = () => { SBR.act.updateSession(s.id, (x) => { SBR.reconcile(x, userName()); }); UI.toast('Reconciliation run complete', 'ok'); };
    const rules = [['exact', 'Rule 1 · Exact: amount + date + reference'], ['amountRef', 'Rule 2 · Amount + reference (date may differ)'], ['amountDate', 'Rule 3 · Amount + date, narration as supporting evidence'], ['narrationOnly', 'Rule 4 · Narration-similarity suggestions (never auto-reconciled)'], ['partial', 'Rule 6 · Flag partial / amount-mismatch candidates'], ['multi', 'Rule 7 · Suggest one↔many / many↔one aggregations']];
    return html`<div className="step-body"><${Card} title="Matching configuration" sub="Deterministic rules — no black-box scoring. Transactions are never matched twice, and different amounts are never reconciled automatically.">
      <div className="form-grid"><${Field} label="Date tolerance (days either side)"><div className="seg">${[0, 1, 2, 3].map((n) => html`<button key=${n} className=${!custom && m.dateTol === n ? 'on' : ''} onClick=${() => { setCustom(false); setM({ dateTol: n }); }}>${n === 0 ? 'Exact' : '±' + n}</button>`)}<button className=${custom ? 'on' : ''} onClick=${() => setCustom(true)}>Custom</button></div>${custom ? html`<input className="inp" type="number" min="0" max="30" value=${m.dateTol} onChange=${(e) => setM({ dateTol: Math.max(0, Math.min(30, +e.target.value || 0)) })} style=${{ width: 90, marginTop: 6 }} />` : null}</${Field}>
        <${Field} label="Narration support threshold" hint=${'Similarity ≥ ' + Math.round(m.narrThreshold * 100) + '% counts as supporting evidence'}><input type="range" min="0.2" max="0.9" step="0.05" value=${m.narrThreshold} onChange=${(e) => setM({ narrThreshold: +e.target.value })} /></${Field}>
        <${Field} label="Auto-accept matches of at least" hint="Below this, matches become Suggestions that need your confirmation"><select className="inp" value=${m.autoMin} onChange=${(e) => setM({ autoMin: e.target.value })}><option>High</option><option>Medium</option></select></${Field}>
        <${Field} label="Reference match: max date gap (days)"><input className="inp" type="number" min="0" max="365" value=${m.refDateMax} onChange=${(e) => setM({ refDateMax: Math.max(0, +e.target.value || 0) })} /></${Field}></div>
      <div className="rules">${rules.map((r) => html`<label key=${r[0]} className="chk-l"><input type="checkbox" checked=${!!m.rules[r[0]]} onChange=${(e) => setRule(r[0], e.target.checked)} /> ${r[1]}</label>`)}</div>
      <div className="acts" style=${{ marginTop: 12 }}><${Btn} kind="primary" icon="play" onClick=${run}>${ran ? 'Re-run reconciliation' : 'Run reconciliation'}</${Btn}>${ran ? html`<span className="muted sm">Approved and manual matches are preserved on re-run; automatic matches and suggestions are recomputed.</span>` : null}</div></${Card}>
      ${ran ? html`<div className="stats3"><${UI.Stat} label="Automatic matches" value=${auto} sub="awaiting your approval" tone="good" /><${UI.Stat} label="Suggestions" value=${sug} sub="need confirmation" tone=${sug ? 'warn' : ''} /><${UI.Stat} label="Still unmatched" value=${SBR.unmatched(s).bank.length + ' bank / ' + SBR.unmatched(s).book.length + ' book'} tone="warn" /></div>
        <div className="acts"><${Btn} kind="primary" onClick=${next}>Review results →</${Btn}></div>` : null}</div>`;
  }

  /* ---- Wizard container ---- */
  UI.Wizard = function Wizard({ sid, goto, onExit }) {
    const st = UI.useStore(); const stored = sid ? st.sessions[sid] : null;
    // step 1 edits a local draft until "Continue" creates the session
    const [draft, setDraft] = useState(() => { const a = st.accounts.find((x) => x.id === st.settings.defaultAccountId && x.status === 'Active') || st.accounts.find((x) => x.id === st.ui.accountId && x.status === 'Active'); const c = st.companies.find((x) => x.id === (a ? a.companyId : st.ui.companyId)) || st.companies[0]; const fy = st.ui.fy; const r = SBR.fyRange(fy); const d = SBR.newSession({ companyId: c && c.id, companyName: c ? c.name : '', fy, periodFrom: r.from, periodTo: r.to }); d.config.match = JSON.parse(JSON.stringify(st.settings.match)); d.config.bookDebitIsReceipt = st.settings.bookDebitIsReceipt; d.brsStart = st.settings.brsStart; if (a) { d.accountId = a.id; d.accountSnapshot = { name: a.name, bank: a.bank, masked: a.masked, ledgerName: a.ledgerName, branch: a.branch, ifsc: a.ifsc, type: a.type }; d.bankOpening = a.opening || 0; d.bookOpening = a.opening || 0; } return d; });
    const s = stored || draft; const step = stored ? stored.step : 1;
    const setStep = (n) => { if (stored) SBR.act.updateSession(sid, (x) => { x.step = n; }); };
    const setS = (fn) => { if (stored) SBR.act.updateSession(sid, fn); else setDraft((d) => { const c = Object.assign({}, d, { accountSnapshot: Object.assign({}, d.accountSnapshot), config: Object.assign({}, d.config) }); fn(c); return c; }); };
    if (stored && stored.status === 'Completed') return html`<${Empty} icon="lock" title="This reconciliation is completed" text="Open it from History, or create a revision to modify it." action=${html`<${Btn} kind="primary" onClick=${() => goto('workspace', sid)}>View reconciliation</${Btn}>`} />`;
    const canNext = (() => {
      if (step === 1) return !!(s.accountId && s.companyId && s.periodFrom && s.periodTo && s.periodFrom <= s.periodTo);
      if (step === 2) { const f = s.files.bank; const m = s.mapping.bank; return !!(f && m.date !== undefined && m.desc !== undefined && (m.debit !== undefined || m.credit !== undefined || m.amount !== undefined) && s.bankTxns.some((t) => !t.excluded) && (f.kind !== 'pdf' || s.pdfAck.bank)); }
      if (step === 3) { const f = s.files.book; const m = s.mapping.book; return !!(f && m.date !== undefined && m.desc !== undefined && (m.debit !== undefined || m.credit !== undefined || m.amount !== undefined) && s.bookTxns.some((t) => !t.excluded) && (f.kind !== 'pdf' || s.pdfAck.book)); }
      if (step === 4) return s.validation.every((v) => v.severity !== 'error') || s.ackErrors;
      if (step === 5) return !!s.processedAt;
      return true;
    })();
    const why = !canNext ? ({ 1: 'Select a company, bank account and a valid period.', 2: 'Upload the bank statement, map Date, Description and amount columns' + (s.files.bank && s.files.bank.kind === 'pdf' ? ' and confirm the PDF was verified' : '') + '.', 3: 'Upload the Tally ledger and map Date, Particulars and amount columns.', 4: 'Tick the acknowledgement for the validation errors to continue.', 5: 'Run the reconciliation to continue.' }[step]) : '';
    const next = () => {
      if (step === 1 && !stored) {
        const d = Object.assign({}, draft); d.step = 2; SBR.log(d, 'Reconciliation created', d.accountSnapshot.name + ' · ' + SBR.fmtDate(d.periodFrom) + ' to ' + SBR.fmtDate(d.periodTo), userName());
        SBR.act.addSession(d, true); goto('new', d.id); return;
      }
      if (step === 4) SBR.act.updateSession(sid, (x) => { SBR.revalidate(x); SBR.log(x, 'Validation reviewed', x.validation.filter((v) => v.severity === 'error').length + ' error(s), ' + x.validation.filter((v) => v.severity === 'warning').length + ' warning(s)', userName()); x.step = 5; });
      else setStep(step + 1);
    };
    return html`<div className="wizard">
      <ol className="stepper">${STEPS.map((l, i) => html`<li key=${i} className=${(i + 1 === step ? 'on ' : '') + (i + 1 < step ? 'done' : '')}><button disabled=${!stored || i + 1 > step || i === 0} onClick=${() => stored && (i + 1 <= step) && setStep(i + 1)}><span className="sn">${i + 1 < step ? html`<${Icon} n="check" s=${12} />` : i + 1}</span><span className="sl">${l}</span></button></li>`)}</ol>
      ${s.isSample ? html`<div className="banner warn"><${Icon} n="flask" s=${16} /> Sample / dummy data session.</div>` : null}
      ${step === 1 ? html`<${SetupStep} s=${s} setS=${setS} goto=${goto} />` : null}
      ${step === 2 ? html`<${ImportStep} s=${s} kind="bank" />` : null}
      ${step === 3 ? html`<${ImportStep} s=${s} kind="book" />` : null}
      ${step === 4 ? html`<${ValidateStep} s=${s} />` : null}
      ${step === 5 ? html`<${ReconcileStep} s=${s} setS=${setS} next=${next} />` : null}
      ${step === 6 ? html`<${UI.Workspace} sid=${sid} tabs=${['matched', 'bank', 'book', 'exceptions']} initialTab="matched" embedded goto=${goto} />` : null}
      ${step === 7 ? html`<${UI.Workspace} sid=${sid} tabs=${['brs', 'journals', 'audit']} initialTab="brs" embedded goto=${goto} />` : null}
      <div className="wiz-foot"><${Btn} onClick=${() => (step > 1 && stored ? setStep(step - 1) : onExit())}>${step > 1 && stored ? '← Back' : 'Cancel'}</${Btn}><span className="grow"></span>${why ? html`<span className="muted sm">${why}</span>` : null}
        ${step < 7 && step !== 5 ? html`<${Btn} kind="primary" disabled=${!canNext} onClick=${next}>${step === 1 ? 'Continue → upload statement' : step === 6 ? 'Continue → BRS' : 'Next →'}</${Btn}>` : null}
        ${step === 7 ? html`<${Btn} kind="primary" onClick=${() => { SBR.act.updateSession(sid, (x) => { if (x.status === 'Draft') x.status = 'In Review'; }); goto('history'); }}>Save & close</${Btn}>` : null}</div>
    </div>`;
  };
})(window);
