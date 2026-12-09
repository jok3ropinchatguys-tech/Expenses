/* Smart Bank Reconciliation — shared UI primitives (React + htm, no build step). */
(function (g) {
  'use strict';
  const SBR = g.SBR; const React = g.React;
  const { useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore, Fragment } = React;
  const html = g.htm.bind(React.createElement);
  const UI = (g.UI = g.UI || {});
  UI.html = html;
  const fm = SBR.fmtMoney;
  UI.useStore = function () { useSyncExternalStore(SBR.Store.sub, () => SBR.Store.ver); return SBR.Store.state; };
  UI.fmtD = (iso) => SBR.fmtDate(iso, SBR.Store.state.settings.dateFormat);

  const ICONS = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z', plus: 'M12 5v14M5 12h14', history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
    bank: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5', report: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-1-1-2h-4l-1 2-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1 1 2h4l1-2 2-1 2 1 2-4-2-1z', bell: 'M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', chevron: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18',
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', download: 'M12 4v12M7 11l5 5 5-5M4 20h16', file: 'M6 3h9l4 4v14H6zM14 3v5h5', alert: 'M12 3l10 18H2zM12 10v5M12 18v.01',
    link: 'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
    archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4', menu: 'M4 6h16M4 12h16M4 18h16', filter: 'M3 5h18l-7 8v6l-4 2v-8z', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7v.01', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    play: 'M7 4l13 8-13 8z', flask: 'M9 3h6M10 3v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-10V3', split: 'M6 3v6a6 6 0 0 0 6 6h0a6 6 0 0 1 6 6M18 3v6a6 6 0 0 1-6 6', refresh: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', star: 'M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1z',
  };
  UI.Icon = ({ n, s, cls }) => html`<svg className=${'ic ' + (cls || '')} width=${s || 18} height=${s || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${ICONS[n] || ICONS.info} /></svg>`;
  const Icon = UI.Icon;

  UI.Badge = ({ tone, children, title }) => html`<span className=${'badge ' + (tone || 'grey')} title=${title}>${children}</span>`;
  UI.confTone = (c) => (c === 'High' ? 'green' : c === 'Medium' ? 'amber' : c === 'Low' ? 'red' : 'navy');
  UI.statusTone = (st) => ({ Auto: 'amber', Approved: 'green', Manual: 'navy', Suggested: 'orange', Rejected: 'grey', Undone: 'grey' }[st] || 'grey');
  UI.statusLabel = (st) => ({ Auto: 'Auto-matched', Approved: 'Approved', Manual: 'Manual', Suggested: 'Suggested', Rejected: 'Rejected', Undone: 'Undone' }[st] || st);

  UI.Btn = ({ kind, sm, icon, children, onClick, disabled, title, type, className, 'data-testid': tid }) => html`<button data-testid=${tid} type=${type || 'button'} className=${'btn ' + (kind || '') + (sm ? ' sm' : '') + ' ' + (className || '')} onClick=${onClick} disabled=${disabled} title=${title}>${icon ? html`<${Icon} n=${icon} s=${sm ? 14 : 16} />` : null}${children}</button>`;
  const Btn = UI.Btn;

  UI.Card = ({ title, sub, right, children, className, pad }) => html`<section className=${'card ' + (className || '')}>${title || right ? html`<header className="card-h"><div><h3>${title}</h3>${sub ? html`<p className="muted sm">${sub}</p>` : null}</div><div className="card-r">${right}</div></header>` : null}<div className=${pad === false ? '' : 'card-b'}>${children}</div></section>`;

  UI.Empty = ({ icon, title, text, action }) => html`<div className="empty"><div className="empty-ic"><${Icon} n=${icon || 'file'} s=${28} /></div><h4>${title}</h4><p className="muted">${text}</p>${action}</div>`;

  UI.Field = ({ label, hint, children, className }) => html`<label className=${'field ' + (className || '')}><span className="field-l">${label}</span>${children}${hint ? html`<span className="hint">${hint}</span>` : null}</label>`;

  UI.Modal = ({ title, onClose, children, wide, footer }) => {
    useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose && onClose(); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
    return html`<div className="modal-back" onMouseDown=${(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}><div className=${'modal ' + (wide ? 'wide' : '')} role="dialog" aria-modal="true" aria-label=${title}><header><h3>${title}</h3>${onClose ? html`<button className="icon-btn" onClick=${onClose} aria-label="Close"><${Icon} n="x" /></button>` : null}</header><div className="modal-b">${children}</div>${footer ? html`<footer>${footer}</footer>` : null}</div></div>`;
  };
  UI.Confirm = ({ title, text, onYes, onNo, yes }) => html`<${UI.Modal} title=${title} onClose=${onNo} footer=${html`<${Btn} onClick=${onNo}>Cancel</${Btn}><${Btn} kind="primary" onClick=${onYes}>${yes || 'Confirm'}</${Btn}>`}><div className="muted">${text}</div></${UI.Modal}>`;

  // money input holding paise
  UI.MoneyInput = ({ value, onChange, placeholder, allowNull, id }) => {
    const [txt, setTxt] = useState(value === null || value === undefined ? '' : (value / 100).toFixed(2));
    const last = useRef(value);
    useEffect(() => { if (value !== last.current) { last.current = value; setTxt(value === null || value === undefined ? '' : (value / 100).toFixed(2)); } }, [value]);
    const bad = txt.trim() !== '' && SBR.parseMoney(txt).invalid;
    return html`<input id=${id} className=${'inp num' + (bad ? ' bad' : '')} inputMode="decimal" value=${txt} placeholder=${placeholder || '0.00'} onChange=${(e) => { const v = e.target.value; setTxt(v); const p = SBR.parseMoney(v); if (p.ok) { last.current = p.paise; onChange(p.paise); } else if (p.blank) { last.current = allowNull ? null : 0; onChange(allowNull ? null : 0); } }} />`;
  };

  // Toasts
  UI.ToastHost = () => {
    const [items, setItems] = useState([]);
    useEffect(() => { SBR.toastFn = (msg, kind) => { const id = Math.random(); setItems((a) => a.concat([{ id, msg, kind: kind || 'ok' }])); setTimeout(() => setItems((a) => a.filter((x) => x.id !== id)), 4500); }; return () => { SBR.toastFn = null; }; }, []);
    return html`<div className="toasts" role="status" aria-live="polite">${items.map((t) => html`<div key=${t.id} className=${'toast ' + t.kind}>${t.msg}</div>`)}</div>`;
  };
  UI.toast = (m, k) => SBR.toastFn && SBR.toastFn(m, k);

  /* ---------- Data table ---------- */
  UI.DataTable = function DataTable({ cols, rows, rowKey, pageSize, defaultSort, selectable, selected, onSelect, empty, onRowClick, rowClass, footer, id }) {
    const [sort, setSort] = useState(defaultSort || null);
    const [page, setPage] = useState(0);
    const [ps, setPs] = useState(pageSize || 25);
    useEffect(() => { setPage(0); }, [rows.length]);
    const sorted = useMemo(() => {
      if (!sort) return rows;
      const c = cols.find((x) => x.key === sort.key); if (!c) return rows;
      const val = (r) => (c.sort ? c.sort(r) : r[c.key]);
      return rows.slice().sort((a, b) => { const x = val(a), y = val(b); const nx = x === null || x === undefined || x === '', ny = y === null || y === undefined || y === ''; if (nx && ny) return 0; if (nx) return 1; if (ny) return -1; const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }); return sort.dir === 'asc' ? r : -r; });
    }, [rows, sort, cols]);
    const pages = Math.max(1, Math.ceil(sorted.length / ps)); const pg = Math.min(page, pages - 1);
    const view = sorted.slice(pg * ps, pg * ps + ps);
    const allSel = selectable && view.length > 0 && view.every((r) => selected.has(rowKey(r)));
    const toggleAll = () => { const n = new Set(selected); if (allSel) view.forEach((r) => n.delete(rowKey(r))); else view.forEach((r) => n.add(rowKey(r))); onSelect(n); };
    return html`<div className="tbl-wrap" id=${id}>
      <div className="tbl-scroll"><table className="tbl"><thead><tr>
        ${selectable ? html`<th className="chk"><input type="checkbox" checked=${allSel} onChange=${toggleAll} aria-label="Select all on page" /></th>` : null}
        ${cols.map((c) => html`<th key=${c.key} className=${(c.align === 'right' ? 'r ' : '') + (c.sortable === false ? '' : 'sortable')} style=${c.w ? { minWidth: c.w } : null} onClick=${c.sortable === false ? null : () => setSort((p) => (p && p.key === c.key ? { key: c.key, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }))} aria-sort=${sort && sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>${c.label}${sort && sort.key === c.key ? html`<span className="sortic">${sort.dir === 'asc' ? '▲' : '▼'}</span>` : null}</th>`)}
      </tr></thead><tbody>
        ${view.length === 0 ? html`<tr><td colSpan=${cols.length + (selectable ? 1 : 0)} className="tbl-empty">${empty || 'No records.'}</td></tr>` : view.map((r) => html`<tr key=${rowKey(r)} className=${(rowClass ? rowClass(r) : '') + (onRowClick ? ' clickable' : '') + (selectable && selected.has(rowKey(r)) ? ' sel' : '')} onClick=${onRowClick ? () => onRowClick(r) : null}>
          ${selectable ? html`<td className="chk" onClick=${(e) => e.stopPropagation()}><input type="checkbox" checked=${selected.has(rowKey(r))} onChange=${() => { const n = new Set(selected); n.has(rowKey(r)) ? n.delete(rowKey(r)) : n.add(rowKey(r)); onSelect(n); }} aria-label="Select row" /></td>` : null}
          ${cols.map((c) => html`<td key=${c.key} className=${(c.align === 'right' ? 'r num' : '') + (c.cls ? ' ' + c.cls : '')} onClick=${c.stop ? (e) => e.stopPropagation() : null}>${c.render ? c.render(r) : r[c.key]}</td>`)}
        </tr>`)}
      </tbody>${footer ? html`<tfoot>${footer}</tfoot>` : null}</table></div>
      <div className="pager"><span className="muted sm">${sorted.length ? pg * ps + 1 + '–' + Math.min(sorted.length, pg * ps + ps) + ' of ' + sorted.length : '0 records'}</span><span className="grow"></span>
        <select className="inp sm" value=${ps} onChange=${(e) => { setPs(+e.target.value); setPage(0); }} aria-label="Rows per page">${[10, 25, 50, 100].map((n) => html`<option key=${n} value=${n}>${n} / page</option>`)}</select>
        <${Btn} sm onClick=${() => setPage(Math.max(0, pg - 1))} disabled=${pg === 0}>Prev</${Btn}><span className="sm">Page ${pg + 1} / ${pages}</span><${Btn} sm onClick=${() => setPage(Math.min(pages - 1, pg + 1))} disabled=${pg >= pages - 1}>Next</${Btn}>
      </div></div>`;
  };

  /* ---------- Filter bar ---------- */
  UI.emptyFilter = () => ({ q: '', ref: '', from: '', to: '', min: '', max: '', type: '', status: '', conf: '' });
  UI.FilterBar = ({ f, setF, statuses, showConf, showStatus, extra }) => {
    const set = (k) => (e) => setF(Object.assign({}, f, { [k]: e.target.value }));
    const active = Object.keys(f).some((k) => f[k]);
    return html`<div className="filters">
      <div className="search"><${Icon} n="search" s=${15} /><input className="inp" placeholder="Search narration…" value=${f.q} onChange=${set('q')} aria-label="Search narration" /></div>
      <input className="inp" placeholder="Reference no." value=${f.ref} onChange=${set('ref')} aria-label="Reference filter" style=${{ width: 130 }} />
      <label className="fl">From <input type="date" className="inp" value=${f.from} onChange=${set('from')} /></label>
      <label className="fl">To <input type="date" className="inp" value=${f.to} onChange=${set('to')} /></label>
      <input className="inp num" placeholder="Min ₹" value=${f.min} onChange=${set('min')} style=${{ width: 90 }} aria-label="Minimum amount" />
      <input className="inp num" placeholder="Max ₹" value=${f.max} onChange=${set('max')} style=${{ width: 90 }} aria-label="Maximum amount" />
      <select className="inp" value=${f.type} onChange=${set('type')} aria-label="Transaction type"><option value="">All types</option><option value="in">Receipts / credits</option><option value="out">Payments / debits</option></select>
      ${showStatus ? html`<select className="inp" value=${f.status} onChange=${set('status')} aria-label="Status"><option value="">All statuses</option>${statuses.map((s) => html`<option key=${s[0]} value=${s[0]}>${s[1]}</option>`)}</select>` : null}
      ${showConf ? html`<select className="inp" value=${f.conf} onChange=${set('conf')} aria-label="Confidence"><option value="">Any confidence</option><option>High</option><option>Medium</option><option>Low</option></select>` : null}
      ${extra}
      ${active ? html`<${Btn} sm onClick=${() => setF(UI.emptyFilter())}>Clear</${Btn}>` : null}
    </div>`;
  };
  // test a row-like {date, desc, ref, amt, dir} against filters
  UI.passFilter = (f, r) => {
    if (f.q && !(String(r.desc || '') + ' ' + String(r.extra || '')).toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.ref && !(String(r.ref || '') + ' ' + String(r.vno || '')).toLowerCase().includes(f.ref.toLowerCase())) return false;
    if (f.from && (!r.date || r.date < f.from)) return false;
    if (f.to && (!r.date || r.date > f.to)) return false;
    const a = r.amt / 100;
    if (f.min !== '' && !isNaN(+f.min) && a < +f.min) return false;
    if (f.max !== '' && !isNaN(+f.max) && a > +f.max) return false;
    if (f.type && r.dir !== f.type) return false;
    return true;
  };

  /* ---------- Charts (SVG, no deps) ---------- */
  UI.Donut = ({ parts, size, center, sub }) => {
    const total = parts.reduce((t, p) => t + p.v, 0); const r = 52, c = 2 * Math.PI * r; let off = 0;
    return html`<div className="donut"><svg width=${size || 150} height=${size || 150} viewBox="0 0 140 140" role="img" aria-label=${parts.map((p) => p.l + ' ' + p.v).join(', ')}><circle cx="70" cy="70" r=${r} fill="none" stroke="#EEF0F3" strokeWidth="16" />${total ? parts.map((p, i) => { const len = (p.v / total) * c; const el = html`<circle key=${i} cx="70" cy="70" r=${r} fill="none" stroke=${p.c} strokeWidth="16" strokeDasharray=${len + ' ' + (c - len)} strokeDashoffset=${-off} transform="rotate(-90 70 70)" />`; off += len; return el; }) : null}<text x="70" y="68" textAnchor="middle" className="dn-big">${center}</text><text x="70" y="86" textAnchor="middle" className="dn-sm">${sub}</text></svg>
      <ul className="legend">${parts.map((p) => html`<li key=${p.l}><i style=${{ background: p.c }}></i>${p.l}<b>${p.v}</b></li>`)}</ul></div>`;
  };
  UI.StackBars = ({ data, keys, colors, labels, height }) => {
    const H = height || 160, W = 380, pad = 24; const max = Math.max(1, ...data.map((d) => keys.reduce((t, k) => t + d[k], 0)));
    const bw = Math.min(46, (W - pad) / Math.max(1, data.length) - 10);
    return html`<div><svg viewBox=${'0 0 ' + W + ' ' + (H + 28)} width="100%" role="img" aria-label="Monthly reconciliation trend"><line x1=${pad} x2=${W} y1=${H} y2=${H} stroke="#E5E7EB" />${data.map((d, i) => { let y = H; const x = pad + 8 + i * ((W - pad) / Math.max(1, data.length)); return html`<g key=${d.l}>${keys.map((k, j) => { const h = (d[k] / max) * (H - 14); y -= h; return h > 0 ? html`<rect key=${k} x=${x} y=${y} width=${bw} height=${h} fill=${colors[j]} rx="2"><title>${d.l} · ${labels[j]}: ${d[k]}</title></rect>` : null; })}<text x=${x + bw / 2} y=${H + 14} textAnchor="middle" className="ax">${d.l}</text><text x=${x + bw / 2} y=${y - 4} textAnchor="middle" className="ax b">${keys.reduce((t, k) => t + d[k], 0)}</text></g>`; })}</svg>
      <ul className="legend row">${labels.map((l, i) => html`<li key=${l}><i style=${{ background: colors[i] }}></i>${l}</li>`)}</ul></div>`;
  };
  UI.HBars = ({ data, fmt }) => {
    const max = Math.max(1, ...data.map((d) => Math.abs(d.v)));
    return html`<div className="hbars">${data.length === 0 ? html`<p className="muted sm">Nothing unmatched.</p>` : data.map((d) => html`<div key=${d.l} className="hb"><span className="hb-l" title=${d.l}>${d.l}</span><span className="hb-t"><i style=${{ width: Math.max(2, (Math.abs(d.v) / max) * 100) + '%', background: d.c || '#F97316' }}></i></span><b className="num">${fmt ? fmt(d.v) : d.v}</b></div>`)}</div>`;
  };
  UI.Stat = ({ label, value, sub, tone, icon, onClick }) => html`<div className=${'stat ' + (tone || '')} onClick=${onClick} style=${onClick ? { cursor: 'pointer' } : null}><div className="stat-l">${icon ? html`<${Icon} n=${icon} s=${15} />` : null}${label}</div><div className="stat-v num">${value}</div>${sub ? html`<div className="stat-s">${sub}</div>` : null}</div>`;

  UI.download = async function (name, blob) {
    const r = await SBR.saveFile(name, blob);
    if (r.ok) UI.toast('Saved ' + name + (r.fallback ? '' : ''), 'ok'); else if (r.cancelled) UI.toast('Download cancelled', 'warn'); else UI.toast('Could not save file: ' + (r.error || 'unknown error'), 'err');
    return r;
  };
  UI.Fragment = Fragment;
})(window);
