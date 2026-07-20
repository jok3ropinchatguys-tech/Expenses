// ═══════════════════════════════════════════════════════════════
// ExpenseFlow – Google Gmail & Drive Integration
// ═══════════════════════════════════════════════════════════════

const GOOGLE_CONFIG = {
  // Gmail OAuth
  GMAIL_CLIENT_ID: '197757051946-lh8cs0sulgnnmt39b6r0v13kec5djj8m.apps.googleusercontent.com',
  // Drive OAuth
  DRIVE_CLIENT_ID: '197757051946-ff8guc7449h5i05bkp8mg8bni1sm7ic4.apps.googleusercontent.com',
  // Scopes needed
  GMAIL_SCOPES: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly',
  DRIVE_SCOPES: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly',
  // Redirect URI — update this to your GitHub Pages URL after deploy
  REDIRECT_URI: window.location.origin + window.location.pathname,
  // Google API endpoints
  GMAIL_API: 'https://gmail.googleapis.com/gmail/v1',
  DRIVE_API: 'https://www.googleapis.com/drive/v3',
  DRIVE_UPLOAD_API: 'https://www.googleapis.com/upload/drive/v3',
};

// ── Token Storage ──────────────────────────────────────────────
const GAuth = {
  gmailToken: null,
  driveToken: null,
  gmailUser: null,
  driveUser: null,

  saveTokens() {
    if (this.gmailToken) sessionStorage.setItem('ef_gmail_token', JSON.stringify(this.gmailToken));
    if (this.driveToken) sessionStorage.setItem('ef_drive_token', JSON.stringify(this.driveToken));
  },

  loadTokens() {
    try {
      const gt = sessionStorage.getItem('ef_gmail_token');
      const dt = sessionStorage.getItem('ef_drive_token');
      if (gt) this.gmailToken = JSON.parse(gt);
      if (dt) this.driveToken = JSON.parse(dt);
    } catch (e) { console.warn('Token load error:', e); }
  },

  clearTokens() {
    this.gmailToken = null;
    this.driveToken = null;
    this.gmailUser = null;
    this.driveUser = null;
    sessionStorage.removeItem('ef_gmail_token');
    sessionStorage.removeItem('ef_drive_token');
  },

  isGmailConnected() { return !!this.gmailToken; },
  isDriveConnected() { return !!this.driveToken; },
};

// ── OAuth Popup Flow ───────────────────────────────────────────
function buildAuthUrl(clientId, scopes, state) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: GOOGLE_CONFIG.REDIRECT_URI,
    response_type: 'token',
    scope: scopes,
    state: state,
    include_granted_scopes: 'true',
    prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

function connectGmail() {
  const url = buildAuthUrl(GOOGLE_CONFIG.GMAIL_CLIENT_ID, GOOGLE_CONFIG.GMAIL_SCOPES, 'gmail_auth');
  const popup = window.open(url, 'Gmail Auth', 'width=520,height=620,scrollbars=yes');
  toast('🔐 Opening Gmail authorization…', 'info');
  listenForOAuthCallback('gmail', popup);
}

function connectDrive() {
  const url = buildAuthUrl(GOOGLE_CONFIG.DRIVE_CLIENT_ID, GOOGLE_CONFIG.DRIVE_SCOPES, 'drive_auth');
  const popup = window.open(url, 'Drive Auth', 'width=520,height=620,scrollbars=yes');
  toast('🔐 Opening Google Drive authorization…', 'info');
  listenForOAuthCallback('drive', popup);
}

function listenForOAuthCallback(service, popup) {
  const interval = setInterval(() => {
    try {
      if (popup.closed) {
        clearInterval(interval);
        toast(`${service === 'gmail' ? 'Gmail' : 'Google Drive'} auth window closed`, 'info');
        return;
      }
      const hash = popup.location.hash;
      if (hash && hash.includes('access_token')) {
        clearInterval(interval);
        popup.close();
        const params = new URLSearchParams(hash.substring(1));
        const token = {
          access_token: params.get('access_token'),
          expires_in: params.get('expires_in'),
          token_type: params.get('token_type'),
          obtained_at: Date.now(),
        };
        if (service === 'gmail') {
          GAuth.gmailToken = token;
          GAuth.saveTokens();
          fetchGmailProfile();
          toast('✅ Gmail connected successfully!', 'success');
        } else {
          GAuth.driveToken = token;
          GAuth.saveTokens();
          fetchDriveProfile();
          toast('✅ Google Drive connected successfully!', 'success');
        }
        updateGoogleStatusUI();
      }
    } catch (e) {
      // Cross-origin errors are expected until redirect happens
    }
  }, 500);
}

// ── Profile Fetch ──────────────────────────────────────────────
async function fetchGmailProfile() {
  if (!GAuth.gmailToken) return;
  try {
    const res = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/profile`, {
      headers: { Authorization: `Bearer ${GAuth.gmailToken.access_token}` }
    });
    if (res.ok) {
      GAuth.gmailUser = await res.json();
      updateGoogleStatusUI();
    }
  } catch (e) { console.error('Gmail profile error:', e); }
}

async function fetchDriveProfile() {
  if (!GAuth.driveToken) return;
  try {
    const res = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/about?fields=user`, {
      headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` }
    });
    if (res.ok) {
      const data = await res.json();
      GAuth.driveUser = data.user;
      updateGoogleStatusUI();
    }
  } catch (e) { console.error('Drive profile error:', e); }
}

// ── UI Status Update ───────────────────────────────────────────
function updateGoogleStatusUI() {
  // Gmail status badge
  const gmailBadge = document.getElementById('gmail-status-badge');
  const gmailEmail = document.getElementById('gmail-connected-email');
  const gmailBtn = document.getElementById('btn-connect-gmail');
  if (gmailBadge) {
    if (GAuth.isGmailConnected()) {
      gmailBadge.textContent = '● Connected';
      gmailBadge.style.color = 'var(--gn)';
      if (gmailEmail && GAuth.gmailUser) gmailEmail.textContent = GAuth.gmailUser.emailAddress;
      if (gmailBtn) { gmailBtn.textContent = 'Disconnect'; gmailBtn.onclick = () => { GAuth.gmailToken = null; GAuth.gmailUser = null; GAuth.saveTokens(); updateGoogleStatusUI(); toast('Gmail disconnected', 'info'); }; }
    } else {
      gmailBadge.textContent = '○ Not connected';
      gmailBadge.style.color = 'var(--g400)';
      if (gmailEmail) gmailEmail.textContent = '';
      if (gmailBtn) { gmailBtn.textContent = 'Connect Gmail'; gmailBtn.onclick = connectGmail; }
    }
  }
  // Drive status badge
  const driveBadge = document.getElementById('drive-status-badge');
  const driveEmail = document.getElementById('drive-connected-email');
  const driveBtn = document.getElementById('btn-connect-drive');
  if (driveBadge) {
    if (GAuth.isDriveConnected()) {
      driveBadge.textContent = '● Connected';
      driveBadge.style.color = 'var(--gn)';
      if (driveEmail && GAuth.driveUser) driveEmail.textContent = GAuth.driveUser.emailAddress || GAuth.driveUser.displayName;
      if (driveBtn) { driveBtn.textContent = 'Disconnect'; driveBtn.onclick = () => { GAuth.driveToken = null; GAuth.driveUser = null; GAuth.saveTokens(); updateGoogleStatusUI(); toast('Google Drive disconnected', 'info'); }; }
    } else {
      driveBadge.textContent = '○ Not connected';
      driveBadge.style.color = 'var(--g400)';
      if (driveEmail) driveEmail.textContent = '';
      if (driveBtn) { driveBtn.textContent = 'Connect Drive'; driveBtn.onclick = connectDrive; }
    }
  }
  // Topbar Gmail & Drive indicator icons
  const topGmail = document.getElementById('top-gmail-indicator');
  const topDrive = document.getElementById('top-drive-indicator');
  if (topGmail) topGmail.style.color = GAuth.isGmailConnected() ? 'var(--gn)' : 'var(--g400)';
  if (topDrive) topDrive.style.color = GAuth.isDriveConnected() ? 'var(--gn)' : 'var(--g400)';
}

// ══════════════════════════════════════════════════════════════
// GMAIL — Send Email
// ══════════════════════════════════════════════════════════════
function makeEmailBody(to, subject, htmlBody, fromName) {
  const boundary = 'boundary_ef_' + Date.now();
  const email = [
    `To: ${to}`,
    `From: ${fromName || 'ExpenseFlow'} <${GAuth.gmailUser?.emailAddress || ''}>`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    '',
    htmlBody,
    `--${boundary}--`,
  ].join('\r\n');
  return btoa(unescape(encodeURIComponent(email))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sendGmailEmail(to, subject, htmlBody) {
  if (!GAuth.isGmailConnected()) {
    toast('⚠️ Please connect Gmail first', 'error');
    return false;
  }
  try {
    const raw = makeEmailBody(to, subject, htmlBody);
    const res = await fetch(`${GOOGLE_CONFIG.GMAIL_API}/users/me/messages/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GAuth.gmailToken.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });
    if (res.ok) {
      toast(`📧 Email sent to ${to}`, 'success');
      return true;
    } else {
      const err = await res.json();
      toast(`Email error: ${err.error?.message || 'Unknown error'}`, 'error');
      return false;
    }
  } catch (e) {
    toast('Email send failed: ' + e.message, 'error');
    return false;
  }
}

// ── Email Templates ────────────────────────────────────────────
function emailTemplate(title, bodyHtml, color = '#ff7a00') {
  return `<!DOCTYPE html><html><body style="font-family:Inter,sans-serif;background:#f8f9fc;margin:0;padding:24px">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
  <div style="background:${color};padding:28px 32px">
    <div style="font-size:22px;font-weight:800;color:#fff;font-family:'Plus Jakarta Sans',sans-serif">
      💼 Expense<span style="opacity:.8">Flow</span>
    </div>
    <div style="color:rgba(255,255,255,.85);font-size:14px;margin-top:4px">Employee Expense Portal</div>
  </div>
  <div style="padding:28px 32px">${bodyHtml}</div>
  <div style="padding:16px 32px;background:#f1f3f8;text-align:center;font-size:12px;color:#9aa0b4">
    ExpenseFlow · Automated Notification · Do not reply
  </div>
</div></body></html>`;
}

async function sendExpenseStatusEmail(expense, newStatus, financeRemark) {
  if (!GAuth.isGmailConnected()) return;
  const statusColor = { Approved: '#16a34a', Rejected: '#dc2626', 'Need Clarification': '#d97706' }[newStatus] || '#ff7a00';
  const statusIcon = { Approved: '✅', Rejected: '❌', 'Need Clarification': '❓' }[newStatus] || '📋';
  const body = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#1e2132">Expense ${newStatus}</h2>
    <p style="color:#5a6278;margin:0 0 20px">Your expense request has been reviewed.</p>
    <div style="background:#f8f9fc;border-radius:12px;padding:20px;margin-bottom:20px">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Expense ID</span>
        <span style="font-weight:600;font-size:13px">${expense.id}</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Category</span>
        <span style="font-size:13px">${expense.cat}</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Amount</span>
        <span style="font-weight:700;font-size:18px;color:#ff7a00">₹${Number(expense.amt).toLocaleString('en-IN')}</span>
      </div>
      <div style="display:flex;justify-content:space-between">
        <span style="color:#9aa0b4;font-size:13px">Status</span>
        <span style="background:${statusColor}20;color:${statusColor};font-weight:600;font-size:13px;padding:3px 10px;border-radius:20px">${statusIcon} ${newStatus}</span>
      </div>
    </div>
    ${financeRemark ? `<div style="background:#dbeafe;border-radius:8px;padding:14px 18px;margin-bottom:16px"><div style="font-size:12px;font-weight:600;color:#2563eb;margin-bottom:4px">FINANCE REMARKS</div><div style="font-size:14px;color:#1e2132">${financeRemark}</div></div>` : ''}
    <p style="color:#5a6278;font-size:13px">Log in to ExpenseFlow to view full details.</p>`;
  await sendGmailEmail(
    expense.email || 'employee@company.com',
    `${statusIcon} Expense ${newStatus} – ${expense.id}`,
    emailTemplate(`Expense ${newStatus}`, body, statusColor)
  );
}

async function sendNewExpenseNotificationEmail(expense, adminEmail) {
  if (!GAuth.isGmailConnected()) return;
  const body = `
    <h2 style="margin:0 0 8px;font-size:20px;color:#1e2132">New Expense Submitted</h2>
    <p style="color:#5a6278;margin:0 0 20px">A new expense requires your review.</p>
    <div style="background:#f8f9fc;border-radius:12px;padding:20px;margin-bottom:20px">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Employee</span>
        <span style="font-weight:600;font-size:13px">${expense.eName}</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Expense ID</span>
        <span style="font-size:13px">${expense.id}</span>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:10px">
        <span style="color:#9aa0b4;font-size:13px">Category</span>
        <span style="font-size:13px">${expense.cat}</span>
      </div>
      <div style="display:flex;justify-content:space-between">
        <span style="color:#9aa0b4;font-size:13px">Amount</span>
        <span style="font-weight:700;font-size:18px;color:#ff7a00">₹${Number(expense.amt).toLocaleString('en-IN')}</span>
      </div>
    </div>
    <p style="color:#5a6278;font-size:13px">Log in to ExpenseFlow to approve or reject.</p>`;
  await sendGmailEmail(
    adminEmail || 'admin@company.com',
    `📋 New Expense Pending Review – ${expense.id}`,
    emailTemplate('New Expense Submitted', body)
  );
}

// ══════════════════════════════════════════════════════════════
// GOOGLE DRIVE — File Upload & Management
// ══════════════════════════════════════════════════════════════
const DRIVE_FOLDER_NAME = 'ExpenseFlow Receipts';
let driveFolderId = null;

async function getOrCreateDriveFolder() {
  if (!GAuth.isDriveConnected()) return null;
  if (driveFolderId) return driveFolderId;
  try {
    // Search for existing folder
    const search = await fetch(
      `${GOOGLE_CONFIG.DRIVE_API}/files?q=name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false&fields=files(id,name)`,
      { headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` } }
    );
    const data = await search.json();
    if (data.files && data.files.length > 0) {
      driveFolderId = data.files[0].id;
      return driveFolderId;
    }
    // Create folder
    const create = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GAuth.driveToken.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
    const folder = await create.json();
    driveFolderId = folder.id;
    toast(`📁 Created Drive folder: ${DRIVE_FOLDER_NAME}`, 'success');
    return driveFolderId;
  } catch (e) {
    console.error('Drive folder error:', e);
    return null;
  }
}

async function uploadFileToDrive(file, expenseId, employeeName) {
  if (!GAuth.isDriveConnected()) {
    toast('⚠️ Please connect Google Drive first', 'error');
    return null;
  }
  toast('📤 Uploading to Google Drive…', 'info');
  try {
    const folderId = await getOrCreateDriveFolder();
    const fileName = `${expenseId}_${employeeName.replace(/\s+/g, '_')}_${file.name}`;
    const metadata = {
      name: fileName,
      parents: folderId ? [folderId] : [],
      description: `ExpenseFlow receipt for ${expenseId} – ${employeeName}`,
    };
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);
    const res = await fetch(`${GOOGLE_CONFIG.DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink,size`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` },
      body: form,
    });
    if (res.ok) {
      const fileData = await res.json();
      // Make file viewable by link
      await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files/${fileData.id}/permissions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${GAuth.driveToken.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      });
      toast(`✅ Receipt uploaded to Drive: ${fileName}`, 'success');
      return {
        driveFileId: fileData.id,
        fileName: fileData.name,
        viewUrl: fileData.webViewLink,
        downloadUrl: fileData.webContentLink,
        fileSize: fileData.size,
        folderPath: `My Drive / ${DRIVE_FOLDER_NAME}`,
        uploadTime: new Date().toLocaleString('en-IN'),
      };
    } else {
      const err = await res.json();
      toast(`Drive upload error: ${err.error?.message || 'Failed'}`, 'error');
      return null;
    }
  } catch (e) {
    toast('Drive upload failed: ' + e.message, 'error');
    return null;
  }
}

async function listDriveReceipts() {
  if (!GAuth.isDriveConnected()) return [];
  try {
    const folderId = await getOrCreateDriveFolder();
    const query = folderId
      ? `'${folderId}' in parents and trashed=false`
      : `name contains 'EXP-' and trashed=false`;
    const res = await fetch(
      `${GOOGLE_CONFIG.DRIVE_API}/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink,webContentLink,size,createdTime,mimeType)&orderBy=createdTime desc`,
      { headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` } }
    );
    if (res.ok) {
      const data = await res.json();
      return data.files || [];
    }
    return [];
  } catch (e) { return []; }
}

async function deleteFileFromDrive(fileId) {
  if (!GAuth.isDriveConnected()) return false;
  try {
    const res = await fetch(`${GOOGLE_CONFIG.DRIVE_API}/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${GAuth.driveToken.access_token}` },
    });
    return res.status === 204;
  } catch (e) { return false; }
}

// ══════════════════════════════════════════════════════════════
// INIT — Load tokens on page ready
// ══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  GAuth.loadTokens();
  if (GAuth.gmailToken) fetchGmailProfile();
  if (GAuth.driveToken) fetchDriveProfile();
  // Handle OAuth redirect (in case same-tab flow)
  const hash = window.location.hash;
  if (hash.includes('access_token')) {
    const params = new URLSearchParams(hash.substring(1));
    const token = {
      access_token: params.get('access_token'),
      expires_in: params.get('expires_in'),
      token_type: params.get('token_type'),
      obtained_at: Date.now(),
    };
    const state = params.get('state');
    if (state === 'gmail_auth') { GAuth.gmailToken = token; GAuth.saveTokens(); fetchGmailProfile(); toast('✅ Gmail connected!', 'success'); }
    if (state === 'drive_auth') { GAuth.driveToken = token; GAuth.saveTokens(); fetchDriveProfile(); toast('✅ Google Drive connected!', 'success'); }
    history.replaceState(null, '', window.location.pathname);
  }
  setTimeout(updateGoogleStatusUI, 500);
});
