// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Google Gmail & Drive Integration  v4
// ═══════════════════════════════════════════════════════════════

const GOOGLE_CONFIG = {
  GMAIL_CLIENT_ID: '197757051946-lh8cs0sulgnnmt39b6r0v13kec5djj8m.apps.googleusercontent.com',
  DRIVE_CLIENT_ID: '197757051946-ff8guc7449h5i05bkp8mg8bni1sm7ic4.apps.googleusercontent.com',
  GMAIL_SCOPES:    'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly',
  DRIVE_SCOPES:    'https://www.googleapis.com/auth/drive.file',
  GMAIL_API:       'https://gmail.googleapis.com/gmail/v1',
  DRIVE_API:       'https://www.googleapis.com/drive/v3',
  DRIVE_UPLOAD:    'https://www.googleapis.com/upload/drive/v3',
};

// ── Token store (sessionStorage so it survives refreshes but not closing) ──
const GAuth = {
  gmailToken: null,
  driveToken: null,
  gmailUser:  null,
  driveUser:  null,

  save() {
    try {
      if (this.gmailToken) sessionStorage.setItem('ef_gmail', JSON.stringify(this.gmailToken));
      if (this.driveToken) sessionStorage.setItem('ef_drive', JSON.stringify(this.driveToken));
    } catch(e){}
  },
  load() {
    try { const g=sessionStorage.getItem('ef_gmail'); if(g) this.gmailToken=JSON.parse(g); } catch(e){}
    try { const d=sessionStorage.getItem('ef_drive'); if(d) this.driveToken=JSON.parse(d); } catch(e){}
  },
  clearGmail() { this.gmailToken=null; this.gmailUser=null; sessionStorage.removeItem('ef_gmail'); },
  clearDrive() { this.driveToken=null; this.driveUser=null; sessionStorage.removeItem('ef_drive'); driveFolderId=null; },
  isGmailOk() {
    if (!this.gmailToken) return false;
    const exp = this.gmailToken.obtained_at + (parseInt(this.gmailToken.expires_in)||3600)*1000 - 60000;
    return Date.now() < exp;
  },
  isDriveOk() {
    if (!this.driveToken) return false;
    const exp = this.driveToken.obtained_at + (parseInt(this.driveToken.expires_in)||3600)*1000 - 60000;
    return Date.now() < exp;
  },
};

// ── In-memory blob store for receipt preview ──────────────────
const _blobs = {};   // expenseId → { url, type, name }
window._blobs = _blobs;

// ══════════════════════════════════════════════════════════════
// OAuth
// ══════════════════════════════════════════════════════════════
function _redirectUri() {
  // Must exactly match what's registered in Google Cloud Console
  const loc = window.location;
  return loc.origin + loc.pathname;
}

function _authUrl(clientId, scopes, state) {
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id:    clientId,
    redirect_uri: _redirectUri(),
    response_type:'token',
    scope:        scopes,
    state:        state,
    prompt:       'consent',
    access_type:  'online',
  });
}

function connectGmail() {
  const url = _authUrl(GOOGLE_CONFIG.GMAIL_CLIENT_ID, GOOGLE_CONFIG.GMAIL_SCOPES, 'ef_gmail');
  _oauthPopup(url, 'gmail');
}
function connectDrive() {
  const url = _authUrl(GOOGLE_CONFIG.DRIVE_CLIENT_ID, GOOGLE_CONFIG.DRIVE_SCOPES, 'ef_drive');
  _oauthPopup(url, 'drive');
}
window.connectGmail = connectGmail;
window.connectDrive = connectDrive;

function _oauthPopup(url, svc) {
  const label = svc === 'gmail' ? 'Gmail' : 'Google Drive';
  const popup = window.open(url, label+'_auth', 'width=520,height=640,scrollbars=yes');
  if (!popup) {
    toast('⚠️ Popup was blocked. Please allow popups for this site then try again.', 'error');
    return;
  }
  toast('🔐 Sign in with Google in the popup window…', 'info');

  const iv = setInterval(() => {
    try {
      if (popup.closed) { clearInterval(iv); return; }
      const hash = popup.location.hash;
      if (!hash || !hash.includes('access_token')) return;
      clearInterval(iv);
      popup.close();

      const p = new URLSearchParams(hash.slice(1));
      const tok = {
        access_token: p.get('access_token'),
        expires_in:   p.get('expires_in') || 3600,
        token_type:   p.get('token_type'),
        obtained_at:  Date.now(),
      };

      if (svc === 'gmail') {
        GAuth.gmailToken = tok;
        GAuth.save();
        _getGmailProfile();
        toast('✅ Gmail connected!', 'success');
      } else {
        GAuth.driveToken = tok;
        GAuth.save();
        _getDriveProfile();
        toast('✅ Google Drive connected!', 'success');
      }
      updateGoogleStatusUI();
    } catch(e) { /* cross-origin — expected until redirect */ }
  }, 400);
}

async function _getGmailProfile() {
  if (!GAuth.isGmailOk()) return;
  try {
    const r = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/profile`, {
      headers: { Authorization: 'Bearer '+GAuth.gmailToken.access_token }
    });
    if (r.ok) { GAuth.gmailUser = await r.json(); updateGoogleStatusUI(); }
  } catch(e){}
}
async function _getDriveProfile() {
  if (!GAuth.isDriveOk()) return;
  try {
    const r = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/about?fields=user`, {
      headers: { Authorization: 'Bearer '+GAuth.driveToken.access_token }
    });
    if (r.ok) { const d=await r.json(); GAuth.driveUser=d.user; updateGoogleStatusUI(); }
  } catch(e){}
}

// ══════════════════════════════════════════════════════════════
// UI — update badges on Settings page
// ══════════════════════════════════════════════════════════════
function updateGoogleStatusUI() {
  // Gmail
  const gb   = document.getElementById('gmail-status-badge');
  const ge   = document.getElementById('gmail-connected-email');
  const gbtn = document.getElementById('btn-connect-gmail');
  if (gb) {
    if (GAuth.isGmailOk()) {
      gb.textContent = '● Connected'; gb.style.color = '#16a34a';
      if (ge) ge.textContent = GAuth.gmailUser?.emailAddress || '';
      if (gbtn) {
        gbtn.innerHTML = '<i class="fas fa-unlink"></i> Disconnect Gmail';
        gbtn.className = 'btn bdng';
        gbtn.onclick = () => { GAuth.clearGmail(); updateGoogleStatusUI(); toast('Gmail disconnected','info'); };
      }
    } else {
      gb.textContent = '○ Not connected'; gb.style.color = '#9aa0b4';
      if (ge) ge.textContent = '';
      if (gbtn) {
        gbtn.innerHTML = '<i class="fab fa-google"></i> Connect Gmail';
        gbtn.className = 'btn bsuc';
        gbtn.onclick = connectGmail;
      }
    }
  }

  // Drive
  const db   = document.getElementById('drive-status-badge');
  const de   = document.getElementById('drive-connected-email');
  const dbtn = document.getElementById('btn-connect-drive');
  if (db) {
    if (GAuth.isDriveOk()) {
      db.textContent = '● Connected'; db.style.color = '#16a34a';
      if (de) de.textContent = GAuth.driveUser?.emailAddress || GAuth.driveUser?.displayName || '';
      if (dbtn) {
        dbtn.innerHTML = '<i class="fas fa-unlink"></i> Disconnect Drive';
        dbtn.className = 'btn bdng';
        dbtn.onclick = () => { GAuth.clearDrive(); updateGoogleStatusUI(); toast('Google Drive disconnected','info'); };
      }
    } else {
      db.textContent = '○ Not connected'; db.style.color = '#9aa0b4';
      if (de) de.textContent = '';
      if (dbtn) {
        dbtn.innerHTML = '<i class="fab fa-google-drive"></i> Connect Drive';
        dbtn.className = 'btn bsuc';
        dbtn.onclick = connectDrive;
      }
    }
  }

  // Topbar dots
  const tg = document.getElementById('top-gmail-indicator');
  const td = document.getElementById('top-drive-indicator');
  if (tg) tg.style.color = GAuth.isGmailOk() ? '#16a34a' : '#c5cad8';
  if (td) td.style.color = GAuth.isDriveOk() ? '#16a34a' : '#c5cad8';

  // Upload page banner
  const dn = document.getElementById('drive-note-banner');
  if (dn) {
    if (GAuth.isDriveOk()) {
      dn.style.cssText = 'background:var(--gnl);border:1px solid var(--gn);border-radius:var(--rads);padding:12px 14px;margin-bottom:20px;display:flex;gap:10px;align-items:center';
      dn.innerHTML = '<i class="fab fa-google-drive" style="color:var(--gn);font-size:20px"></i><div><div style="font-size:13px;font-weight:600;color:var(--gn)">✅ Google Drive Connected</div><div style="font-size:12px;color:var(--g600)">Receipts will be saved to: My Drive / ExpenseFlow Receipts</div></div>';
    } else {
      dn.style.cssText = 'background:var(--ywl);border:1px solid var(--yw);border-radius:var(--rads);padding:12px 14px;margin-bottom:20px;display:flex;gap:10px;align-items:center';
      dn.innerHTML = '<i class="fas fa-exclamation-triangle" style="color:var(--yw);font-size:20px"></i><div><div style="font-size:13px;font-weight:600;color:var(--yw)">Google Drive not connected</div><div style="font-size:12px;color:var(--g600)">Receipts are stored locally. <a href="#" onclick="nav(\'aset\')" style="color:var(--or);font-weight:600">Connect Drive in Settings →</a></div></div>';
    }
  }
}
window.updateGoogleStatusUI = updateGoogleStatusUI;

// ══════════════════════════════════════════════════════════════
// GMAIL — Send
// ══════════════════════════════════════════════════════════════
async function sendGmailEmail(to, subject, html) {
  if (!GAuth.isGmailOk()) { toast('⚠️ Connect Gmail in Settings first','error'); return false; }
  try {
    const from = GAuth.gmailUser?.emailAddress || '';
    const raw  = btoa(unescape(encodeURIComponent(
      [`To: ${to}`, `From: ExpenseFlow <${from}>`, `Subject: ${subject}`,
       'MIME-Version: 1.0','Content-Type: text/html; charset=UTF-8','', html].join('\r\n')
    ))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');

    const r = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/messages/send`, {
      method:'POST',
      headers: { Authorization:'Bearer '+GAuth.gmailToken.access_token, 'Content-Type':'application/json' },
      body: JSON.stringify({ raw }),
    });
    if (r.ok) { toast(`📧 Email sent to ${to}`,'success'); return true; }
    const err = await r.json();
    toast('Email error: '+(err.error?.message||'failed'),'error');
    return false;
  } catch(e) { toast('Email failed: '+e.message,'error'); return false; }
}

function _wrap(body, color='#ff7a00') {
  return `<!DOCTYPE html><html><body style="font-family:Inter,sans-serif;background:#f8f9fc;margin:0;padding:24px">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
  <div style="background:${color};padding:24px 32px"><div style="font-size:22px;font-weight:800;color:#fff">💼 ExpenseFlow</div></div>
  <div style="padding:28px 32px">${body}</div>
  <div style="padding:14px 32px;background:#f1f3f8;text-align:center;font-size:12px;color:#9aa0b4">ExpenseFlow · Automated Notification</div>
</div></body></html>`;
}

async function sendExpenseStatusEmail(expense, status, remark) {
  if (!GAuth.isGmailOk()) return;
  const empEmail = expense.email
    || (window.EMPS||[]).find(e=>e.id===expense.eId)?.email
    || 'employee@company.com';
  const colors = { Approved:'#16a34a', Rejected:'#dc2626', 'Need Clarification':'#d97706' };
  const icons  = { Approved:'✅', Rejected:'❌', 'Need Clarification':'❓' };
  const c = colors[status]||'#ff7a00', ic = icons[status]||'📋';
  const body = `
    <h2 style="margin:0 0 8px;color:#1e2132">Expense ${status}</h2>
    <p style="color:#5a6278;margin:0 0 20px">Your expense request has been reviewed.</p>
    <div style="background:#f8f9fc;border-radius:12px;padding:20px;margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">ID</span><span style="font-weight:600">${expense.id}</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Amount</span><span style="font-weight:700;color:#ff7a00;font-size:18px">₹${Number(expense.amt).toLocaleString('en-IN')}</span></div>
      <div style="display:flex;justify-content:space-between"><span style="color:#9aa0b4;font-size:13px">Status</span><span style="background:${c}20;color:${c};font-weight:600;padding:3px 10px;border-radius:20px">${ic} ${status}</span></div>
    </div>
    ${remark ? `<div style="background:#dbeafe;border-radius:8px;padding:14px;margin-bottom:16px"><div style="font-size:12px;font-weight:600;color:#2563eb;margin-bottom:4px">FINANCE REMARKS</div><div style="font-size:14px">${remark}</div></div>` : ''}`;
  await sendGmailEmail(empEmail, `${ic} Expense ${status} – ${expense.id}`, _wrap(body, c));
}
window.sendExpenseStatusEmail = sendExpenseStatusEmail;

async function sendNewExpenseEmail(expense, adminEmail) {
  if (!GAuth.isGmailOk()) return;
  const body = `
    <h2 style="margin:0 0 8px;color:#1e2132">New Expense Submitted</h2>
    <p style="color:#5a6278;margin:0 0 20px">An expense needs your review.</p>
    <div style="background:#f8f9fc;border-radius:12px;padding:20px">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Employee</span><span style="font-weight:600">${expense.eName}</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px"><span style="color:#9aa0b4;font-size:13px">Category</span><span>${expense.cat}</span></div>
      <div style="display:flex;justify-content:space-between"><span style="color:#9aa0b4;font-size:13px">Amount</span><span style="font-weight:700;color:#ff7a00;font-size:18px">₹${Number(expense.amt).toLocaleString('en-IN')}</span></div>
    </div>`;
  await sendGmailEmail(adminEmail||'admin@company.com', `📋 New Expense – ${expense.id}`, _wrap(body));
}
window.sendNewExpenseEmail = sendNewExpenseEmail;

// ══════════════════════════════════════════════════════════════
// GOOGLE DRIVE — Upload
// ══════════════════════════════════════════════════════════════
let driveFolderId = null;

async function _getFolder() {
  if (!GAuth.isDriveOk()) return null;
  if (driveFolderId) return driveFolderId;
  const name = 'ExpenseFlow Receipts';
  const hdrs = { Authorization:'Bearer '+GAuth.driveToken.access_token };
  try {
    const s = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files?q=${encodeURIComponent(`name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id)`, {headers:hdrs});
    const d = await s.json();
    if (d.files?.length) { driveFolderId=d.files[0].id; return driveFolderId; }
    const c = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files`, {method:'POST', headers:{...hdrs,'Content-Type':'application/json'}, body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder'})});
    const f = await c.json(); driveFolderId=f.id;
    toast('📁 Created Drive folder: '+name,'info');
    return driveFolderId;
  } catch(e){ return null; }
}

async function uploadFileToDrive(file, expId, empName) {
  if (!GAuth.isDriveOk()) {
    toast('⚠️ Connect Google Drive in Settings first','error');
    return null;
  }
  // Always save blob for in-session preview regardless of upload success
  if (_blobs[expId]) { try{URL.revokeObjectURL(_blobs[expId].url);}catch(e){} }
  _blobs[expId] = { url: URL.createObjectURL(file), type: file.type, name: file.name };

  toast('📤 Uploading to Google Drive…','info');
  try {
    const folderId = await _getFolder();
    const fileName = `${expId}_${empName.replace(/\s+/g,'_')}_${file.name}`;
    const meta = { name:fileName, parents:folderId?[folderId]:[], description:`Receipt: ${expId}` };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(meta)],{type:'application/json'}));
    form.append('file', file);
    const r = await fetch(`${GOOGLE_CONFIG.DRIVE_UPLOAD}/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size`, {
      method:'POST',
      headers: { Authorization:'Bearer '+GAuth.driveToken.access_token },
      body: form,
    });
    if (!r.ok) { const e=await r.json(); toast('Drive error: '+(e.error?.message||'failed'),'error'); return null; }
    const fd = await r.json();
    // Make viewable by anyone with link
    await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files/${fd.id}/permissions`, {
      method:'POST', headers:{Authorization:'Bearer '+GAuth.driveToken.access_token,'Content-Type':'application/json'},
      body: JSON.stringify({role:'reader',type:'anyone'}),
    }).catch(()=>{});
    toast('✅ Receipt saved to Google Drive!','success');
    return {
      driveFileId: fd.id,
      fileName:    fileName,
      viewUrl:     `https://drive.google.com/file/d/${fd.id}/view`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fd.id}`,
      fileSize:    fd.size || file.size,
      folderPath:  'My Drive / ExpenseFlow Receipts',
      uploadTime:  new Date().toLocaleString('en-IN'),
    };
  } catch(e) { toast('Drive upload failed: '+e.message,'error'); return null; }
}
window.uploadFileToDrive = uploadFileToDrive;

// ── Receipt preview using blob or Drive URL ────────────────────
function getBillPreviewHTML(expId, lf) {
  const blob = _blobs[expId];
  const ext  = (lf?.ext||'').toLowerCase();
  const isImg = ['jpg','jpeg','png','gif','webp','bmp'].includes(ext);
  const isPdf = ext === 'pdf';

  if (blob) {
    if (['jpg','jpeg','png','gif','webp','bmp'].includes(blob.type.split('/')[1]||ext)) {
      return `<div style="text-align:center;padding:10px"><img src="${blob.url}" style="max-width:100%;max-height:500px;border-radius:8px;box-shadow:0 2px 16px rgba(0,0,0,.12)" alt="Receipt"><div style="margin-top:10px;display:flex;justify-content:center;gap:8px"><a href="${blob.url}" download="${blob.name}" class="btn bs2 bsm"><i class="fas fa-download"></i> Download</a></div></div>`;
    } else if (blob.type === 'application/pdf' || isPdf) {
      return `<iframe src="${blob.url}" style="width:100%;height:520px;border:none;border-radius:8px"></iframe>`;
    } else {
      return `<div style="padding:40px;text-align:center"><i class="fas fa-file-alt" style="font-size:56px;color:var(--g400);display:block;margin-bottom:14px"></i><div style="font-weight:600;margin-bottom:10px">${lf?.fileName||blob.name}</div><a href="${blob.url}" download="${blob.name}" class="btn bp bsm"><i class="fas fa-download"></i> Download File</a></div>`;
    }
  }
  // No blob — try Drive
  if (lf?.driveFileId) {
    if (isImg) {
      return `<div style="text-align:center;padding:10px"><img src="https://drive.google.com/thumbnail?id=${lf.driveFileId}&sz=w800" style="max-width:100%;border-radius:8px" alt="Receipt" onerror="this.style.display='none'"><div style="margin-top:10px"><a href="${lf.viewUrl}" target="_blank" class="btn bp bsm"><i class="fab fa-google-drive"></i> Open in Drive</a></div></div>`;
    }
    return `<iframe src="https://drive.google.com/file/d/${lf.driveFileId}/preview" style="width:100%;height:520px;border:none;border-radius:8px" allow="autoplay"></iframe>`;
  }
  // Nothing available
  return `<div style="padding:48px;text-align:center;color:var(--g400)"><i class="fas fa-file-slash" style="font-size:52px;display:block;margin-bottom:14px"></i><p style="margin-bottom:16px">Receipt preview not available.<br><small>File was uploaded in a previous browser session.</small></p>${lf?.viewUrl?`<a href="${lf.viewUrl}" target="_blank" class="btn bp bsm"><i class="fab fa-google-drive"></i> Open in Drive</a>`:''}</div>`;
}
window.getBillPreviewHTML = getBillPreviewHTML;

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  GAuth.load();
  if (GAuth.gmailToken) _getGmailProfile();
  if (GAuth.driveToken) _getDriveProfile();

  // Handle same-tab OAuth redirect (token in URL hash)
  if (window.location.hash.includes('access_token')) {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const tok = { access_token:p.get('access_token'), expires_in:p.get('expires_in')||3600, obtained_at:Date.now() };
    const state = p.get('state');
    if (state==='ef_gmail') { GAuth.gmailToken=tok; GAuth.save(); _getGmailProfile(); toast('✅ Gmail connected!','success'); }
    if (state==='ef_drive') { GAuth.driveToken=tok; GAuth.save(); _getDriveProfile(); toast('✅ Drive connected!','success'); }
    history.replaceState(null,'',window.location.pathname);
  }
  setTimeout(updateGoogleStatusUI, 800);
});
