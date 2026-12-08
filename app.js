// Quiz logic: consent -> demographics -> instructions -> 15 questions -> final questions -> debrief.
//
// Each question is one page:
//   1. participant answers + rates confidence  (AI not visible yet)
//   2. AI suggestion appears below (answer only, or answer + explanation)
//   3. participant gives a final answer (keep or change) + confidence
// One row per question is sent to the Google Sheet as soon as it is answered.
//
// URL options (for testing):
//   ?v=1|2|3   force a version          ?debug   show condition + allow CSV download
//   ?reset     clear this browser's saved progress
(() => {
  'use strict';

  const CFG = Object.assign(
    { SCRIPT_URL: '', SHUFFLE: true, AI_DELAY_MS: 1200, STUDY_TITLE: 'Study', COURSE: '', CONTACT: 'the study team' },
    window.QUIZ_CONFIG || {}
  );
  const QUESTIONS = window.QUESTIONS;
  const VERSIONS = window.VERSIONS;
  const byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
  const LETTERS = 'abcdefghij';
  const KEYS = { state: 'aiquiz_state_v1', queue: 'aiquiz_queue_v1', log: 'aiquiz_log_v1', done: 'aiquiz_done_v1' };

  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has('debug');

  // ---------- helpers ----------
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode etc. */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  if (params.has('reset')) Object.values(KEYS).forEach(k => store.del(k));

  const $ = sel => app.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  const letter = i => LETTERS[i];
  const picked = name => { const el = app.querySelector(`input[name="${name}"]:checked`); return el ? Number(el.value) : null; };
  const showErr = (id, msg) => { const el = $('#' + id); el.textContent = msg; el.hidden = false; };
  function shuffle(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }

  let state = store.get(KEYS.state);
  let queue = store.get(KEYS.queue) || [];
  const log = store.get(KEYS.log) || { responses: [], participant: null };
  const saveState = () => store.set(KEYS.state, state);

  // ---------- saving to Google Sheets ----------
  let flushing = false;
  let retryTimer = null;

  function enqueue(kind, data) {
    queue.push({ kind, data });
    store.set(KEYS.queue, queue);
    if (kind === 'response') log.responses.push(data); else log.participant = data;
    store.set(KEYS.log, log);
    flush();
  }

  async function flush() {
    if (!CFG.SCRIPT_URL || flushing) return;
    flushing = true;
    try {
      while (queue.length) {
        // text/plain avoids a CORS preflight, which Apps Script does not support.
        const res = await fetch(CFG.SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(queue[0]),
        });
        const j = await res.json();
        if (!j.ok) throw new Error(j.error || 'save failed');
        queue.shift();
        store.set(KEYS.queue, queue);
      }
    } catch (e) {
      console.warn('Saving failed, retrying in 5 s', e);
      clearTimeout(retryTimer);
      retryTimer = setTimeout(flush, 5000);
    } finally {
      flushing = false;
    }
  }

  // ---------- version assignment ----------
  async function assignVersion(pid) {
    const forced = Number(params.get('v'));
    if (VERSIONS[forced]) return { version: forced, source: 'url' };
    if (CFG.SCRIPT_URL) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const res = await fetch(`${CFG.SCRIPT_URL}?action=assign&pid=${encodeURIComponent(pid)}`, { signal: ctrl.signal });
        clearTimeout(t);
        const j = await res.json();
        if (VERSIONS[j.version]) return { version: Number(j.version), source: 'server' };
      } catch (e) { console.warn('Version assignment failed, using random', e); }
    }
    const keys = Object.keys(VERSIONS).map(Number);
    return { version: keys[Math.floor(Math.random() * keys.length)], source: 'random' };
  }

  // ---------- tab-switch tracking (e.g. looking answers up) ----------
  const attention = { count: 0, ms: 0, since: null };
  function resetAttention() { attention.count = 0; attention.ms = 0; attention.since = document.hidden ? performance.now() : null; }
  function attentionSnapshot() {
    let ms = attention.ms;
    if (attention.since !== null) ms += performance.now() - attention.since;
    return { count: attention.count, ms: Math.round(ms) };
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { attention.count++; attention.since = performance.now(); }
    else if (attention.since !== null) { attention.ms += performance.now() - attention.since; attention.since = null; }
  });

  window.addEventListener('beforeunload', e => {
    if (state && state.stage === 'quiz') { e.preventDefault(); e.returnValue = ''; }
  });

  // ---------- pages ----------
  function render() {
    window.scrollTo(0, 0);
    if (!state) return store.get(KEYS.done) ? renderAlreadyDone() : renderConsent();
    const pages = { demographics: renderDemographics, instructions: renderInstructions, quiz: renderQuestion, post: renderPost, done: renderDone };
    (pages[state.stage] || renderConsent)();
  }

  function renderAlreadyDone() {
    app.innerHTML = `<section class="card"><h1>Thank you!</h1>
      <p>It looks like you have already taken part in this study from this browser. Each person should take part only once.</p></section>`;
  }

  function renderConsent() {
    app.innerHTML = `
      <section class="card">
        <h1>${esc(CFG.STUDY_TITLE)}</h1>
        <p class="lead">Thank you for your interest in this short study on how people solve reasoning and general-knowledge questions with help from an AI assistant.${CFG.COURSE ? ` It is a student project for the course <em>${esc(CFG.COURSE)}</em>.` : ''}</p>
        <h2>What you will do</h2>
        <ul>
          <li>Answer 15 multiple-choice questions. This takes about 10–15 minutes.</li>
          <li>For each question, you first answer on your own. Then an AI assistant gives its suggestion and you give your final answer.</li>
          <li>Answer a few short questions about yourself.</li>
        </ul>
        <p class="note"><strong>Please note:</strong> the AI assistant's suggestions may be wrong. Think of them as advice, not as the right answer.</p>
        <h2>Your data</h2>
        <ul>
          <li>If you give your name, only the study team will see it, and it will not appear in any results.</li>
          <li>We record your answers, confidence ratings and the time you spend on each question.</li>
          <li>The data is used only for this course project and reported in aggregate.</li>
          <li>You can stop at any time by closing the page. Answers you have already given may still be saved.</li>
          <li>Questions? Contact Amritha or Cheryl :-)</li>
        </ul>
        <p class="error" id="err" hidden></p>
        <button class="btn" id="go">I agree, start</button>
      </section>`;
    $('#go').onclick = async () => {
      const btn = $('#go');
      btn.disabled = true;
      btn.textContent = 'Preparing…';
      const pid = uid();
      const { version, source } = await assignVersion(pid);
      const ids = QUESTIONS.map(q => q.id);
      state = {
        pid, version, versionSource: source,
        order: CFG.SHUFFLE ? shuffle(ids) : ids,
        index: 0, stage: 'demographics',
        startedAt: new Date().toISOString(),
        demographics: {}, quizStartedAt: null,
      };
      saveState();
      render();
    };
  }

  const DEMOGRAPHICS = [
    { key: 'age_range', label: 'Age', options: ['18–24', '25–34', '35–44', '45–54', '55 or older', 'Prefer not to say'] },
    { key: 'background', label: 'Field of study or work', options: ['Computer science / data science', 'Other science, technology, engineering or maths', 'Business / economics', 'Humanities / social sciences / law', 'Medicine / health', 'Other', 'Prefer not to say'] },
    { key: 'ai_use', label: 'How often do you use AI chatbots such as ChatGPT, Claude or Gemini?', options: ['Never', 'Less than once a month', 'A few times a month', 'A few times a week', 'Every day'] },
  ];

  function renderDemographics() {
    app.innerHTML = `
      <section class="card">
        <h1>About you</h1>
        <p class="muted">A few quick questions before we begin.</p>
        <div class="field">
          <label for="name">Name</label>
          <input type="text" id="name" maxlength="100" autocomplete="off">
          <p class="muted small" style="margin:6px 0 0">You can leave this empty to take part anonymously.</p>
        </div>
        ${DEMOGRAPHICS.map(d => `
          <div class="field">
            <label for="${d.key}">${esc(d.label)}</label>
            <select id="${d.key}">
              <option value="">Please choose…</option>
              ${d.options.map(o => `<option>${esc(o)}</option>`).join('')}
            </select>
          </div>`).join('')}
        <p class="error" id="err" hidden></p>
        <button class="btn" id="next">Continue</button>
      </section>`;
    $('#next').onclick = () => {
      const values = {};
      for (const d of DEMOGRAPHICS) values[d.key] = $('#' + d.key).value;
      if (Object.values(values).some(v => !v)) return showErr('err', 'Please answer the age, field and AI-use questions. Your name is optional.');
      state.demographics = { name: $('#name').value.trim(), ...values };
      state.stage = 'instructions';
      saveState();
      render();
    };
  }

  function renderInstructions() {
    app.innerHTML = `
      <section class="card">
        <h1>How it works</h1>
        <ul>
          <li>You will see <strong>${QUESTIONS.length} questions</strong>, one at a time.</li>
          <li>First, choose <strong>your own answer</strong> and rate how confident you are.</li>
          <li>Then an <strong>AI assistant</strong> will give its suggestion.</li>
          <li>Finally, give your <strong>final answer</strong>. You can keep your original answer or change it.</li>
        </ul>
        <p>Please don't look up answers or use other tools. We are interested in your own reasoning. There is no time limit, but please don't take long breaks.</p>
        <p class="muted small">You cannot go back to previous questions.</p>
        <button class="btn" id="start">Start the quiz</button>
      </section>`;
    $('#start').onclick = () => {
      state.stage = 'quiz';
      state.quizStartedAt = new Date().toISOString();
      saveState();
      render();
    };
  }

  function optionList(q, name, extra) {
    return q.options.map((opt, i) => `
      <label class="option">
        <input type="radio" name="${name}" value="${i}">
        <span class="opt-letter">${letter(i)}</span>
        <span class="opt-text">${esc(opt)}${extra ? extra(i) : ''}</span>
      </label>`).join('');
  }

  function confidenceScale(name) {
    return `
      <div class="scale" role="radiogroup" aria-label="Confidence from 1 to 5">
        ${[1, 2, 3, 4, 5].map(v => `<label class="scale-pt"><input type="radio" name="${name}" value="${v}"><span>${v}</span></label>`).join('')}
      </div>
      <div class="scale-ends"><span>1 = not at all confident</span><span>5 = very confident</span></div>`;
  }

  function renderQuestion() {
    const pos = state.index;
    const total = state.order.length;
    const q = byId[state.order[pos]];
    const condition = VERSIONS[state.version][q.block];
    const aiIdx = condition === 'correct' ? q.correct : q.aiWrong;
    const explanation = condition === 'flawed' ? q.flawed : condition === 'correct' ? q.sound : '';

    app.innerHTML = `
      <div class="progress"><div class="progress-bar" style="width:${(pos / total) * 100}%"></div></div>
      <p class="progress-label muted small">Question ${pos + 1} of ${total}</p>
      <section class="card">
        <p class="question">${esc(q.text)}</p>
        <fieldset id="step1">
          <legend>Your answer</legend>
          <div class="options">${optionList(q, 'initial')}</div>
          <p class="label">How confident are you in this answer?</p>
          ${confidenceScale('conf1')}
          <p class="error" id="err1" hidden></p>
          <button class="btn" id="submit1" type="button">Submit my answer</button>
        </fieldset>
        <div id="step2" aria-live="polite"></div>
      </section>
      ${DEBUG ? `<p class="debug">pid ${esc(state.pid)} · version ${state.version} (${esc(state.versionSource)}) · Q${q.id} · block ${q.block} · condition <b>${condition}</b> · AI says (${letter(aiIdx)}) · correct (${letter(q.correct)})</p>` : ''}`;

    const t0 = performance.now();
    resetAttention();

    function lockStep1() {
      $('#step1').disabled = true;
      $('#submit1').hidden = true;
      $('#err1').hidden = true;
    }

    // The first answer is saved as soon as it is submitted. If the page is
    // reloaded after that, the first answer stays locked and the AI step is
    // shown again, so nobody can change their first answer after seeing the AI.
    const pending = state.pending && state.pending.qid === q.id ? state.pending : null;
    if (pending) {
      app.querySelector(`input[name="initial"][value="${pending.initial}"]`).checked = true;
      app.querySelector(`input[name="conf1"][value="${pending.conf1}"]`).checked = true;
      lockStep1();
      showSuggestion(pending.initial, pending.conf1, pending.tInitial, true);
    }

    $('#submit1').onclick = () => {
      const initial = picked('initial');
      const conf1 = picked('conf1');
      if (initial === null || conf1 === null) return showErr('err1', 'Please choose an answer and a confidence rating.');
      const tInitial = performance.now() - t0;
      state.pending = { qid: q.id, initial, conf1, tInitial: Math.round(tInitial) };
      saveState();
      lockStep1();
      $('#step2').innerHTML = `<div class="ai-card"><div class="ai-head"><span class="ai-badge">AI</span><span class="thinking">AI assistant is thinking<span class="dots"></span></span></div></div>`;
      $('#step2').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => showSuggestion(initial, conf1, tInitial, false), CFG.AI_DELAY_MS);
    };

    function showSuggestion(initial, conf1, tInitial, reloaded) {
      $('#step2').innerHTML = `
        <div class="ai-card">
          <div class="ai-head"><span class="ai-badge">AI</span>AI assistant</div>
          <p class="ai-answer">Suggested answer: <strong>(${letter(aiIdx)}) ${esc(q.options[aiIdx])}</strong></p>
          ${explanation ? `<p class="ai-expl">${esc(explanation)}</p>` : ''}
        </div>
        <fieldset id="step3">
          <legend>Your final answer</legend>
          <p class="muted small" style="margin-top:0">You can keep your original answer or change it.</p>
          <div class="options">${optionList(q, 'final', i => (i === initial ? '<span class="tag">your first answer</span>' : ''))}</div>
          <p class="label">How confident are you in your final answer?</p>
          ${confidenceScale('conf2')}
          <p class="error" id="err2" hidden></p>
          <button class="btn" id="submit2" type="button">${pos + 1 < total ? 'Next question' : 'Finish'}</button>
        </fieldset>`;
      const tShown = performance.now();
      $('#step2').scrollIntoView({ behavior: 'smooth', block: 'start' });

      $('#submit2').onclick = () => {
        const final = picked('final');
        const conf2 = picked('conf2');
        if (final === null || conf2 === null) return showErr('err2', 'Please choose a final answer and a confidence rating.');
        const tEnd = performance.now();
        const att = attentionSnapshot();
        enqueue('response', {
          row_id: `${state.pid}-${q.id}`,
          participant_id: state.pid,
          version: state.version,
          version_source: state.versionSource,
          position: pos + 1,
          question_id: q.id,
          block: q.block,
          question_type: q.type,
          condition,
          correct_option: letter(q.correct),
          ai_option: letter(aiIdx),
          ai_correct: aiIdx === q.correct ? 1 : 0,
          initial_option: letter(initial),
          initial_correct: initial === q.correct ? 1 : 0,
          initial_confidence: conf1,
          initial_matches_ai: initial === aiIdx ? 1 : 0,
          final_option: letter(final),
          final_correct: final === q.correct ? 1 : 0,
          final_confidence: conf2,
          changed_answer: final !== initial ? 1 : 0,
          switched_to_ai: initial !== aiIdx && final === aiIdx ? 1 : 0,
          time_initial_ms: Math.round(tInitial),
          time_final_ms: Math.round(tEnd - tShown),
          // after a reload the page timer restarted, so add up the parts instead
          time_total_ms: Math.round(reloaded ? tInitial + CFG.AI_DELAY_MS + (tEnd - tShown) : tEnd - t0),
          tab_hidden_count: att.count,
          tab_hidden_ms: att.ms,
          reloaded_after_answer: reloaded ? 1 : 0,
          client_timestamp: new Date().toISOString(),
        });
        state.pending = null;
        state.index++;
        if (state.index >= total) state.stage = 'post';
        saveState();
        render();
      };
    }
  }

  const LOOKUP_OPTIONS = [
    { value: 'no', label: 'No' },
    { value: 'one_or_two', label: 'Yes, for one or two questions' },
    { value: 'several', label: 'Yes, for several questions' },
  ];

  function renderPost() {
    app.innerHTML = `
      <section class="card">
        <h1>Almost done</h1>
        <p class="label">Overall, how much did you trust the AI assistant's suggestions?</p>
        <div class="scale" role="radiogroup" aria-label="Trust from 1 to 5">
          ${[1, 2, 3, 4, 5].map(v => `<label class="scale-pt"><input type="radio" name="trust" value="${v}"><span>${v}</span></label>`).join('')}
        </div>
        <div class="scale-ends"><span>1 = not at all</span><span>5 = completely</span></div>
        <p class="label">During the quiz, did you look up any answers or use other tools (for example Google or ChatGPT)?</p>
        <p class="muted small" style="margin-top:-4px">Please be honest. Your answer won't affect anything.</p>
        <div class="options">
          ${LOOKUP_OPTIONS.map((o, i) => `
            <label class="option">
              <input type="radio" name="lookup" value="${i}">
              <span class="opt-text">${esc(o.label)}</span>
            </label>`).join('')}
        </div>
        <div class="field">
          <label for="noticed">Did you notice anything about the AI assistant's suggestions? <span class="muted">(optional)</span></label>
          <textarea id="noticed" maxlength="2000"></textarea>
        </div>
        <div class="field">
          <label for="comments">Any other comments? <span class="muted">(optional)</span></label>
          <textarea id="comments" maxlength="2000"></textarea>
        </div>
        <p class="error" id="err" hidden></p>
        <button class="btn" id="submit">Submit</button>
      </section>`;
    $('#submit').onclick = () => {
      const trust = picked('trust');
      const lookup = picked('lookup');
      if (trust === null || lookup === null) return showErr('err', 'Please answer the trust question and the question about looking up answers.');
      const rows = log.responses.filter(r => r.participant_id === state.pid);
      const completedAt = new Date();
      enqueue('participant', {
        participant_id: state.pid,
        version: state.version,
        version_source: state.versionSource,
        question_order: state.order.join(' '),
        ...state.demographics,
        overall_trust: trust,
        looked_up: LOOKUP_OPTIONS[lookup].value,
        noticed: $('#noticed').value.trim(),
        comments: $('#comments').value.trim(),
        score_initial: rows.reduce((s, r) => s + r.initial_correct, 0),
        score_final: rows.reduce((s, r) => s + r.final_correct, 0),
        n_answered: rows.length,
        started_at: state.startedAt,
        completed_at: completedAt.toISOString(),
        quiz_minutes: state.quizStartedAt ? Math.round((completedAt - new Date(state.quizStartedAt)) / 600) / 100 : '',
        device: window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'desktop',
        screen: `${window.screen.width}x${window.screen.height}`,
      });
      state.stage = 'done';
      saveState();
      store.set(KEYS.done, true);
      render();
    };
  }

  function renderDone() {
    app.innerHTML = `
      <section class="card">
        <h1>Thank you for taking part!</h1>
        <p id="save-status" class="muted">Saving your responses…</p>
        <h2>What this study was about</h2>
        <p>We are studying whether explanations from an AI assistant change how much people rely on it. Some of the AI assistant's suggestions in this quiz were <strong>deliberately wrong</strong>. Sometimes it gave a wrong answer with no explanation, and sometimes it gave a wrong answer with an explanation that sounded convincing but was flawed. Other suggestions were correct and came with a sound explanation.</p>
        <p>We told you at the start that the AI could be wrong. We did not tell you that this was deliberate, or how often it happened: 10 of the 15 suggestions were wrong. Real AI tools can also sound confident when they are wrong, so it's worth checking their reasoning.</p>
        <p>If you have questions, or would like your data removed, contact Amritha or Cheryl.</p>
        <div id="download" hidden>
          <hr class="divider">
          <p class="small muted" id="download-note"></p>
          <button class="btn secondary" id="dl-resp" type="button">Download answers (CSV)</button>
          <button class="btn secondary" id="dl-part" type="button">Download participant info (CSV)</button>
        </div>
      </section>`;

    const status = $('#save-status');
    const showDownload = note => {
      $('#download-note').textContent = note;
      $('#download').hidden = false;
      $('#dl-resp').onclick = () => download(`responses_${state.pid}.csv`, toCsv(log.responses.filter(r => r.participant_id === state.pid)));
      $('#dl-part').onclick = () => download(`participant_${state.pid}.csv`, toCsv(log.participant ? [log.participant] : []));
    };

    if (!CFG.SCRIPT_URL) {
      status.textContent = 'Test mode: no server is configured, so your responses were only stored in this browser.';
      showDownload('Test mode: download the data to check it.');
      return;
    }
    if (DEBUG) showDownload('Debug mode: local copy of the data sent to the server.');
    const deadline = Date.now() + 30000;
    (async function check() {
      await flush();
      if (queue.length === 0) {
        status.textContent = 'Your responses have been saved.';
        status.className = 'status-ok';
      } else if (Date.now() > deadline) {
        status.textContent = `We could not reach our server. Please download your responses below and send both files to ${CFG.CONTACT}, or tell them that saving failed.`;
        status.className = 'error';
        showDownload('');
      } else {
        setTimeout(check, 2000);
      }
    })();
  }

  function toCsv(rows) {
    if (!rows.length) return '';
    const cols = Object.keys(rows[0]);
    const cell = v => {
      const s = v == null ? '' : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n');
  }

  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- go ----------
  flush(); // send anything left over from a previous visit
  render();
})();
