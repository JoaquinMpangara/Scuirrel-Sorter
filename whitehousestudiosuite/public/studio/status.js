// A host may impose an additional CSP. Both policies remain in force.
(() => {
  const hint = document.getElementById('studio-boot');
  let failed = false;
  function warning() {
    failed = true;
    hint.textContent = 'Das Studio konnte nicht vollständig laden. Bitte die lokalen Dateien und die Sicherheitsrichtlinien des Hosts prüfen.';
    hint.hidden = false;
  }
  document.addEventListener('securitypolicyviolation', e => {
    if (e.disposition === 'enforce') warning();
  });
  document.addEventListener('error', e => {
    if (e.target?.matches?.('script,link[rel=stylesheet]')) warning();
  }, true);
  window.addEventListener('error', warning);
  window.addEventListener('unhandledrejection', warning);
  document.addEventListener('DOMContentLoaded', () => { hint.hidden = !failed; });
})();
