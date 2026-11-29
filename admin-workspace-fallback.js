/* Admin workspace visibility and operation-level navigation.
   Loaded after app.js so this final guard wins after the main tab handler. */
(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const text = (en, te) => document.documentElement.lang === 'te' ? te : en;

  function addOperationSwitch(panel) {
    if (panel.dataset.operationViewsReady === 'true') return;
    const form = $('form.admin-editor-form, form.village-life-editor', panel);
    const records = $('.admin-record-section', panel) ||
      (panel.dataset.adminPanel === 'village-life' ? $('.village-admin-list-head', panel)?.parentElement : null);
    if (!form || !records || form.contains(records) || records.contains(form)) return;

    const nav = document.createElement('nav');
    nav.className = 'admin-operation-switch';
    nav.setAttribute('aria-label', 'Choose create or manage operation');
    nav.innerHTML = '<button type="button" class="active" data-operation-view="create">'+
      text('＋ Create new','＋ కొత్తది జోడించండి')+'</button><button type="button" data-operation-view="manage">'+
      text('▤ Manage records','▤ రికార్డులను నిర్వహించండి')+'</button>';

    const createView = document.createElement('div');
    createView.className = 'admin-operation-view';
    createView.dataset.operationContent = 'create';
    const manageView = document.createElement('div');
    manageView.className = 'admin-operation-view';
    manageView.dataset.operationContent = 'manage';
    form.before(nav, createView, manageView);
    createView.append(form);
    manageView.append(records);
    panel.dataset.operationViewsReady = 'true';

    nav.addEventListener('click', event => {
      const button = event.target.closest('[data-operation-view]');
      if (!button) return;
      const target = button.dataset.operationView;
      $$('.admin-operation-switch button', nav).forEach(item => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      $$('.admin-operation-view', panel).forEach(view => {
        const active = view.dataset.operationContent === target;
        view.hidden = !active;
        view.setAttribute('aria-hidden', String(!active));
      });
    });
    nav.querySelector('[data-operation-view="create"]').setAttribute('aria-pressed','true');
    manageView.hidden = true;
    manageView.setAttribute('aria-hidden','true');
  }

  function reveal(target) {
    const admin = $('#admin');
    if (!admin) return;
    const workspace = $('.admin-workspace', admin);
    const grid = $('.admin-grid', admin);
    if (workspace) workspace.style.setProperty('display','grid','important');
    if (grid) {
      grid.style.setProperty('display','block','important');
      grid.style.setProperty('visibility','visible','important');
      grid.style.setProperty('width','100%','important');
    }
    $$('[data-admin-panel]', admin).forEach(panel => {
      const active = panel.dataset.adminPanel === target;
      panel.hidden = !active;
      panel.classList.toggle('hidden', !active);
      panel.setAttribute('aria-hidden', String(!active));
      panel.style.setProperty('display', active ? 'block' : 'none', 'important');
      panel.style.setProperty('visibility', active ? 'visible' : 'hidden', 'important');
      if (active) addOperationSwitch(panel);
    });
  }

  document.addEventListener('click', event => {
    const tab = event.target.closest('#admin [data-admin-tab]');
    if (!tab) return;
    const target = tab.dataset.adminTab;
    // Run after the app's own click handler and keep every inactive panel hidden.
    Promise.resolve().then(() => reveal(target));
    requestAnimationFrame(() => reveal(target));
  });

  function initialise() {
    const active = $('#admin [data-admin-tab].active');
    if (active) reveal(active.dataset.adminTab);
    $$('#admin [data-admin-panel]').forEach(addOperationSwitch);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise, {once:true});
  else initialise();
})();
