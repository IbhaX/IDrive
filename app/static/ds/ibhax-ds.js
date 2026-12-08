/* IbhaX Design System UI primitives. Framework-free DOM components shared by the picker. */
(function (global) {
  'use strict';
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, cls, aria) {
    var node = el('button', cls || 'ibx-btn', label);
    node.type = 'button';
    if (aria) node.setAttribute('aria-label', aria);
    return node;
  }
  function tile(label, sub, kind) {
    var node = button('', 'ibx-t');
    node.setAttribute('role', 'radio');
    node.setAttribute('aria-checked', 'false');
    var preview = el('span', 'ibx-pv' + (kind ? ' ' + kind : ''));
    node.appendChild(preview);
    node.appendChild(el('span', 'ibx-nm', label));
    if (sub != null) node.appendChild(el('span', 'ibx-or', sub));
    node.preview = preview;
    return node;
  }
  function section(label, cls) { return el('div', cls || 'ibx-cap', label); }
  function swatch(color) {
    var node = button('', 'ibx-dot', 'Accent ' + color);
    node.style.setProperty('--dc', color);
    node.setAttribute('aria-pressed', 'false');
    node.setAttribute('data-hex', color);
    return node;
  }
  function scopeToggle(checked) {
    var label = el('label', 'ibx-scope');
    var input = el('input'); input.type = 'checkbox'; input.checked = !!checked;
    var copy = el('span', 'ibx-scope-copy');
    copy.appendChild(el('strong', null, 'Apply to all apps'));
    copy.appendChild(el('small', null, 'Sync this appearance across every IbhaX app'));
    label.appendChild(input); label.appendChild(copy);
    return { element: label, input: input };
  }
  function actionGroup() { return el('div', 'ibx-f-actions'); }
  function dialog(cls) { var node = el('dialog', cls || 'ibx-dlg'); node.setAttribute('aria-label', 'Appearance settings'); return node; }
  function attrs(node, options) {
    options = options || {};
    Object.keys(options).forEach(function (key) {
      var value = options[key];
      if (value == null || key === 'children' || key === 'text' || key === 'className') return;
      if (key === 'dataset' && value) Object.keys(value).forEach(function (k) { node.dataset[k] = value[k]; });
      else if (key === 'style' && value) Object.keys(value).forEach(function (k) { node.style.setProperty(k, value[k]); });
      else if (key === 'checked' || key === 'disabled' || key === 'required' || key === 'multiple') node[key] = !!value;
      else if (key.slice(0, 2) === 'on' && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
      else node.setAttribute(key, String(value));
    });
    return node;
  }
  function component(tag, cls, options) {
    options = options || {};
    var node = el(tag, [cls, options.className].filter(Boolean).join(' '), options.text);
    attrs(node, options);
    if (options.children) (Array.isArray(options.children) ? options.children : [options.children]).forEach(function (child) {
      if (child && child.nodeType) node.appendChild(child);
      else if (child != null) node.appendChild(document.createTextNode(String(child)));
    });
    return node;
  }
  function card(title, description, options) {
    options = options || {};
    var node = component('article', 'ibx-card ibx-component', { dataset: { variant: options.variant || 'default' } });
    if (title || description) {
      var head = el('header', 'ibx-card-head'), copy = el('div');
      if (title) copy.appendChild(el('h3', 'ibx-card-title', title));
      if (description) copy.appendChild(el('p', 'ibx-card-description', description));
      head.appendChild(copy); if (options.action && options.action.nodeType) head.appendChild(options.action);
      node.appendChild(head);
    }
    if (options.children) (Array.isArray(options.children) ? options.children : [options.children]).forEach(function (c) { if (c && c.nodeType) node.appendChild(c); });
    return node;
  }
  function badge(label, tone) { return component('span', 'ibx-badge ibx-component', { text: label, dataset: { tone: tone || 'neutral' } }); }
  function chip(label, active) { return component('span', 'ibx-chip ibx-component', { text: label, dataset: { active: !!active } }); }
  function alert(title, message, tone) {
    var node = component('div', 'ibx-alert ibx-component', { role: 'status', dataset: { tone: tone || 'info' } });
    var copy = el('div'); if (title) copy.appendChild(el('strong', 'ibx-alert-title', title));
    if (message) copy.appendChild(el('span', null, message)); node.appendChild(copy); return node;
  }
  function field(label, options) {
    options = options || {}; var wrap = el('label', 'ibx-field ibx-component');
    if (label) wrap.appendChild(el('span', 'ibx-label', label));
    var input = component(options.multiline ? 'textarea' : (options.select ? 'select' : 'input'), options.multiline ? 'ibx-textarea' : (options.select ? 'ibx-select' : 'ibx-input'), options);
    if (options.placeholder) input.setAttribute('placeholder', options.placeholder);
    if (options.type && !options.multiline && !options.select) input.type = options.type;
    wrap.appendChild(input); if (options.help) wrap.appendChild(el('small', 'ibx-help', options.help));
    wrap.control = input; return wrap;
  }
  function avatar(label, size) { return component('span', 'ibx-avatar ibx-component', { text: label, dataset: { size: size || 'md' }, role: 'img', 'aria-label': label }); }
  function stat(label, value, foot) {
    var node = el('section', 'ibx-stat ibx-component'); node.appendChild(el('span', 'ibx-stat-label', label));
    node.appendChild(el('strong', 'ibx-stat-value', value)); if (foot) node.appendChild(el('small', 'ibx-stat-foot', foot)); return node;
  }
  function progress(value, label) {
    var node = component('div', 'ibx-progress ibx-component', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.max(0, Math.min(100, Number(value) || 0)), 'aria-label': label || 'Progress', style: { '--ibx-progress': Math.max(0, Math.min(100, Number(value) || 0)) + '%' } });
    node.appendChild(el('span')); return node;
  }
  function tabs(items, selected) {
    var node = el('div', 'ibx-tabs ibx-component'); node.setAttribute('role', 'tablist');
    (items || []).forEach(function (item, i) { var b = button(item.label || item, 'ibx-tab'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String((item.id || item) === selected || (!selected && i === 0))); b.addEventListener('click', function () { Array.prototype.forEach.call(node.children, function (x) { x.setAttribute('aria-selected', String(x === b)); }); node.dispatchEvent(new CustomEvent('ibx:tabchange', { detail: { item: item, index: i } })); }); node.appendChild(b); });
    return node;
  }
  function toggle(label, checked) {
    var wrap = el('label', 'ibx-switch ibx-component'), input = el('input'); input.type = 'checkbox'; input.checked = !!checked;
    wrap.appendChild(input); wrap.appendChild(el('span', null, label || 'Enabled')); wrap.input = input; return wrap;
  }
  function divider() { return el('hr', 'ibx-divider ibx-component'); }
  function list(items) { var node = el('div', 'ibx-list ibx-component'); (items || []).forEach(function (item) { var row = el('div', 'ibx-list-item'); if (item && item.nodeType) row.appendChild(item); else row.textContent = String(item); node.appendChild(row); }); return node; }
  function skeleton(width, height) { return component('div', 'ibx-skeleton ibx-component', { 'aria-hidden': 'true', style: { width: width || '100%', height: height || '12px' } }); }
  function empty(title, detail) { var node = el('div', 'ibx-empty ibx-component'); node.appendChild(el('strong', null, title || 'Nothing here yet')); if (detail) node.appendChild(el('span', 'ibx-help', detail)); return node; }
  global.IBXComponents = Object.freeze({ el: el, button: button, tile: tile, section: section,
    swatch: swatch, scopeToggle: scopeToggle, actionGroup: actionGroup, dialog: dialog,
    component: component, card: card, badge: badge, chip: chip, alert: alert, field: field,
    avatar: avatar, stat: stat, progress: progress, tabs: tabs, toggle: toggle,
    divider: divider, list: list, skeleton: skeleton, empty: empty });
})(window);

/* ibhax design system - theme / background / accent selector shared by every ibhax app.
   Include in <head>, after the app's own stylesheet and ibhax-ds.css:
     <script src="/static/ds/ibhax-ds.js" data-app="iblog"></script>
   Until a visitor makes a choice this file changes nothing: no attribute is set, no
   element is added (except an optional small button for apps that have no theme control).
   The choice is stored in a cookie on .ibhax.com (and localStorage), so it follows the
   visitor from app to app. */
(function () {
  'use strict';
  var S = document.currentScript;
  var APP = (S && S.getAttribute('data-app')) || 'app';
  var NOFAB = S && S.getAttribute('data-fab') === '0';
  var REG = [{"id":"automotive","label":"Automotive","scheme":"dark","origin":"Experimental \u00b7 iCDN","experimental":true,"font":"Barlow Condensed","bodyFont":"Inter","sw":["#171c21","#29333a","#f4b45f"]},{"id":"aurora","label":"Aurora","scheme":"dark","origin":"iBlog \u00b7 iDrive \u00b7 iAuth","experimental":false,"font":"Outfit","bodyFont":"Outfit","sw":["#06080f","#131828","#6a5cf0"]},{"id":"ember","label":"Ember","scheme":"dark","origin":"iChat","experimental":false,"font":"DM Sans","bodyFont":"DM Sans","sw":["#06080f","#131828","#8b3a3a"]},{"id":"nova","label":"Nova","scheme":"dark","origin":"iRead","experimental":false,"font":"Inter","bodyFont":"Inter","sw":["#0A0A0B","#17171A","#46D69A"]},{"id":"ink","label":"Ink","scheme":"dark","origin":"iRead","experimental":false,"font":"Literata","bodyFont":"Inter","sw":["#080E0B","#121F17","#52B27F"]},{"id":"noir","label":"Noir","scheme":"dark","origin":"iRead","experimental":false,"font":"Playfair Display","bodyFont":"DM Sans","sw":["#0A0A0B","#17171B","#E3B86A"]},{"id":"stage","label":"Stage","scheme":"dark","origin":"iChat","experimental":false,"font":"Space Grotesk","bodyFont":"Space Grotesk","sw":["#0d0b14","#1b1730","#8b7cf6"]},{"id":"composio","label":"Composio","scheme":"dark","origin":"iChat","experimental":false,"font":"Manrope","bodyFont":"Manrope","sw":["#0f0f0f","#1e1e1e","#1a26ff"]},{"id":"forest","label":"Forest","scheme":"dark","origin":"iSurvive","experimental":false,"font":"Lora","bodyFont":"Source Sans 3","sw":["#0a0e0b","#18211b","#ff6b1a"]},{"id":"dusk","label":"Dusk","scheme":"dark","origin":"iLearn","experimental":false,"font":"Plus Jakarta Sans","bodyFont":"Plus Jakarta Sans","sw":["#17161f","#2a2938","#7b6df0"]},{"id":"telemetry","label":"Telemetry","scheme":"dark","origin":"iMonitor \u00b7 iFlow","experimental":false,"font":"IBM Plex Sans","bodyFont":"IBM Plex Sans","sw":["#090c11","#161c26","#6fe0ee"]},{"id":"terminal","label":"Terminal","scheme":"dark","origin":"iPortfolio","experimental":false,"font":"IBM Plex Mono","bodyFont":"IBM Plex Mono","sw":["#05090b","#101a1e","#48e0a2"]},{"id":"daylight","label":"Daylight","scheme":"light","origin":"iChat","experimental":false,"font":"Work Sans","bodyFont":"Work Sans","sw":["#f4f5f8","#f7f8fb","#4f46e5"]},{"id":"paper","label":"Paper","scheme":"light","origin":"iRead","experimental":false,"font":"Source Serif 4","bodyFont":"Source Sans 3","sw":["#FAFAF8","#F4F4F1","#0C8A5E"]},{"id":"sepia","label":"Sepia","scheme":"light","origin":"iRead","experimental":false,"font":"Lora","bodyFont":"Lora","sw":["#F3EAD6","#F1E6CC","#1C5B3A"]},{"id":"mist","label":"Mist","scheme":"light","origin":"iRead","experimental":false,"font":"Public Sans","bodyFont":"Public Sans","sw":["#EDF0F3","#E9EDF1","#17636E"]},{"id":"dawn","label":"Dawn","scheme":"light","origin":"iRead","experimental":false,"font":"DM Sans","bodyFont":"DM Sans","sw":["#F6EDE7","#F3E6DC","#9A4028"]},{"id":"apple","label":"Apple","scheme":"light","origin":"iChat","experimental":false,"font":"Inter","bodyFont":"Inter","sw":["#ffffff","#f5f5f7","#0066cc"]},{"id":"bmw","label":"Bmw","scheme":"light","origin":"iChat","experimental":false,"font":"Barlow Condensed","bodyFont":"Inter","sw":["#ffffff","#fafafa","#1c69d4"]},{"id":"meta","label":"Meta","scheme":"light","origin":"iChat","experimental":false,"font":"Manrope","bodyFont":"Manrope","sw":["#ffffff","#f0f2f5","#0064E0"]},{"id":"elevenlabs","label":"Elevenlabs","scheme":"light","origin":"iChat","experimental":false,"font":"DM Sans","bodyFont":"DM Sans","sw":["#f5f5f5","#f0efed","#292524"]},{"id":"dji","label":"Dji","scheme":"light","origin":"iChat","experimental":false,"font":"Roboto","bodyFont":"Roboto","sw":["#ffffff","#f7f9fa","#0070d5"]},{"id":"expo","label":"Expo","scheme":"light","origin":"iChat","experimental":false,"font":"Inter","bodyFont":"Inter","sw":["#ffffff","#fafafa","#000000"]},{"id":"figma","label":"Figma","scheme":"light","origin":"iChat","experimental":false,"font":"Inter","bodyFont":"Inter","sw":["#ffffff","#f5f5f5","#000000"]},{"id":"slack","label":"Slack","scheme":"light","origin":"iChat","experimental":false,"font":"Lato","bodyFont":"Lato","sw":["#ffffff","#faf7f2","#4a154b"]},{"id":"notion","label":"Notion","scheme":"light","origin":"iChat","experimental":false,"font":"Source Sans 3","bodyFont":"Source Sans 3","sw":["#ffffff","#f7f7f5","#7c3aed"]},{"id":"field","label":"Field","scheme":"light","origin":"iSurvive","experimental":false,"font":"IBM Plex Sans","bodyFont":"IBM Plex Sans","sw":["#f2f0e6","#fffffd","#d9540a"]},{"id":"crayon","label":"Crayon","scheme":"light","origin":"iLearn","experimental":false,"font":"Nunito","bodyFont":"Nunito","sw":["#fff9f0","#fff6e6","#5b4bdb"]},{"id":"pirate","label":"Pirate","scheme":"dark","origin":"Caribbean seas \u00b7 ship timber","experimental":false,"font":"Pirata One","bodyFont":"Alegreya","sw":["#0b0805","#2c1d12","#d9a642"]},{"id":"samurai","label":"Samurai","scheme":"light","origin":"Washi paper \u00b7 lacquer \u00b7 hinoki","experimental":false,"font":"Shippori Mincho","bodyFont":"Zen Kaku Gothic New","sw":["#efe6d2","#efe5cf","#a8211f"]},{"id":"space","label":"Starship","scheme":"dark","origin":"Brushed titanium \u00b7 holo panels","experimental":false,"font":"Orbitron","bodyFont":"Exo 2","sw":["#04060d","#101a2e","#38d6ff"]},{"id":"medieval","label":"Castle","scheme":"dark","origin":"Keep stone \u00b7 iron \u00b7 torchlight","experimental":false,"font":"Cinzel","bodyFont":"EB Garamond","sw":["#0d0c0b","#2a251e","#c0392b"]},{"id":"western","label":"Wild West","scheme":"light","origin":"Desert sand \u00b7 saloon planks \u00b7 leather","experimental":false,"font":"Rye","bodyFont":"Roboto Slab","sw":["#e9d5ad","#ead7ae","#a63a14"]},{"id":"deepsea","label":"Deep Sea","scheme":"dark","origin":"Bioluminescent glass \u00b7 wet rock","experimental":false,"font":"Marcellus","bodyFont":"Nunito","sw":["#020b12","#0b2a3c","#2ee6c8"]},{"id":"deco","label":"Art Deco","scheme":"dark","origin":"Black marble \u00b7 brass inlay \u00b7 sunburst","experimental":false,"font":"Poiret One","bodyFont":"Jost","sw":["#0a0f0e","#1b2b27","#d4af37"]}];
  var BGS = [
    { id: 'none', label: 'Plain' }, { id: 'aurora', label: 'Aurora' }, { id: 'grid', label: 'Grid' },
    { id: 'dots', label: 'Dots' }, { id: 'topo', label: 'Topo' }, { id: 'mesh', label: 'Mesh' },
    { id: 'spotlight', label: 'Spotlight' }
  ];
  var ACCENTS = ['#8b3a3a', '#3a7a52', '#2d5a8b', '#6a5cf0', '#ff6b1a', '#5b4bdb', '#6fe0ee', '#46d69a',
                 '#e3b86a', '#ec4899', '#eab308', '#ef4444'];
  var D = document, R = D.documentElement;
  var UI = window.IBXComponents;
  if (!UI) throw new Error('IbhaX UI components must load before the theme selector');
  var MAP = {}; REG.forEach(function (t) { MAP[t.id] = t; });
  var BGMAP = {}; BGS.forEach(function (b) { BGMAP[b.id] = b; });

  /* Per app: the colour variables the app itself defines (used to paint the previews and
     background layer in the app's own colours), its native theme attribute, and the
     element(s) that already act as its theme button (they open the picker instead). */
  var CFG = {
    istore: { bg: '--bg', ink: '--ink', line: '--line', acc: '--g', acc2: '--g', panel: '--bg', eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true },
    ikids: { bg: '--bg', ink: '--ink', line: '--line', acc: '--blue', acc2: '--blue-dark', panel: '--paper', eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true },
    idroid: { bg: '--bg', ink: '--text', line: '--line', acc: '--accent', acc2: '--blue', panel: '--panel', attr: 'data-theme', fb: { dark: 'dark', light: 'light' }, eq: { dark: 'aurora', light: 'daylight' }, valid: ['dark', 'light'], fab: true, fabAlways: true },
    ibhax: { bg: '--night', ink: '--text', line: '--line', acc: '--onair', acc2: '--onair', panel: '--pbg', eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true },
    ichat: { bg: '--bg-0', ink: '--text-1', line: '--border-2', acc: '--accent', acc2: '--accent-2', panel: '--surface-1',
      attr: 'data-theme', nk: 'ui-theme', natives: ['stage', 'composio', 'apple', 'bmw', 'meta', 'elevenlabs', 'dji', 'expo', 'figma', 'slack', 'notion'],
      nat: { ember: 'dark', daylight: 'light' }, fb: { dark: 'dark', light: 'light' }, eq: { dark: 'ember', light: 'daylight' },
      valid: ['dark', 'light', 'stage', 'composio', 'apple', 'bmw', 'meta', 'elevenlabs', 'dji', 'expo', 'figma', 'slack', 'notion'],
      tog: ['[data-theme-btn]', '.ui-theme-fab'] },
    iread: { bg: '--page', ink: '--ink', line: '--line', acc: '--acc', acc2: '--acc2', panel: '--panel',
      attr: 'data-theme', nk: 'll-theme', natives: ['nova', 'paper', 'sepia', 'mist', 'dawn', 'ink', 'noir'],
      fb: { dark: 'nova', light: 'paper' }, eq: { dark: 'nova', light: 'paper' }, valid: ['nova', 'paper', 'sepia', 'mist', 'dawn', 'ink', 'noir'],
      dflt: 'nova', tog: ['#themeToggle'], fab: true, fabAlways: true },
    iblog: { bg: '--bg', ink: '--fg', line: '--line', acc: '--acc', acc2: '--acc2', panel: '--panel-solid',
      attr: 'data-theme', nk: 'iblog-theme', fb: { dark: 'dark', light: 'light' }, eq: { dark: 'aurora', light: 'daylight' },
      valid: ['dark', 'light'], dflt: null, tog: ['#themeBtn'] },
    idrive: { bg: '--bg', ink: '--ink', line: '--line', acc: '--acc', acc2: '--acc2', panel: '--panel-solid',
      attr: 'data-theme', nk: 'idrive-theme', fb: { dark: 'dark', light: 'light' }, eq: { dark: 'aurora', light: 'daylight' },
      valid: ['dark', 'light'], dflt: null, tog: ['#themeBtn'] },
    isurvive: { bg: '--bg', ink: '--ink', line: '--line', acc: '--ember', acc2: '--ember2', panel: '--bg2',
      attr: 'data-theme', fb: { dark: 'dark', light: 'light' }, eq: { dark: 'forest', light: 'field' }, fab: true, fabAlways: true,
      restore: function () { try { var s = JSON.parse(localStorage.getItem('isurvive:v1') || '{}').settings || {}; return s.theme || 'dark'; } catch (e) { return 'dark'; } } },
    ilearn: { bg: '--bg', ink: '--ink', line: '--line', acc: '--brand', acc2: '--brand', panel: '--card', eq: { dark: 'dusk', light: 'crayon' }, fab: true, fabAlways: true },
    imonitor: { bg: '--bg', ink: '--text', line: '--line', acc: '--accent', acc2: '--accent-2', panel: '--surface', eq: { dark: 'telemetry', light: 'telemetry' }, fab: true, fabAlways: true },
    iflow: { bg: '--bg', ink: '--text', line: '--line', acc: '--cyan', acc2: '--blue', panel: '--panel', eq: { dark: 'telemetry', light: 'telemetry' }, fab: true, fabAlways: true },
    iportfolio: { bg: '--bg', ink: '--text', line: '--line', acc: '--green', acc2: '--cyan', panel: '--panel', eq: { dark: 'terminal', light: 'terminal' }, fab: true, fabAlways: true },
    mcp: { bg: '--bg', ink: '--text', line: '--line', acc: '--blue', acc2: '--violet', panel: '--panel', eq: { dark: 'telemetry', light: 'telemetry' }, fab: true, fabAlways: true },
    iauth: { bg: '--bg', ink: '--text', line: '--line', acc: '--accent', acc2: '--accent', panel: '--bg', eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true },
    iphoto: { bg: '--bg', ink: '--text', line: '--line', acc: '--accent', acc2: '--accent', panel: '--panel', eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true }
  };
  var C = CFG[APP] || { eq: { dark: 'aurora', light: 'daylight' }, fab: true, fabAlways: true };

  /* ------------------------------------------------------------------ storage */
  var COOKIE = 'ibx_prefs', LS = 'ibx-prefs:' + APP, LEGACY_LS = 'ibx-prefs';
  function clean(p) {
    p = p || {};
    var o = {};
    if (p.t && MAP[p.t]) o.t = p.t;
    if (p.b && (p.b === 'native' || BGMAP[p.b])) o.b = p.b;
    if (p.a && /^#[0-9a-f]{6}$/i.test(p.a)) o.a = p.a.toLowerCase();
    if (p.v && Number.isFinite(Number(p.v))) o.v = Number(p.v);
    if (p.g === true) o.g = true;
    return o;
  }
  function readCookie() {
    var m = (D.cookie || '').split('; ');
    for (var i = 0; i < m.length; i++) {
      if (m[i].indexOf(COOKIE + '=') === 0) {
        try { return JSON.parse(decodeURIComponent(m[i].slice(COOKIE.length + 1))); } catch (e) { return null; }
      }
    }
    return null;
  }
  function read() {
    var globalPrefs = clean(readCookie()), localPrefs = null;
    try {
      localPrefs = clean(JSON.parse(localStorage.getItem(LS) || 'null'));
      if (!localPrefs) localPrefs = clean(JSON.parse(localStorage.getItem(LEGACY_LS) || 'null'));
    } catch (e) { localPrefs = null; }
    // Local choices stay local until a newer ecosystem-wide choice is made.
    if (localPrefs && (!globalPrefs || Number(localPrefs.v || 0) > Number(globalPrefs.v || 0))) return localPrefs;
    return globalPrefs || localPrefs || {};
  }
  function write(p, allApps) {
    var n = clean(Object.assign({}, p, { v: Date.now() }));
    if (allApps) {
      n.g = true;
      var s = JSON.stringify(n);
      var dom = /(^|\.)ibhax\.com$/.test(location.hostname) ? '; domain=.ibhax.com' : '';
      try {
        D.cookie = COOKIE + '=' + encodeURIComponent(s) + dom + '; path=/; max-age=31536000; SameSite=Lax' +
          (location.protocol === 'https:' ? '; Secure' : '');
      } catch (e) { /* cookies blocked */ }
      try { localStorage.removeItem(LS); localStorage.removeItem(LEGACY_LS); } catch (e) { /* ignore */ }
    } else {
      delete n.g;
      try { localStorage.setItem(LS, JSON.stringify(n)); } catch (e) { /* storage blocked */ }
    }
    return n;
  }

  /* ------------------------------------------------------------------ helpers */
  function hexRgb(h) {
    var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null;
    return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  }
  function toHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join('');
  }
  function lum(r, g, b) {
    function f(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  var cv;
  function rgbOf(css) {   // any CSS colour -> [r,g,b] (null if unparsable)
    try {
      cv = cv || D.createElement('canvas').getContext('2d');
      cv.fillStyle = '#000'; cv.fillStyle = css; var s = cv.fillStyle;
      if (s.charAt(0) === '#') return hexRgb(s);
      var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(s); return m ? [+m[1], +m[2], +m[3]] : null;
    } catch (e) { return null; }
  }
  function accentVars(hex) {
    var c = hexRgb(hex); if (!c) return null;
    var r = c[0], g = c[1], b = c[2], a = function (x) { return 'rgba(' + r + ',' + g + ',' + b + ',' + x + ')'; };
    return {
      '--ibx-accent': toHex(r, g, b), '--ibx-accent-2': toHex(r * 0.82, g * 0.82, b * 0.82),
      '--ibx-on-accent': lum(r, g, b) > 0.45 ? '#0a0a0a' : '#ffffff', '--ibx-accent-soft': a(0.12),
      '--ibx-accent-line': a(0.45), '--ibx-ring': '0 0 0 3px ' + a(0.25)
    };
  }
  var ACCV = ['--ibx-accent', '--ibx-accent-2', '--ibx-on-accent', '--ibx-accent-soft', '--ibx-accent-line', '--ibx-ring'];
  function scheme() {
    var cs = getComputedStyle(R).colorScheme || '';
    if (/\bdark\b/.test(cs) && !/\blight\b/.test(cs)) return 'dark';
    if (/\blight\b/.test(cs) && !/\bdark\b/.test(cs)) return 'light';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  /* ------------------------------------------------------------------ native theme bridge */
  var touchedNative = false;
  function setNative(id) {
    if (!C.attr) return;
    var v = null;
    if (C.natives && C.natives.indexOf(id) > -1) v = id;
    else if (C.nat && C.nat[id]) v = C.nat[id];
    else if (C.fb) v = C.fb[MAP[id].scheme];
    if (v) { R.setAttribute(C.attr, v); touchedNative = true; keepNative(v); }
  }
  var wantNative = null, mo = null;
  function keepNative(v) {   // some apps re-apply their own theme after boot; keep the bridge value while a theme is chosen
    wantNative = v;
    if (!C.attr || mo || !window.MutationObserver) return;
    mo = new MutationObserver(function () {
      if (wantNative && R.getAttribute(C.attr) !== wantNative) R.setAttribute(C.attr, wantNative);
    });
    mo.observe(R, { attributes: true, attributeFilter: [C.attr] });
  }
  function restoreNative() {
    if (!C.attr || !touchedNative) return;
    touchedNative = false; wantNative = null;
    var v = null;
    try {
      v = C.restore ? C.restore() : (C.nk ? localStorage.getItem(C.nk) : null);
    } catch (e) { v = null; }
    if (!v || (C.valid && C.valid.indexOf(v) < 0)) v = C.dflt || R.getAttribute('data-default-theme') || null;
    if (v) R.setAttribute(C.attr, v); else R.removeAttribute(C.attr);
  }

  /* ------------------------------------------------------------------ apply */
  var P = {};
  function colors() {
    var cs = getComputedStyle(R);
    function g(n, f) { var x = n ? cs.getPropertyValue(n).trim() : ''; return x || f; }
    var acc = g(C.acc, '#8b8b8b');
    return { ok: !!(C.bg && cs.getPropertyValue(C.bg).trim()), base: g(C.bg, '#000'), ink: g(C.ink, '#fff'), acc: acc, acc2: g(C.acc2, acc), line: g(C.line, 'rgba(128,128,128,.3)'), panel: g(C.panel, g(C.bg, '#111')) };
  }
  function layer(create) {
    var L = D.getElementById('ibx-bg');
    if (!L && create && D.body) {
      L = D.createElement('div'); L.id = 'ibx-bg'; L.className = 'ibx-lyr'; L.setAttribute('aria-hidden', 'true');
      D.body.insertBefore(L, D.body.firstChild);
    }
    return L;
  }
  function paintLayer(mode) {
    var c = colors(), L = layer(true);
    R.style.setProperty('--ibx-canvas', c.base);
    if (!L) return;
    L.setAttribute('data-mode', mode);
    L.style.setProperty('--c-base', c.base); L.style.setProperty('--c-ink', c.ink);
    L.style.setProperty('--c-acc', c.acc); L.style.setProperty('--c-acc2', c.acc2);
  }
  function effectiveBg(p) { return p.b ? (p.b === 'native' ? null : p.b) : (p.t ? 'aurora' : null); }
  function apply(p) {
    P = p;
    if (p.t) {
      R.setAttribute('data-ibx-app', APP); R.setAttribute('data-ibx-theme', p.t); setNative(p.t);
      if (p.a) { var v = accentVars(p.a); for (var k in v) R.style.setProperty(k, v[k]); }
      else ACCV.forEach(function (k) { R.style.removeProperty(k); });
    } else {
      R.removeAttribute('data-ibx-theme'); ACCV.forEach(function (k) { R.style.removeProperty(k); }); restoreNative();
    }
    var eff = effectiveBg(p);
    if (eff && colors().ok) { R.setAttribute('data-ibx-bg', eff); paintLayer(eff); }
    else {
      R.removeAttribute('data-ibx-bg'); R.style.removeProperty('--ibx-canvas');
      var L = layer(false); if (L) L.parentNode.removeChild(L);
    }
    try { window.dispatchEvent(new CustomEvent('ibx:change', { detail: { theme: p.t || null, bg: eff, accent: p.a || null } })); } catch (e) { /* old browser */ }
  }
  function commit(patch) {
    var n = Object.assign({}, P, patch);
    Object.keys(n).forEach(function (k) { if (n[k] == null || n[k] === '') delete n[k]; });
    n = clean(n);
    if (n.a && !n.t) n.t = C.eq[scheme()] || 'aurora';
    n = write(n, !!(ui && ui.allApps && ui.allApps.checked));
    apply(n); paintDialog(); ensureFab();
  }
  function reset() {
    var n = write({}, !!(ui && ui.allApps && ui.allApps.checked));
    apply(n); paintDialog();
  }

  /* ------------------------------------------------------------------ picker UI */
  var dlg = null, ui = null;
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18c-1.5 0-2-1.2-2-2s.5-1.8.5-3-.8-2-2.5-2H6a3 3 0 0 1 0-6h1.5A2.5 2.5 0 0 0 10 5.5C10 4 11 3 12 3z"/><circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="9.5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg>';
  var el = UI.el;
  function tile(label, sub, kind) {
    var b = UI.tile(label, sub, kind);
    b.pv = b.preview;
    return b;
  }
  function build() {
    var d = el('dialog', 'ibx-dlg'); d.setAttribute('aria-labelledby', 'ibx-title');
    var h = el('div', 'ibx-h'); var t = el('h2', null, 'Appearance'); t.id = 'ibx-title';
    var x = el('button', 'ibx-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); h.appendChild(t); h.appendChild(x);
    d.appendChild(h);
    d.appendChild(el('p', 'ibx-sub', 'Applies to every ibhax app. Your choice follows you across iChat, iRead, iDrive and the rest.'));
    var body = el('div', 'ibx-body'); d.appendChild(body);
    var tiles = {}, bgs = {}, dots = [];

    body.appendChild(UI.section('Theme'));
    var g0 = el('div', 'ibx-grid'); g0.setAttribute('role', 'radiogroup'); g0.setAttribute('aria-label', 'Theme');
    var def = tile('App default', 'As designed', 'ibx-def'); def.pv.textContent = 'Aa'; g0.appendChild(def); tiles['*'] = def;
    body.appendChild(g0);
    var experimental = REG.filter(function (r) { return r.experimental; });
    if (experimental.length) {
      var expHead = el('div', 'ibx-cap ibx-cap--experimental', 'Experimental');
      expHead.appendChild(el('small', 'ibx-exp-note', 'Preview themes · may evolve'));
      body.appendChild(expHead);
      var eg = el('div', 'ibx-grid ibx-grid--experimental');
      eg.setAttribute('role', 'radiogroup'); eg.setAttribute('aria-label', 'Experimental themes');
      experimental.forEach(function (r) {
        var b = tile(r.label, r.font + ' · ' + r.origin, 'ibx-experimental-tile');
        b.pv.style.setProperty('--sb', r.sw[0]); b.pv.style.setProperty('--ss', r.sw[1]); b.pv.style.setProperty('--sa', r.sw[2]); b.style.fontFamily = '"' + r.font + '",sans-serif';
        b.title = r.label + ' — Display: ' + r.font + ' — Body: ' + r.bodyFont + ' — experimental';
        eg.appendChild(b); tiles[r.id] = b;
      });
      body.appendChild(eg);
    }
    [['dark', 'Dark'], ['light', 'Light']].forEach(function (grp) {
      body.appendChild(UI.section(grp[1]));
      var g = el('div', 'ibx-grid'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', grp[1] + ' themes');
      REG.filter(function (r) { return !r.experimental && r.scheme === grp[0]; }).forEach(function (r) {
        var b = tile(r.label, r.font + ' · ' + r.origin);
        b.pv.style.setProperty('--sb', r.sw[0]); b.pv.style.setProperty('--ss', r.sw[1]); b.pv.style.setProperty('--sa', r.sw[2]); b.style.fontFamily = '"' + r.font + '",sans-serif';
        b.title = r.label + ' — Display: ' + r.font + ' — Body: ' + r.bodyFont + ' — ' + r.origin; g.appendChild(b); tiles[r.id] = b;
      });
      body.appendChild(g);
    });

    body.appendChild(UI.section('Background'));
    var gb = el('div', 'ibx-grid'); gb.setAttribute('role', 'radiogroup'); gb.setAttribute('aria-label', 'Background');
    var bn = tile('App default', 'As designed', 'ibx-def'); bn.pv.textContent = 'Aa'; gb.appendChild(bn); bgs.native = bn;
    BGS.forEach(function (b) {
      var tl = tile(b.label, null, 'ibx-bgpv'); tl.pv.setAttribute('data-mode', b.id); gb.appendChild(tl); bgs[b.id] = tl;
    });
    body.appendChild(gb);

    var ac = UI.section('Accent'); ac.appendChild(el('small', null, 'optional')); body.appendChild(ac);
    var ar = el('div', 'ibx-acc');
    var theme0 = el('button', 'ibx-btn', 'Theme default'); theme0.type = 'button'; ar.appendChild(theme0);
    ACCENTS.forEach(function (hx) {
      var dt = UI.swatch(hx); ar.appendChild(dt); dots.push(dt);
    });
    var clr = el('input', 'ibx-clr'); clr.type = 'color'; clr.setAttribute('aria-label', 'Custom accent colour'); ar.appendChild(clr);
    body.appendChild(ar);

    var f = el('div', 'ibx-f');
    var scopeControl = UI.scopeToggle(P.g === true);
    var scope = scopeControl.element, allApps = scopeControl.input;
    var actions = UI.actionGroup();
    var rs = el('button', 'ibx-btn', 'Reset'); rs.type = 'button';
    var dn = el('button', 'ibx-btn ibx-pri', 'Done'); dn.type = 'button';
    actions.appendChild(rs); actions.appendChild(dn);
    f.appendChild(scope); f.appendChild(actions); d.appendChild(f);

    tiles['*'].onclick = function () { commit({ t: null, a: null }); };
    REG.forEach(function (r) { tiles[r.id].onclick = function () { commit({ t: r.id }); }; });
    bgs.native.onclick = function () { commit({ b: 'native' }); };
    BGS.forEach(function (b) { bgs[b.id].onclick = function () { commit({ b: b.id }); }; });
    theme0.onclick = function () { commit({ a: null }); };
    dots.forEach(function (dt) { dt.onclick = function () { commit({ a: dt.getAttribute('data-hex') }); }; });
    clr.oninput = function () { commit({ a: clr.value }); };
    allApps.onchange = function () { commit({}); };
    rs.onclick = reset;
    x.onclick = dn.onclick = function () { d.close(); };
    d.addEventListener('close', function () { if (d.parentNode) d.parentNode.removeChild(d); dlg = null; ui = null; });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    ui = { tiles: tiles, bgs: bgs, dots: dots, clr: clr, theme0: theme0, allApps: allApps };
    return d;
  }
  function paintDialog() {
    if (!dlg || !ui) return;
    var c = colors(), s = dlg.style;
    var pr = rgbOf(c.panel) || [17, 17, 17], ir = rgbOf(c.ink) || [240, 240, 240], ar = rgbOf(c.acc) || [128, 128, 128];
    s.setProperty('--ibx-p-bg', 'rgb(' + pr.join(',') + ')'); s.setProperty('--ibx-p-fg', 'rgb(' + ir.join(',') + ')');
    s.setProperty('--ibx-p-mut', 'rgba(' + ir.join(',') + ',.62)'); s.setProperty('--ibx-p-line', 'rgba(' + ir.join(',') + ',.18)');
    s.setProperty('--ibx-p-hover', 'rgba(' + ir.join(',') + ',.07)'); s.setProperty('--ibx-p-surf', 'rgba(' + ir.join(',') + ',.07)');
    s.setProperty('--ibx-p-acc', 'rgb(' + ar.join(',') + ')'); s.setProperty('--ibx-p-accink', lum(ar[0], ar[1], ar[2]) > 0.45 ? '#0a0a0a' : '#ffffff');
    var sel = P.t || '*';
    if (ui.allApps) ui.allApps.checked = P.g === true;
    Object.keys(ui.tiles).forEach(function (k) { ui.tiles[k].setAttribute('aria-checked', String(k === sel)); });
    var eff = P.b || (P.t ? null : 'native');
    Object.keys(ui.bgs).forEach(function (k) {
      var on = P.b ? k === P.b : (k === 'native' && !P.t) ;
      ui.bgs[k].setAttribute('aria-checked', String(on || (!P.b && P.t && k === 'aurora')));
      if (ui.bgs[k].pv.hasAttribute('data-mode')) {
        var pv = ui.bgs[k].pv;
        pv.style.setProperty('--c-base', c.base); pv.style.setProperty('--c-ink', c.ink);
        pv.style.setProperty('--c-acc', c.acc); pv.style.setProperty('--c-acc2', c.acc2);
      }
    });
    ui.dots.forEach(function (dt) { dt.setAttribute('aria-pressed', String(P.a === dt.getAttribute('data-hex'))); });
    if (P.a) ui.clr.value = P.a; else { var a2 = hexRgb(toHexSafe(c.acc)); ui.clr.value = a2 ? toHex(a2[0], a2[1], a2[2]) : '#888888'; }
    var fab = D.querySelector('.ibx-fab'); if (fab) styleFab(fab);
  }
  function toHexSafe(css) { var r = rgbOf(css); return r ? toHex(r[0], r[1], r[2]) : '#888888'; }
  function open() {
    if (dlg) { try { if (!dlg.open) dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } return; }
    try { localStorage.setItem('ibx-fab', '1'); } catch (e) { /* ignore */ }
    try {
      dlg = build(); D.body.appendChild(dlg); paintDialog();
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else { dlg.classList.add('ibx-fallback'); dlg.setAttribute('open', ''); }
      var cur = ui.tiles[P.t || '*']; if (cur) cur.focus();
    } catch (e) {
      window.__IBX_PICKER_ERROR = String(e && (e.stack || e.message) || e);
      // Minimal independent fallback: the theme list remains usable even if a
      // browser/WebView cannot render the enhanced dialog or a UI primitive fails.
      try {
        if (!dlg) {
          dlg = D.createElement('div'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
          dlg.style.cssText = 'position:fixed;inset:8vh 10px 8vh;z-index:2147483647;overflow:auto;padding:16px;border-radius:18px;background:#171923;color:#fff;border:1px solid #667;box-shadow:0 20px 60px #0009;font:14px system-ui';
          var head = D.createElement('div'); head.style.cssText='display:flex;justify-content:space-between;align-items:center;font-size:18px;font-weight:700;margin-bottom:14px';
          head.textContent='Global appearance'; var close = D.createElement('button'); close.textContent='Done'; close.style.cssText='padding:8px 14px;border-radius:10px;background:#fff;color:#111'; close.onclick=function(){dlg.remove();dlg=null;ui=null;}; head.appendChild(close); dlg.appendChild(head);
          var grid = D.createElement('div'); grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px';
          REG.forEach(function(r){var b=D.createElement('button');b.textContent=r.label;b.style.cssText='min-height:54px;padding:10px;border:1px solid #667;border-radius:12px;background:#252a38;color:#fff;text-align:left';b.onclick=function(){commit({t:r.id});};grid.appendChild(b);});
          dlg.appendChild(grid); D.body.appendChild(dlg);
        } else {
          dlg.style.cssText='position:fixed;inset:8vh 10px 8vh;z-index:2147483647;display:flex;flex-direction:column;overflow:auto;margin:0;padding:12px;background:#171923;color:#fff;border:1px solid #667;border-radius:18px;max-width:calc(100vw - 20px);max-height:84vh';
          dlg.setAttribute('open', '');
        }
      } catch (fallbackError) { window.__IBX_PICKER_ERROR += ' | fallback: ' + String(fallbackError); }
    }
  }

  /* ------------------------------------------------------------------ entry points */
  function styleFab(f) {
    var c = colors(), pr = rgbOf(c.panel) || [17, 17, 17], ir = rgbOf(c.ink) || [240, 240, 240];
    f.style.setProperty('--ibx-p-bg', 'rgb(' + pr.join(',') + ')'); f.style.setProperty('--ibx-p-fg', 'rgb(' + ir.join(',') + ')');
    f.style.setProperty('--ibx-p-line', 'rgba(' + ir.join(',') + ',.22)');
  }
  /* Apps without a theme button of their own get a small one - but only once a choice exists
     (made in any ibhax app) or the picker was opened via Alt+Shift+T / ?ibx=open. A visitor who
     never touched the selector sees the app exactly as designed. */
  function ensureFab() {
    if (!C.fab || NOFAB || !D.body || D.querySelector('.ibx-fab')) return;
    var wanted = !!C.fabAlways || Object.keys(P).length > 0;
    try { wanted = wanted || localStorage.getItem('ibx-fab') === '1'; } catch (e) { /* ignore */ }
    if (!wanted) return;
    var f = el('button', 'ibx-fab'); f.type = 'button'; f.innerHTML = ICON;
    f.setAttribute('aria-label', 'Appearance: theme and background'); f.title = 'Appearance';
    f.onclick = open; styleFab(f); D.body.appendChild(f);
  }
  function wire() {
    if (C.tog && C.tog.length) {
      D.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest(C.tog.join(',')) : null;
        if (t) { e.preventDefault(); e.stopImmediatePropagation(); open(); }
      }, true);
      // Also bind the actual control directly: this keeps the picker reachable
      // if an app shell changes event propagation or replaces its header markup.
      var controls = D.querySelectorAll(C.tog.join(','));
      Array.prototype.forEach.call(controls, function (t) {
        t.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation(); open();
        });
        t.setAttribute('aria-label', 'Open global appearance selector');
        t.title = 'Global appearance · themes, backgrounds and accents';
      });
    }
    ensureFab();
    try { if (/[?&]ibx=open\b/.test(location.search)) open(); } catch (e) { /* ignore */ }
    D.addEventListener('keydown', function (e) {
      if (e.altKey && e.shiftKey && (e.key === 'T' || e.key === 't')) { e.preventDefault(); open(); }
    });
    if (window.UITheme) window.UITheme.pick = open;   // iChat's old dialog
  }
  function resync() {
    var n = read();
    if (JSON.stringify(n) !== JSON.stringify(P)) { apply(n); paintDialog(); }
  }

  /* boot: runs while <head> is parsed, before first paint */
  apply(read());
  var late = function () {
    if (effectiveBg(P)) apply(P);   // colours may not have been resolvable while <head> was still loading
    wire();
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', late); else late();
  window.addEventListener('storage', function (e) { if (e.key === LS || e.key === null) resync(); });
  window.addEventListener('focus', resync);
  D.addEventListener('visibilitychange', function () { if (!D.hidden) resync(); });
  window.addEventListener('nova:themechange', function () { var e = effectiveBg(P); if (e) paintLayer(e); });
  window.addEventListener('ll-theme-change', function () { var e = effectiveBg(P); if (e) paintLayer(e); });

  window.IBX = {
    app: APP, themes: REG, backgrounds: BGS, open: open, reset: reset,
    get: function () { return JSON.parse(JSON.stringify(P)); },
    set: function (patch) { commit(patch || {}); }
  };
})();
