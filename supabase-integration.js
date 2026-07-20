// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Supabase Integration
// Project: jok3ropinchatguys-tech's Project
// ═══════════════════════════════════════════════════════════════

const SUPABASE_URL = 'https://wunhtlotnimpdiqpnghu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1bmh0bG90bmltcGRpcXBuZ2h1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxOTQzNzIsImV4cCI6MjA5OTc3MDM3Mn0.AdozDKwWBBgUP_AByt4yrKFWQKvHNPP_F8TRp3DUOkc';

// ── REST helper ──────────────────────────────────────────────
async function sbFetch(path, options = {}) {
  const url = `${SUPABASE_URL}/rest/v1/${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': options.prefer || 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase error [${res.status}]: ${err}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ── Shorthand methods ─────────────────────────────────────────
const SB = {
  // SELECT
  async select(table, query = '') {
    return sbFetch(`${table}?${query}`, { method: 'GET' });
  },
  // INSERT
  async insert(table, data) {
    return sbFetch(table, { method: 'POST', body: JSON.stringify(data) });
  },
  // UPSERT
  async upsert(table, data) {
    return sbFetch(table, {
      method: 'POST',
      body: JSON.stringify(data),
      prefer: 'resolution=merge-duplicates,return=representation',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=representation' },
    });
  },
  // UPDATE
  async update(table, match, data) {
    const q = Object.entries(match).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&');
    return sbFetch(`${table}?${q}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      prefer: 'return=representation',
    });
  },
  // DELETE
  async delete(table, match) {
    const q = Object.entries(match).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&');
    return sbFetch(`${table}?${q}`, { method: 'DELETE', prefer: 'return=minimal' });
  },
};

// ══════════════════════════════════════════════════════════════
// DATA SYNC — Replace localStorage with Supabase
// ══════════════════════════════════════════════════════════════

let SB_READY = false;
let SB_ERROR = null;

// ── Map localStorage keys → Supabase tables ───────────────────
const TABLE_MAP = {
  exps: 'expenses',
  employees: 'employees',
  files: 'files',
  cats: 'categories',
  cards: 'credit_cards',
  audit: 'audit_logs',
};

// ── camelCase ↔ snake_case conversion ─────────────────────────
function toSnake(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(toSnake);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const snake = k.replace(/([A-Z])/g, '_$1').toLowerCase()
      // custom mappings for ExpenseFlow fields
      .replace(/^e_id$/, 'e_id')
      .replace(/^e_name$/, 'e_name')
      .replace(/^f_rem$/, 'f_rem')
      .replace(/^has_file$/, 'has_file')
      .replace(/^drive_file_id$/, 'drive_file_id')
      .replace(/^drive_folder_id$/, 'drive_folder_id')
      .replace(/^view_url$/, 'view_url')
      .replace(/^download_url$/, 'download_url')
      .replace(/^file_name$/, 'file_name')
      .replace(/^original_name$/, 'original_name')
      .replace(/^file_size$/, 'file_size')
      .replace(/^mime_type$/, 'mime_type')
      .replace(/^folder_path$/, 'folder_path')
      .replace(/^upload_time$/, 'upload_time')
      .replace(/^uploaded_by$/, 'uploaded_by')
      .replace(/^last_modified$/, 'last_modified')
      .replace(/^is_latest$/, 'is_latest')
      .replace(/^exp_id$/, 'exp_id')
      .replace(/^by_role$/, 'by_role');
    out[snake] = toSnake(v);
  }
  return out;
}

function expToRow(e) {
  return {
    id: e.id,
    e_id: e.eId,
    e_name: e.eName,
    date: e.date,
    card: e.card,
    cat: e.cat,
    amt: parseFloat(e.amt) || 0,
    vend: e.vend,
    inv: e.inv || null,
    rem: e.rem || null,
    f_rem: e.fRem || null,
    status: e.status || 'Pending',
    has_file: !!e.hasFile,
  };
}

function rowToExp(r) {
  return {
    id: r.id,
    eId: r.e_id,
    eName: r.e_name,
    date: r.date,
    card: r.card,
    cat: r.cat,
    amt: parseFloat(r.amt),
    vend: r.vend,
    inv: r.inv,
    rem: r.rem,
    fRem: r.f_rem,
    status: r.status,
    hasFile: r.has_file,
    created: r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : '',
  };
}

function fileToRow(f) {
  return {
    id: f.id,
    exp_id: f.expId,
    drive_file_id: f.driveFileId || null,
    drive_folder_id: f.driveFolderId || null,
    view_url: f.viewUrl || null,
    download_url: f.downloadUrl || null,
    file_name: f.fileName,
    original_name: f.originalName || f.fileName,
    file_size: f.fileSize || 0,
    mime_type: f.mimeType || null,
    ext: f.ext || null,
    folder_path: f.folderPath || null,
    upload_time: f.uploadTime || null,
    uploaded_by: f.uploadedBy || null,
    last_modified: f.lastModified || null,
    version: f.version || 1,
    is_latest: f.isLatest !== false,
  };
}

function rowToFile(r) {
  return {
    id: r.id,
    expId: r.exp_id,
    driveFileId: r.drive_file_id,
    driveFolderId: r.drive_folder_id,
    viewUrl: r.view_url,
    downloadUrl: r.download_url,
    fileName: r.file_name,
    originalName: r.original_name,
    fileSize: r.file_size,
    mimeType: r.mime_type,
    ext: r.ext,
    folderPath: r.folder_path,
    uploadTime: r.upload_time,
    uploadedBy: r.uploaded_by,
    lastModified: r.last_modified,
    version: r.version,
    isLatest: r.is_latest,
  };
}

function empToRow(e) {
  return {
    id: e.id,
    name: e.name,
    email: e.email || null,
    role: e.role || 'employee',
    dept: e.dept || null,
    password: e.password || null,
  };
}

function rowToEmp(r) {
  return { id: r.id, name: r.name, email: r.email, role: r.role, dept: r.dept, password: r.password };
}

function auditToRow(a) {
  return {
    exp_id: a.expId || a.exp_id,
    ts: a.ts,
    action: a.action,
    note: a.note || null,
    by: a.by || null,
    by_role: a.byRole || a.by_role || null,
  };
}

// ══════════════════════════════════════════════════════════════
// PUBLIC API — used by the app
// ══════════════════════════════════════════════════════════════

const SupabaseDB = {

  // ── EXPENSES ─────────────────────────────────────────────────
  async getExpenses() {
    const rows = await SB.select('expenses', 'order=created_at.desc');
    return (rows || []).map(rowToExp);
  },

  async saveExpense(exp) {
    const row = expToRow(exp);
    await SB.upsert('expenses', row);
  },

  async saveAllExpenses(exps) {
    if (!exps || !exps.length) return;
    const rows = exps.map(expToRow);
    // Batch upsert
    for (const row of rows) {
      await SB.upsert('expenses', row).catch(console.error);
    }
  },

  async deleteExpense(id) {
    await SB.delete('expenses', { id });
    await SB.delete('files', { exp_id: id });
    await SB.delete('audit_logs', { exp_id: id });
  },

  async updateExpenseStatus(id, status, fRem) {
    await SB.update('expenses', { id }, { status, f_rem: fRem || null });
  },

  // ── FILES ────────────────────────────────────────────────────
  async getFiles() {
    const rows = await SB.select('files', 'order=created_at.desc');
    return (rows || []).map(rowToFile);
  },

  async getFilesForExpense(expId) {
    const rows = await SB.select('files', `exp_id=eq.${expId}&order=version.desc`);
    return (rows || []).map(rowToFile);
  },

  async saveFile(f) {
    const row = fileToRow(f);
    // Mark all previous versions as not latest
    await SB.update('files', { exp_id: f.expId }, { is_latest: false }).catch(() => {});
    await SB.upsert('files', { ...row, is_latest: true });
  },

  async saveAllFiles(files) {
    if (!files || !files.length) return;
    for (const f of files) {
      await SB.upsert('files', fileToRow(f)).catch(console.error);
    }
  },

  // ── EMPLOYEES ────────────────────────────────────────────────
  async getEmployees() {
    const rows = await SB.select('employees', 'order=created_at.asc');
    return (rows || []).map(rowToEmp);
  },

  async saveEmployee(emp) {
    await SB.upsert('employees', empToRow(emp));
  },

  async saveAllEmployees(emps) {
    if (!emps || !emps.length) return;
    for (const e of emps) {
      await SB.upsert('employees', empToRow(e)).catch(console.error);
    }
  },

  async deleteEmployee(id) {
    await SB.delete('employees', { id });
  },

  // ── AUDIT LOGS ───────────────────────────────────────────────
  async getAuditLogs(expId) {
    const q = expId ? `exp_id=eq.${expId}&order=created_at.desc` : 'order=created_at.desc&limit=200';
    const rows = await SB.select('audit_logs', q);
    return (rows || []).map(r => ({
      expId: r.exp_id, ts: r.ts, action: r.action, note: r.note, by: r.by, byRole: r.by_role,
    }));
  },

  async addAuditLog(log) {
    await SB.insert('audit_logs', auditToRow(log));
  },

  async saveAllAuditLogs(logs) {
    if (!logs || !logs.length) return;
    for (const l of logs) {
      await SB.insert('audit_logs', auditToRow(l)).catch(console.error);
    }
  },

  // ── CATEGORIES ───────────────────────────────────────────────
  async getCategories() {
    const rows = await SB.select('categories', 'order=name.asc');
    return (rows || []).map(r => ({ id: r.id, name: r.name, color: r.color, icon: r.icon }));
  },

  async saveCategories(cats) {
    for (const c of cats) {
      await SB.upsert('categories', { id: c.id, name: c.name, color: c.color, icon: c.icon }).catch(console.error);
    }
  },

  // ── CREDIT CARDS ─────────────────────────────────────────────
  async getCards() {
    const rows = await SB.select('credit_cards', 'order=created_at.asc');
    return (rows || []).map(r => ({ id: r.id, label: r.label, last4: r.last4, network: r.network, holder: r.holder, empId: r.emp_id }));
  },

  async saveCards(cards) {
    for (const c of cards) {
      await SB.upsert('credit_cards', { id: c.id, label: c.label, last4: c.last4, network: c.network, holder: c.holder, emp_id: c.empId || null }).catch(console.error);
    }
  },
};

// ══════════════════════════════════════════════════════════════
// BOOT — Load from Supabase, patch localStorage fallbacks
// ══════════════════════════════════════════════════════════════

async function initSupabase() {
  try {
    showSBLoader(true);
    console.log('🔌 Connecting to Supabase...');

    // Load all data from Supabase
    const [exps, emps, files, cats, cards] = await Promise.all([
      SupabaseDB.getExpenses(),
      SupabaseDB.getEmployees(),
      SupabaseDB.getFiles(),
      SupabaseDB.getCategories(),
      SupabaseDB.getCards(),
    ]);

    // Inject into app globals (overwriting localStorage defaults)
    if (typeof EXPS !== 'undefined') {
      EXPS.length = 0; exps.forEach(e => EXPS.push(e));
    }
    if (typeof EMPS !== 'undefined') {
      EMPS.length = 0; emps.forEach(e => EMPS.push(e));
    }

    // Store in localStorage as cache
    localStorage.setItem('ef_exps', JSON.stringify(exps));
    localStorage.setItem('ef_emps', JSON.stringify(emps));
    localStorage.setItem('ef_files', JSON.stringify(files));
    localStorage.setItem('ef_cats', JSON.stringify(cats));
    localStorage.setItem('ef_cards', JSON.stringify(cards));

    SB_READY = true;
    showSBLoader(false);
    showSBBadge(true);
    console.log(`✅ Supabase loaded: ${exps.length} expenses, ${emps.length} employees, ${files.length} files`);

    // Patch the app's sd() (save data) function to also write to Supabase
    patchSaveFunction();

    // Refresh current view
    if (typeof buildSB === 'function') buildSB();
    if (typeof nav === 'function' && typeof CR !== 'undefined') {
      nav(CR === 'admin' ? 'adash' : 'dash');
    }

  } catch (err) {
    SB_ERROR = err.message;
    showSBLoader(false);
    showSBBadge(false, err.message);
    console.error('❌ Supabase error:', err);
    toast('⚠️ Supabase connection failed — using local data', 'error');
  }
}

// ── Patch sd() to sync writes to Supabase ────────────────────
function patchSaveFunction() {
  if (typeof window._originalSd !== 'undefined') return; // already patched
  const origSd = window.sd;
  window._originalSd = origSd;

  window.sd = function(key, val) {
    // Always save to localStorage first (fast)
    if (origSd) origSd(key, val);

    // Then async-sync to Supabase
    if (!SB_READY) return;
    syncToSupabase(key, val).catch(e => console.error('SB sync error:', key, e));
  };
  console.log('✅ sd() patched — writes now sync to Supabase');
}

async function syncToSupabase(key, val) {
  switch(key) {
    case 'exps':
      // Save all expenses
      for (const exp of (val || [])) {
        await SB.upsert('expenses', expToRow(exp)).catch(console.error);
      }
      break;
    case 'employees':
      for (const emp of (val || [])) {
        await SB.upsert('employees', empToRow(emp)).catch(console.error);
      }
      break;
    case 'files':
      for (const f of (val || [])) {
        await SB.upsert('files', fileToRow(f)).catch(console.error);
      }
      break;
    case 'cats':
      await SupabaseDB.saveCategories(val || []).catch(console.error);
      break;
    case 'cards':
      await SupabaseDB.saveCards(val || []).catch(console.error);
      break;
    // audit_logs are written individually, handled separately
  }
}

// Also patch logAudit to write to Supabase
function patchAuditLog() {
  const origLogAudit = window.logAudit;
  if (!origLogAudit || window._auditPatched) return;
  window._auditPatched = true;
  window.logAudit = function(expId, action, note) {
    if (origLogAudit) origLogAudit(expId, action, note);
    if (!SB_READY) return;
    const cu = window.CU || {};
    const cr = window.CR || 'unknown';
    SupabaseDB.addAuditLog({
      expId, action, note,
      ts: new Date().toLocaleString('en-IN'),
      by: cu.name || 'System',
      byRole: cr,
    }).catch(console.error);
  };
}

// ══════════════════════════════════════════════════════════════
// UI — Loader + Status Badge
// ══════════════════════════════════════════════════════════════

function showSBLoader(show) {
  let el = document.getElementById('sb-loader');
  if (!el && show) {
    el = document.createElement('div');
    el.id = 'sb-loader';
    el.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:3px;background:linear-gradient(90deg,#3ecf8e,#1a1a2e 50%,#3ecf8e);background-size:200% 100%;animation:sbload 1.2s linear infinite;z-index:9999';
    const style = document.createElement('style');
    style.textContent = '@keyframes sbload{0%{background-position:200% 0}100%{background-position:-200% 0}}';
    document.head.appendChild(style);
    document.body.appendChild(el);
  }
  if (el) el.style.display = show ? 'block' : 'none';
}

function showSBBadge(connected, errMsg) {
  let badge = document.getElementById('sb-status-badge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'sb-status-badge';
    badge.style.cssText = 'position:fixed;bottom:18px;right:18px;padding:8px 14px;border-radius:20px;font-size:12px;font-weight:600;font-family:Inter,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.15);z-index:9998;cursor:pointer;transition:all .2s';
    badge.onclick = () => { if (typeof nav === 'function') nav('aset'); };
    document.body.appendChild(badge);
  }
  if (connected) {
    badge.style.background = '#dcfce7';
    badge.style.color = '#16a34a';
    badge.innerHTML = '🟢 Supabase Connected';
  } else {
    badge.style.background = '#fee2e2';
    badge.style.color = '#dc2626';
    badge.innerHTML = '🔴 Supabase Offline' + (errMsg ? ` — ${errMsg.slice(0,40)}` : '');
  }
  setTimeout(() => { if (badge) badge.style.opacity = '0.4'; }, 5000);
  badge.onmouseenter = () => badge.style.opacity = '1';
  badge.onmouseleave = () => badge.style.opacity = '0.4';
}

// ══════════════════════════════════════════════════════════════
// Also expose SupabaseDB globally for use in settings page test
// ══════════════════════════════════════════════════════════════
window.SupabaseDB = SupabaseDB;
window.SB_READY_CHECK = () => SB_READY;

async function testSupabaseConnection() {
  try {
    toast('🔍 Testing Supabase connection…', 'info');
    const rows = await SB.select('employees', 'limit=1');
    toast(`✅ Supabase OK — ${rows?.length ?? 0} employee(s) found`, 'success');
  } catch (e) {
    toast('❌ Supabase test failed: ' + e.message, 'error');
  }
}
window.testSupabaseConnection = testSupabaseConnection;

// ── Auto-init after DOM is ready & app has loaded ─────────────
document.addEventListener('DOMContentLoaded', () => {
  // Wait for the app's own DOMContentLoaded handlers to run first
  setTimeout(() => {
    patchAuditLog();
    initSupabase();
  }, 300);
});
