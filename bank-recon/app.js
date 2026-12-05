/* Smart Bank Reconciliation — app root & routing. */
(function (g) {
  'use strict';
  const SBR = g.SBR; const UI = g.UI; const React = g.React; const html = UI.html; const { useState, useEffect, useCallback } = React;

  function App() {
    const st = UI.useStore();
    const [route, setRoute] = useState({ page: 'dashboard', sid: null, tab: null, n: 0 });
    const goto = useCallback((page, sid, tab) => {
      if (sid && SBR.Store.state.sessions[sid]) SBR.act.setActive(sid);
      setRoute((r) => ({ page, sid: sid || null, tab: tab || null, n: r.n + (page === 'new' && !sid ? 1 : 0) }));
      window.scrollTo && window.scrollTo(0, 0);
    }, []);
    let body;
    const sid = route.sid || st.activeSessionId;
    switch (route.page) {
      case 'dashboard': body = html`<${UI.Dashboard} goto=${goto} />`; break;
      case 'new': body = html`<div><${UI.PageHead} title="New Reconciliation" sub="Guided workflow: account → bank statement → Tally ledger → validate → reconcile → review → BRS." /><${UI.Wizard} key=${(route.sid || 'fresh') + route.n} sid=${route.sid} goto=${goto} onExit=${() => goto('dashboard')} /></div>`; break;
      case 'workspace': { const s = st.sessions[sid]; body = s ? html`<div><${UI.PageHead} title="Reconciliation" sub=${(s.accountSnapshot.name || '') + ' · ' + UI.fmtD(s.periodFrom) + ' – ' + UI.fmtD(s.periodTo) + ' · ' + s.status + ' · rev ' + s.rev} right=${html`<div className="acts"><${UI.Btn} onClick=${() => goto('history')}>← History</${UI.Btn}>${s.status !== 'Completed' ? html`<${UI.Btn} kind="primary" onClick=${() => goto('new', s.id)}>Open wizard</${UI.Btn}>` : null}</div>`} /><${UI.Workspace} key=${s.id} sid=${s.id} initialTab=${route.tab || 'matched'} goto=${goto} /></div>` : html`<${UI.Empty} title="Reconciliation not found" text="It may have been deleted." />`; break; }
      case 'history': body = html`<${UI.History} goto=${goto} />`; break;
      case 'accounts': body = html`<${UI.Accounts} goto=${goto} />`; break;
      case 'explorer': body = html`<${UI.Explorer} goto=${goto} />`; break;
      case 'reports': body = html`<${UI.Reports} goto=${goto} />`; break;
      case 'settings': body = html`<${UI.Settings} goto=${goto} initialTab=${route.tab} />`; break;
      default: body = null;
    }
    return html`<${UI.Shell} page=${route.page} goto=${goto}>${body}${!st.profile ? html`<${UI.Onboarding} />` : null}<${UI.ToastHost} /></${UI.Shell}>`;
  }
  g.addEventListener('beforeunload', () => { try { SBR.Store.save(); } catch (e) { /* ignore */ } });
  const root = g.ReactDOM.createRoot(document.getElementById('root'));
  root.render(g.UI.html`<${App} />`);
})(window);
