// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Supabase Integration
// ═══════════════════════════════════════════════════════════════

const SUPABASE_URL = 'https://wunhtlotnimpdiqpnghu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1bmh0bG90bmltcGRpcXBuZ2h1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxOTQzNzIsImV4cCI6MjA5OTc3MDM3Mn0.AdozDKwWBBgUP_AByt4yrKFWQKvHNPP_F8TRp3DUOkc';

async function sbFetch(path, opts = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': opts.prefer || 'return=representation',
      ...(opts.headers || {}),
    },
  });
  if (!res.ok) { const t = await res.text(); throw new Error(`SB [${res.status}]: ${t}`); }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const SB = {
  select: (t, q='') => sbFetch(`${t}?${q}`, { method:'GET' }),
  insert: (t, d) => sbFetch(t, { method:'POST', body:JSON.stringify(d) }),
  upsert: (t, d) => sbFetch(t, { method:'POST', body:JSON.stringify(d), prefer:'resolution=merge-duplicates,return=representation', headers:{'Prefer':'resolution=merge-duplicates,return=representation'} }),
  update: (t, match, d) => sbFetch(`${t}?${Object.entries(match).map(([k,v])=>`${k}=eq.${encodeURIComponent(v)}`).join('&')}`, { method:'PATCH', body:JSON.stringify(d) }),
  delete: (t, match) => sbFetch(`${t}?${Object.entries(match).map(([k,v])=>`${k}=eq.${encodeURIComponent(v)}`).join('&')}`, { method:'DELETE', prefer:'return=minimal' }),
};

// ── Converters ─────────────────────────────────────────────────
function expToRow(e) {
  return { id:e.id, e_id:e.eId, e_name:e.eName, date:e.date, card:e.card||'', cat:e.cat||'', amt:parseFloat(e.amt)||0, vend:e.vend||'', inv:e.inv||null, rem:e.rem||null, f_rem:e.fRem||null, status:e.status||'Pending', has_file:!!e.hasFile };
}
function rowToExp(r) {
  return { id:r.id, eId:r.e_id, eName:r.e_name, date:r.date, card:r.card, cat:r.cat, amt:parseFloat(r.amt), vend:r.vend, inv:r.inv, rem:r.rem, fRem:r.f_rem, status:r.status, hasFile:r.has_file, created:r.created_at?new Date(r.created_at).toLocaleString('en-IN'):'' };
}
function fileToRow(f) {
  return { id:f.id, exp_id:f.expId, drive_file_id:f.driveFileId||null, drive_folder_id:f.driveFolderId||null, view_url:f.viewUrl||null, download_url:f.downloadUrl||null, file_name:f.fileName||'', original_name:f.originalName||f.fileName||'', file_size:f.fileSize||0, mime_type:f.mimeType||null, ext:f.ext||null, folder_path:f.folderPath||null, upload_time:f.uploadTime||null, uploaded_by:f.uploadedBy||null, last_modified:f.lastModified||null, version:f.version||1, is_latest:f.isLatest!==false };
}
function rowToFile(r) {
  return { id:r.id, expId:r.exp_id, driveFileId:r.drive_file_id, driveFolderId:r.drive_folder_id, viewUrl:r.view_url, downloadUrl:r.download_url, fileName:r.file_name, originalName:r.original_name, fileSize:r.file_size, mimeType:r.mime_type, ext:r.ext, folderPath:r.folder_path, uploadTime:r.upload_time, uploadedBy:r.uploaded_by, lastModified:r.last_modified, version:r.version, isLatest:r.is_latest };
}
function empToRow(e) {
  return { id:e.id, name:e.name, email:e.email||null, role:e.role||'employee', dept:e.dept||null, password:e.password||null };
}
function rowToEmp(r) {
  return { id:r.id, name:r.name, email:r.email, role:r.role, dept:r.dept, password:r.password };
}

let SB_READY = false;

const SupabaseDB = {
  async getExpenses() { const r=await SB.select('expenses','order=created_at.desc'); return(r||[]).map(rowToExp); },
  async saveExpense(e) { await SB.upsert('expenses',expToRow(e)); },
  async getFiles() { const r=await SB.select('files','order=created_at.desc'); return(r||[]).map(rowToFile); },
  async saveFile(f) {
    await SB.update('files',{exp_id:f.expId},{is_latest:false}).catch(()=>{});
    await SB.upsert('files',{...fileToRow(f),is_latest:true});
  },
  async getEmployees() { const r=await SB.select('employees','order=name.asc'); return(r||[]).map(rowToEmp); },
  async saveEmployee(e) { await SB.upsert('employees',empToRow(e)); },
  async addAuditLog(l) {
    await SB.insert('audit_logs',{ exp_id:l.expId, ts:l.ts, action:l.action, note:l.note||null, by:l.by||null, by_role:l.byRole||null });
  },
};
window.SupabaseDB = SupabaseDB;
window.SB_READY_CHECK = () => SB_READY;

// ── Sync sd() writes to Supabase ───────────────────────────────
function patchSaveFunction() {
  if (window._sbSdPatched) return;
  window._sbSdPatched = true;
  const origSd = window.sd;
  window.sd = function(key, val) {
    if (origSd) origSd(key, val);
    if (!SB_READY) return;
    if (key === 'exps') (val||[]).forEach(e => SB.upsert('expenses',expToRow(e)).catch(console.error));
    if (key === 'employees') (val||[]).forEach(e => SB.upsert('employees',empToRow(e)).catch(console.error));
    if (key === 'file_meta') (val||[]).forEach(f => SB.upsert('files',fileToRow(f)).catch(console.error));
  };
}

function patchAuditLog() {
  if (window._sbAuditPatched) return;
  window._sbAuditPatched = true;
  const orig = window.logAudit;
  window.logAudit = function(expId, action, note) {
    if (orig) orig(expId, action, note);
    if (!SB_READY) return;
    SupabaseDB.addAuditLog({ expId, action, note, ts:new Date().toLocaleString('en-IN'), by:(window.CU||{}).name||'System', byRole:window.CR||'unknown' }).catch(console.error);
  };
}

// ── File save hook — also saves to Supabase ───────────────────
function patchFileSave() {
  if (window._sbFilePatched) return;
  window._sbFilePatched = true;
  // Watch FILE_META pushes by overriding simulateUpload
  const origSim = window.simulateUpload;
  window.simulateUpload = function(exp, file, empName) {
    const meta = origSim ? origSim(exp, file, empName) : null;
    if (meta && SB_READY) {
      SupabaseDB.saveFile(meta).catch(console.error);
    }
    return meta;
  };
}

// ── Test connection ────────────────────────────────────────────
async function testSupabaseConnection() {
  try {
    toast('🔍 Testing Supabase connection…', 'info');
    const rows = await SB.select('employees', 'limit=1');
    toast(`✅ Supabase OK — connected!`, 'success');
  } catch (e) {
    toast('❌ Supabase test failed: ' + e.message, 'error');
  }
}
window.testSupabaseConnection = testSupabaseConnection;

// ── Status badge ───────────────────────────────────────────────
function showSBBadge(ok, msg) {
  let b = document.getElementById('sb-badge');
  if (!b) {
    b = document.createElement('div');
    b.id = 'sb-badge';
    b.style.cssText = 'position:fixed;bottom:18px;right:18px;padding:7px 13px;border-radius:20px;font-size:12px;font-weight:600;font-family:Inter,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.15);z-index:9998;cursor:pointer;transition:opacity .3s;opacity:1';
    b.onclick = () => { if (window.nav) window.nav('aset'); };
    document.body.appendChild(b);
  }
  b.style.background = ok ? '#dcfce7' : '#fee2e2';
  b.style.color = ok ? '#16a34a' : '#dc2626';
  b.innerHTML = ok ? '🟢 Supabase Connected' : '🔴 Supabase Offline';
  setTimeout(() => { b.style.opacity = '0.35'; }, 4000);
  b.onmouseenter = () => b.style.opacity = '1';
  b.onmouseleave = () => b.style.opacity = '0.35';
}

// ── Loader bar ─────────────────────────────────────────────────
function showSBLoader(show) {
  let el = document.getElementById('sb-loader');
  if (!el && show) {
    el = document.createElement('div'); el.id = 'sb-loader';
    el.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:3px;background:linear-gradient(90deg,#3ecf8e 0%,#1a7a4e 50%,#3ecf8e 100%);background-size:200%;animation:sbl 1.2s linear infinite;z-index:9999';
    document.head.insertAdjacentHTML('beforeend','<style>@keyframes sbl{0%{background-position:200% 0}100%{background-position:-200% 0}}</style>');
    document.body.appendChild(el);
  }
  if (el) el.style.display = show ? 'block' : 'none';
}

// ── INIT ──────────────────────────────────────────────────────
async function initSupabase() {
  try {
    showSBLoader(true);
    const [exps, emps, files] = await Promise.all([
      SupabaseDB.getExpenses(),
      SupabaseDB.getEmployees(),
      SupabaseDB.getFiles(),
    ]);

    // Inject into app arrays
    if (window.EXPS) { window.EXPS.length = 0; exps.forEach(e => window.EXPS.push(e)); }
    if (window.EMPS) { window.EMPS.length = 0; emps.forEach(e => window.EMPS.push(e)); }
    // FILE_META uses key 'file_meta' — sync it
    if (window.FILE_META) { window.FILE_META.length = 0; files.forEach(f => window.FILE_META.push(f)); }
    // Also update localStorage cache with correct keys
    try { localStorage.setItem('ef_file_meta', JSON.stringify(files)); } catch(e){}

    SB_READY = true;
    showSBLoader(false);
    showSBBadge(true);
    console.log(`✅ Supabase: ${exps.length} expenses, ${emps.length} employees, ${files.length} files`);

    patchSaveFunction();
    patchAuditLog();
    patchFileSave();

    if (window.buildSB) window.buildSB();
    if (window.nav && window.CR) window.nav(window.CR === 'admin' ? 'adash' : 'dash');

  } catch (err) {
    showSBLoader(false);
    showSBBadge(false, err.message);
    console.error('❌ Supabase error:', err);
    toast('⚠️ Supabase offline — using local data', 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => { setTimeout(initSupabase, 400); });
