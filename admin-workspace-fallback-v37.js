/* Admin workspace visibility and operation-level navigation.
   Loaded after app.js so this final guard wins after the main tab handler. */
(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const text = (en, te) => document.documentElement.lang === 'te' ? te : en;

  function installStyles() {
    if ($('#adminOperationViewStyles')) return;
    const style = document.createElement('style');
    style.id = 'adminOperationViewStyles';
    style.textContent = `
      #admin .admin-operation-switch{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px;padding:7px;background:#edf3e8;border:1px solid #dce7d5;border-radius:12px}
      #admin .admin-operation-switch button{border:1px solid transparent;border-radius:8px;background:transparent;color:#526650;padding:10px 14px;font:700 11px 'DM Sans','Noto Sans Telugu',sans-serif;cursor:pointer}
      #admin .admin-operation-switch button.active{background:#fff;border-color:#d8e4d0;color:#234b34;box-shadow:0 3px 12px #203d2510}
      #admin .admin-operation-view[hidden],#admin [data-admin-panel][hidden]{display:none!important}
      #admin .admin-operation-view{min-width:0}
      @media(max-width:650px){#admin .admin-operation-switch{display:grid;grid-template-columns:1fr 1fr}#admin .admin-operation-switch button{padding:11px 8px}}
    `;
    document.head.append(style);
  }

  function mountVillagePlusAdminPanels() {
    const nav = $('#admin .admin-tabs');
    const grid = $('#admin .admin-grid');
    if (!nav || !grid) return;
    const specs = [
      ['villagePlusDirectoryAdmin','directory-review','Community directory','Community directory submissions awaiting verification.'],
      ['villagePlusMilestoneAdmin','milestones-admin','Project milestones','Create and publish milestones for development projects.']
    ];
    for (const [rootId, key, label, description] of specs) {
      const root = document.getElementById(rootId);
      if (!root || $(`#admin [data-admin-panel="${key}"]`)) continue;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'admin-tab';
      tab.dataset.adminTab = key;
      tab.innerHTML = (key === 'directory-review' ? '▤ ' : '◷ ') + '<span>' + label + '</span>';
      nav.append(tab);
      const panel = document.createElement('section');
      panel.dataset.adminPanel = key;
      panel.hidden = true;
      panel.innerHTML = '<div class="admin-panel-heading"><span class="section-kicker">VILLAGE PLUS</span><h3>' + label + '</h3><p>' + description + '</p></div>';
      grid.append(panel);
      panel.append(root);
      root.classList.remove('hidden');
    }
  }

  function addOperationSwitch(panel) {
    if (panel.dataset.operationViewsReady === 'true') return;
    const form = $('form.admin-editor-form, form.village-life-editor', panel);
    let records = $('.admin-record-section', panel);
    if (!records && panel.dataset.adminPanel === 'village-life') {
      const heading = $('.village-admin-list-head', panel);
      const list = $('#adminVillageLifeList', panel);
      if (heading && list) {
        records = document.createElement('div');
        records.className = 'admin-record-section';
        heading.before(records);
        records.append(heading, list);
      }
    }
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
    Array.from(admin.querySelectorAll('[data-admin-tab]')).forEach(tab => {
      const active = tab.dataset.adminTab === target;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    Array.from(admin.querySelectorAll('[data-admin-panel]')).forEach(panel => {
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
    installStyles();
    mountVillagePlusAdminPanels();
    const active = $('#admin [data-admin-tab].active');
    if (active) reveal(active.dataset.adminTab);
    $$('#admin [data-admin-panel]').forEach(addOperationSwitch);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise, {once:true});
  else initialise();
})();
