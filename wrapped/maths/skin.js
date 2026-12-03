/* maths iceman × Afterglow — style transplant, not a redesign.
   app.js renders the app's own UI untouched; this file only adds light (fields),
   count-ups and accents to elements that already exist, after every render. */
(() => {
  'use strict';
  const app = document.getElementById('app');
  if (!app) return;
  document.documentElement.dataset.theme = 'dark';

  // one accent per screen, keyed by the route
  const ACCENT = { '': 'lilac', c: 'lime', how: 'coral', review: 'coral' };
  const UNIT_ACCENT = { number: 'coral', algebra: 'lilac', graphs: 'lime', geometry: 'lime', stats: 'coral' };
  const RAMP = { lilac: 'violet', lime: 'lime', coral: 'coral' };

  const set = (el, attrs) => { if (!el || el._skinned) return; el._skinned = 1; for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); };

  function decorate() {
    const route = (location.hash.replace(/^#\/?/, '').split('/')[0]) || '';
    const acc = ACCENT[route] || 'lilac';
    document.body.classList.remove('ag-accent-lilac', 'ag-accent-lime', 'ag-accent-coral');
    document.body.classList.add('ag-accent-' + acc);

    // hero: the title sits in a pool of light; the floating windows drift through it
    set(app.querySelector('.hero'), { 'data-ag-field': 'ripples', 'data-ag-field-ramp': 'violet', 'data-ag-field-amp': '.85', 'data-ag-field-bg': '#111111' });

    // section heads alternate accents, like screens in a story
    app.querySelectorAll('.section-head').forEach((h, i) => h.classList.add('ag-accent-' + ['lilac', 'lime', 'coral'][i % 3]));

    // chapter cards: accent follows the unit colour
    app.querySelectorAll('.ch-card').forEach(card => {
      const u = (card.getAttribute('style') || '').match(/--u-(\w+)/);
      const a = UNIT_ACCENT[u && u[1]] || 'lilac';
      card.classList.add('ag-accent-' + a);
    });

    // lesson slide header strip: light leak behind the title
    app.querySelectorAll('.slide-head').forEach((s, i) => set(s, { 'data-ag-field': 'corners', 'data-ag-field-ramp': RAMP[acc], 'data-ag-field-amp': '1.7', 'data-ag-field-seed': String(3 + i), 'data-ag-field-blur': '4', 'data-ag-field-bg': '#161616' }));

    // stats count up when they scroll in
    app.querySelectorAll('.stats b').forEach(b => { const n = b.textContent.replace(/,/g, ''); if (/^\d+$/.test(n) && n !== '0580' && !b.dataset.agCount) { b.dataset.agCount = n; b.textContent = '0'; } });

    // test score: the number becomes foil
    app.querySelectorAll('.big-score').forEach(b => b.classList.add('skin-foil'));

    window.Afterglow && Afterglow.init(app);
  }

  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; decorate(); }); })
    .observe(app, { childList: true, subtree: true });
  addEventListener('hashchange', () => requestAnimationFrame(decorate));
  decorate();
})();
