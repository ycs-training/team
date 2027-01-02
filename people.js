/* YCS - Training team app: the people who work here and what each one may do (owner, 2027-01-02). Only the owner opens these pages.
   No person's name or code lives in this public file. What is chosen here is checked again on the server (apps-script/People.gs). */
window.YCSPeople = function (a) {
  'use strict';
  var el = a.el, div = a.div, btn = a.btn, btns = a.btns, t = a.t, m = a.m, tag = a.tag, li = a.li, av = a.av, ic = a.ic, state = a.state, d = a.d;

  var LEVELS = ['مقفول', 'يشوف', 'يشتغل'];
  /* section: [icon, name, what each level means] */
  var SECTIONS = {
    customers: ['users', 'العملاء', ['مش بيشوف أي عميل', 'بيشوف الأسامي والمتابعة', 'بيسجّل ويتابع ويرد']],
    money: ['money', 'الفلوس', ['مش بيشوف أي فلوس', 'بيشوف مين دفع ومين عليه', 'بيسجّل الدفعات، والتأكيد عندك']],
    batches: ['layers', 'المجموعات', ['مش بيشوف المجموعات', 'بيشوف الحضور والتاسكات', 'بيسجّل الحضور والتاسكات']],
    replies: ['chat', 'الردود', ['مش بيشوف الردود', 'بيقرا وينسخ المعتمد', 'وكمان بيجهز رسايل لموافقتك']],
    numbers: ['chart', 'الأرقام', ['مش بيشوف الأرقام', 'بيشوف ملخص الشهر']]
  };
  var KEYS = Object.keys(SECTIONS);
  /* job: [for a woman, for a man, what it starts with in the order of the sections, own batches only] */
  var JOBS = {
    ops: ['مساعدة العمليات', 'مساعد العمليات', [2, 2, 2, 2, 0]], sales: ['مسؤولة مبيعات', 'مسؤول مبيعات', [2, 0, 1, 2, 0]], accounts: ['محاسبة', 'محاسب', [1, 1, 0, 0, 1]],
    trainer: ['مدربة', 'مدرب', [0, 0, 2, 1, 0], true], other: ['من الفريق', 'من الفريق', [0, 0, 0, 0, 0]]
  };
  var JOB_NAMES = [['ops', 'مساعد عمليات'], ['sales', 'مبيعات'], ['accounts', 'محاسب'], ['trainer', 'مدرب'], ['other', 'حاجة تانية']];

  function one(id) { return (d().people || []).filter(function (p) { return p.id === id; })[0]; }
  function job(p) { return (JOBS[p.job] || JOBS.other)[p.male ? 1 : 0]; }
  function by(p, she, he) { return p.male ? he : she; }
  /* The lines above are written for a man; for a woman the verbs turn. */
  function about(p, text) { return p.male ? text : text.replace(/(^|[\s،و])بي(?=[\u0621-\u064a])/g, '$1بت').replace(/(^|\s)وي(?=[\u0621-\u064a])/g, '$1وت'); }
  function face(p, cls) { return av(a.letter(p.name), (p.male ? '' : 'her ') + (cls || '')); }
  function gone(v) { v.appendChild(a.empty('مش موجود')); return { title: 'مش موجود' }; }
  function liveBatches() { return d().batches.filter(function (b) { return b.status === 'Planned' || b.status === 'Running'; }); }

  /* ---------- what each one did: every line under its own name ---------- */

  /* [a woman did, a man did, the owner did]; "#" = what it was about */
  var DID = {
    done: ['خلّصت: #', 'خلّص: #', ''], 'submit lead': ['سجّلت عميل جديد: #', 'سجّل عميل جديد: #'], 'submit contact': ['سجّلت رد عميل: #', 'سجّل رد عميل: #'], 'submit payment': ['سجّلت دفعة من #', 'سجّل دفعة من #'],
    'submit message': ['بعتت للموافقة: #', 'بعت للموافقة: #'], 'submit enroll': ['ضافت طالب: #', 'ضاف طالب: #'], 'submit session': ['سجّلت حضور #', 'سجّل حضور #'], 'submit recording': ['ضافت لينك تسجيل #', 'ضاف لينك تسجيل #'],
    'submit homework': ['سجّلت تاسكات #', 'سجّل تاسكات #'], 'submit project': ['رفعت مشروع #', 'رفع مشروع #'], 'submit withdraw': ['بعتت طلب انسحاب: #', 'بعت طلب انسحاب: #'], 'submit dismiss': ['قفلت حاجة كانت رجعت: #', 'قفل حاجة كانت رجعت: #'],
    'decide signup': ['قبلت تسجيل من اللينك: #', 'قبل تسجيل من اللينك: #'], 'decide signup no': ['راجعت تسجيل من اللينك: #', 'راجع تسجيل من اللينك: #'], follow: ['جهّزت متابعة #', 'جهّز متابعة #'], 'follow later': ['أجّلت متابعة #', 'أجّل متابعة #'],
    'photo': ['حطّت صورة #', 'حط صورة #', 'حطيت صورة #'], gm: ['كتبت لـ AI-GM', 'كتب لـ AI-GM', 'كتبت لـ AI-GM'], 'gm idea': ['بعتت اقتراح', 'بعت اقتراح'], gmDone: ['نفّذت رد', 'نفّذ رد'],
    'decide payment': ['', '', 'أكّدت دفعة من #'], decide: ['', '', 'وافقت على: #'], 'decide no': ['', '', 'رجّعت: #'], gmDecide: ['', '', 'رديت على سؤال أو اقتراح'], addTask: ['', '', 'بعت مهمة'], cancelTask: ['', '', 'لغيت مهمة: #'],
    approve: ['', '', 'وافقت على اقتراح من AI-GM'], reject: ['', '', 'رفضت اقتراح من AI-GM'], batch: ['', '', 'فتحت مجموعة جديدة'], moveSession: ['', '', 'غيّرت ميعاد #'], sessionCount: ['', '', 'غيّرت عدد سيشنز #'], batchPlace: ['', '', 'غيّرت مكان أو لينك #'],
    cancelBatch: ['', '', 'لغيت مجموعة #'], closeBatch: ['', '', 'قفلت مجموعة #'], certify: ['', '', 'طلّعت شهادات #'], fixName: ['', '', 'صحّحت اسم #'], fixPayment: ['', '', 'صحّحت دفعة #'], remind: ['', '', 'خدت قرار في رسالة ميعادها جه'],
    'user new': ['', '', 'ضفت #'], user: ['', '', 'غيّرت صلاحيات أو بيانات #'], userCode: ['', '', 'عملت كود جديد لـ #'], 'userStop on': ['', '', 'رجّعت دخول #'], 'userStop off': ['', '', 'وقّفت دخول #']
  };
  function did(x) {
    var him = x.who === 'owner', p = him ? null : one(x.who || 'assistant'), full = (x.action + ' ' + x.kind).trim(), key = DID[full] ? full : / no$/.test(full) && him ? 'decide no' : DID[x.action] ? x.action : '';
    var line = key ? DID[key][him ? 2 : p && p.male ? 1 : 0] : '';
    if (!line) return '';
    line = x.text ? line.replace('#', function () { return a.batches.named(x.text); }) : line.replace(/:? ?(لـ |من )?#/, '');
    return (him ? 'انت ' : (p ? p.name : 'حد من الفريق') + ' ') + line;
  }
  function acts(id, n) {
    return (d().acts || []).filter(function (x) { return !id || x.who === id; }).map(function (x) { return [x, did(x)]; }).filter(function (x) { return x[1]; }).slice(0, n).map(function (x) {
      var p = one(x[0].who);
      return li(x[0].who === 'owner' ? av('ر', 'ceo sm') : p ? face(p, 'sm') : av('user', 'sm'), x[1], a.when(x[0].at, d().today));
    });
  }

  /* ---------- the list; on the computer one table ---------- */

  function users(v) {
    var all = d().people || [], on = all.filter(function (p) { return p.active; }), off = all.filter(function (p) { return !p.active; }), add = btn('أضيف حد جديد', 'p' + (a.wide() ? ' fit' : ''), function () { a.go('newUser'); }, 'plus');
    var row = function (p) { return li(face(p), p.name, a.bits([job(p), p.active ? (p.only ? by(p, 'مجموعاتها بس', 'مجموعاته بس') : '') : by(p, 'شغلها القديم محفوظ باسمها', 'شغله القديم محفوظ باسمه')]), null, function () { a.go('user', p.id); }); };
    if (a.wide()) a.add(v, [a.card(table(on.concat(off)), 'flat'), div('row', add)]);
    else {
      a.add(v, [a.sec('بيدخلوا دلوقتي'), a.card([li(av('ر', 'ceo'), 'رئيس مجلس الإدارة', 'كل الصلاحيات، ومابتتغيرش', tag('انت', 'gold'))].concat(on.map(row)), 'flat')]);
      if (off.length) a.add(v, [a.sec('دخوله موقوف'), a.card(off.map(row), 'flat')]);
      v.appendChild(btns(add));
    }
    var last = acts('', a.wide() ? 14 : 8);
    if (last.length) a.add(v, [a.sec('آخر اللي حصل', 'كل حركة باسم صاحبها'), a.card(last, 'flat')]);
    return { title: 'المستخدمين والصلاحيات', sub: a.wide() ? 'كل الناس في جدول واحد. دوس على أي خانة تغيّرها' : 'مين يدخل، ومين يعمل إيه', wide: true };
  }
  function level(v) { return tag(LEVELS[v], v === 2 ? 'ok' : v ? 'gold' : 'no'); }
  function table(list) {
    var td = function (kids) { return el('td', {}, kids); };
    return el('table', {}, [el('thead', {}, el('tr', {}, ['المستخدم'].concat(KEYS.map(function (k) { return SECTIONS[k][1]; }), ['القرارات', 'الدخول']).map(function (x) { return el('th', { text: x }); }))),
      el('tbody', {}, [el('tr', {}, [td(div('row', [av('ر', 'ceo'), div('', [t('رئيس مجلس الإدارة'), m('انت')])]))].concat(KEYS.map(function (k) { return td(tag(k === 'numbers' ? 'يشوف' : 'يشتغل', 'ok')); }), [td(tag('انت بس', 'gold')), td('')]))].concat(list.map(function (p) {
        return el('tr', {}, [td(el('button', { type: 'button', 'class': 'row', click: function () { a.go('user', p.id); } }, [face(p), div('', [t(p.name), m(a.bits([job(p), p.active ? p.only ? by(p, 'مجموعاتها بس', 'مجموعاته بس') : '' : by(p, 'دخولها موقوف', 'دخوله موقوف')]))])]))].concat(KEYS.map(function (k) {
          return td(el('button', { type: 'button', 'class': 'cell', 'aria-label': SECTIONS[k][1] + '، ' + p.name + ': ' + LEVELS[p.can[k]], click: function () { change(p, k); } }, level(p.can[k])));
        }), [td(ic('lock', 20)), td(btn(p.active ? by(p, 'وقّفها', 'وقّفه') : by(p, 'رجّعها', 'رجّعه'), 's fit' + (p.active ? '' : ' p'), function () { stop(p); }))]));
      })))]);
  }
  /* One cell of the table. */
  function change(p, k) {
    var pick = a.seg(choices(k), p.can[k], SECTIONS[k][1], function (v) { say(v); }), line = m(''), say = function (v) { line.textContent = about(p, SECTIONS[k][2][v]); };
    say(p.can[k]);
    a.sheet(SECTIONS[k][1] + '، ' + p.name, [pick, line, btns(btn('احفظ', 'p', function () { var can = Object.assign({}, p.can); can[k] = pick.get(); save(p, { can: can }); }, 'check'))]);
  }
  function choices(k) { return LEVELS.slice(0, SECTIONS[k][2].length).map(function (x, i) { return [i, x]; }); }
  function values(p, more) { return Object.assign({ id: p.id, name: p.name, job: p.job, male: p.male, can: p.can, only: p.only }, more); }
  function save(p, more, then) { a.send('user', values(p, more), 'اتحفظ', then); }

  /* ---------- the five sections, and which batches ---------- */

  function editor(p, changed) {
    var can = Object.assign({}, p.can), only = p.only ? p.only.slice() : null, box = div('stack'), rows = div('card flat'), which = div('stack s');
    function draw() {
      rows.replaceChildren();
      KEYS.forEach(function (k) {
        var line = m(about(p, SECTIONS[k][2][can[k]] || ''));
        rows.appendChild(div('perm', [ic(SECTIONS[k][0], 22), div('grow', [t(SECTIONS[k][1]), line]), a.seg(choices(k), can[k], SECTIONS[k][1], function (v) { can[k] = v; line.textContent = about(p, SECTIONS[k][2][v]); if (k === 'batches') scope(); if (changed) changed(); })]));
      });
      scope();
    }
    function scope() {
      var list = liveBatches();
      which.replaceChildren(); which.hidden = !can.batches;
      a.add(which, [a.sec('أنهي مجموعات؟'), a.seg([['all', 'كل المجموعات'], ['own', by(p, 'مجموعاتها بس', 'مجموعاته بس')]], only ? 'own' : 'all', 'أنهي مجموعات', function (x) { only = x === 'own' ? [] : null; scope(); if (changed) changed(); })]);
      if (!only) return;
      a.add(which, [list.length ? a.card(list.map(function (b) {
        var c = a.checkbox(only.indexOf(b.id) > -1, div('grow', [t(b.course), m(a.ltr(b.id))]));
        c.addEventListener('input', function () { only = only.filter(function (x) { return x !== b.id; }); if (c.get()) only.push(b.id); if (changed) changed(); });
        return div('li', c);
      }), 'flat') : a.note('layers', 'مفيش مجموعات شغالة دلوقتي. أول ما تفتح مجموعة، ارجع هنا وعلّم عليها.')]);
    }
    draw();
    a.add(box, [rows, which]);
    box.get = function () { return { can: can, only: can.batches ? only : null }; };
    box.set = function (x) { p = x; can = Object.assign({}, x.can); only = x.only ? x.only.slice() : null; draw(); };
    return box;
  }
  function locked() { return a.card([div('row', [ic('lock', 22), div('grow', t('دايمًا عندك انت بس'))]), m('تأكيد إن الفلوس وصلت، الأسعار والخصومات، رد الفلوس، الشهادات، وصلاحيات أي حد.')]); }

  function user(v, id) {
    var p = one(id);
    if (!p) return gone(v);
    var keep = btns(btn('احفظ الصلاحيات', 'p', function () { save(p, edit.get()); }, 'check')), edit = editor(p, function () { keep.hidden = false; state.dirty = true; });
    keep.hidden = true;
    if (!p.active) v.appendChild(a.note('lock', by(p, 'دخولها موقوف. شغلها القديم محفوظ باسمها.', 'دخوله موقوف. شغله القديم محفوظ باسمه.')));
    a.add(v, [a.sec(by(p, 'بتعمل إيه في كل حتة؟', 'بيعمل إيه في كل حتة؟')), edit, keep, locked()]);
    if (p.active) {
      var n = a.work.hers().filter(function (x) { return x.who === p.id; }).length;
      v.appendChild(a.card(li(ic('day', 24), by(p, 'اللي عندها دلوقتي', 'اللي عنده دلوقتي'), '', div('row', [tag(String(n), 'gold'), ic('chev', 20)]), function () { state.turn = 'her'; state.person = p.id; a.go('turns'); }), 'flat'));
      v.appendChild(btns(btn('كود جديد', 's', function () {
        a.batches.sure('كود جديد لـ ' + p.name + '؟', by(p, 'الكود القديم هيقف في ساعتها على كل أجهزتها، وهتدخل بالجديد.', 'الكود القديم هيقف في ساعتها على كل أجهزته، وهيدخل بالجديد.'), 'اعمل كود جديد', function () { a.send('userCode', { id: p.id }, '', shown); });
      }, 'refresh'), btn('الاسم والشغل', 's', function () { about2(p); }, 'edit')));
    }
    v.appendChild(btns(btn(p.active ? by(p, 'وقّف دخولها', 'وقّف دخوله') : by(p, 'رجّع دخولها', 'رجّع دخوله'), p.active ? 's' : 'p', function () { stop(p); }, 'lock')));
    var last = acts(p.id, 8);
    if (last.length) a.add(v, [a.sec(by(p, 'آخر اللي عملته', 'آخر اللي عمله')), a.card(last, 'flat')]);
    return { title: p.name, sub: job(p) };
  }
  function stop(p) {
    if (!p.active) return a.batches.sure(by(p, 'ترجّع دخولها؟', 'ترجّع دخوله؟'), by(p, 'هتدخل بنفس الكود اللي كان معاها وبنفس الصلاحيات.', 'هيدخل بنفس الكود اللي كان معاه وبنفس الصلاحيات.'), by(p, 'رجّعها', 'رجّعه'), function () { a.send('userStop', { id: p.id, on: true }, 'رجع يقدر يدخل'); });
    a.batches.sure('توقّف دخول ' + p.name + '؟', by(p, 'الكود بتاعها هيقف في ساعتها، ومحدش غيرها هيتأثر. شغلها القديم يفضل باسمها، واللي عندها دلوقتي يروح لحد معاه نفس الصلاحية، ولو مفيش هتلاقيه «مش عند حد».', 'الكود بتاعه هيقف في ساعتها، ومحدش غيره هيتأثر. شغله القديم يفضل باسمه، واللي عنده دلوقتي يروح لحد معاه نفس الصلاحية، ولو مفيش هتلاقيه «مش عند حد».'), by(p, 'وقّفها', 'وقّفه'), function () { a.send('userStop', { id: p.id, on: false }, 'الدخول اتقفل'); });
  }
  function voiceSeg(male) { return a.seg([['1', 'أستاذ'], ['', 'أستاذة']], male ? '1' : '', 'البرنامج يكلمه إزاي'); }
  function about2(p) {
    var name = a.field('الاسم', a.input({ autocomplete: 'off' }, p.name)), work = a.chips(JOB_NAMES, p.job, 'شغله'), male = voiceSeg(p.male);
    a.sheet('الاسم والشغل', [name, div('lbl', 'شغله إيه؟'), work, div('lbl', 'البرنامج يكلمه بصيغة'), male, m('الصلاحيات ما بتتغيرش من هنا'), btns(btn('احفظ', 'p', function () { save(p, { name: name.get(), job: work.get(), male: !!male.get() }); }, 'check'))]);
  }

  /* ---------- someone new, and the code that shows once ---------- */

  function start(k, male) { var j = JOBS[k], can = {}; KEYS.forEach(function (x, i) { can[x] = j[2][i]; }); return { name: '', job: k, male: male, can: can, only: j[3] ? [] : null }; }
  function newUser(v) {
    var name = a.field('الاسم', a.input({ autocomplete: 'off' })), male = voiceSeg(true), kind = '', edit = editor(start('other', true)), rest = div('stack', [a.sec('صلاحياته', 'تقدر تغيّرها'), edit]);
    rest.hidden = true;
    var draw = function () { edit.set(start(kind, !!male.get())); rest.hidden = false; };
    male.addEventListener('input', function () { if (kind) { var now = edit.get(); edit.set(Object.assign(start(kind, !!male.get()), now)); } });
    a.add(v, [name, male, a.sec('شغله إيه؟'), a.chips(JOB_NAMES, null, 'شغله', function (k) { kind = k; draw(); }), rest, locked(), btns(btn('ضيفه واعمل الكود', 'p', function () {
      if (!name.get().trim()) return a.say('اكتب الاسم الأول');
      if (!kind) return a.say('اختار شغله الأول');
      a.send('user', Object.assign({ name: name.get(), job: kind, male: !!male.get() }, edit.get()), '', function (out) { a.leave(1, function () { shown(out); }); });
    }, 'check'))]);
    return { title: 'حد جديد', sub: 'الاسم وشغله، والباقي جاهز' };
  }
  function shown(out) {
    var c = out.code;
    if (!c) return;
    /* It stays nowhere on this device: only in the sheet below. */
    delete out.code; state.raw = JSON.stringify(out);
    /* After the page is drawn, which closes any open sheet. */
    setTimeout(function () {
      a.sheet('كود ' + c.name + ' جاهز', [div('white', [div('code', c.code), m('بيظهر مرة واحدة بس. ابعته بنفسك لصاحبه.', 'center')]), btns(btn('انسخ الكود', 'p', function () { a.copy(c.code); }, 'copy')), a.note('lock', 'كل واحد له كود لوحده. لو حد ساب الشغل بتوقف كوده هو بس، والباقي ما بيتأثرش.')]);
    }, 60);
  }

  /* ---------- for the people themselves ---------- */

  /* The sections open to someone who only looks. */
  function sections() {
    var to = { customers: ['customers', 'الأسامي والمتابعة'], money: ['money', 'مين دفع، ومين لسه عليه'], batches: ['batches', 'الحضور والتاسكات'], numbers: ['month', 'ملخص الشهر'] };
    return KEYS.filter(function (k) { return to[k] && a.can(k); }).map(function (k) { return li(ic(SECTIONS[k][0], 24), SECTIONS[k][1], to[k][1], null, function () { a.tab(to[k][0]); }); });
  }

  /* The pages speak to a woman, as they were first written. For a man every such word turns, on the page only: never in a customer's message, and never in what somebody typed. */
  var SHE = 'ابعتي ابعتيه ابعتيها اتأكدي أجّلي احفظي اختاري اخترتيه اخترتيهم اسألي أضيفي اطلبي افتحي افتحيها اقفلي اقفليه اقفليها اكتبي الصقي الصقيه ألغيها امسحيها انتي انسخي انشري بتحطي بتختاري بتختاريهم بتدوسي بترفعي بتسألي بتسجلي بتعلّمي بتكتبي بعتّي بعتيه تبعتي تبعتيه تبعتيها تختاري تختاريها تخلصيها تخلّصي تدوّري تراجعيها ترفعي ترفعيها تسألي تسجلي تعدّلي تعدّليها تغيّريه تغيّريها تفتحي تقدري تقفلي تكتبي تكلميه تلزقيه تلزقيها تنزّليه تنزّليها تنسخي جرّبي جهّزي حددي خلصتي دوّري دوسي راجعي ردّي سجّلتيها سجّلي سجّليه سجّليها شوفي ضيفي عدّليها علّمي عليكي عملتيه عملتيها غيّري فكّري كلّمي نزّلي نزّليه نسختيه نفذتي'.split(' ');
  var HE = { 'املي': 'املا', 'امليها': 'املاها', 'ألغيها': 'ألغيها' };
  SHE.forEach(function (w) { HE[w] = HE[w] || w.replace(/ي(ه|ها|هم)?$/, '$1'); });
  function man(text) { return String(text).replace(/[\u0621-\u0652\u0670]+/g, function (w) { return HE[w] || (w.charAt(0) === 'و' && HE[w.slice(1)] ? 'و' + HE[w.slice(1)] : w); }); }
  var eye = null, WHERE = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'placeholder'] };
  function turn(n) {
    if (n.nodeType === 3) { if (!n.parentNode || (n.parentNode.closest && n.parentNode.closest('.bubble,textarea'))) return; var x = man(n.data); if (x !== n.data) n.data = x; return; }
    if (n.nodeType !== 1 || n.matches('.bubble,textarea,svg,script')) return;
    ['aria-label', 'placeholder'].forEach(function (k) { var v = n.getAttribute(k); if (v && man(v) !== v) n.setAttribute(k, man(v)); });
    [].forEach.call(n.childNodes, turn);
  }
  function voice() {
    var on = !!(a.me() && a.me().male);
    if (on === !!eye) return;
    if (!on) { eye.disconnect(); eye = null; return; }
    eye = new MutationObserver(function (list) { list.forEach(function (x) { if (x.type === 'childList') [].forEach.call(x.addedNodes, turn); else turn(x.target); }); });
    eye.observe(document.body, WHERE);
  }

  return { screens: { users: users, user: user, newUser: newUser }, job: job, sections: sections, voice: voice, man: man, she: SHE };
};
