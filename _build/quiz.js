/* BCB sector pages: the step-by-step questionnaire (7.12.2026, Niv: "נהפוך את השאלון ... כמו שכתוב בדפי נחיתה").
 * client-landing-pages skill, stage 2 "Contact": one question per screen, answers are buttons, contact last.
 * The questions are the ones the client already approved on the old form: show → booth size → phone or email.
 * A visit with a personal link (?t=) is not asked for name and company again: the leads table has them.
 * A visit without one is asked name + company on the last step, or nobody would know who it was.
 *
 * make_build.py / make_plot.py copy this file to _build/ and _plot/. Edit it here, then re-run them.
 * The page mounts it:  LBQuiz.mount(formEl, opts)  and opens it from a CTA:  LBQuiz.go(formEl)
 *   opts.lang()          → 'he' | 'en'
 *   opts.shows()         → [{ k, name }] in date order (the sector's 2027 shows); "another show" is added here
 *   opts.preShow()       → the show the visitor already picked on the page, or null
 *   opts.onShow(k)       → tell the page a show was picked here (keeps the chooser in sync)
 *   opts.sizes           → [{ he, en, send }]; send = the exact value the alert always had (null = the visible label)
 *   opts.submitLabel     → { he, en }
 *   opts.onSent(fields)  → after a valid submit (the page reports it through LBT.submit and shows thanks)
 * Tracking (track.js, window.LBT): form_start on the first answer, form_step per answer with the words the
 * visitor saw (q + a), contact_view when the contact step opens. n8n turns a stop half way into a 🟠.
 */
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasToken = () => !!(new URLSearchParams(location.search).get('t') || '').replace(/[^A-Za-z0-9_-]/g, '');
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const track = (fn, ...a) => { try { if (window.LBT && window.LBT[fn]) window.LBT[fn](...a); } catch (e) { /* tracking never blocks the form */ } };

  const W = {
    he: { q1: 'באיזו תערוכה אתם?', q2: 'גודל ביתן משוער?', q3: 'איך מתן יחזור אליכם?', other: 'תערוכה אחרת', back: 'חזרה',
      name: 'שם', company: 'חברה', phone: 'טלפון', email: 'אימייל', note: 'טלפון או אימייל, אחד מהם מספיק.', step: (i, n) => `שאלה ${i} מתוך ${n}` },
    en: { q1: 'Which show are you at?', q2: 'Approx. booth size?', q3: 'How should Matan reach you?', other: 'Another show', back: 'Back',
      name: 'Name', company: 'Company', phone: 'Phone', email: 'Email', note: 'Phone or email, one is enough.', step: (i, n) => `Step ${i} of ${n}` },
  };

  function mount(form, o) {
    const L = () => (o.lang() === 'en' ? 'en' : 'he');
    const st = { i: 0, show: null, showText: '', size: null, sizeText: '', sizeSend: '', started: false };
    const known = hasToken();
    form.classList.add('quiz');
    form.setAttribute('novalidate', '');
    // keep the thank-you block the page already has; everything else is rebuilt here
    const thanks = form.querySelector('.thanks');
    [...form.children].forEach(c => { if (c !== thanks) c.remove(); });

    const top = el('div', 'q-top');
    const count = el('p', 'q-count'); count.setAttribute('aria-live', 'polite');
    const bar = el('div', 'q-bar'); const fill = el('i'); bar.appendChild(fill);
    const back = el('button', 'q-back'); back.type = 'button';
    top.append(count, back);
    const s1 = el('fieldset', 'q-step'), s2 = el('fieldset', 'q-step'), s3 = el('fieldset', 'q-step q-contact');
    const h1 = el('legend', 'q-q'), h2 = el('legend', 'q-q'), h3 = el('legend', 'q-q');
    const o1 = el('div', 'q-opts'), o2 = el('div', 'q-opts');
    s1.append(h1, o1); s2.append(h2, o2);
    const field = (name, type, ac) => {
      const lb = el('label'); const sp = el('span'); const inp = el('input');
      inp.name = name; inp.type = type; if (ac) inp.autocomplete = ac;
      if (type === 'tel' || type === 'email') inp.dir = 'ltr';
      if (type === 'tel') inp.inputMode = 'tel';
      lb.append(sp, inp); lb._t = sp; return lb;
    };
    const fName = known ? null : field('name', 'text', 'name');
    const fComp = known ? null : field('company', 'text', 'organization');
    const fPhone = field('phone', 'tel', 'tel'), fEmail = field('email', 'email', 'email');
    const note = el('p', 'q-note'); const send = el('button', 'q-send'); send.type = 'submit';
    const fields = el('div', 'q-fields');
    [fName, fComp, fPhone, fEmail].filter(Boolean).forEach(f => fields.appendChild(f));
    s3.append(h3, fields, note, send);
    const steps = [s1, s2, s3];
    form.insertBefore(top, thanks); form.insertBefore(bar, thanks);
    steps.forEach(s => form.insertBefore(s, thanks));

    function opt(text, on, picked) {
      const b = el('button', 'q-opt', text); b.type = 'button';
      b.setAttribute('aria-pressed', String(!!picked));
      b.addEventListener('click', on); return b;
    }
    function answer(step, q, a) {
      if (!st.started) { st.started = true; track('quizStart'); }
      track('quizStep', { step: String(step), q, a });
    }
    function render() {
      const w = W[L()];
      h1.textContent = w.q1; h2.textContent = w.q2; h3.textContent = w.q3;
      back.textContent = w.back; back.hidden = st.i === 0;
      count.textContent = w.step(st.i + 1, 3);
      fill.style.transform = `scaleX(${(st.i + 1) / 3})`;
      const pre = st.show || o.preShow() || null;
      o1.replaceChildren(...o.shows().map(s => opt(s.name + ' 2027', () => {
        st.show = s.k; st.showText = s.name + ' 2027'; answer(1, w.q1, st.showText);
        try { o.onShow && o.onShow(s.k); } catch (e) {}
        go(1);
      }, s.k === pre)), opt(w.other, () => { st.show = 'other'; st.showText = w.other; answer(1, w.q1, w.other); go(1); }, pre === 'other'));
      o2.replaceChildren(...o.sizes.map(z => opt(z[L()], () => {
        st.size = z; st.sizeText = z[L()]; st.sizeSend = z.send || z[L()]; answer(2, w.q2, z[L()]); go(2);
      }, st.size === z)));
      if (fName) fName._t.textContent = w.name;
      if (fComp) fComp._t.textContent = w.company;
      fPhone._t.textContent = w.phone; fEmail._t.textContent = w.email;
      note.textContent = w.note; send.textContent = o.submitLabel[L()];
      steps.forEach((s, k) => { s.hidden = k !== st.i; });
    }
    function go(i, focus = true) {
      st.i = i; render();
      if (i === 2) track('quizContact');
      if (!focus) return;
      const first = i === 2 ? (fName || fPhone).querySelector('input') : steps[i].querySelector('.q-opt[aria-pressed="true"]') || steps[i].querySelector('.q-opt');
      if (first) first.focus({ preventScroll: true });
    }
    back.addEventListener('click', () => go(Math.max(0, st.i - 1)));

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (st.i !== 2) return;
      form.querySelectorAll('.err').forEach(x => x.classList.remove('err'));
      const v = f => (f ? f.querySelector('input').value.trim() : '');
      const bad = [fName, fComp].filter(f => f && !v(f));
      const ph = v(fPhone), em = v(fEmail);
      if (!ph && !em) bad.push(fPhone);
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) bad.push(fEmail);
      if (bad.length) { bad.forEach(f => f.classList.add('err')); bad[0].querySelector('input').focus(); return; }
      o.onSent({ name: v(fName), company: v(fComp), show: st.showText, size: st.sizeSend, phone: ph, email: em, ui_lang: L() });
      form.classList.add('sent');
      if (thanks) thanks.focus();
    });
    document.addEventListener('bcb:lang', () => render());
    form._quiz = { render, go, st };
    render();
    return form._quiz;
  }

  // A CTA ("לדבר עם מתן") brings the visitor to the questionnaire and gives it one small shake so the eye finds it.
  function goTo(form, target) {
    const t = target || form;
    const y = t.getBoundingClientRect().top + scrollY - Math.max(70, innerHeight * .12);
    scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    let last = -1, still = 0;
    const tick = () => {
      if (Math.abs(scrollY - last) < 1) still++; else still = 0;
      last = scrollY;
      if (still < 4) return requestAnimationFrame(tick);
      form.classList.remove('q-nudge'); void form.offsetWidth; form.classList.add('q-nudge');
      setTimeout(() => form.classList.remove('q-nudge'), 1400);
      const f = form.querySelector('.q-step:not([hidden]) .q-opt');   // never an input: on a phone that opens the keyboard
      if (f) f.focus({ preventScroll: true });
    };
    requestAnimationFrame(tick);
  }

  window.LBQuiz = { mount, go: goTo };
})();
