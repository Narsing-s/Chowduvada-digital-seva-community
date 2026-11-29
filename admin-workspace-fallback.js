/* Independent admin panel fallback.
   Runs after the main app and reapplies visibility after its tab handler. */
(() => {
  const reveal = (target) => {
    const workspace = document.querySelector('#admin .admin-workspace');
    const grid = document.querySelector('#admin .admin-grid');
    if (workspace) {
      workspace.style.setProperty('display', 'grid', 'important');
      workspace.style.setProperty('grid-template-columns', '230px minmax(0,1fr)', 'important');
      workspace.style.setProperty('visibility', 'visible', 'important');
    }
    if (grid) {
      grid.style.setProperty('display', 'block', 'important');
      grid.style.setProperty('visibility', 'visible', 'important');
      grid.style.setProperty('width', '100%', 'important');
      grid.style.setProperty('min-height', '320px', 'important');
    }
    document.querySelectorAll('#admin [data-admin-panel]').forEach(panel => {
      const alwaysVisible = ['services', 'events', 'emergency', 'village-life'].includes(panel.dataset.adminPanel);
      const active = panel.dataset.adminPanel === target || alwaysVisible;
      if (active) {
        panel.removeAttribute('hidden');
        panel.classList.remove('hidden');
        panel.style.setProperty('display', 'block', 'important');
        panel.style.setProperty('visibility', 'visible', 'important');
        panel.style.setProperty('opacity', '1', 'important');
        panel.style.setProperty('width', '100%', 'important');
        panel.style.setProperty('min-height', '240px', 'important');
      } else {
        panel.setAttribute('hidden', '');
        panel.classList.add('hidden');
        panel.style.setProperty('display', 'none', 'important');
      }
    });
  };
  document.addEventListener('click', event => {
    const tab = event.target.closest('[data-admin-tab]');
    if (!tab) return;
    const target = tab.dataset.adminTab;
    Promise.resolve().then(() => reveal(target));
    requestAnimationFrame(() => reveal(target));
  });
  document.addEventListener('DOMContentLoaded', () => {
    const active = document.querySelector('#admin [data-admin-tab].active');
    if (active) reveal(active.dataset.adminTab);
  });
})();
