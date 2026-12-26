/* YCS - Training team app. All typed text is written with textContent only. */
(function () {
  'use strict';

  var API = (window.YCS_API || '').trim();
  var DEMO = !API;
  var KEY = 'ycsTeamCode';
  var app = document.getElementById('app');
  var nav = document.getElementById('nav');
  var who = document.getElementById('who');
  var msg = document.getElementById('msg');

  var state = { code: '', data: null, tab: '', busy: false, open: {} };
  var msgTimer;

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') n.textContent = props[k];
      else if (k === 'click') n.addEventListener('click', props[k]);
      else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function btn(text, cls, fn) { return el('button', { type: 'button', 'class': cls || '', text: text, click: fn }); }
  function say(text) {
    msg.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msg.textContent = ''; }, 3500);
  }

  function call(action, data) {
    if (DEMO) return Promise.resolve(demo(action, data || {}));
    /* A plain text body keeps this a simple request, which Apps Script accepts. */
    return fetch(API, { method: 'POST', body: JSON.stringify({ code: state.code, action: action, data: data || {} }) })
      .then(function (r) { return r.json(); });
  }

  function send(action, data, done) {
    if (state.busy) return;
    state.busy = true;
    say('لحظة...');
    call(action, data).then(function (out) {
      state.busy = false;
      if (!out.ok) {
        if (out.error === 'code') return logout('الكود مش مظبوط');
        return say(out.error === 'empty' ? 'اكتب الكلام الأول' : 'حصلت مشكلة، جرب تاني');
      }
      state.data = out;
      msg.textContent = '';
      if (done) say(done);
      if (!state.tab) state.tab = out.role === 'owner' ? 'wait' : 'tasks';
      state.open = {};
      render();
    }).catch(function () {
      state.busy = false;
      say('مفيش اتصال، جرب تاني');
    });
  }

  function logout(text) {
    state.code = ''; state.data = null; state.tab = '';
    try { localStorage.removeItem(KEY); } catch (e) {}
    render();
    if (text) say(text);
  }

  function login() {
    nav.hidden = true;
    who.textContent = '';
    var box = el('div', { 'class': 'login' });
    if (DEMO) {
      box.appendChild(el('div', { 'class': 'demo', text: 'نسخة عرض: البيانات وهمية ومفيش حاجة بتتحفظ' }));
      box.appendChild(el('h2', { text: 'ادخل تجرب' }));
      box.appendChild(btn('شاشة مساعد العمليات', 'fill', function () { state.code = 'assistant'; send('load'); }));
      box.appendChild(el('div', { 'class': 'row' }));
      box.appendChild(btn('شاشة صاحب الشغل', 'fill', function () { state.code = 'owner'; send('load'); }));
    } else {
      var input = el('input', { type: 'password', autocomplete: 'current-password', dir: 'ltr', id: 'code' });
      box.appendChild(el('label', { 'for': 'code', text: 'كود الدخول' }));
      box.appendChild(input);
      box.appendChild(el('div', { 'class': 'row' }, [btn('دخول', 'fill', function () {
        var v = input.value.trim();
        if (!v) return say('اكتب الكود الأول');
        state.code = v;
        try { localStorage.setItem(KEY, v); } catch (e) {}
        send('load');
      })]));
    }
    app.replaceChildren(box);
  }

  function render() {
    if (!state.data) return login();
    var d = state.data;
    var owner = d.role === 'owner';
    who.textContent = owner ? 'المدير' : 'مساعد العمليات';

    var tabs = owner
      ? [['wait', 'مستني ردك'], ['tasks', 'المهام'], ['replies', 'الردود']]
      : [['tasks', 'المهام'], ['questions', 'أسئلتي'], ['replies', 'الردود']];
    nav.hidden = false;
    nav.replaceChildren.apply(nav, tabs.map(function (t) {
      var b = btn(t[1], 'tab', function () { state.tab = t[0]; render(); });
      if (state.tab === t[0]) b.setAttribute('aria-current', 'page');
      return b;
    }));

    var view = el('div');
    if (state.tab === 'tasks') tasksView(view, owner);
    else if (state.tab === 'questions') questionsView(view);
    else if (state.tab === 'wait') waitView(view);
    else repliesView(view);

    view.appendChild(el('div', { 'class': 'row' }, [
      btn('تحديث', 'gold', function () { send('load', null, 'اتحدث'); }),
      btn('خروج', 'gold', function () { logout(); })
    ]));
    app.replaceChildren(view);
  }

  function isDone(t) { return t.status === 'done'; }
  function late(t) { return !isDone(t) && t.due && t.due < state.data.today; }

  function copy(text) {
    if (!navigator.clipboard) return say('انسخ النص بإيدك');
    navigator.clipboard.writeText(text).then(function () { say('اتنسخ'); }, function () { say('انسخ النص بإيدك'); });
  }

  function tasksView(view, owner) {
    var tasks = state.data.tasks;
    view.appendChild(el('h2', { text: owner ? 'المهام' : 'مهام النهاردة' }));
    if (!tasks.length) view.appendChild(el('div', { 'class': 'empty', text: 'مفيش مهام دلوقتي' }));
    tasks.forEach(function (t) {
      var card = el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: t.title }),
        el('div', { 'class': 'meta', text: isDone(t) ? '✓ خلصت ' + String(t.done_at).slice(11)
          : (late(t) ? 'متأخرة، كان ميعادها ' : 'ميعادها ') + (t.due || 'مفتوح') })
      ]);
      if (t.approved_text && !isDone(t)) card.appendChild(el('div', { 'class': 'text', text: t.approved_text }));
      if (!owner && !isDone(t)) {
        var row = el('div', { 'class': 'row' });
        if (t.approved_text) row.appendChild(btn('انسخ', 'main', function () { copy(t.approved_text); }));
        row.appendChild(btn('خلصت', '', function () { send('done', { id: t.id }, 'اتسجلت'); }));
        row.appendChild(btn('عندي سؤال', '', function () { state.open[t.id] = true; render(); }));
        card.appendChild(row);
        if (state.open[t.id]) card.appendChild(askBox(t.id));
      }
      if (owner && !isDone(t)) {
        card.appendChild(el('div', { 'class': 'row' }, [btn('إلغاء المهمة', '', function () {
          if (window.confirm('تلغي المهمة دي؟')) send('cancelTask', { id: t.id }, 'اتلغت');
        })]));
      }
      view.appendChild(card);
    });
    if (owner) addTaskBox(view);
  }

  function askBox(taskId) {
    var area = el('textarea', { 'aria-label': 'سؤالك' });
    return el('div', {}, [area, el('div', { 'class': 'row' }, [
      btn('ابعت السؤال', 'main', function () { send('ask', { taskId: taskId, text: area.value }, 'سؤالك اتبعت'); })
    ])]);
  }

  function addTaskBox(view) {
    var title = el('input', { id: 't-title' });
    var text = el('textarea', { id: 't-text' });
    var due = el('input', { id: 't-due', type: 'date' });
    due.value = state.data.today;
    view.appendChild(el('h2', { text: 'مهمة جديدة' }));
    view.appendChild(el('div', { 'class': 'card' }, [
      el('label', { 'for': 't-title', text: 'المطلوب' }), title,
      el('label', { 'for': 't-text', text: 'النص المعتمد (لو فيه)' }), text,
      el('label', { 'for': 't-due', text: 'آخر ميعاد' }), due,
      el('div', { 'class': 'row' }, [btn('أضيف المهمة', 'main', function () {
        send('addTask', { title: title.value, approved: text.value, due: due.value }, 'اتضافت');
      })])
    ]));
  }

  function questionsView(view) {
    view.appendChild(el('h2', { text: 'سؤال جديد' }));
    view.appendChild(el('div', { 'class': 'card' }, [askBox('')]));
    view.appendChild(el('h2', { text: 'أسئلتي' }));
    var list = state.data.questions.slice().reverse();
    if (!list.length) view.appendChild(el('div', { 'class': 'empty', text: 'لسه مفيش أسئلة' }));
    list.forEach(function (q) {
      var card = el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: q.question }),
        el('div', { 'class': 'meta', text: q.asked_at })
      ]);
      if (q.answer) {
        card.appendChild(el('div', { 'class': 'text', text: q.answer }));
        card.appendChild(el('div', { 'class': 'row' }, [btn('انسخ الرد', 'main', function () { copy(q.answer); })]));
      } else card.appendChild(el('div', { 'class': 'meta', text: 'مستني الرد' }));
      view.appendChild(card);
    });
  }

  function waitView(view) {
    var d = state.data;
    var open = d.questions.filter(function (q) { return !q.answer; });
    var done = d.tasks.filter(isDone).length;
    var lateList = d.tasks.filter(late);

    view.appendChild(el('h2', { text: 'ملخص النهاردة' }));
    view.appendChild(el('div', { 'class': 'card' }, [
      el('div', { text: 'المهام اللي خلصت: ' + done + ' من ' + d.tasks.length }),
      el('div', { text: 'أسئلة مستنية: ' + open.length }),
      el('div', { text: 'اقتراحات مستنية: ' + (d.suggestions || []).length }),
      el('div', { text: 'مهام متأخرة: ' + (lateList.length ? lateList.map(function (t) { return t.title; }).join('، ') : 'مفيش') })
    ]));

    suggestionsBox(view);

    view.appendChild(el('h2', { text: 'أسئلة من مساعد العمليات' }));
    if (!open.length) view.appendChild(el('div', { 'class': 'empty', text: 'مفيش حاجة مستنياك' }));
    open.forEach(function (q) {
      var area = el('textarea', { 'aria-label': 'ردك' });
      var save = el('input', { type: 'checkbox' });
      view.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: q.question }),
        el('div', { 'class': 'meta', text: q.asked_at }),
        area,
        el('label', { 'class': 'check' }, [save, el('span', { text: 'احفظه كرد معتمد' })]),
        el('div', { 'class': 'row' }, [btn('ابعت الرد', 'main', function () {
          send('answer', { id: q.id, text: area.value, save: save.checked }, 'ردك اتبعت');
        })])
      ]));
    });
  }

  function repliesView(view) {
    view.appendChild(el('h2', { text: 'الردود المعتمدة' }));
    var list = state.data.replies;
    if (!list.length) view.appendChild(el('div', { 'class': 'empty', text: 'لسه مفيش ردود محفوظة' }));
    list.forEach(function (r) {
      view.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: r.title }),
        el('div', { 'class': 'text', text: r.text }),
        el('div', { 'class': 'row' }, [btn('انسخ', 'main', function () { copy(r.text); })])
      ]));
    });
  }

  /* Demo data, used only when no Google address is set. */
  var demoStore;
  function demo(action, data) {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var d = new Date();
    var today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    var now = today + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (!demoStore) demoStore = {
      tasks: [
        { id: 'T1', title: 'مثال: ردي على استفسارات WhatsApp', approved_text: 'هنا بيظهر نص الرد المعتمد زي ما هو.', due: today, status: 'open' },
        { id: 'T2', title: 'مثال: انشري البوست المعتمد', approved_text: '', due: today, status: 'open' },
        { id: 'T3', title: 'مثال: فكري الطلبة بالسيشن', approved_text: 'نص تذكير للتجربة.', due: today, status: 'open' }
      ],
      questions: [{ id: 'Q1', question: 'مثال: عميل طالب ميعاد تاني، أقوله إيه؟', asked_at: now, answer: '' }],
      replies: [{ id: 'R1', title: 'مثال: رد الانتظار', text: 'نص رد الانتظار للتجربة.' }],
      suggestions: [{ id: 'S1', kind: 'task', title: 'مثال: ابعتي تذكير للطلبة', text: 'نص التذكير المقترح للتجربة.', due: today },
        { id: 'S2', kind: 'reply', title: 'مثال: رد على سؤال المواعيد', text: 'نص رد مقترح للتجربة.' }]
    };
    var s = demoStore;
    var find = function (list) { return list.filter(function (x) { return x.id === data.id; })[0]; };
    var needs = (action === 'addTask' || action === 'approve') ? data.title : (action === 'ask' || action === 'answer') ? data.text : 'x';
    if (!String(needs || '').trim()) return { ok: false, error: 'empty' };
    if (action === 'done') { var t = find(s.tasks); t.status = 'done'; t.done_at = now; }
    if (action === 'ask') s.questions.push({ id: 'Q' + (s.questions.length + 1), question: data.text.trim(), asked_at: now, answer: '' });
    if (action === 'answer') {
      var q = find(s.questions); q.answer = data.text.trim();
      if (data.save) s.replies.push({ id: 'R' + (s.replies.length + 1), title: q.question, text: q.answer });
    }
    if (action === 'addTask') s.tasks.push({ id: 'T' + (s.tasks.length + 1), title: data.title.trim(), approved_text: data.approved.trim(), due: data.due, status: 'open' });
    if (action === 'cancelTask') s.tasks = s.tasks.filter(function (x) { return x.id !== data.id; });
    if (action === 'approve' || action === 'reject') {
      var idea = find(s.suggestions);
      if (action === 'approve' && idea.kind === 'reply') s.replies.push({ id: 'R' + (s.replies.length + 1), title: data.title.trim(), text: data.text.trim() });
      else if (action === 'approve') s.tasks.push({ id: 'T' + (s.tasks.length + 1), title: data.title.trim(), approved_text: data.text.trim(), due: idea.due, status: 'open' });
      s.suggestions = s.suggestions.filter(function (x) { return x.id !== data.id; });
    }
    var out = { ok: true, role: state.code, today: today, tasks: s.tasks, questions: s.questions, replies: s.replies };
    if (state.code === 'owner') out.suggestions = s.suggestions;
    return out;
  }

  /* Suggestions reach the assistant only after the owner approves them. */
  function suggestionsBox(view) {
    var ideas = state.data.suggestions || [];
    view.appendChild(el('h2', { text: 'اقتراحات المساعد الذكي' }));
    if (!ideas.length) view.appendChild(el('div', { 'class': 'empty', text: 'مفيش اقتراحات دلوقتي' }));
    ideas.forEach(function (s) {
      var title = el('input', { 'aria-label': 'العنوان' });
      var text = el('textarea', { 'aria-label': 'النص' });
      title.value = s.title;
      text.value = s.text || '';
      view.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'meta', text: s.kind === 'reply' ? 'رد جديد مقترح' : 'مهمة مقترحة' + (s.due ? '، ميعادها ' + s.due : '') }),
        title, text,
        el('div', { 'class': 'row' }, [
          btn('موافق', 'main', function () { send('approve', { id: s.id, title: title.value, text: text.value }, s.kind === 'reply' ? 'الرد اتحفظ' : 'المهمة اتبعتت'); }),
          btn('ارفض', '', function () { send('reject', { id: s.id }, 'اترفض'); })
        ])
      ]));
    });
  }

  if (!DEMO) {
    try { state.code = localStorage.getItem(KEY) || ''; } catch (e) {}
  }
  render();
  if (state.code) send('load');

  document.addEventListener('visibilitychange', function () {
    var typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (document.visibilityState === 'visible' && state.data && !typing) send('load');
  });
})();
