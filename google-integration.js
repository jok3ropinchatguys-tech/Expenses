// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Google Gmail & Drive Integration
// ═══════════════════════════════════════════════════════════════

const GOOGLE_CONFIG = {
  GMAIL_CLIENT_ID: '197757051946-lh8cs0sulgnnmt39b6r0v13kec5djj8m.apps.googleusercontent.com',
  DRIVE_CLIENT_ID: '197757051946-ff8guc7449h5i05bkp8mg8bni1sm7ic4.apps.googleusercontent.com',
  GMAIL_SCOPES: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly',
  DRIVE_SCOPES: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly',
  GMAIL_API: 'https://gmail.googleapis.com/gmail/v1',
  DRIVE_API: 'https://www.googleapis.com/drive/v3',
  DRIVE_UPLOAD_API: 'https://www.googleapis.com/upload/drive/v3',
};

// ── Token store ────────────────────────────────────────────────
const GAuth = {
  gmailToken: null, driveToken: null, gmailUser: null, driveUser: null,
  save() {
    if (this.gmailToken) sessionStorage.setItem('ef_g_gmail', JSON.stringify(this.gmailToken));
    if (this.driveToken) sessionStorage.setItem('ef_g_drive', JSON.stringify(this.driveToken));
  },
  load() {
    try { const g=sessionStorage.getItem('ef_g_gmail'); if(g) this.gmailToken=JSON.parse(g); } catch(e){}
    try { const d=sessionStorage.getItem('ef_g_drive'); if(d) this.driveToken=JSON.parse(d); } catch(e){}
  },
  isGmailConnected() { return !!this.gmailToken && !this._isExpired(this.gmailToken); },
  isDriveConnected() { return !!this.driveToken && !this._isExpired(this.driveToken); },
  _isExpired(tok) {
    if (!tok.obtained_at || !tok.expires_in) return false;
    return Date.now() > tok.obtained_at + (tok.expires_in * 1000) - 60000;
  },
};

// ── OAuth popup ────────────────────────────────────────────────
function _buildAuthUrl(clientId, scopes, state) {
  // Get redirect URI — must match what's in Google Cloud Console
  const redirectUri = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/') || window.location.href.split('?')[0].split('#')[0];
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: scopes,
    state: state,
    prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

function connectGmail() {
  const url = _buildAuthUrl(GOOGLE_CONFIG.GMAIL_CLIENT_ID, GOOGLE_CONFIG.GMAIL_SCOPES, 'gmail_auth');
  _openOAuthPopup(url, 'gmail');
}
function connectDrive() {
  const url = _buildAuthUrl(GOOGLE_CONFIG.DRIVE_CLIENT_ID, GOOGLE_CONFIG.DRIVE_SCOPES, 'drive_auth');
  _openOAuthPopup(url, 'drive');
}

function _openOAuthPopup(url, service) {
  const label = service === 'gmail' ? 'Gmail' : 'Google Drive';
  const w = window.open(url, `${label} Auth`, 'width=540,height=640,scrollbars=yes,resizable=yes');
  if (!w) {
    toast(`⚠️ Popup blocked! Please allow popups for this site and try again.`, 'error');
    return;
  }
  toast(`🔐 Opening ${label} authorization…`, 'info');
  const iv = setInterval(() => {
    try {
      if (w.closed) { clearInterval(iv); return; }
      const h = w.location.hash;
      if (h && h.includes('access_token')) {
        clearInterval(iv); w.close();
        const p = new URLSearchParams(h.substring(1));
        const tok = { access_token: p.get('access_token'), expires_in: parseInt(p.get('expires_in')||3600), token_type: p.get('token_type'), obtained_at: Date.now() };
        if (service === 'gmail') {
          GAuth.gmailToken = tok; GAuth.save();
          _fetchGmailProfile();
          toast('✅ Gmail connected successfully!', 'success');
        } else {
          GAuth.driveToken = tok; GAuth.save();
          _fetchDriveProfile();
          toast('✅ Google Drive connected successfully!', 'success');
        }
        updateGoogleStatusUI();
      }
    } catch(e) { /* cross-origin, expected */ }
  }, 500);
}

// ── Profile fetch ──────────────────────────────────────────────
async function _fetchGmailProfile() {
  if (!GAuth.gmailToken) return;
  try {
    const r = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/profile`, { headers: { Authorization: `Bearer ${GAuth.gmailToken.access_token}` } });
    if (r.ok) { GAuth.gmailUser = await r.json(); updateGoogleStatusUI(); }
  } catch(e) {}
}
async function _fetchDriveProfile() {
  if (!GAuth.driveToken) return;
  try {
    const r = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/about?fields=user`, { headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` } });
    if (r.ok) { const d=await r.json(); GAuth.driveUser=d.user; updateGoogleStatusUI(); }
  } catch(e) {}
}

// ── UI status update ───────────────────────────────────────────
function updateGoogleStatusUI() {
  // Gmail badge
  const gb = document.getElementById('gmail-status-badge');
  const ge = document.getElementById('gmail-connected-email');
  const gbtn = document.getElementById('btn-connect-gmail');
  if (gb) {
    if (GAuth.isGmailConnected()) {
      gb.textContent = '● Connected'; gb.style.color = '#16a34a';
      if (ge && GAuth.gmailUser) ge.textContent = GAuth.gmailUser.emailAddress;
      if (gbtn) { gbtn.innerHTML = '<i class="fas fa-unlink"></i> Disconnect Gmail'; gbtn.onclick = () => { GAuth.gmailToken=null; GAuth.gmailUser=null; sessionStorage.removeItem('ef_g_gmail'); updateGoogleStatusUI(); toast('Gmail disconnected','info'); }; }
    } else {
      gb.textContent = '○ Not connected'; gb.style.color = '#9aa0b4';
      if (ge) ge.textContent = '';
      if (gbtn) { gbtn.innerHTML = '<i class="fab fa-google"></i> Connect Gmail'; gbtn.onclick = connectGmail; }
    }
  }
  // Drive badge
  const db = document.getElementById('drive-status-badge');
  const de = document.getElementById('drive-connected-email');
  const dbtn = document.getElementById('btn-connect-drive');
  if (db) {
    if (GAuth.isDriveConnected()) {
      db.textContent = '● Connected'; db.style.color = '#16a34a';
      if (de && GAuth.driveUser) de.textContent = GAuth.driveUser.emailAddress || GAuth.driveUser.displayName || '';
      if (dbtn) { dbtn.innerHTML = '<i class="fas fa-unlink"></i> Disconnect Drive'; dbtn.onclick = () => { GAuth.driveToken=null; GAuth.driveUser=null; sessionStorage.removeItem('ef_g_drive'); driveFolderId=null; updateGoogleStatusUI(); toast('Google Drive disconnected','info'); }; }
    } else {
      db.textContent = '○ Not connected'; db.style.color = '#9aa0b4';
      if (de) de.textContent = '';
      if (dbtn) { dbtn.innerHTML = '<i class="fab fa-google-drive"></i> Connect Drive'; dbtn.onclick = connectDrive; }
    }
  }
  // Topbar indicators
  const tg = document.getElementById('top-gmail-indicator');
  const td = document.getElementById('top-drive-indicator');
  if (tg) tg.style.color = GAuth.isGmailConnected() ? '#16a34a' : '#c5cad8';
  if (td) td.style.color = GAuth.isDriveConnected() ? '#16a34a' : '#c5cad8';
  // Update driveNote banner on upload page if visible
  const dn = document.getElementById('drive-note-banner');
  if (dn) {
    if (GAuth.isDriveConnected()) {
      dn.style.background='var(--gnl)'; dn.style.borderColor='var(--gn)';
      dn.innerHTML='<i class="fab fa-google-drive" style="color:var(--gn);font-size:18px"></i><div><div style="font-size:13px;font-weight:600;color:var(--gn)">✅ Google Drive Connected</div><div style="font-size:12px;color:var(--g600)">Receipts upload automatically to Google Drive</div></div>';
    } else {
      dn.style.background='var(--ywl)'; dn.style.borderColor='var(--yw)';
      dn.innerHTML='<i class="fas fa-exclamation-triangle" style="color:var(--yw);font-size:18px"></i><div><div style="font-size:13px;font-weight:600;color:var(--yw)">Google Drive not connected</div><div style="font-size:12px;color:var(--g600)">Receipts saved locally. <a href="#" onclick="nav(\'aset\')" style="color:var(--or)">Connect Drive →</a></div></div>';
    }
  }
}

// ══════════════════════════════════════════════════════════════
// GMAIL – Send email
// ══════════════════════════════════════════════════════════════
async function sendGmailEmail(to, subject, htmlBody) {
  if (!GAuth.isGmailConnected()) { toast('⚠️ Connect Gmail first in Settings', 'error'); return false; }
  try {
    const from = GAuth.gmailUser?.emailAddress || '';
    const msg = [`To: ${to}`, `From: ExpenseFlow <${from}>`, `Subject: ${subject}`, 'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', '', htmlBody].join('\r\n');
    const raw = btoa(unescape(encodeURIComponent(msg))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    const r = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/messages/send`, {
      method:'POST', headers:{ Authorization:`Bearer ${GAuth.gmailToken.access_token}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ raw }),
    });
    if (r.ok) { toast(`📧 Email sent to ${to}`, 'success'); return true; }
    const err = await r.json(); toast(`Email error: ${err.error?.message||'Failed'}`, 'error'); return false;
  } catch(e) { toast('Email failed: '+e.message, 'error'); return false; }
}

function _emailWrap(bodyHtml, color='#ff7a00') {
  return `<!DOCTYPE html><html><body style="font-family:Inter,sans-serif;background:#f8f9fc;margin:0;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)"><div style="background:${color};padding:28px 32px"><div style="font-size:22px;font-weight:800;color:#fff">💼 ExpenseFlow</div></div><div style="padding:28px 32px">${bodyHtml}</div><div style="padding:14px 32px;background:#f1f3f8;text-align:center;font-size:12px;color:#9aa0b4">ExpenseFlow · Automated Notification</div></div></body></html>`;
}

async function sendExpenseStatusEmail(expense, status, remark) {
  if (!GAuth.isGmailConnected()) return;
  const to = expense.email || (window.EMPS||[]).find(e=>e.id===expense.eId)?.email || 'employee@company.com';
  const colors = {Approved:'#16a34a',Rejected:'#dc2626','Need Clarification':'#d97706'};
  const icons = {Approved:'✅',Rejected:'❌','Need Clarification':'❓'};
  const color = colors[status]||'#ff7a00', icon = icons[status]||'📋';
  const body = `<h2 style="margin:0 0 8px;color:#1e2132">Expense ${status}</h2><p style="color:#5a6278;margin:0 0 20px">Your expense request has been reviewed.</p><div style="background:#f8f9fc;border-radius:12px;padding:20px;margin-bottom:20px"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Expense ID</span><span style="font-weight:600">${expense.id}</span></div><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Amount</span><span style="font-weight:700;color:#ff7a00;font-size:18px">₹${Number(expense.amt).toLocaleString('en-IN')}</span></div><div style="display:flex;justify-content:space-between"><span style="color:#9aa0b4;font-size:13px">Status</span><span style="background:${color}20;color:${color};font-weight:600;padding:3px 10px;border-radius:20px">${icon} ${status}</span></div></div>${remark?`<div style="background:#dbeafe;border-radius:8px;padding:14px;margin-bottom:16px"><div style="font-size:12px;font-weight:600;color:#2563eb;margin-bottom:4px">FINANCE REMARKS</div><div>${remark}</div></div>`:''}`;
  await sendGmailEmail(to, `${icon} Expense ${status} – ${expense.id}`, _emailWrap(body, color));
}

async function sendNewExpenseNotificationEmail(expense, adminEmail) {
  if (!GAuth.isGmailConnected()) return;
  const body = `<h2 style="margin:0 0 8px;color:#1e2132">New Expense Submitted</h2><p style="color:#5a6278;margin:0 0 20px">A new expense requires your review.</p><div style="background:#f8f9fc;border-radius:12px;padding:20px"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Employee</span><span style="font-weight:600">${expense.eName}</span></div><div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Category</span><span>${expense.cat}</span></div><div style="display:flex;justify-content:space-between"><span style="color:#9aa0b4;font-size:13px">Amount</span><span style="font-weight:700;color:#ff7a00;font-size:18px">₹${Number(expense.amt).toLocaleString('en-IN')}</span></div></div>`;
  await sendGmailEmail(adminEmail||'admin@company.com', `📋 New Expense Pending – ${expense.id}`, _emailWrap(body));
}

// ══════════════════════════════════════════════════════════════
// GOOGLE DRIVE – Upload receipts + preview
// ══════════════════════════════════════════════════════════════
const DRIVE_FOLDER_NAME = 'ExpenseFlow Receipts';
let driveFolderId = null;
// In-memory blob URLs for previewing uploaded files
const _blobStore = {};  // expId → { url, mimeType, fileName }

async function _getOrCreateFolder() {
  if (!GAuth.isDriveConnected()) return null;
  if (driveFolderId) return driveFolderId;
  try {
    const search = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files?q=${encodeURIComponent(`name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id)`, { headers:{Authorization:`Bearer ${GAuth.driveToken.access_token}`} });
    const data = await search.json();
    if (data.files?.length) { driveFolderId=data.files[0].id; return driveFolderId; }
    const cr = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files`, { method:'POST', headers:{Authorization:`Bearer ${GAuth.driveToken.access_token}`,'Content-Type':'application/json'}, body:JSON.stringify({name:DRIVE_FOLDER_NAME,mimeType:'application/vnd.google-apps.folder'}) });
    const folder = await cr.json(); driveFolderId=folder.id;
    toast(`📁 Created Drive folder: ${DRIVE_FOLDER_NAME}`, 'success');
    return driveFolderId;
  } catch(e) { console.error('Drive folder error:',e); return null; }
}

async function uploadFileToDrive(file, expenseId, employeeName) {
  if (!GAuth.isDriveConnected()) { toast('⚠️ Connect Google Drive first in Settings', 'error'); return null; }

  // ✅ Always create a blob URL so receipt is previewable immediately
  const blobUrl = URL.createObjectURL(file);
  _blobStore[expenseId] = { url: blobUrl, mimeType: file.type, fileName: file.name };

  toast('📤 Uploading receipt to Google Drive…', 'info');
  try {
    const folderId = await _getOrCreateFolder();
    const fn = `${expenseId}_${employeeName.replace(/\s+/g,'_')}_${file.name}`;
    const meta = { name:fn, parents:folderId?[folderId]:[], description:`Receipt for ${expenseId} – ${employeeName}` };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(meta)],{type:'application/json'}));
    form.append('file', file);
    const res = await fetch(`${GOOGLE_CONFIG.DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size`, {
      method:'POST', headers:{Authorization:`Bearer ${GAuth.driveToken.access_token}`}, body:form,
    });
    if (!res.ok) { const e=await res.json(); toast(`Drive error: ${e.error?.message||'Failed'}`, 'error'); return null; }
    const fileData = await res.json();
    // Make publicly viewable
    await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files/${fileData.id}/permissions`, {
      method:'POST', headers:{Authorization:`Bearer ${GAuth.driveToken.access_token}`,'Content-Type':'application/json'},
      body:JSON.stringify({role:'reader',type:'anyone'}),
    }).catch(()=>{});
    toast(`✅ Uploaded to Drive: ${fn}`, 'success');
    return {
      driveFileId: fileData.id, fileName: fn, viewUrl: fileData.webViewLink||`https://drive.google.com/file/d/${fileData.id}/view`,
      downloadUrl: fileData.webContentLink||`https://drive.google.com/uc?export=download&id=${fileData.id}`,
      fileSize: fileData.size||file.size, folderPath:`My Drive / ${DRIVE_FOLDER_NAME}`, uploadTime:new Date().toLocaleString('en-IN'),
    };
  } catch(e) { toast('Drive upload failed: '+e.message, 'error'); return null; }
}

// ── Receipt preview — uses blob URL if available ───────────────
function previewReceiptWithBlob(expId, lf) {
  const blob = _blobStore[expId];
  const ext = lf?.ext || '';
  const isImg = ['jpg','jpeg','png','webp'].includes(ext);
  const isPdf = ext === 'pdf';
  let previewHtml = '';
  if (blob) {
    if (isImg) {
      previewHtml = `<img src="${blob.url}" style="max-width:100%;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,.12)" alt="Receipt">`;
    } else if (isPdf) {
      previewHtml = `<iframe src="${blob.url}" style="width:100%;height:500px;border:none;border-radius:8px"></iframe>`;
    } else {
      previewHtml = `<div style="padding:40px;text-align:center"><i class="fas fa-file-alt" style="font-size:56px;color:var(--g400);margin-bottom:14px;display:block"></i><div style="font-weight:600;margin-bottom:8px">${lf?.fileName||''}</div><a href="${blob.url}" download="${lf?.fileName||'receipt'}" class="btn bp bsm"><i class="fas fa-download"></i> Download File</a></div>`;
    }
  } else if (lf?.viewUrl && !lf.viewUrl.includes('sim_')) {
    // Real Drive URL
    if (isImg) previewHtml = `<img src="https://drive.google.com/thumbnail?id=${lf.driveFileId}&sz=w800" style="max-width:100%;border-radius:8px" alt="Receipt">`;
    else previewHtml = `<iframe src="https://drive.google.com/file/d/${lf.driveFileId}/preview" style="width:100%;height:500px;border:none;border-radius:8px" allow="autoplay"></iframe>`;
  } else {
    previewHtml = `<div style="padding:40px;text-align:center;color:var(--g400)"><i class="fas fa-file" style="font-size:48px;margin-bottom:14px;display:block"></i><p>Preview not available — file was uploaded in a previous session.</p>${lf?.viewUrl?`<a href="${lf.viewUrl}" target="_blank" class="btn bp bsm"><i class="fab fa-google-drive"></i> Open in Drive</a>`:''}</div>`;
  }
  return previewHtml;
}
window._blobStore = _blobStore;
window.previewReceiptWithBlob = previewReceiptWithBlob;

// ── Init ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  GAuth.load();
  if (GAuth.gmailToken) _fetchGmailProfile();
  if (GAuth.driveToken) _fetchDriveProfile();
  // Handle same-tab OAuth redirect
  const hash = window.location.hash;
  if (hash.includes('access_token')) {
    const p = new URLSearchParams(hash.substring(1));
    const tok = { access_token:p.get('access_token'), expires_in:parseInt(p.get('expires_in')||3600), token_type:p.get('token_type'), obtained_at:Date.now() };
    const state = p.get('state');
    if (state==='gmail_auth') { GAuth.gmailToken=tok; GAuth.save(); _fetchGmailProfile(); toast('✅ Gmail connected!','success'); }
    if (state==='drive_auth') { GAuth.driveToken=tok; GAuth.save(); _fetchDriveProfile(); toast('✅ Google Drive connected!','success'); }
    history.replaceState(null,'',window.location.pathname);
  }
  setTimeout(updateGoogleStatusUI, 600);
});
