/* InduFix — λογική εφαρμογής (πλοήγηση, φόρμα, χάρτης) */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const ICONS = {
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2 2 4-4"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.4 2.4-2.3-.5-.5-2.3z"/></svg>',
    gauge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><circle cx="12" cy="18" r="1.3"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>'
  };

  const serviceById = id => SERVICES.find(s => s.id === id);
  const pointById = id => POINTS.find(p => p.id === id);

  /* ======================================================
     Περιεχόμενο οθονών
     ====================================================== */
  function renderHome() {
    $('#homeServices').innerHTML = SERVICES.map(s => `
      <a class="tile" href="#/services?open=${s.id}">
        <span class="tile-icon">${ICONS[s.icon]}</span>
        <span class="tile-text"><strong>${s.title}</strong><span>${s.short}</span></span>
        ${ICONS.chev}
      </a>`).join('');
  }

  function renderServices() {
    $('#serviceList').innerHTML = SERVICES.map(s => `
      <div class="acc-item" id="svc-${s.id}">
        <button class="acc-head" aria-expanded="false" aria-controls="svc-body-${s.id}" data-id="${s.id}">
          <span class="acc-icon">${ICONS[s.icon]}</span>
          <span class="tile-text"><strong>${s.title}</strong><span>${s.short}</span></span>
          ${ICONS.chev}
        </button>
        <div class="acc-body" id="svc-body-${s.id}" hidden>
          <p>${s.description}</p>
          <h4>Περιλαμβάνει</h4>
          <ul>${s.includes.map(i => `<li>${i}</li>`).join('')}</ul>
          <span class="badge">${ICONS.clock}${s.response}</span>
          <a class="btn btn-accent btn-block" href="#/request?service=${s.id}">Αίτημα για αυτή την υπηρεσία</a>
        </div>
      </div>`).join('');

    $$('.acc-head').forEach(btn => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      setAccordion(btn.dataset.id, !open);
    }));
  }

  function setAccordion(id, open) {
    const item = $('#svc-' + id);
    if (!item) return;
    item.classList.toggle('open', open);
    $('.acc-head', item).setAttribute('aria-expanded', String(open));
    $('.acc-body', item).hidden = !open;
  }

  function fillFormOptions() {
    $('#service').insertAdjacentHTML('beforeend',
      SERVICES.map(s => `<option value="${s.id}">${s.title}</option>`).join(''));
    $('#equipment').insertAdjacentHTML('beforeend',
      EQUIPMENT.map(e => `<option>${e}</option>`).join(''));
    $('#point').insertAdjacentHTML('beforeend',
      POINTS.map(p => `<option value="${p.id}">${p.name}</option>`).join(''));
  }

  /* ======================================================
     Πλοήγηση (hash router)
     ====================================================== */
  const VIEWS = ['home', 'services', 'request', 'done', 'map'];
  const stack = [];
  let lastSubmission = null;

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const name = VIEWS.includes(path) ? path : 'home';
    return { name, params: new URLSearchParams(query || ''), key: raw || 'home' };
  }

  function route() {
    const r = parseHash();

    // Η επιβεβαίωση εμφανίζεται μόνο μετά από υποβολή
    if (r.name === 'done' && !lastSubmission) { location.replace('#/home'); return; }

    // Ιστορικό για το κουμπί «Επιστροφή»
    if (stack.length > 1 && stack[stack.length - 2] === r.key) stack.pop();
    else if (stack[stack.length - 1] !== r.key) stack.push(r.key);

    VIEWS.forEach(v => { $('#view-' + v).hidden = v !== r.name; });
    const view = $('#view-' + r.name);

    const isHome = r.name === 'home';
    $('#backBtn').hidden = isHome;
    $('#brand').hidden = !isHome;
    $('#pageTitle').hidden = isHome;
    $('#pageTitle').textContent = view.dataset.title;
    $('.topbar').classList.toggle('has-back', !isHome);
    document.title = (isHome ? '' : view.dataset.title + ' — ') + 'InduFix';

    const navKey = r.name === 'done' ? 'request' : r.name;
    $$('.bottom-nav a').forEach(a => {
      if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    window.scrollTo(0, 0);
    $('#main').focus({ preventScroll: true });

    if (r.name === 'services') onServices(r.params);
    if (r.name === 'request') onRequest(r.params);
    if (r.name === 'map') onMap();
  }

  function goBack() {
    if (stack.length > 1) history.back();
    else location.hash = '#/home';
  }

  function onServices(params) {
    const id = params.get('open');
    if (id && serviceById(id)) {
      SERVICES.forEach(s => setAccordion(s.id, s.id === id));
      requestAnimationFrame(() => $('#svc-' + id).scrollIntoView({ block: 'start', behavior: 'smooth' }));
    }
  }

  function onRequest(params) {
    const svc = params.get('service');
    const pt = params.get('point');
    if (svc && serviceById(svc)) $('#service').value = svc;
    if (pt && pointById(pt)) {
      $('#point').value = pt;
      toast('Επιλέχθηκε σημείο: ' + pointById(pt).name);
    }
  }

  /* ======================================================
     Φόρμα αιτήματος — έλεγχος πεδίων
     ====================================================== */
  const form = $('#requestForm');

  const RULES = {
    equipment: v => v ? '' : 'Επιλέξτε τύπο εξοπλισμού.',
    description: v => {
      const n = v.trim().length;
      if (!n) return 'Περιγράψτε το πρόβλημα.';
      if (n < 20) return `Η περιγραφή είναι σύντομη (${n}/20 χαρακτήρες).`;
      return '';
    },
    priority: () => form.priority.value ? '' : 'Επιλέξτε προτεραιότητα.',
    fullname: v => {
      const t = v.trim();
      if (!t) return 'Συμπληρώστε το ονοματεπώνυμό σας.';
      if (t.length < 3) return 'Το ονοματεπώνυμο είναι πολύ σύντομο.';
      return '';
    },
    phone: v => {
      const d = v.replace(/[\s\-().]/g, '').replace(/^(\+30|0030)/, '');
      if (!d) return 'Συμπληρώστε τηλέφωνο επικοινωνίας.';
      if (!/^[26]\d{9}$/.test(d)) return 'Το τηλέφωνο πρέπει να έχει 10 ψηφία (π.χ. 6912345678).';
      return '';
    },
    email: v => {
      const t = v.trim();
      if (!t) return 'Συμπληρώστε email.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return 'Μη έγκυρο email (π.χ. tech@etaireia.gr).';
      return '';
    }
  };

  const LABELS = {
    equipment: 'Τύπος εξοπλισμού', description: 'Περιγραφή προβλήματος', priority: 'Προτεραιότητα',
    fullname: 'Ονοματεπώνυμο', phone: 'Τηλέφωνο', email: 'Email'
  };

  function validateField(name) {
    const el = form.elements[name];
    const value = el && el.value !== undefined ? el.value : '';
    const msg = RULES[name](value);
    const field = (name === 'priority' ? $('.segmented') : form.elements[name]).closest('.field');
    field.classList.toggle('invalid', !!msg);
    field.classList.toggle('valid', !msg && name !== 'priority');
    $('#' + name + '-err').textContent = msg;
    if (name !== 'priority') form.elements[name].setAttribute('aria-invalid', String(!!msg));
    return msg;
  }

  // Έλεγχος όταν ο χρήστης φεύγει από το πεδίο και ζωντανή διόρθωση μετά
  Object.keys(RULES).filter(n => n !== 'priority').forEach(name => {
    const el = form.elements[name];
    el.addEventListener('blur', () => { if (el.value || el.dataset.touched) { el.dataset.touched = '1'; validateField(name); } });
    el.addEventListener('change', () => { el.dataset.touched = '1'; validateField(name); });
    el.addEventListener('input', () => { if (el.closest('.field').classList.contains('invalid')) validateField(name); });
  });

  // Μετρητής χαρακτήρων
  const desc = $('#description');
  const updateCounter = () => { $('#descCounter').textContent = `${desc.value.length}/500`; };
  desc.addEventListener('input', updateCounter);

  // Προτεραιότητα: χωρίς προεπιλογή, με τις περιγραφές όλων των επιπέδων ορατές
  const updatePriorityHint = () => {
    $$('#priorityLegend li').forEach(li => li.classList.toggle('active', li.dataset.p === form.priority.value));
  };
  $$('input[name="priority"]').forEach(r => r.addEventListener('change', () => {
    updatePriorityHint();
    if ($('.segmented').closest('.field').classList.contains('invalid')) validateField('priority');
  }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const errors = Object.keys(RULES)
      .map(name => ({ name, msg: validateField(name) }))
      .filter(x => x.msg);

    const summary = $('#errorSummary');
    if (errors.length) {
      $('#errorList').innerHTML = errors
        .map(x => `<li><a href="#" data-focus="${x.name === 'priority' ? 'p-med' : x.name}">${LABELS[x.name]}</a>: ${x.msg}</li>`)
        .join('');
      summary.hidden = false;
      // Μετάβαση στο πρώτο πεδίο με λάθος· η λίστα στην κορυφή δείχνει όλα τα λάθη μαζί
      const first = document.getElementById(errors[0].name === 'priority' ? 'p-med' : errors[0].name);
      first.scrollIntoView({ block: 'center', behavior: 'smooth' });
      first.focus({ preventScroll: true });
      return;
    }
    summary.hidden = true;
    simulateSubmit();
  });

  $('#errorList').addEventListener('click', e => {
    const a = e.target.closest('a[data-focus]');
    if (!a) return;
    e.preventDefault();
    const el = document.getElementById(a.dataset.focus);
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
  });

  // Προσομοίωση υποβολής — δεν στέλνεται τίποτα σε διακομιστή
  function simulateSubmit() {
    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.classList.add('loading');
    $('.btn-label', btn).textContent = 'Αποστολή…';

    const data = Object.fromEntries(new FormData(form).entries());

    setTimeout(() => {
      const now = new Date();
      const ymd = now.toISOString().slice(2, 10).replace(/-/g, '');
      lastSubmission = { ...data, ticket: `IF-${ymd}-${Math.floor(1000 + Math.random() * 9000)}` };

      btn.disabled = false;
      btn.classList.remove('loading');
      $('.btn-label', btn).textContent = 'Υποβολή αιτήματος';

      lastSubmission.time = now.toLocaleString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      renderDone(lastSubmission);
      resetForm();
      clearDraft();
      location.replace('#/done');
    }, 1200);
  }

  function renderDone(d) {
    const response = {
      low: 'για να προγραμματίσουμε επίσκεψη',
      medium: 'μέσα στην ημέρα',
      high: 'μέσα σε 24 ώρες',
      critical: 'άμεσα — ένα κλιμάκιο ετοιμάζεται'
    }[d.priority];

    $('#ticketNo').textContent = d.ticket;
    $('#doneText').textContent = `Ένας τεχνικός θα σας καλέσει στο ${d.phone.trim()} ${response}.`;

    const rows = [
      ['Υπηρεσία', d.service ? serviceById(d.service).title : 'Θα εκτιμηθεί από τεχνικό'],
      ['Εξοπλισμός', d.equipment],
      ['Προτεραιότητα', PRIORITIES[d.priority].label],
      ['Σημείο', d.point ? pointById(d.point).name : 'Αυτόματη ανάθεση'],
      ...(d.errorCode && d.errorCode.trim() ? [['Κωδικός σφάλματος', d.errorCode.trim()]] : []),
      ['Καταχώριση', d.time]
    ];
    $('#summary').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join('');
  }

  function resetForm() {
    form.reset();
    $$('.field', form).forEach(f => f.classList.remove('invalid', 'valid'));
    $$('[data-touched]', form).forEach(el => delete el.dataset.touched);
    $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));
    $$('.field-error', form).forEach(el => { el.textContent = ''; });
    $('#errorSummary').hidden = true;
    updateCounter();
    updatePriorityHint();
  }

  // Αυτόματη αποθήκευση πρόχειρου στη συσκευή (localStorage), ώστε να μη χάνονται τα στοιχεία
  const DRAFT_KEY = 'indufix-draft';
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(new FormData(form).entries()))); } catch (e) { /* χωρίς αποθήκευση */ }
  }
  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* τίποτα */ }
  }
  function loadDraft() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { d = null; }
    if (!d) return;
    Object.entries(d).forEach(([name, value]) => {
      const el = form.elements[name];
      if (!el) return;
      if (name === 'priority') { const r = form.querySelector(`input[name="priority"][value="${value}"]`); if (r) r.checked = true; }
      else el.value = value;
    });
    updateCounter();
    updatePriorityHint();
  }
  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);
  $('#newRequest').addEventListener('click', clearDraft);

  /* ======================================================
     Διαδραστικός χάρτης — Leaflet + OpenStreetMap
     ====================================================== */
  let map = null;
  const markers = {};

  function onMap() {
    if (!map) initMap();
    // Ο χάρτης ήταν κρυφός — επανυπολογισμός διαστάσεων
    setTimeout(() => map.invalidateSize(), 50);
  }

  function initMap() {
    if (typeof L === 'undefined') {
      $('#map').innerHTML = '<p class="content">Ο χάρτης δεν φορτώθηκε. Ελέγξτε τη σύνδεση στο διαδίκτυο.</p>';
      return;
    }

    map = L.map('map', { zoomControl: true, scrollWheelZoom: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    POINTS.forEach((p, i) => {
      const icon = L.divIcon({
        className: 'pin',
        html: `<div class="pin-inner"><span>${i + 1}</span></div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 48],
        popupAnchor: [0, -46]
      });
      const m = L.marker(p.coords, { icon, title: p.name, alt: p.name, riseOnHover: true })
        .addTo(map)
        .bindPopup(popupHtml(p), { maxWidth: 280, autoPanPadding: [16, 72] })
        .bindTooltip(p.name.replace('InduFix ', ''), { permanent: true, direction: 'right', offset: [4, -26], className: 'pin-label' });
      m.on('popupopen', () => setActivePoint(p.id));
      m.on('popupclose', () => setActivePoint(null));
      markers[p.id] = m;
    });

    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    map.fitBounds(L.latLngBounds(POINTS.map(p => p.coords)), { paddingTopLeft: [40, 64], paddingBottomRight: [40, 40] });

    $('#pointList').innerHTML = POINTS.map((p, i) => `
      <li>
        <button class="point-card" data-id="${p.id}">
          <span class="point-num">${i + 1}</span>
          <span class="tile-text"><strong>${p.name}</strong><span>${p.area}</span><span class="point-hours">${p.hours}</span></span>
          ${ICONS.chev}
        </button>
      </li>`).join('');

    $$('.point-card').forEach(btn => btn.addEventListener('click', () => {
      const p = pointById(btn.dataset.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      map.flyTo(p.coords, 14, { duration: 0.6 });
      map.once('moveend', () => markers[p.id].openPopup());
    }));
  }

  function popupHtml(p) {
    const chips = p.services.map(id => `<span class="chip">${serviceById(id).title}</span>`).join('');
    return `
      <div class="popup">
        <h3>${p.name}</h3>
        <p class="area">${p.area}</p>
        <p class="row">${ICONS.pin}<span>${p.address}</span></p>
        <p class="row">${ICONS.clock}<span>${p.hours}</span></p>
        <p class="row">${ICONS.phone}<a class="tel" href="tel:${p.phone.replace(/\s/g, '')}">${p.phone}</a></p>
        <div class="chips">${chips}</div>
        <a class="btn btn-accent btn-sm" href="#/request?point=${p.id}">Αίτημα σε αυτό το σημείο</a>
      </div>`;
  }

  function setActivePoint(id) {
    Object.entries(markers).forEach(([pid, m]) => {
      const el = m.getElement();
      if (el) el.classList.toggle('active', pid === id);
    });
    $$('.point-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
  }

  /* ======================================================
     Βοηθητικά
     ====================================================== */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ======================================================
     Εκκίνηση
     ====================================================== */
  renderHome();
  renderServices();
  fillFormOptions();
  updatePriorityHint();
  loadDraft();
  $('#backBtn').addEventListener('click', goBack);
  $('#newRequest').addEventListener('click', resetForm);
  window.addEventListener('hashchange', route);
  if (!location.hash) history.replaceState(null, '', '#/home');
  route();
})();
