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
  var state = { code: '', data: null, at: 0, tab: 'home', stack: [], busy: false, dirty: false, search: '', stage: '', turn: '', focus: '', cheer: null, pick: '', person: '', month: 0, cache: {}, acts: 0, raw: '', tried: 0 };
  var msgTimer, open = null;

  function owner() { return state.data.role === 'owner'; }
  /* wording: she is addressed in the feminine, he in the masculine */
  function g(her, his) { return state.data && owner() ? his : her; }
  /* Who is looking, and what he may open: 1 = sees, 2 = works. The server refuses the rest anyway; here it is only not shown. */
  function me() { return (state.data && state.data.me) || null; }
  function can(section, level) { var p = me(); return owner() || (p ? p.can[section] >= (level || 1) : section !== 'numbers'); }
  /* Someone who works on batches only: they are his first page. */
  function solo() { return !owner() && !can('customers') && can('batches'); }
  function team() { return ((state.data && state.data.people) || []).filter(function (p) { return p.active; }); }
  function many() { return team().length > 1; }
  function personOf(id) { return ((state.data && state.data.people) || []).filter(function (p) { return p.id === id; })[0]; }
  /* On his screens: the one person who works with him by name, and "the team" when they are more. A thing always carries the name of its own person. */
  function her() { var on = team(); return on.length === 1 ? on[0].name : on.length || (state.data && state.data.people && state.data.people.length) ? 'الفريق' : (state.data && state.data.names && state.data.names.assistant) || 'مساعد العمليات'; }
  function who(id) { var p = personOf(id); return p ? p.name : her(); }
  /* A message to a customer goes to whoever may write to customers: the one it came from, or the first who may. The server decides the same way. */
  function sender(id) { var on = team().filter(function (p) { return p.can.customers === 2 && p.can.money; }); return on.some(function (p) { return p.id === id; }) || !on.length ? id : on[0].id; }
  /* "she recorded" or "he recorded", by the person the thing belongs to */
  function verb(id, she, he) { var on = team(), p = personOf(id) || (on.length === 1 ? on[0] : null); return p ? (p.male ? he : she) : on.length ? he : she; }

  function say(text) {
    msg.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msg.textContent = ''; }, 3800);
  }

  var READS = { load: 1, image: 1, receipt: 1, certificate: 1, card: 1, preview: 1, pushOn: 1, pushOff: 1 };
  function call(action, data) {
    if (!READS[action]) state.acts++;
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
      notext: g('مفيش نص معتمد للحالة دي، حددي ميعاد تاني', 'مفيش نص معتمد للحالة دي، حدد ميعاد تاني'), file: 'الملف كبير أو نوعه مش مدعوم', folder: 'فولدر الباتشات لسه مش متوصل', link: 'اللينك لازم يبدأ بـ https', norefund: 'السيشن التانية بدأت، فالرد بقى استثناء. افتح الطلب تاني وأكّد', gone: 'دي اتعملت قبل كده، ' + g('دوسي', 'دوس') + ' تحديث',
      role: 'دي مش ضمن صلاحياتك دلوقتي', dupname: 'فيه حد بالاسم ده قبل كده'
    };
    return E[out.error] ? E[out.error] + (out.info || '') : 'حصلت مشكلة، جرّب تاني';
  }

  /* after runs with the new data in place, before the screen is drawn again */
  function send(action, data, done, after) {
    if (state.busy) return;
    state.busy = true;
    say('لحظة...');
    call(action, data).then(function (out) {
      state.busy = false;
      if (!out.ok) {
        if (shut(out)) return;
        /* His permissions changed while this page was open: bring the new ones. */
        if (out.error === 'role') state.at = state.tried = 0;
        return say(errorText(out));
      }
      take(out);
      msg.textContent = '';
      if (done) say(done);
      if (after) after(out);
      closeSheet();
      render();
    }).catch(function (e) {
      state.busy = false;
      if (e && e.stack && window.console) console.error(e);
      say('مفيش اتصال، جرّب تاني');
    });
  }
  function shut(out) {
    if (out.error !== 'code' && out.error !== 'stopped') return false;
    logout(out.error === 'code' ? 'الكود مش مظبوط' : 'دخولك متوقف دلوقتي. كلّم رئيس مجلس الإدارة');
    return true;
  }

  /* ---------- every page brings what is new by itself, once a minute (owner, 2027-01-02) ---------- */

  var pulling = false;
  /* Quietly: nothing is drawn again when nothing changed, and what someone started meanwhile always wins. */
  function pull() {
    if (pulling || !resting()) return;
    pulling = true; state.tried = Date.now();
    var acts = state.acts, code = state.code;
    call('load').then(function (out) {
      pulling = false;
      if (!state.data || state.code !== code) return;
      if (!out.ok) { shut(out); return; }
      if (state.acts !== acts || !resting()) return;
      if (JSON.stringify(out) === state.raw) { state.at = Date.now(); return; }
      take(out);
      again();
    }).catch(function () { pulling = false; });
  }
  /* Draws the same page in the same place: what was opened stays open, and a word in the search box stays there. */
  function again() {
    var open = [].map.call(app.querySelectorAll('details[open]>summary .t'), function (x) { return x.textContent; }), find = app.querySelector('input[type=search]'), word = find && find.value, there = find && document.activeElement === find, y = window.scrollY;
    render();
    [].forEach.call(app.querySelectorAll('details>summary .t'), function (x) { if (open.indexOf(x.textContent) > -1) x.closest('details').open = true; });
    find = word || there ? app.querySelector('input[type=search]') : null;
    if (find) {
      if (find.value !== word) { find.value = word; find.dispatchEvent(new Event('input', { bubbles: true })); }
      if (there) { find.focus({ preventScroll: true }); find.setSelectionRange(word.length, word.length); }
    }
    window.scrollTo(0, y);
  }
  function take(out) {
    state.raw = JSON.stringify(out); state.data = out; state.at = state.tried = Date.now();
    if (out.role === 'owner') setTimeout(ops.fileAll, 0);
    push.ready();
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
    push.leave();
    state.code = ''; state.data = null; state.tab = 'home'; state.stack = []; state.search = ''; state.stage = ''; state.turn = ''; state.focus = ''; state.cheer = null; state.pick = ''; state.person = ''; state.month = 0; state.cache = {}; state.raw = '';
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
    var roles = [['', 'assistant', 'مساعد العمليات', 'أول حاجة مطلوبة تبقى قدامك'], ['ceo', 'owner', 'رئيس مجلس الإدارة', 'المستني قرارك يبقى قدامك']].concat(DEMO && window.YCS_LOCAL_PEOPLE ? window.YCS_LOCAL_PEOPLE().filter(function (p) { return p.id !== 'assistant'; }).map(function (p) { return ['', p.id, p.name, p.active ? 'للتجربة على الجهاز ده' : 'دخوله موقوف']; }) : []);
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
    if (DEMO) kids.push(ui.diam(), ui.card(roles.map(function (r) { return ui.li(ui.av(r[1] === 'owner' ? 'ر' : ui.letter(r[2]), r[0] || 'her'), 'شاشة ' + r[2], r[3], null, into(r[1])); }), 'flat'));
    app.replaceChildren(el('h1', { text: 'YCS - Training', hidden: '' }));
    ui.add(app, kids);
  }

  /* ---------- drawing ---------- */

  function render() {
    state.dirty = false;
    people.voice();
    if (!state.data) return login();
    if (!owner() && !state.stack.length && !opens(state.tab)) state.tab = 'home';
    var y = window.scrollY, d = state.data, now = state.stack[state.stack.length - 1], v = document.createDocumentFragment();
    if (d.trial) v.appendChild(div('demo', 'نسخة تجريبية: بيانات وهمية بس، ممنوع بيانات عميل حقيقي'));
    var head = now && !opens(now[0]) ? closed(v) : (now ? screens[now[0]] : screens[state.tab])(v, now && now[1]) || {};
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
  /* What each page needs. A page that is not here is for everyone who can reach it. */
  var NEED = { customers: ['customers', 1], customer: ['customers', 1], lead: ['customers', 2], signup: ['customers', 2], payer: ['money', 2], payment: ['money', 2], withdraw: ['money', 2], money: ['money', 1],
    batches: ['batches', 1], batch: ['batches', 1], student: ['batches', 1], sessionInfo: ['batches', 1], session: ['batches', 2], homework: ['batches', 2], recording: ['batches', 2], project: ['batches', 2], addStudents: ['batches', 2], message: ['replies', 2], month: ['numbers', 1] };
  function opens(name) { return !NEED[name] || can(NEED[name][0], NEED[name][1]); }
  function closed(v) { v.appendChild(ui.empty('القسم ده مش ضمن صلاحياتك')); return { title: 'مقفول' }; }
  function meButton() {
    return el('button', { type: 'button', 'class': 'round me' + (owner() ? '' : ' her'), 'aria-label': 'قايمة الحساب', text: owner() ? 'ر' : ui.letter(her()), click: menu });
  }
  /* The pages of a person who is not the owner, by what he may open. On the phone what does not fit goes to the name menu. */
  function tabs() {
    var one = solo();
    var all = [['home', one ? 'layers' : 'day', one ? 'مجموعاتي' : 'يومي'], can('customers') && ['customers', 'users', 'العملاء'], can('batches') && !one && ['batches', 'layers', 'المجموعات'],
      can('money') && !(can('customers', 2) && can('money', 2)) && ['money', 'money', 'الفلوس'], can('numbers') && ['month', 'chart', 'الأرقام']].filter(Boolean);
    return all;
  }
  function room() { return big.matches ? 9 : adds() ? 3 : 4; }
  function adds() { return owner() || can('customers', 2) || can('money', 2); }
  function bar() {
    var mine = owner() ? home_.turns().length : big.matches ? home_.work().length : 0, talk = gm.count(owner());
    var item = function (key, icon, text, n) {
      return el('button', { type: 'button', 'class': 'navi', 'aria-current': state.tab === key ? 'page' : null, click: function () { tab(key); } }, [div('ic', ic(icon, 23)), text, n ? el('span', { 'class': 'dot', text: String(n) }) : null]);
    };
    var low = function (icon, text, fn) { return el('button', { type: 'button', 'class': 'navi side-only low', click: fn }, [div('ic', ic(icon, 20)), text]); };
    var list = owner() ? [['home', 'home', 'الرئيسية'], ['customers', 'users', 'العملاء'], ['batches', 'layers', 'المجموعات']] : tabs().slice(0, room());
    list = list.map(function (x) { return item(x[0], x[1], x[2], x[0] === 'home' ? mine : 0); }).concat([item('gm', 'spark', 'AI-GM', talk)]);
    if (adds()) list.splice(Math.ceil(list.length / 2), 0, el('button', { type: 'button', 'class': 'fab', 'aria-label': owner() ? 'أضيف' : 'أضيفي', click: plus }, [ic('plus', 30, 3), el('span', { 'class': 'w', text: owner() ? 'أضيف' : 'أضيفي' })]));
    nav.hidden = false;
    nav.style.gridTemplateColumns = 'repeat(' + list.length + ',1fr)';
    nav.replaceChildren();
    ui.add(nav, [
      big.matches ? el('img', { 'class': 'side-only', src: 'logo-horizontal.png', alt: 'YCS - Training' }) : null, list,
      big.matches ? [low('day', owner() ? 'المهام' : 'كل الشغل', function () { tab('home', function () { if (owner()) state.turn = 'her'; go(owner() ? 'turns' : 'all'); }); }), can('replies') ? low('chat', 'الردود', function () { gm.part('replies'); tab('gm'); }) : null, low('refresh', 'تحديث', refresh), low('out', 'خروج', function () { logout(); })] : null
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
      div('row', [ui.av(him ? 'ر' : ui.letter(her()), him ? 'ceo' : ''), div('grow', [el('h3', { text: him ? 'رئيس مجلس الإدارة' : her() }), him ? null : ui.m(me() ? people.job(me()) : 'مساعدة العمليات')]), navigator.onLine === false ? ui.tag('مفيش نت', 'late') : ui.tag('متصل', 'ok')]),
      div('white menu', [
        him && state.data.people ? ui.li(ic('users', 24), 'المستخدمين والصلاحيات', 'مين يدخل، ومين يعمل إيه', null, function () { go('users'); }) : null,
        him ? null : tabs().slice(room()).map(function (x) { return ui.li(ic(x[1], 24), x[2], '', null, function () { tab(x[0]); }); }),
        him || !can('replies') ? null : ui.li(ic('chat', 24), 'الردود المعتمدة', '', null, function () { gm.part('replies'); tab('gm'); }),
        him || !can('customers', 2) ? null : ui.li(ic('link', 24), 'انسخي لينك التسجيل', '', ic('copy', 20), function () { copy(state.data.joinUrl); }),
        ui.li(ic('refresh', 24), 'تحديث', ago(), null, refresh), push.row(), more,
        ui.li(ic('out', 24), 'خروج', '', null, function () { logout(); })
      ])
    ]);
  }

  /* ---------- the + button ---------- */

  function plus() {
    if (owner()) return sheet('أضيف إيه؟', home_.ownerAdd());
    var tile = function (icon, title, sub, fn) { return el('button', { type: 'button', 'class': 'white row tile', click: fn }, [ui.av(icon), div('grow', [ui.t(title), ui.m(sub)]), ic('chev', 20)]); };
    sheet('أضيفي إيه؟', [
      !can('customers', 2) ? null : tile('user', 'عميل جديد', 'الرقم والاسم، والباقي بالضغط', function () { go('lead'); }),
      !can('money', 2) ? null : tile('money', 'دفعة وصلت', 'تختاري العميل، والباقي بالضغط', function () { go('payer'); }),
      tile('spark', 'سؤال أو اقتراح', 'يروح لـ AI-GM', function () { gm.part('talk'); tab('gm'); gm.focus(); }),
      !can('customers', 2) ? null : ui.btns(btn('انسخي لينك التسجيل', '', function () { copy(state.data.joinUrl); }, 'link'))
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
    g: g, her: her, who: who, sender: sender, verb: verb, many: many, team: team, me: me, can: can, solo: solo, owner: owner, wide: function () { return big.matches; }, d: function () { return state.data; }
  });
  var gm = a.gm = window.YCSGm(a);
  var batches = a.batches = window.YCSBatches(a);
  var ops = a.ops = window.YCSOps(a);
  var home_ = a.work = window.YCSHome(a);
  var people = a.people = window.YCSPeople(a);
  var push = window.YCSPush(a);
  var tips = window.YCSTips(a);
  var screens = Object.assign({}, people.screens, home_.screens, ops.screens, batches.screens, gm.screens);
  app.addEventListener('input', function (e) { if (e.target.type !== 'search') state.dirty = true; });
  big.addEventListener('change', function () { if (!open) render(); });

  history.replaceState({ depth: 0 }, '');
  if (!DEMO) { try { state.code = localStorage.getItem(KEY) || ''; } catch (e) {} }
  render();
  if (state.code) send('load');

  document.addEventListener('visibilitychange', pull);
  window.addEventListener('online', pull);
  /* Once a minute on every page; the talk with AI-GM a little faster, because an answer is on its way. */
  setInterval(function () { if (state.data && Date.now() - Math.max(state.at, state.tried) > (state.tab === 'gm' && !state.stack.length ? 45000 : 60000)) pull(); }, 3000);
})();
