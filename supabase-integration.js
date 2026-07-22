// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Supabase Integration  v3
// ═══════════════════════════════════════════════════════════════
const SUPABASE_URL  = 'https://wunhtlotnimpdiqpnghu.supabase.co';
const SUPABASE_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1bmh0bG90bmltcGRpcXBuZ2h1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxOTQzNzIsImV4cCI6MjA5OTc3MDM3Mn0.AdozDKwWBBgUP_AByt4yrKFWQKvHNPP_F8TRp3DUOkc';

async function sbq(path, opts={}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...opts,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': opts.prefer || 'return=representation',
      ...(opts.headers||{}),
    },
  });
  if (!res.ok) { const t=await res.text(); console.error('SB error',res.status,t); throw new Error(`SB ${res.status}: ${t.slice(0,120)}`); }
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}
const SB = {
  get:   (t,q='')  => sbq(`${t}?${q}`, {method:'GET'}),
  ins:   (t,d)     => sbq(t, {method:'POST', body:JSON.stringify(d)}),
  ups:   (t,d)     => sbq(t, {method:'POST', body:JSON.stringify(d), prefer:'resolution=merge-duplicates,return=representation', headers:{'Prefer':'resolution=merge-duplicates,return=representation'}}),
  upd:   (t,m,d)   => sbq(`${t}?${_qs(m)}`, {method:'PATCH', body:JSON.stringify(d)}),
  del:   (t,m)     => sbq(`${t}?${_qs(m)}`, {method:'DELETE', prefer:'return=minimal'}),
};
function _qs(m) { return Object.entries(m).map(([k,v])=>`${k}=eq.${encodeURIComponent(v)}`).join('&'); }

// ── Row converters ─────────────────────────────────────────────
// NOTE: employees need status='Active' for login to work
function empToRow(e) {
  return { id:e.id, name:e.name, email:e.email||null, role:e.role||'employee', dept:e.dept||null, password:e.password||null, status:e.status||'Active', designation:e.designation||e.desig||null, phone:e.phone||null };
}
function rowToEmp(r) {
  // Must include status so doLogin() check works: e.status==='Active'
  return { id:r.id, name:r.name, email:r.email, role:r.role||'employee', dept:r.dept, password:r.password, status:r.status||'Active', designation:r.designation, phone:r.phone, initials:(r.name||'').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2), cards:[] };
}
function expToRow(e) {
  return { id:e.id, e_id:e.eId, e_name:e.eName, date:e.date, card:e.card||'', cat:e.cat||'', amt:parseFloat(e.amt)||0, vend:e.vend||'', inv:e.inv||null, rem:e.rem||null, f_rem:e.fRem||null, status:e.status||'Pending', has_file:!!e.hasFile };
}
function rowToExp(r) {
  return { id:r.id, eId:r.e_id, eName:r.e_name, date:r.date, card:r.card||'', cat:r.cat||'', amt:parseFloat(r.amt)||0, vend:r.vend||'', inv:r.inv, rem:r.rem, fRem:r.f_rem, status:r.status||'Pending', hasFile:r.has_file, created:r.created_at?new Date(r.created_at).toLocaleString('en-IN'):'' };
}
function fileToRow(f) {
  return { id:f.id, exp_id:f.expId, drive_file_id:f.driveFileId||null, view_url:f.viewUrl||null, download_url:f.downloadUrl||null, file_name:f.fileName||'', original_name:f.originalName||f.fileName||'', file_size:parseInt(f.fileSize)||0, mime_type:f.mimeType||null, ext:f.ext||null, folder_path:f.folderPath||null, upload_time:f.uploadTime||null, uploaded_by:f.uploadedBy||null, version:f.version||1, is_latest:f.isLatest!==false };
}
function rowToFile(r) {
  return { id:r.id, expId:r.exp_id, driveFileId:r.drive_file_id, viewUrl:r.view_url, downloadUrl:r.download_url, fileName:r.file_name, originalName:r.original_name, fileSize:r.file_size, mimeType:r.mime_type, ext:r.ext, folderPath:r.folder_path, uploadTime:r.upload_time, uploadedBy:r.uploaded_by, version:r.version||1, isLatest:r.is_latest };
}

let SB_READY = false;

// ── Public API ─────────────────────────────────────────────────
const SupabaseDB = {
  async getEmployees() { const r=await SB.get('employees','order=name.asc'); return (r||[]).map(rowToEmp); },
  async saveEmployee(e) { await SB.ups('employees', empToRow(e)); },
  async getExpenses()  { const r=await SB.get('expenses','order=created_at.desc'); return (r||[]).map(rowToExp); },
  async saveExpense(e) { await SB.ups('expenses', expToRow(e)); },
  async getFiles()     { const r=await SB.get('files','order=created_at.desc'); return (r||[]).map(rowToFile); },
  async saveFile(f)    { await SB.upd('files',{exp_id:f.expId},{is_latest:false}).catch(()=>{}); await SB.ups('files',{...fileToRow(f),is_latest:true}); },
  async addLog(l)      { await SB.ins('audit_logs',{exp_id:l.expId,ts:l.ts,action:l.action,note:l.note||null,by:l.by||null,by_role:l.byRole||null}); },
};
window.SupabaseDB = SupabaseDB;

// ── Patch sd() → also sync to Supabase ────────────────────────
function _patchSd() {
  if (window._sbSd) return;
  window._sbSd = true;
  const orig = window.sd;
  window.sd = function(key, val) {
    if (orig) orig(key, val);
    if (!SB_READY) return;
    if (key==='exps')      (val||[]).forEach(e=>SB.ups('expenses',expToRow(e)).catch(console.error));
    if (key==='emps')      (val||[]).forEach(e=>SB.ups('employees',empToRow(e)).catch(console.error));
    if (key==='file_meta') (val||[]).forEach(f=>SB.ups('files',fileToRow(f)).catch(console.error));
  };
}

// ── Patch logAudit() → also write to Supabase ─────────────────
function _patchAudit() {
  if (window._sbAudit) return;
  window._sbAudit = true;
  const orig = window.logAudit;
  window.logAudit = function(expId, action, note) {
    if (orig) orig(expId, action, note);
    if (!SB_READY) return;
    SupabaseDB.addLog({ expId, action, note, ts:new Date().toLocaleString('en-IN'), by:(window.CU||{}).name||'System', byRole:window.CR||'?' }).catch(console.error);
  };
}

// ── Patch simulateUpload() → also save file to Supabase ───────
function _patchSimUpload() {
  if (window._sbUpload) return;
  window._sbUpload = true;
  const orig = window.simulateUpload;
  window.simulateUpload = function(exp, file, empName) {
    const meta = orig ? orig(exp, file, empName) : null;
    if (meta && SB_READY) SupabaseDB.saveFile(meta).catch(console.error);
    return meta;
  };
}

// ── Test connection helper ─────────────────────────────────────
async function testSupabaseConnection() {
  try {
    toast('🔍 Testing Supabase…','info');
    const r = await SB.get('employees','limit=1');
    toast(`✅ Supabase connected! Found ${r?.length||0} employee record(s).`,'success');
  } catch(e) { toast('❌ Supabase: '+e.message,'error'); }
}
window.testSupabaseConnection = testSupabaseConnection;

// ── Status badge ───────────────────────────────────────────────
function _badge(ok) {
  let b=document.getElementById('sb-badge');
  if(!b){b=document.createElement('div');b.id='sb-badge';b.style.cssText='position:fixed;bottom:18px;right:18px;padding:6px 13px;border-radius:20px;font-size:12px;font-weight:600;font-family:Inter,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.15);z-index:9998;cursor:pointer;transition:opacity .4s';b.title='Click to open Settings';b.onclick=()=>window.nav&&window.nav('aset');document.body.appendChild(b);}
  b.style.cssText+=ok?';background:#dcfce7;color:#16a34a':';background:#fee2e2;color:#dc2626';
  b.innerHTML=ok?'🟢 Supabase Connected':'🔴 Supabase Offline';
  b.style.opacity='1';
  setTimeout(()=>b.style.opacity='0.3',5000);
  b.onmouseenter=()=>b.style.opacity='1'; b.onmouseleave=()=>b.style.opacity='0.3';
}

// ── Loader bar ─────────────────────────────────────────────────
function _loader(show) {
  let el=document.getElementById('sb-loader');
  if(!el&&show){el=document.createElement('div');el.id='sb-loader';el.style.cssText='position:fixed;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#3ecf8e,#1a7a4e,#3ecf8e);background-size:200%;z-index:10000';document.head.insertAdjacentHTML('beforeend','<style>@keyframes sbl{0%{background-position:200%}100%{background-position:-200%}}#sb-loader{animation:sbl 1.2s linear infinite}</style>');document.body.appendChild(el);}
  if(el)el.style.display=show?'block':'none';
}

// ── Main init ──────────────────────────────────────────────────
async function initSupabase() {
  try {
    _loader(true);
    console.log('🔌 Connecting to Supabase...');
    const [emps, exps, files] = await Promise.all([
      SupabaseDB.getEmployees(),
      SupabaseDB.getExpenses(),
      SupabaseDB.getFiles(),
    ]);
    console.log(`Supabase loaded: ${emps.length} emps, ${exps.length} exps, ${files.length} files`);

    // ─ Inject into app globals using EXACT localStorage keys ─
    // EMPS → key 'emps'
    if (window.EMPS) { window.EMPS.length=0; emps.forEach(e=>window.EMPS.push(e)); }
    localStorage.setItem('ef_emps', JSON.stringify(emps));
    // EXPS → key 'exps'
    if (window.EXPS) { window.EXPS.length=0; exps.forEach(e=>window.EXPS.push(e)); }
    localStorage.setItem('ef_exps', JSON.stringify(exps));
    // FILE_META → key 'file_meta'
    if (window.FILE_META) { window.FILE_META.length=0; files.forEach(f=>window.FILE_META.push(f)); }
    localStorage.setItem('ef_file_meta', JSON.stringify(files));

    SB_READY = true;
    _loader(false);
    _badge(true);

    _patchSd();
    _patchAudit();
    _patchSimUpload();

    // Refresh current view
    if (window.buildSB) window.buildSB();
    const loggedIn = !!window.CU;
    if (loggedIn && window.nav && window.CR) {
      window.nav(window.CR==='admin'?'adash':'dash');
    }

  } catch(err) {
    _loader(false);
    _badge(false);
    console.error('❌ Supabase init failed:', err);
    toast('⚠️ Supabase offline — using local data','error');
  }
}

// ── Also add employees to Supabase missing 'status' column ────
async function _addStatusColumn() {
  // Run once to make sure all employees have status in DB
  // (handled by default value in SQL, but patch existing rows)
  try {
    await sbq('employees?status=is.null', {method:'PATCH', body:JSON.stringify({status:'Active'})});
  } catch(e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(async () => {
    await _addStatusColumn().catch(()=>{});
    initSupabase();
  }, 350);
});
