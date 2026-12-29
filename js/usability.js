/* InduFix — λειτουργία δοκιμής ευχρηστίας (ενεργή μόνο με ?test στη διεύθυνση)
   Δίνει στον χρήστη 3 εργασίες, μετρά χρόνο και πατήματα, αναγνωρίζει την ολοκλήρωση
   και στο τέλος δείχνει τα αποτελέσματα για να σταλούν στον ερευνητή. */
(function () {
  'use strict';
  if (!/[?&]test\b/.test(location.search)) return;

  const KEY = 'indufix-usability';
  const TASKS = [
    {
      title: 'Αναζήτηση υπηρεσίας',
      text: 'Η εταιρεία σου σκέφτεται να κλείσει περιοδικό έλεγχο για τα μηχανήματα. Βρες τι περιλαμβάνει η προληπτική συντήρηση.',
      done: () => location.hash.startsWith('#/services') && !!document.querySelector('#svc-preventive.open')
    },
    {
      title: 'Αίτημα υποστήριξης',
      text: 'Ένας συμπιεστής αέρα στη μονάδα σταμάτησε και η παραγωγή έχει σταματήσει. Στείλε αίτημα υποστήριξης. Μπορείς να γράψεις ό,τι στοιχεία θέλεις, δεν στέλνονται πουθενά.',
      done: () => location.hash.startsWith('#/done')
    },
    {
      title: 'Διαδραστικός χάρτης',
      text: 'Βρες στον χάρτη το σημείο εξυπηρέτησης της Μεταμόρφωσης, δες τι ώρες είναι ανοιχτό και πάτησε το κουμπί για να στείλεις αίτημα σε αυτό το σημείο.',
      done: () => /point=metamorfosi/.test(location.hash)
    }
  ];
  const QUESTIONS = [
    'Πόσο εύκολη ήταν η πλοήγηση στην εφαρμογή;',
    'Πόσο εύκολη ήταν η χρήση του διαδραστικού χάρτη;',
    'Πόσο εύκολη ήταν η συμπλήρωση της φόρμας;',
    'Πόσο κατανοητές ήταν οι πληροφορίες και τα μηνύματα;'
  ];

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* χωρίς αποθήκευση */ } };
  let S = load() || { stage: 'intro', task: 0, results: [], answers: [], profile: {} };

  // ---------- Εμφάνιση ----------
  const css = document.createElement('style');
  css.textContent = `
    .ut-overlay{position:fixed;inset:0;z-index:5000;background:rgba(10,31,51,.92);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 16px}
    .ut-card{background:#fff;color:var(--c-text);border-radius:16px;max-width:440px;width:100%;padding:20px;box-shadow:0 8px 32px rgba(0,0,0,.3)}
    .ut-card h2{font-size:20px;margin:0 0 8px}.ut-card p{margin:0 0 12px}
    .ut-step{font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--c-accent-700);margin-bottom:6px}
    .ut-task{background:var(--c-primary-100);border-radius:12px;padding:14px;font-size:17px;line-height:1.45;margin:8px 0 16px}
    .ut-scale{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0 4px}
    .ut-scale button{min-height:48px;border-radius:10px;border:1.5px solid var(--c-border);background:#fff;font:700 17px var(--font);color:var(--c-primary)}
    .ut-scale button.on{background:var(--c-primary);color:#fff;border-color:var(--c-primary)}
    .ut-ends{display:flex;justify-content:space-between;font-size:12px;color:var(--c-muted);margin-bottom:14px}
    .ut-card textarea{width:100%;min-height:70px;margin:4px 0 14px}
    .ut-card .btn+.btn{margin-top:8px}
    .ut-q{font-weight:500;margin:10px 0 2px}
    .ut-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 16px}
    .ut-seg button{min-height:48px;border-radius:10px;border:1.5px solid var(--c-border);background:#fff;font:500 15px var(--font)}
    .ut-seg button.on{background:var(--c-primary);color:#fff;border-color:var(--c-primary)}
    .ut-bar{position:fixed;left:50%;transform:translateX(-50%);top:56px;width:100%;max-width:480px;z-index:4000;background:var(--c-accent-100);border-bottom:2px solid var(--c-accent);padding:8px 12px;display:flex;gap:8px;align-items:center;font-size:13px}
    .ut-bar span{flex:1;line-height:1.3}
    .ut-bar button{border:0;background:none;color:var(--c-accent-700);font:700 13px var(--font);min-height:40px;padding:0 6px}
    .ut-result{white-space:pre-wrap;font:13px/1.45 ui-monospace,Consolas,monospace;background:var(--c-bg);border-radius:10px;padding:12px;max-height:240px;overflow:auto;margin-bottom:14px}
  `;
  document.head.appendChild(css);

  const overlay = document.createElement('div');
  overlay.className = 'ut-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  const show = html => { overlay.innerHTML = `<div class="ut-card">${html}</div>`; if (!overlay.isConnected) document.body.appendChild(overlay); overlay.scrollTop = 0; };
  const hide = () => overlay.remove();

  const scale = (name, low, high) => `
    <div class="ut-scale" data-name="${name}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
    <div class="ut-ends"><span>1 = ${low}</span><span>5 = ${high}</span></div>`;
  const bindScales = () => overlay.querySelectorAll('.ut-scale').forEach(sc => sc.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    sc.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    sc.dataset.value = b.dataset.v;
  }));
  const valueOf = name => { const sc = overlay.querySelector(`.ut-scale[data-name="${name}"]`); return sc && sc.dataset.value ? Number(sc.dataset.value) : null; };

  // ---------- Ροή ----------
  function startTask(i) {
    try { localStorage.removeItem('indufix-draft'); } catch (e) { /* τίποτα */ }
    S.stage = 'running'; S.task = i; S.current = { start: Date.now(), taps: 0, screens: [], submitErrors: 0, errorFields: [], markerTaps: 0, listTaps: 0 };
    save(S);
    location.href = location.pathname + '?test#/home';
    location.reload();
  }

  function intro() {
    show(`
      <div class="ut-step">Δοκιμή ευχρηστίας</div>
      <h2>Ευχαριστώ που βοηθάς!</h2>
      <p>Θα σου δώσω <strong>3 μικρές εργασίες</strong> σε μια εφαρμογή συντήρησης βιομηχανικού εξοπλισμού. Θέλει περίπου 5 λεπτά.</p>
      <p>Δοκιμάζουμε την εφαρμογή, όχι εσένα. Δεν υπάρχει λάθος. Κάνε ό,τι θα έκανες κανονικά, χωρίς βιασύνη.</p>
      <p class="ut-q">Δουλεύεις ή έχεις δουλέψει σε τεχνικό ή βιομηχανικό χώρο;</p>
      <div class="ut-seg" data-name="tech"><button type="button" data-v="Ναι">Ναι</button><button type="button" data-v="Όχι">Όχι</button></div>
      <button class="btn btn-accent btn-block btn-lg" id="utGo">Ξεκίνα</button>`);
    const seg = overlay.querySelector('.ut-seg');
    seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); seg.dataset.value = b.dataset.v; });
    overlay.querySelector('#utGo').onclick = () => {
      S.profile = { tech: seg.dataset.value || '—', device: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Άλλη συσκευή', width: window.innerWidth, date: new Date().toLocaleString('el-GR', { hourCycle: 'h23' }) };
      S.stage = 'brief'; S.task = 0; save(S); brief();
    };
  }

  function brief() {
    const t = TASKS[S.task];
    show(`
      <div class="ut-step">Εργασία ${S.task + 1} από 3</div>
      <h2>${t.title}</h2>
      <div class="ut-task">${t.text}</div>
      <p>Όταν πατήσεις «Ξεκίνα», η εφαρμογή ανοίγει στην αρχική σελίδα. Η εργασία θα κλείσει μόνη της μόλις τα καταφέρεις.</p>
      <button class="btn btn-accent btn-block btn-lg" id="utGo">Ξεκίνα την εργασία</button>`);
    overlay.querySelector('#utGo').onclick = () => startTask(S.task);
  }

  function running() {
    const t = TASKS[S.task];
    document.body.classList.add('ut-running');
    const bar = document.createElement('div');
    bar.className = 'ut-bar';
    bar.innerHTML = `<span><strong>Εργασία ${S.task + 1}/3:</strong> ${t.text}</span><button type="button" id="utGiveUp">Δεν τα κατάφερα</button>`;
    document.body.appendChild(bar);
    const main = document.getElementById('main');
    const fit = () => { main.style.paddingTop = (56 + bar.offsetHeight) + 'px'; };
    fit();
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(bar); else window.addEventListener('load', fit);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    const C = S.current;
    const note = () => { const h = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'home'; if (C.screens[C.screens.length - 1] !== h) C.screens.push(h); save(S); };
    note();
    window.addEventListener('hashchange', note);
    document.addEventListener('click', e => {
      if (bar.contains(e.target)) return;
      C.taps++;
      if (e.target.closest('.leaflet-marker-icon')) C.markerTaps++;
      if (e.target.closest('.point-card')) C.listTaps++;
      save(S);
    }, true);
    const form = document.getElementById('requestForm');
    form.addEventListener('submit', () => setTimeout(() => {
      const invalid = [...form.querySelectorAll('.field.invalid')].map(f => (f.querySelector('label, .label') || {}).textContent || '').map(s => s.replace('*', '').trim());
      if (invalid.length) { C.submitErrors++; invalid.forEach(n => { if (!C.errorFields.includes(n)) C.errorFields.push(n); }); }
      const p = form.querySelector('input[name="priority"]:checked');
      if (p) C.priority = p.nextElementSibling.textContent.trim();
      save(S);
    }, 0), true);

    const finish = success => {
      clearInterval(timer);
      if (ro) ro.disconnect();
      bar.remove();
      main.style.paddingTop = '';
      document.body.classList.remove('ut-running');
      S.results[S.task] = { success, seconds: Math.round((Date.now() - C.start) / 1000), taps: C.taps, screens: C.screens.join(' → '), submitErrors: C.submitErrors, errorFields: C.errorFields, priority: C.priority || '', markerTaps: C.markerTaps, listTaps: C.listTaps };
      S.stage = 'rate'; save(S);
      setTimeout(rate, success ? 700 : 0);
    };
    bar.querySelector('#utGiveUp').onclick = () => finish(false);
    const timer = setInterval(() => { if (t.done()) finish(true); }, 300);
  }

  function rate() {
    const r = S.results[S.task];
    show(`
      <div class="ut-step">Εργασία ${S.task + 1} από 3</div>
      <h2>${r.success ? 'Τα κατάφερες ✓' : 'Εντάξει, προχωράμε'}</h2>
      <p class="ut-q">Πόσο εύκολο ήταν;</p>
      ${scale('ease', 'πολύ δύσκολο', 'πολύ εύκολο')}
      <p class="ut-q">Τι σε δυσκόλεψε ή τι περίμενες να γίνει; (προαιρετικό)</p>
      <textarea id="utNote" rows="3"></textarea>
      <button class="btn btn-accent btn-block btn-lg" id="utNext">Συνέχεια</button>`);
    bindScales();
    overlay.querySelector('#utNext').onclick = () => {
      r.ease = valueOf('ease');
      r.note = overlay.querySelector('#utNote').value.trim();
      if (S.task < TASKS.length - 1) { S.task++; S.stage = 'brief'; save(S); brief(); }
      else { S.stage = 'questions'; save(S); questions(); }
    };
  }

  function questions() {
    show(`
      <div class="ut-step">Τελευταίο βήμα</div>
      <h2>Τέσσερις γρήγορες ερωτήσεις</h2>
      ${QUESTIONS.map((q, i) => `<p class="ut-q">${i + 1}. ${q}</p>${scale('q' + i, 'πολύ δύσκολο', 'πολύ εύκολο')}`).join('')}
      <p class="ut-q">Κάτι άλλο που θες να πεις; (προαιρετικό)</p>
      <textarea id="utComment" rows="3"></textarea>
      <button class="btn btn-accent btn-block btn-lg" id="utNext">Τέλος</button>`);
    bindScales();
    overlay.querySelector('#utNext').onclick = () => {
      S.answers = QUESTIONS.map((_, i) => valueOf('q' + i));
      S.comment = overlay.querySelector('#utComment').value.trim();
      S.stage = 'done'; save(S); done();
    };
  }

  function report() {
    const P = S.profile, L = [];
    L.push('ΔΟΚΙΜΗ InduFix');
    L.push(`Ημερομηνία: ${P.date} · Τεχνικός χώρος: ${P.tech} · Συσκευή: ${P.device} (${P.width}px)`);
    S.results.forEach((r, i) => {
      L.push('');
      L.push(`Ε${i + 1} ${TASKS[i].title}: ${r.success ? 'Ολοκληρώθηκε' : 'ΔΕΝ ολοκληρώθηκε'} σε ${r.seconds} s, ${r.taps} πατήματα, ευκολία ${r.ease ?? '—'}/5`);
      L.push(`   Οθόνες: ${r.screens}`);
      if (i === 1) L.push(`   Υποβολές με λάθη: ${r.submitErrors}${r.errorFields.length ? ' (' + r.errorFields.join(', ') + ')' : ''} · Προτεραιότητα: ${r.priority || '—'}`);
      if (i === 2) L.push(`   Πατήματα σε δείκτες χάρτη: ${r.markerTaps} · σε κάρτες λίστας: ${r.listTaps}`);
      if (r.note) L.push(`   Σχόλιο: «${r.note}»`);
    });
    L.push('');
    L.push('Ερωτηματολόγιο (1–5): ' + QUESTIONS.map((q, i) => `${['Πλοήγηση', 'Χάρτης', 'Φόρμα', 'Κατανόηση'][i]} ${S.answers[i] ?? '—'}`).join(' · '));
    if (S.comment) L.push(`Σχόλιο: «${S.comment}»`);
    return L.join('\n');
  }

  function done() {
    const text = report();
    show(`
      <div class="ut-step">Ολοκληρώθηκε</div>
      <h2>Σε ευχαριστώ πολύ!</h2>
      <p>Στείλε τα παρακάτω αποτελέσματα σε αυτόν που σου έδωσε τον σύνδεσμο.</p>
      <div class="ut-result" id="utText"></div>
      <button class="btn btn-accent btn-block btn-lg" id="utShare">Αποστολή αποτελεσμάτων</button>
      <button class="btn btn-ghost btn-block" id="utCopy">Αντιγραφή</button>
      <button class="btn btn-ghost btn-block" id="utRestart">Νέα δοκιμή (άλλο άτομο)</button>`);
    overlay.querySelector('#utText').textContent = text;
    const copy = async () => {
      try { await navigator.clipboard.writeText(text); overlay.querySelector('#utCopy').textContent = 'Αντιγράφηκε ✓'; }
      catch (e) { const range = document.createRange(); range.selectNodeContents(overlay.querySelector('#utText')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); }
    };
    overlay.querySelector('#utShare').onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: 'Αποτελέσματα δοκιμής InduFix', text }); return; } catch (e) { /* ακυρώθηκε */ } }
      copy();
    };
    overlay.querySelector('#utCopy').onclick = copy;
    overlay.querySelector('#utRestart').onclick = () => { try { localStorage.removeItem(KEY); } catch (e) { /* τίποτα */ } location.href = location.pathname + '?test#/home'; location.reload(); };
  }

  const go = { intro, brief, running, rate, questions, done }[S.stage] || intro;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
