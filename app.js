/* YCS - Training team app: login, moving between screens, the name menu and the + button.
   No data, price, reply text or person's name lives in these public files: all of it comes from the server after login. */
(function () {
  'use strict';

  var API = (window.YCS_API || '').trim();
  var DEMO = !API;
  var KEY = 'ycsTeamCode', LOOK = 'ycsLook';
  var ui = window.YCSUi(), el = ui.el, div = ui.div, ic = ui.ic, btn = ui.btn;
  var app = document.getElementById('app'), nav = document.getElementById('nav'), top = document.getElementById('top'), msg = document.getElementById('msg');
  var big = window.matchMedia('(min-width:1000px)');

  /* stack: the screens opened over the current tab, [name, what it shows, how far the one below was scrolled] */
  var state = { code: '', data: null, at: 0, tab: 'home', stack: [], busy: false, dirty: false, search: '', stage: '', turn: '', focus: '', cheer: null, pick: '', cache: {} };
  var msgTimer, open = null;

  function owner() { return state.data.role === 'owner'; }
  /* wording: she is addressed in the feminine, he in the masculine */
  function g(her, his) { return state.data && owner() ? his : her; }
  function her() { return (state.data && state.data.names && state.data.names.assistant) || 'مساعد العمليات'; }

  function say(text) {
    msg.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msg.textContent = ''; }, 3800);
  }

  function call(action, data) {
    /* The local preview runs the same server code with made-up data. */
    if (DEMO) return new Promise(function (ok) { ok(window.YCS_LOCAL(state.code, action, data || {})); });
    /* A plain text body keeps this a simple request, which Apps Script accepts. */
    return fetch(API, { method: 'POST', body: JSON.stringify({ code: state.code, action: action, data: data || {} }) })
      .then(function (r) { return r.json(); });
  }

  function errorText(out) {
    var E = {
      empty: 'فيه خانة ناقصة', phone: 'رقم الموبايل مش مظبوط', dup: 'العميل ده متسجل قبل كده باسم: ', pending: 'فيه حاجة للعميل ده مستنية موافقة الـ CEO',
      course: g('اختاري الكورس الأول', 'اختار الكورس الأول'), date: 'التاريخ مش مظبوط', english: g('اكتبي الاسم بالإنجليزي', 'اكتب الاسم بالإنجليزي'), image: 'الصورة كبيرة، جرّب صورة تانية',
      amount: g('اكتبي المبلغ بالأرقام', 'اكتب المبلغ بالأرقام'), price: g('اكتبي سعر الكورس الأول', 'اكتب سعر الكورس الأول'), note: g('اكتبي السبب الأول', 'اكتب السبب الأول'),
      same: 'مفيش حاجة اتغيرت', later: 'فيه دفعة بعدها، صحح مبلغ آخر دفعة بس',
      state: 'مش متاح للحالة دي', blank: g('فيه خانة بين { } لسه فاضية، امليها أو امسحيها', 'فيه خانة بين { } لسه فاضية، املاها أو امسحها'), choose: g('اختاري الأول', 'اختار قرارك الأول'), order: 'لازم اللي قبلها يتسجل الأول',
      count: 'عدد السيشنز لازم يكون ', match: 'الكورس أو النوع مش زي المجموعة، أو المجموعة الفردية فيها طالب', dupstudent: 'الطالب ده في مجموعة فعلا', nobody: 'مفيش حد مختار أو جاهز',
      notext: g('مفيش نص معتمد للحالة دي، حددي ميعاد تاني', 'مفيش نص معتمد للحالة دي، حدد ميعاد تاني'), file: 'الملف كبير أو نوعه مش مدعوم', folder: 'فولدر الباتشات لسه مش متوصل', link: 'اللينك لازم يبدأ بـ https', norefund: 'السيشن التانية بدأت، فالرد بقى استثناء. افتح الطلب تاني وأكّد', gone: 'دي اتعملت قبل كده، ' + g('دوسي', 'دوس') + ' تحديث'
    };
    return E[out.error] ? E[out.error] + (out.info || '') : 'حصلت مشكلة، جرّب تاني';
  }

  /* after runs with the new data in place, before the screen is drawn again */
  function send(action, data, done, after, quiet) {
    if (state.busy) return;
    state.busy = true;
    if (!quiet) say('لحظة...');
    call(action, data).then(function (out) {
      state.busy = false;
      if (!out.ok) {
        if (out.error === 'code') return logout('الكود مش مظبوط');
        return say(errorText(out));
      }
      /* Something was typed while the screen was refreshing itself: leave it alone. */
      if (quiet && !resting()) return;
      take(out);
      if (!quiet) msg.textContent = '';
      if (done) say(done);
      if (after) after(out);
      if (!quiet) closeSheet();
      render();
    }).catch(function (e) {
      state.busy = false;
      if (e && e.stack && window.console) console.error(e);
      if (!quiet) say('مفيش اتصال، جرّب تاني');
    });
  }
  function take(out) {
    state.data = out; state.at = Date.now();
    if (out.role === 'owner') setTimeout(ops.fileAll, 0);
  }

  /* ---------- moving between screens ---------- */

  function go(name, what) {
    closeSheet(); msg.textContent = '';
    state.stack.push([name, what, window.scrollY]);
    state.cheer = null;
    history.pushState({ depth: state.stack.length }, '');
    render(); window.scrollTo(0, 0);
  }
  function back() { if (state.stack.length) history.back(); }
  /* The screen on top is finished: take it away (and n below it), and keep the browser's own "back" in step. */
  function leave(n, then) {
    n = Math.min(n || 1, state.stack.length);
    if (!n) return then && then();
    state.stack.length -= n;
    after = then || null;
    history.go(-n);
  }
  function home() { state.tab = 'home'; if (state.stack.length) leave(state.stack.length); }
  /* "then" waits until the browser has really gone back, so a new screen is not opened on top of an old one */
  var after = null;
  function tab(name, then) {
    closeSheet(); msg.textContent = '';
    var n = state.stack.length;
    state.stack = []; state.tab = name; state.cheer = null; state.pick = '';
    render(); window.scrollTo(0, 0);
    if (n) { after = then || null; history.go(-n); } else if (then) then();
  }
  window.addEventListener('popstate', function (e) {
    var depth = (e.state && e.state.depth) || 0, next = after;
    after = null;
    if (!state.data) return;
    if (next) return next();
    if (open) { closeSheet(); if (state.stack.length > depth) history.pushState({ depth: state.stack.length }, ''); return; }
    if (depth >= state.stack.length) return;
    var y = state.stack[depth][2];
    state.stack.length = depth;
    render(); window.scrollTo(0, y);
  });

  /* ---------- the sheet that comes up from below ---------- */

  function closeSheet() { if (open) open.close(); }
  function sheet(title, kids) {
    closeSheet(); msg.textContent = '';
    var box = el('dialog', { 'class': 'sheet', 'aria-label': title, tabindex: '-1', autofocus: '' }, [div('grab'), title ? el('h3', { text: title }) : null, kids]);
    box.addEventListener('close', function () { if (open === box) open = null; document.body.appendChild(msg); box.remove(); });
    box.addEventListener('click', function (e) {
      if (e.target !== box) return;
      var r = box.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) box.close();
    });
    box.addEventListener('input', function () { state.dirty = true; });
    document.body.appendChild(box);
    open = box;
    box.showModal();
    box.appendChild(msg); /* messages stay readable over the sheet */
    return box;
  }

  function logout(text) {
    closeSheet();
    var n = state.stack.length;
    state.code = ''; state.data = null; state.tab = 'home'; state.stack = []; state.search = ''; state.stage = ''; state.turn = ''; state.focus = ''; state.cheer = null; state.pick = ''; state.cache = {};
    try { localStorage.removeItem(KEY); } catch (e) {}
    render();
    if (n) history.go(-n);
    if (text) say(text);
  }

  function setLook(light) {
    var root = document.documentElement;
    if (light) root.setAttribute('data-look', 'light'); else root.removeAttribute('data-look');
    document.querySelector('meta[name=theme-color]').content = light ? '#F7F4EC' : '#0A1F44';
    try { localStorage.setItem(LOOK, light ? 'light' : 'dark'); } catch (e) {}
  }

  function login() {
    nav.hidden = true; top.replaceChildren(); document.body.className = 'bare';
    app.className = '';
    var roles = [['', 'assistant', 'مساعد العمليات', 'أول حاجة مطلوبة تبقى قدامك'], ['ceo', 'owner', 'رئيس مجلس الإدارة', 'المستني قرارك يبقى قدامك']];
    var into = function (code) { return function () { state.code = code; send('load'); }; };
    var kids = [
      div('center', el('img', { src: 'icon-512.png', alt: 'YCS - Training', width: '178', height: '178', style: 'margin:34px auto 0;display:block;border-radius:50%' })),
      el('h2', { 'class': 'big center', text: 'أهلا بيك' }), ui.m('شغل الفريق كله في مكان واحد', 'center')
    ];
    if (DEMO) kids.push(div('demo', 'نسخة عرض: البيانات وهمية ومفيش حاجة بتتحفظ برّه الجهاز ده'));
    else {
      var code = ui.input({ type: 'password', autocomplete: 'current-password', dir: 'ltr', id: 'code' });
      kids.push(el('form', { 'class': 'stack' }, [ui.field('كود الدخول', code, ic('lock')), el('button', { type: 'submit', 'class': 'btn p', text: 'دخول' })]), ui.m('الموبايل ده هيفتكرك، مش هتكتب الكود تاني', 'center'));
      kids[kids.length - 2].addEventListener('submit', function (e) {
        e.preventDefault();
        var v = code.value.trim();
        if (!v) return say('اكتب الكود الأول');
        state.code = v;
        try { localStorage.setItem(KEY, v); } catch (x) {}
        send('load');
      });
    }
    /* Only the local preview lists the two people: there they are the way in (owner, 2027-01-02). */
    if (DEMO) kids.push(ui.diam(), ui.card(roles.map(function (r) { return ui.li(ui.av(r[1] === 'owner' ? 'ر' : 'م', r[0] || 'her'), 'شاشة ' + r[2], r[3], null, into(r[1])); }), 'flat'));
    app.replaceChildren(el('h1', { text: 'YCS - Training', hidden: '' }));
    ui.add(app, kids);
  }

  /* ---------- drawing ---------- */

  function render() {
    state.dirty = false;
    if (!state.data) return login();
    var y = window.scrollY, d = state.data, now = state.stack[state.stack.length - 1], v = document.createDocumentFragment();
    if (d.trial) v.appendChild(div('demo', 'نسخة تجريبية: بيانات وهمية بس، ممنوع بيانات عميل حقيقي'));
    var head = (now ? screens[now[0]] : screens[state.tab])(v, now && now[1]) || {};
    document.body.className = 'in';
    app.className = head.wide && big.matches ? '' : 'narrow';
    top.className = 'top';
    top.replaceChildren();
    ui.add(top, [el('img', { 'class': 'logo', src: 'icon-192.png', alt: 'YCS - Training' }),
      div('h', [el('h2', { text: head.title || '' }), head.sub && head.sub.length ? el('div', { 'class': 'sub' }, head.sub) : null]), head.end || null,
      now ? el('button', { type: 'button', 'class': 'round', 'aria-label': 'رجوع', click: back }, ic('chev', 22, 2.4)) : meButton()]);
    top.style.maxWidth = head.wide && big.matches ? '' : '620px';
    bar();
    app.replaceChildren(v);
    window.scrollTo(0, y);
    tips.hide();
  }
  function meButton() {
    return el('button', { type: 'button', 'class': 'round me' + (owner() ? '' : ' her'), 'aria-label': 'قايمة الحساب', text: owner() ? 'ر' : ui.letter(her()), click: menu });
  }
  function bar() {
    var mine = owner() ? home_.turns().length : big.matches ? home_.work().length : 0, talk = gm.count(owner());
    var item = function (key, icon, text, n) {
      return el('button', { type: 'button', 'class': 'navi', 'aria-current': state.tab === key ? 'page' : null, click: function () { tab(key); } }, [div('ic', ic(icon, 23)), text, n ? el('span', { 'class': 'dot', text: String(n) }) : null]);
    };
    var low = function (icon, text, fn) { return el('button', { type: 'button', 'class': 'navi side-only low', click: fn }, [div('ic', ic(icon, 20)), text]); };
    nav.hidden = false;
    nav.replaceChildren();
    ui.add(nav, [
      big.matches ? el('img', { 'class': 'side-only', src: 'logo-horizontal.png', alt: 'YCS - Training' }) : null,
      item('home', owner() ? 'home' : 'day', owner() ? 'الرئيسية' : 'يومي', mine), item('customers', 'users', 'العملاء'),
      el('button', { type: 'button', 'class': 'fab', 'aria-label': owner() ? 'أضيف' : 'أضيفي', click: plus }, [ic('plus', 30, 3), el('span', { 'class': 'w', text: owner() ? 'أضيف' : 'أضيفي' })]),
      item('batches', 'layers', 'المجموعات'), item('gm', 'spark', 'AI-GM', talk),
      big.matches ? [low('day', owner() ? 'المهام' : 'كل الشغل', function () { tab('home', function () { if (owner()) state.turn = 'her'; go(owner() ? 'turns' : 'all'); }); }), low('chat', 'الردود', function () { gm.part('replies'); tab('gm'); }), low('refresh', 'تحديث', refresh), low('out', 'خروج', function () { logout(); })] : null
    ]);
  }

  function refresh() { send('load', null, 'اتحدث'); }
  function ago() {
    var n = Math.floor((Date.now() - state.at) / 60000);
    return 'آخر تحديث ' + (n < 1 ? 'دلوقتي' : n === 1 ? 'من دقيقة' : n === 2 ? 'من دقيقتين' : n < 11 ? 'من ' + n + ' دقايق' : 'من ' + n + ' دقيقة');
  }

  /* ---------- the name menu, with the look inside it ---------- */

  function menu() {
    var him = owner(), light = function () { return document.documentElement.getAttribute('data-look') === 'light'; };
    var pair = div('btns'), paint = function () {
      pair.replaceChildren();
      [['غامق', false], ['فاتح', true]].forEach(function (x) {
        var on = light() === x[1], b = btn(x[0], 's' + (on ? ' p' : ''), function () { setLook(x[1]); paint(); }, on ? 'check' : '');
        b.setAttribute('aria-pressed', String(on)); pair.appendChild(b);
      });
    };
    paint();
    var more = el('details', {}, [el('summary', {}, [div('row', [ic('look', 24), ui.t('الشكل')]), div('turnme', ic('chev', 20))]), pair]);
    pair.style.paddingBottom = '12px';
    sheet('', [
      div('row', [ui.av(him ? 'ر' : ui.letter(her()), him ? 'ceo' : ''), div('grow', [el('h3', { text: him ? 'رئيس مجلس الإدارة' : her() }), him ? null : ui.m('مساعدة العمليات')]), navigator.onLine === false ? ui.tag('مفيش نت', 'late') : ui.tag('متصل', 'ok')]),
      div('white menu', [
        him ? null : ui.li(ic('chat', 24), 'الردود المعتمدة', '', null, function () { gm.part('replies'); tab('gm'); }),
        him ? null : ui.li(ic('link', 24), 'انسخي لينك التسجيل', '', ic('copy', 20), function () { copy(state.data.joinUrl); }),
        ui.li(ic('refresh', 24), 'تحديث', ago(), null, refresh), more,
        ui.li(ic('out', 24), 'خروج', '', null, function () { logout(); })
      ])
    ]);
  }

  /* ---------- the + button ---------- */

  function plus() {
    if (owner()) return sheet('أضيف إيه؟', home_.ownerAdd());
    var tile = function (icon, title, sub, fn) { return el('button', { type: 'button', 'class': 'white row tile', click: fn }, [ui.av(icon), div('grow', [ui.t(title), ui.m(sub)]), ic('chev', 20)]); };
    sheet('أضيفي إيه؟', [
      tile('user', 'عميل جديد', 'الرقم والاسم، والباقي بالضغط', function () { go('lead'); }),
      tile('money', 'دفعة وصلت', 'تختاري العميل، والباقي بالضغط', function () { go('payer'); }),
      tile('spark', 'سؤال أو اقتراح', 'يروح لـ AI-GM', function () { gm.part('talk'); tab('gm'); gm.focus(); }),
      ui.btns(btn('انسخي لينك التسجيل', '', function () { copy(state.data.joinUrl); }, 'link'))
    ]);
  }

  function copy(text) {
    var hand = g('انسخي النص بإيدك', 'انسخ النص بإيدك');
    if (!navigator.clipboard) return say(hand);
    navigator.clipboard.writeText(text).then(function () { say('اتنسخ'); }, function () { say(hand); });
  }
  /* Puts what was copied into a box; the phone may ask first. */
  function paste(field) {
    return el('button', { type: 'button', 'class': 'tag', 'aria-label': 'الصق', click: function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) return field().input.focus();
      navigator.clipboard.readText().then(function (x) { field().set(x.trim()); field().input.dispatchEvent(new Event('input', { bubbles: true })); }, function () { field().input.focus(); });
    } }, [ic('paste', 15), g('الصقي', 'الصق')]);
  }

  function resting() {
    var typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'search';
    return document.visibilityState === 'visible' && state.data && !typing && !state.dirty && !open && !state.busy;
  }

  var a = Object.assign({}, ui, {
    state: state, say: say, send: send, call: call, take: take, error: errorText, go: go, back: back, leave: leave, home: home, tab: tab, sheet: sheet, closeSheet: closeSheet, render: render, copy: copy, paste: paste,
    g: g, her: her, owner: owner, wide: function () { return big.matches; }, d: function () { return state.data; }
  });
  var gm = a.gm = window.YCSGm(a);
  var batches = a.batches = window.YCSBatches(a);
  var ops = a.ops = window.YCSOps(a);
  var home_ = a.work = window.YCSHome(a);
  var tips = window.YCSTips(a);
  var screens = Object.assign({}, home_.screens, ops.screens, batches.screens, gm.screens);
  app.addEventListener('input', function (e) { if (e.target.type !== 'search') state.dirty = true; });
  big.addEventListener('change', function () { if (!open) render(); });

  history.replaceState({ depth: 0 }, '');
  if (!DEMO) { try { state.code = localStorage.getItem(KEY) || ''; } catch (e) {} }
  render();
  if (state.code) send('load');

  document.addEventListener('visibilitychange', function () { if (resting()) send('load'); });
  /* The talk with AI-GM and the day's work refresh by themselves while that tab is open. */
  setInterval(function () { if (state.tab === 'gm' && resting()) send('load', null, '', null, true); }, 45000);
})();
