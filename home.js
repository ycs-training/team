/* YCS - Training team app: what is on whom. Her day one thing at a time, his waiting decisions, the day report and the month. */
window.YCSHome = function (a) {
  'use strict';
  var el = a.el, div = a.div, btn = a.btn, btns = a.btns, t = a.t, m = a.m, tag = a.tag, li = a.li, av = a.av, ic = a.ic, state = a.state, d = a.d;
  var ops = a.ops, batches = a.batches, gm = a.gm;

  function today() { return d().today; }
  function one(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function isLate(x) { return x.status === 'open' && x.due && x.due < today(); }
  function hourNow() { return new Date().getHours(); }
  function hello() { return hourNow() < 12 ? 'صباح الخير' : 'مساء الخير'; }
  function top(name) { var s = state.stack[state.stack.length - 1]; return !!s && s[0] === name; }
  function closeTurn() { if (top('turn')) a.leave(); state.pick = ''; }

  /* ================= her: one list of everything that is on her ================= */

  function taskTitle(x) {
    var l = x.lead_id && ops.leadOf(x.lead_id);
    if (l && l.name) {
      if (x.step === 'first') return 'ردّي على ' + l.name;
      if (x.cert_id) return 'ابعتي شهادة ' + l.name;
      if (x.card_id) return 'ابعتي كارت الـ ID ' + (x.title.indexOf('بعد التعديل') > -1 ? 'بعد التعديل ' : '') + 'لـ ' + l.name;
      if (x.payment_id) return 'ابعتي الإيصال لـ ' + l.name;
    }
    var name = x.batch_id ? x.title.replace('، ' + x.batch_id, '') : x.title;
    return a.owner() ? name : name.replace(/^اطلب /, 'اطلبي ').replace(/^رد على /, 'ردّي على ').replace('وبعدها ابعت ', 'وبعدها ابعتي ');
  }
  function ask(x) {
    var box = a.area('', 'سؤالك');
    a.sheet('عندك سؤال؟', [m(taskTitle(x)), box, btns(btn('ابعتي السؤال', 'p', function () {
      a.send('gm', { kind: 'ask', taskId: x.id, text: box.value }, 'سؤالك اتبعت، والرد هيظهر في AI-GM');
    }, 'send'))]);
  }
  /* Done: say what was recorded and bring the next thing by itself. */
  function finish(x) {
    a.send('done', { id: x.id }, '', function () {
      var l = x.lead_id && ops.leadOf(x.lead_id), next = l && l.next_follow_up;
      a.home();
      state.focus = '';
      state.cheer = { text: 'اتسجلت: ' + taskTitle(x), sub: next ? 'المتابعة ' + a.near(next, today()) : '' };
    });
  }
  function taskHero(x) {
    var group = x.step === 'group', paper = x.payment_id || x.cert_id || x.card_id, kids = [];
    if (x.approved_text) kids.push(div('bubble', x.approved_text));
    if (paper) kids.push(btns(btn(x.cert_id ? 'شوفي الشهادة وابعتيها' : x.card_id ? 'شوفي الكارت وابعتيه' : 'شوفي الإيصال وابعتيه', 'p', function () { a.go('paper', x.id); }, x.cert_id ? 'cert' : x.card_id ? 'idcard' : 'receipt')));
    else if (x.phone) kids.push(btns(btn('ابعتي على واتساب', 'p', function () { ops.wa(x.phone, x.approved_text); }, 'send'), btn('', 'sq', function () { a.copy(x.approved_text); }, 'copy', 'انسخي النص')));
    else if (x.approved_text) kids.push(btns(btn(group ? 'انسخي رسالة الجروب' : 'انسخي النص', 'p', function () { a.copy(x.approved_text); }, 'copy')));
    kids.push(btns(btn(x.phone || group ? 'بعتّها' : 'خلصت', 's' + (kids.length ? '' : ' p'), function () { finish(x); }, 'check'), btn('عندي سؤال', 's', function () { ask(x); }, 'spark')));
    return kids;
  }

  /* rank: what came back from him, what is late, a new customer's first answer, messages of money and certificates, a registration, attendance, follow-ups, the rest */
  function work() {
    var out = [], put = function (x) { out.push(x); };
    d().requests.forEach(function (r) {
      if (r.status !== 'rejected') return;
      put({ key: r.id, rank: 0, at: r.created_at, icon: 'undo', title: ops.titleOf(r), sub: 'رجعت من الـ CEO', tag: ['رجعت', 'late'], hero: function () {
        return [a.note('chat', '«' + r.note + '»'), m('كل البيانات متكتبة، غيّري الغلط بس'), btns(btn('عدّليها وابعتيها تاني', 'p', function () { ops.again(r); }, 'edit')),
          btns(btn('تمام، اقفليها', 's', function () { a.send('submit', { kind: 'dismiss', replaces: r.id }, 'اتقفلت', function () { a.home(); }); }, 'x'))];
      } });
    });
    d().tasks.forEach(function (x) {
      if (x.status !== 'open') return;
      var l = x.lead_id && ops.leadOf(x.lead_id), money = x.payment_id || x.cert_id;
      put({ key: x.id, lead: x.lead_id, rank: isLate(x) ? 1 : x.step === 'first' ? 2 : money ? 3 : x.lead_id || x.step === 'group' ? 4 : 7, at: x.created_at, late: isLate(x),
        icon: x.cert_id ? 'cert' : x.card_id ? 'idcard' : x.payment_id ? 'receipt' : l && l.name ? a.letter(l.name) : x.step === 'group' ? 'layers' : 'day', title: taskTitle(x),
        sub: a.bits([x.step === 'first' && l ? 'سؤال جديد من ' + ops.source(l.source) : '', (l && l.course) || batches.courseOf(x.batch_id), isLate(x) ? 'كان ميعادها ' + a.near(x.due, today()) : x.due > today() ? 'ميعادها ' + a.near(x.due, today()) : '']),
        hero: function () { return taskHero(x); } });
    });
    d().requests.forEach(function (r) {
      if (r.kind !== 'signup' || r.status !== 'new') return;
      put({ key: r.id, lead: r.lead_id, rank: 5, at: r.created_at, late: r.created_at.slice(0, 10) < today(), icon: 'user', title: 'طلب من اللينك', sub: a.bits([r.data.name_en, 'وصل ' + a.when(r.created_at, today())]), hero: function () { return ops.signup(r, true); }, open: function () { a.go('signup', r.id); } });
    });
    batches.dueWork().forEach(put);
    d().follow.forEach(function (f) {
      var l = ops.leadOf(f.id), late = l.next_follow_up < today();
      put({ key: 'f' + f.id, lead: f.id, rank: late ? 1.5 : 6.5, at: l.next_follow_up, late: late, icon: a.letter(l.name), title: 'متابعة ' + l.name, sub: a.bits([l.course, ops.STAGES[l.stage], late ? 'كان ميعادها ' + a.near(l.next_follow_up, today()) : '']), hero: function () { return ops.follow(f); } });
    });
    return out.sort(function (x, y) {
      var on = function (z) { return state.focus && (z.lead === state.focus || z.key === state.focus) ? 0 : 1; }, fx = on(x), fy = on(y);
      return fx - fy || x.rank - y.rank || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0);
    });
  }
  function lead(x) { return x.icon.length > 2 ? av(x.icon) : av(x.icon); }
  function endTag(x) { return x.tag ? tag(x.tag[0], x.tag[1]) : x.late ? tag('متأخرة', 'late') : null; }
  function line(x) { return li(lead(x), x.title, x.sub, endTag(x), x.open || function () { a.go('item', x.key); }); }
  function heroOf(x, kicker) {
    return a.hero([div('between', [t(kicker, 'kick'), endTag(x) || a.turn('دورك', true)]), div('big', x.title), x.sub && x.sub.length ? m(x.sub) : null].concat(x.hero()));
  }
  function withCeo() {
    return d().requests.filter(function (r) { return r.status === 'new' && r.kind !== 'signup' && r.mine !== false; }).map(function (r) { return { icon: batches.ICONS[r.kind] || 'file', title: ops.titleOf(r), sub: 'اتبعتت ' + a.when(r.created_at, today()) }; })
      .concat(gm.waits().map(function (r) { return { icon: 'spark', title: r.text, sub: gm.what(r) + ' · ' + a.when(r.at, today()) }; }));
  }
  function ceoLine(x) { return li(av(x.icon), x.title, x.sub, a.turn('عند الـ CEO')); }
  function mine(key) { var x = (d().mine || []).filter(function (x) { return x.key === key; })[0]; return x ? x.items : []; }
  function doneItems() { return ['sent', 'money', 'session', 'other', 'tasks'].reduce(function (all, k) { return all.concat(mine(k)); }, []).sort(function (x, y) { return x.at < y.at ? 1 : -1; }); }

  /* Someone who works on batches only sees them on his first page; someone who only looks finds his sections there. */
  function firstPage(v) {
    var works = ['customers', 'money', 'batches'].some(function (k) { return a.can(k, 2); });
    if (!works && !work().length && !doneItems().length) { v.appendChild(a.card(a.people.sections(), 'flat')); return { title: hello() + ' يا ' + a.her(), sub: a.dayName(today()) }; }
    var h = myHome(v);
    if (a.solo()) { var on = batches.running(); a.add(v, [a.sec('المجموعات', String(on.length)), on.length ? on : a.empty('لسه مفيش مجموعات ليك')]); h.title = 'مجموعاتي'; }
    if (!works) v.appendChild(a.card(a.people.sections(), 'flat'));
    return h;
  }
  function myHome(v) {
    var list = work(), done = doneItems().length, c = state.cheer, all = done + list.length;
    if (!list.length && done) return myEnd(v, true);
    var main = div('stack'), side = div('stack');
    if (c) {
      a.add(main, [div('toast', [av('check', 'ok sm'), div('grow', c.text), c.sub ? el('small', { text: c.sub }) : null]),
        div('center', [div('row', a.ring(done, all, 118)), t('برافو، فاضل ' + list.length)]), a.diam()]);
      main.children[1].firstChild.style.justifyContent = 'center';
    } else if (list.length) main.appendChild(div('row', [a.ring(done, all, 58), div('grow', [t('خلصتي ' + done + ' من ' + all), m('مترتبين بالأهم، واحدة واحدة')])]));
    if (!list.length) a.add(main, [div('row', a.ring(0, 0, 58)), a.card([t('مفيش حاجة عليكي دلوقتي'), m('أي حاجة جديدة هتظهر هنا أول ما توصل')])]);
    else main.appendChild(heroOf(list[0], c ? 'اللي بعدها جت لوحدها' : 'اللي عليكي دلوقتي'));
    if (a.wide()) {
      allList(side, state.turn || 'me');
      a.add(v, div('cols', [div('stack grow', main), div('stack grow', side)]));
    } else {
      v.appendChild(main);
      if (list.length > 1) a.add(v, [a.sec('بعدها', 'كل الشغل', function () { a.go('all'); }), a.card(list.slice(1, 4).map(line), 'flat')]);
      else v.appendChild(a.card(li(ic('day', 26), 'كل الشغل', 'عند الـ CEO، واللي خلص', null, function () { a.go('all'); }), 'flat'));
    }
    return { title: c ? 'يومي' : hello() + ' يا ' + a.her(), sub: a.dayName(today()), wide: true };
  }

  function allList(v, part) {
    var list = work(), up = withCeo(), done = doneItems(), late = list.filter(function (x) { return x.late || x.rank === 0; }), rest = list.filter(function (x) { return late.indexOf(x) < 0; });
    v.appendChild(a.turnSeg([['me', 'عليكي', list.length, 'up'], ['ceo', 'عند الـ CEO', up.length, 'up'], ['done', 'خلص', done.length]], part, function (x) { state.turn = x; a.render(); }));
    if (part === 'me') {
      if (late.length) a.add(v, [a.sec('الأول'), a.card(late.map(line), 'flat')]);
      if (rest.length) a.add(v, [a.sec('النهاردة'), a.card(rest.map(line), 'flat')]);
      if (!list.length) v.appendChild(a.empty('مفيش حاجة عليكي دلوقتي'));
    } else if (part === 'ceo') v.appendChild(up.length ? a.card(up.map(ceoLine), 'flat') : a.empty('مفيش حاجة مستنية الـ CEO'));
    else v.appendChild(done.length ? a.card(done.map(function (x) { return li(av('check', 'ok sm'), batches.named(x.text), x.at ? a.clock(x.at) : ''); }), 'flat') : a.empty('لسه مفيش حاجة خلصت النهاردة'));
  }
  function allScreen(v) {
    allList(v, state.turn || 'me');
    v.appendChild(a.card(li(ic('chart', 24), 'يومي في أرقام', 'اللي عملتيه النهاردة', null, function () { a.go('myday'); }), 'flat'));
    return { title: 'كل شغل النهاردة', sub: 'خلصتي ' + doneItems().length + ' من ' + (doneItems().length + work().length) };
  }
  function itemScreen(v, key) {
    var x = work().filter(function (w) { return w.key === key; })[0];
    if (!x) { v.appendChild(a.empty('دي اتعملت قبل كده')); return { title: 'خلصت' }; }
    v.appendChild(heroOf(x, 'المطلوب'));
    return { title: 'شغل النهاردة', sub: a.dayName(today()) };
  }

  function group(icon, text, items) {
    if (!items.length) return li(ic(icon, 24), text, '', el('span', { 'class': 'money', style: 'font-size:19px', text: '0' }));
    return drill(text, items.length, items, ic(icon, 24));
  }
  function drill(text, n, items, icon) {
    return el('details', {}, [el('summary', {}, [div('row grow', [icon || null, t(text)]), div('row', [tag(String(n), 'gold'), div('turnme', ic('chev', 18))])])].concat(
      items.map(function (i) { return div('item', (i.at ? (/^\d\d:\d\d$/.test(i.at) ? a.clock(i.at) : a.when(i.at, today())) + '  ' : '') + batches.named(i.text)); })));
  }
  function myEnd(v, whole) {
    var left = work().length, done = doneItems().length, up = withCeo(), next = nextDay();
    var ring = div('row', a.ring(done, done + left, 104)); ring.style.justifyContent = 'center';
    a.add(v, [div('center', [ring, div('big', left ? 'فاضل ' + left + ' وتخلّصي يومك' : 'برافو يا ' + a.her() + '، خلصتي يومك')]),
      a.card([group('send', 'رسايل اتبعتت', mine('sent')), a.can('customers') ? group('user', 'عملاء جداد', mine('leads')) : null, a.can('money') ? group('money', 'دفعات سجّلتيها', mine('money')) : null, a.can('batches') ? group('cal', 'حضور سيشن', mine('session')) : null, group('day', 'حاجات تانية', mine('other').concat(mine('tasks')))], 'flat')]);
    if (up.length) a.add(v, [a.sec('لسه عند الـ CEO', String(up.length)), a.card(up.slice(0, 4).map(ceoLine), 'flat')]);
    if (next) a.add(v, [a.sec(next[0] === a.addDays(today(), 1) ? 'أول حاجة بكرة' : 'أول حاجة جاية'), a.card(li(av(next[1]), next[2], a.bits([a.near(next[0], today()), next[3]]), null, next[4]), 'flat')]);
    if (whole) v.appendChild(a.card(li(ic('day', 26), 'كل الشغل', 'عند الـ CEO، واللي خلص', null, function () { a.go('all'); }), 'flat'));
    return { title: whole ? 'آخر اليوم' : 'يومي في أرقام', sub: a.dayName(today()) };
  }
  function nextDay() {
    var out = d().leads.filter(function (l) { return l.next_follow_up > today() && l.stage !== 'Lost' && l.stage !== 'Registered'; }).map(function (l) { return [l.next_follow_up, a.letter(l.name), 'متابعة ' + l.name, l.course, function () { a.go('customer', l.id); }]; });
    d().sessions.forEach(function (s) { if (s.status !== 'done' && s.date > today()) out.push([s.date, 'cal', 'سيشن ' + s.no, batches.courseOf(s.batch_id), function () { a.go('batch', s.batch_id); }]); });
    return out.sort(function (x, y) { return x[0] < y[0] ? -1 : 1; })[0];
  }

  /* ================= him: whose turn it is ================= */

  var RANK = { payment: 0, withdraw: 1, project: 3, session: 4, homework: 5, enroll: 5, message: 5, recording: 5 };
  function turns() {
    var out = [];
    d().requests.forEach(function (r) {
      var p = r.data, name = r.lead_id ? ops.leadOf(r.lead_id).name : '', quick = r.kind === 'session' || r.kind === 'homework', when = a.when(r.created_at, today());
      var x = { key: r.id, rank: RANK[r.kind], at: r.created_at, kind: r.kind, icon: r.kind === 'payment' && name ? a.letter(name) : batches.ICONS[r.kind] || 'file', title: ops.titleOf(r), sub: 'من ' + a.who(r.by) + ' · ' + when };
      if (r.kind === 'payment') {
        x.title = 'دفعة من ' + name; x.sub = a.bits([a.many() ? 'من ' + a.who(r.by) : '', p.method, when]); x.end = div('money', [a.num(p.amount), el('small', { text: ' ' + a.cur(p.currency) })]);
        x.rail = a.rail([a.who(r.by) + a.verb(r.by, ' سجّلت', ' سجّل'), 'تأكيدك', 'الإيصال'], 1);
        x.acts = btns(btn('شوف وأكّد', 'p', function () { see(x); }, 'eye'), btn('رجّعها', '', function () { ops.giveBack(r); }, 'undo'));
      } else if (quick) {
        x.sub = r.kind === 'session' ? [p.present + ' من ' + p.total + ' حضروا', p.away.length ? ' · ما حضروش: ' + p.away.join('، ') : ''] : 'وصل من ' + p.names.join('، ');
        if (a.many()) x.sub = [].concat(x.sub, ' · سجّله ' + a.who(r.by));
        x.acts = btns(btn('موافق', 'p s', function () { a.send('decide', { id: r.id, ok: true }, 'تمت الموافقة', closeTurn); }, 'check'), btn('رجّعها', 's', function () { ops.giveBack(r); }, 'undo'));
      } else x.acts = btns(btn('شوف وقرّر', 'p s', function () { see(x); }, 'eye'), btn('رجّعها', 's', function () { ops.giveBack(r); }, 'undo'));
      x.detail = function (v) { return r.kind === 'payment' ? ops.approve(v, r, closeTurn) : batches.approve(v, r, closeTurn); };
      out.push(x);
    });
    gm.waits().forEach(function (r) {
      var x = { key: r.id, rank: 2, at: r.at, kind: 'gm', icon: 'spark', cls: 'gm', title: gm.what(r) + ' من ' + a.who(r.who), sub: r.text, detail: function (v) { v.appendChild(gm.decide(r)); return { title: gm.what(r) + ' من ' + a.who(r.who), sub: a.when(r.at, today()) }; } };
      if (r.kind === 'price') {
        var price = a.field('السعر، انت اللي بتحدده', a.input({ autocomplete: 'off' }));
        x.title = 'سؤال عن سعر';
        x.make = function () { return [price, btns(btn('ابعته لـ ' + a.who(r.who), 'p s', function () { a.send('gmDecide', { id: r.id, ok: true, text: price.get() }, 'ردك اتبعت', closeTurn); }, 'send'))]; };
      }
      x.acts = btns(btn('رد عليه', 'p s', function () { see(x); }, 'edit'));
      out.push(x);
    });
    (d().due || []).forEach(function (r) {
      var blank = /\{[^{}\n]+\}/.test(r.message), x = { key: 'd' + r.id, rank: 6, at: '', kind: 'due', icon: 'chat', title: r.title, sub: a.bits([batches.courseOf(r.batch_id), 'النص تقدر تعدّله']) };
      x.acts = btns(blank ? btn('كمّل النص', 'p s', function () { see(x); }, 'edit') : btn('موافق', 'p s', function () { a.send('remind', { id: r.id, ok: true, message: r.message }, 'اتبعتت لـ ' + a.her(), closeTurn); }, 'check'),
        btn('مش محتاجينها', 's', function () { a.send('remind', { id: r.id, ok: false }, 'اتشالت', closeTurn); }, 'x'));
      x.more = function () { see(x); };
      x.detail = function (v) { return batches.dueMessage(v, r, closeTurn); };
      out.push(x);
    });
    gm.ideas().forEach(function (s) {
      var x = { key: 'i' + s.id, rank: 7, at: s.created_at, kind: 'idea', icon: 'spark', cls: 'gm', title: 'اقتراح من AI-GM', sub: s.title, detail: function (v) { v.appendChild(gm.idea(s)); return { title: 'اقتراح من AI-GM', sub: a.when(s.created_at, today()) }; } };
      x.acts = btns(btn('شوف وقرّر', 'p s', function () { see(x); }, 'eye'), btn('ارفض', 's', function () { a.send('reject', { id: s.id }, 'اترفض', closeTurn); }, 'x'));
      out.push(x);
    });
    return out.sort(function (x, y) { return x.rank - y.rank || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0); });
  }
  function see(x) {
    if (a.wide() && state.tab === 'home' && !state.stack.length) { state.pick = x.key; return a.render(); }
    a.go('turn', x.key);
  }
  function turnCard(x) {
    var title = t(x.title);
    return a.card(div('stack s', [div('between', [x.more ? el('button', { type: 'button', 'class': 'grow', style: 'text-align:start;min-height:40px', click: x.more }, [title, m(x.sub)]) : title, x.end || a.turn('دورك', true)]), x.more ? null : m(x.sub)].concat(x.make ? x.make() : x.acts)));
  }
  function turnLine(x, on) {
    var c = li(av(x.icon, x.cls), x.title, x.kind === 'payment' ? a.bits([x.end.textContent, x.sub]) : x.sub, null, function () { see(x); });
    var box = a.card(c, 'flat');
    if (on) box.style.boxShadow = 'inset 0 0 0 2.5px var(--pri)';
    return box;
  }

  var HERS = { signup: ['user', 'طلب من اللينك: '], follow: ['', 'متابعة '], back: ['undo', 'رجعت: '] };
  function hers() {
    var out = (d().hers || []).map(function (h) { var l = h.kind === 'back' && h.lead_id && ops.leadOf(h.lead_id); return { icon: HERS[h.kind][0] || a.letter(h.text), title: HERS[h.kind][1] + batches.named(l && l.name ? l.name : h.text), sub: a.when(h.at, today()), late: h.late, lead: h.lead_id, who: h.who }; });
    batches.dueWork().forEach(function (x) { out.push({ icon: x.icon, title: x.title, sub: x.sub, late: x.late, who: x.who }); });
    d().tasks.forEach(function (x) { if (x.status === 'open') out.push({ icon: x.lead_id ? a.letter(ops.leadOf(x.lead_id).name) : 'day', title: taskTitle(x), sub: x.due ? 'ميعادها ' + a.near(x.due, today()) : '', late: isLate(x), task: x, who: x.who }); });
    /* More than one person: each line says whose it is, and what nobody may do now is the first to see. */
    out.forEach(function (x) { if (x.who === '' && d().people) { x.late = x.nobody = true; } else if (a.many()) x.sub = ['عند ' + a.who(x.who)].concat(x.sub && x.sub.length ? [' · '].concat(x.sub) : []); });
    return out.sort(function (x, y) { return (y.late ? 1 : 0) - (x.late ? 1 : 0); });
  }
  function hersLine(x) {
    var end = x.nobody ? tag('مش عند حد', 'late') : x.late ? tag('متأخرة', 'late') : null;
    if (!x.task) return li(av(x.icon), x.title, x.sub, end, x.lead ? function () { a.go('customer', x.lead); } : null);
    return li(av(x.icon), x.title, x.sub, end, function () {
      a.sheet(x.title, [x.task.approved_text ? div('bubble', x.task.approved_text) : null, m(x.sub), btns(btn('إلغاء المهمة', '', function () { a.send('cancelTask', { id: x.task.id }, 'اتلغت'); }, 'x'))]);
    });
  }
  function sums(list, value, currency) {
    var out = {};
    list.forEach(function (x) { var k = x[currency || 'currency']; out[k] = Math.round(((out[k] || 0) + Number(value(x))) * 100) / 100; });
    return out;
  }
  function confirmed() { return d().payments.filter(function (p) { return p.created_at.slice(0, 10) === today(); }); }
  /* one tile for each currency; pounds always shown */
  function moneyTiles(sum, label, main, fn) {
    return ['EGP'].concat(sum.SAR ? ['SAR'] : []).map(function (c) { return a.stat(a.num(sum[c] || 0), a.cur(c) + ' ' + label, main, fn && fn(c)); });
  }
  function payLines(list) {
    return list.map(function (p) { var l = ops.leadOf(p.lead_id); return li(av(a.letter(l.name)), l.name, a.bits([a.money(p.amount, p.currency), p.method, a.near(p.paid_on, today())]), null, function () { a.go('customer', p.lead_id); }); });
  }
  function listScreen(v, x) { a.add(v, x.lines().length ? a.card(x.lines(), 'flat') : a.empty('مفيش حاجة هنا')); return { title: x.title, sub: x.sub }; }

  function ceoHome(v) {
    var list = turns(), his = hers(), late = his.filter(function (x) { return x.late; });
    var wide = a.wide(), left = div('stack'), money = sums(confirmed(), function (p) { return p.amount; });
    if (wide) {
      var now = list.filter(function (x) { return x.key === state.pick; })[0] || list[0], mid = div('stack'), right = div('stack');
      a.add(left, [a.sec('مستني ردك', String(list.length)), list.length ? list.map(function (x) { return turnLine(x, x === now); }) : a.empty('مفيش حاجة مستنياك')]);
      a.add(left, [a.sec('عند ' + a.her() + ' ' + his.length, 'كله', function () { state.turn = 'her'; a.go('turns'); }), his.length ? a.card(his.slice(0, 8).map(hersLine), 'flat') : a.empty('مفيش حاجة')]);
      lateNote(left, late);
      if (now) { var h = now.detail(mid); mid.insertBefore(div('', [div('big', h.title), h.sub ? m(h.sub) : null, now.rail ? div('railtop', now.rail) : null]), mid.firstChild); }
      else mid.appendChild(a.card([t('مفيش حاجة مستنياك دلوقتي'), m('أي حاجة جديدة هتظهر هنا')]));
      a.add(right, [a.sec('اتأكدت النهاردة'), div('stats', moneyTiles(money, 'اتأكدت', false, todayMoney(money)))]);
      month(right, 0, true);
      b(right);
      [left, mid, right].forEach(function (x, i) { x.style.flex = ['0 0 27%', '1 1 0', '0 0 30%'][i]; });
      v.appendChild(div('cols', [left, mid, right]));
      return { title: hello(), sub: a.bits(['رئيس مجلس الإدارة', a.dayName(today())]), wide: true };
    }
    v.appendChild(div('stats', [a.stat(String(list.length), 'مستني ردك', true, function () { state.turn = 'me'; a.go('turns'); }), a.stat(String(his.length), 'عند ' + a.her(), false, function () { state.turn = 'her'; a.go('turns'); })].concat(
      moneyTiles(money, 'اتأكدت', false, todayMoney(money)))));
    var x = list[0];
    if (x) v.appendChild(a.hero([div('between', [t('أول حاجة مستنياك', 'kick'), a.turn('دورك', true)]), div('row', [av(x.icon, x.cls), div('grow', [t(x.title), m(x.sub)]), x.end || null]), x.rail ? div('', x.rail) : null].concat(x.make ? x.make() : x.acts)));
    else v.appendChild(a.card([t('مفيش حاجة مستنياك دلوقتي'), m('أي حاجة جديدة هتظهر هنا أول ما توصل')]));
    if (list.length > 1) a.add(v, [a.sec('بعدها', 'كله', function () { state.turn = 'me'; a.go('turns'); }), a.card(list.slice(1, 4).map(function (y) { return li(av(y.icon, y.cls), y.title, y.kind === 'payment' ? a.bits([y.end.textContent, y.sub]) : y.sub, null, function () { see(y); }); }), 'flat')]);
    lateNote(v, late);
    linkNote(v);
    v.appendChild(reports());
    return { title: hello(), sub: a.bits(['رئيس مجلس الإدارة', a.dayName(today())]) };
  }
  function b(v) { batches.running().slice(0, 2).forEach(function (x, i) { if (!i) v.appendChild(a.sec('المجموعات الشغالة')); v.appendChild(x); }); linkNote(v); v.appendChild(reports()); }
  /* The same on the phone and on the computer. */
  function reports() { return btns(btn('تقرير اليوم', 's', function () { a.go('day'); }, 'day'), btn('ملخص الشهر', 's', function () { a.go('month', 0); }, 'chart')); }
  function todayMoney(money) { return function (c) { return function () { a.go('list', { title: 'اتأكدت النهاردة', sub: a.money(money[c] || 0, c), lines: function () { return payLines(confirmed().filter(function (p) { return p.currency === c; })); } }); }; }; }
  function lateNote(v, late) {
    if (late.length) v.appendChild(el('button', { type: 'button', 'class': 'note', click: function () { state.turn = 'her'; a.go('turns'); } }, [ic('alert', 22), el('span', { text: 'متأخرة عند ' + a.her() + ': ' + late.slice(0, 2).map(function (y) { return y.title; }).join('، ') + (late.length > 2 ? '، وكمان ' + (late.length - 2) : '') })]));
  }
  function linkNote(v) { var k = d().link; if (k && k.error) v.appendChild(a.note('alert', 'الشيتات لسه ما اتحدثتش' + (k.at ? ' من ' + k.at : '') + '. بيتجرب تاني لوحده كل خمس دقايق.')); }

  function turnsScreen(v) {
    var part = state.turn === 'her' || state.turn === 'done' ? state.turn : 'me', list = turns(), his = hers();
    var day = d().day || [], of = function (k) { var x = day.filter(function (y) { return y.key === k; })[0]; return x ? x.items : []; }, done = of('tasks').concat(of('decided'));
    v.appendChild(a.turnSeg([['me', 'دورك', list.length, 'up'], ['her', 'عند ' + a.her(), his.length, 'up'], ['done', 'خلص', done.length]], part, function (x) { state.turn = x; a.render(); }));
    if (part === 'me') {
      a.add(v, list.length ? list.map(turnCard) : a.empty('مفيش حاجة مستنياك'));
      if (his.length) a.add(v, [a.sec('عند ' + a.her(), 'كله', function () { state.turn = 'her'; a.render(); }), a.card(his.slice(0, 2).map(hersLine), 'flat')]);
    } else if (part === 'her') {
      var on = a.many() ? a.team() : [], of1 = function (id) { return his.filter(function (x) { return x.who === id; }); }, shown = state.person && on.some(function (p) { return p.id === state.person; }) ? of1(state.person) : his;
      if (on.length) v.appendChild(a.chips([['', 'الكل ' + his.length]].concat(on.map(function (p) { return [p.id, p.name + ' ' + of1(p.id).length]; })), shown === his ? '' : state.person, 'عند مين', function (x) { state.person = x; a.render(); }));
      a.add(v, shown.length ? a.card(shown.map(hersLine), 'flat') : a.empty('مفيش حاجة دلوقتي'));
    }
    else a.add(v, done.length ? [of('tasks').length ? [a.sec(a.her() + a.verb('', ' خلّصت', ' خلّص')), a.card(of('tasks').map(doneLine), 'flat')] : null, of('decided').length ? [a.sec('قراراتك'), a.card(of('decided').map(doneLine), 'flat')] : null] : a.empty('لسه مفيش حاجة خلصت النهاردة'));
    return { title: 'الشغل ماشي فين', sub: 'مين عليه الدور في كل حاجة' };
  }
  function doneLine(x) { return li(av('check', 'ok sm'), batches.named(x.text), x.at ? a.clock(x.at) : ''); }
  function turnScreen(v, key) {
    var x = turns().filter(function (y) { return y.key === key; })[0];
    if (!x) { v.appendChild(a.empty('دي خلصت خلاص')); return { title: 'خلصت' }; }
    return x.detail(v);
  }

  /* + for him: a task for her, a batch, or a word to AI-GM */
  function ownerAdd(pre) {
    pre = pre || {};
    var box = div('stack'), draw = function (k) {
      box.replaceChildren();
      if (k === 'batch') return a.add(box, [m('الكورس والأيام والساعة بالضغط، والتطبيق يحسب آخر سيشن'), btns(btn('افتح مجموعة جديدة', 'p', function () { a.go('newBatch', String(Math.random()).slice(2) + Date.now()); }, 'layers'))]);
      if (k === 'gm') { var w = a.area('', 'كلامك لـ AI-GM'); return a.add(box, [w, btns(btn('ابعت', 'p', function () { a.send('gm', { kind: 'ask', text: w.value }, 'اتبعت، والرد هيظهر في AI-GM'); }, 'send'))]); }
      var title = a.field('المطلوب', a.input({ autocomplete: 'off' }, pre.title)), text = a.field('النص المعتمد (لو فيه)', a.area(pre.text, '', '')), day = a.dayPick([[today(), 'النهاردة'], [a.addDays(today(), 1), 'بكرة']], today(), 'آخر ميعاد', { min: today() });
      text.input.removeAttribute('aria-label');
      var on = a.team(), to = on.length > 1 ? a.chips(on.map(function (p) { return [p.id, p.name]; }), null, 'لمين') : null;
      a.add(box, [to ? [div('lbl', 'لمين؟'), to] : null, pre.title ? null : a.chips([a.verb('', 'انشري البوست المعتمد', 'انشر البوست المعتمد'), a.verb('', 'كلّمي عميل', 'كلّم عميل'), a.verb('', 'فكّري المجموعة', 'فكّر المجموعة'), ['', 'حاجة تانية']], null, 'المطلوب', function (x) { title.set(x); if (!x) title.input.focus(); }), title, text, div('lbl', 'آخر ميعاد'), day,
        btns(btn(to ? 'ابعتها' : 'ابعتها لـ ' + a.her(), 'p', function () { if (to && !to.get()) return a.say('اختار لمين الأول'); a.send('addTask', { title: title.get(), approved: text.get(), due: day.get(), to: to ? to.get() : on.length ? on[0].id : '' }, 'اتبعتت'); }, 'send'))]);
    };
    draw('task');
    return [pre.title ? null : a.seg([['task', 'مهمة لـ ' + a.her()], ['batch', 'مجموعة'], ['gm', 'لـ AI-GM']], 'task', 'النوع', draw), box];
  }

  /* ================= the day report and the month ================= */

  function dayScreen(v) {
    var day = d().day, late = day.filter(function (x) { return x.key === 'late'; })[0], got = confirmed(), money = sums(got, function (p) { return p.amount; }), fresh = d().leads.filter(function (l) { return l.created_at.slice(0, 10) === today(); }), tasks = d().tasks, done = tasks.filter(function (x) { return x.status === 'done'; });
    v.appendChild(div('stats', moneyTiles(money, 'اتأكدت', true, function (c) { return function () { a.go('list', { title: 'اتأكدت النهاردة', sub: a.money(money[c] || 0, c), lines: function () { return payLines(confirmed().filter(function (p) { return p.currency === c; })); } }); }; }).concat([
      a.stat(String(fresh.length), 'عملاء جداد', false, function () { a.go('people', { title: 'عملاء النهاردة', ids: fresh.map(function (l) { return l.id; }) }); }), a.stat(done.length + '/' + tasks.length, 'مهام خلصت', false, function () { state.turn = 'done'; a.go('turns'); })])));
    a.add(v, [a.sec(a.g('', 'دوس على أي رقم يفتح تفاصيله')), a.card(day.filter(function (x) { return x.items.length; }).map(function (x) { return drill(x.label, x.items.length, x.items); }), 'flat')]);
    if (!day.some(function (x) { return x.items.length; })) { v.lastChild.remove(); v.appendChild(a.empty('لسه مفيش حاجة حصلت النهاردة')); }
    turns().filter(function (x) { return x.kind === 'session'; }).forEach(function (x) { v.appendChild(turnCard(x)); });
    v.appendChild(late && late.items.length ? a.note('alert', 'فيه متأخر: ' + late.items.length + '، افتحه من فوق') : a.note('check', 'مفيش حاجة متأخرة'));
    return { title: 'تقرير اليوم', sub: a.bits([a.dayName(today()), 'لحد دلوقتي']) };
  }

  function monthOf(back) { var p = today().split('-').map(Number), x = new Date(Date.UTC(p[0], p[1] - 1 - back, 1)); return x.toISOString().slice(0, 7); }
  function monthData(back) {
    var key = monthOf(back), on = function (x) { return String(x || '').slice(0, 7) === key; }, warm = { interested: 1, thinking: 1, join: 1, waiting: 1 }, said = {}, reg = {};
    (d().contacts || []).forEach(function (c) { if (warm[c.outcome]) said[c.lead_id] = 1; });
    d().registrations.forEach(function (r) { reg[r.lead_id] = 1; });
    var all = d().leads.filter(function (l) { return on(l.created_at); }), paid = all.filter(function (l) { return reg[l.id]; });
    var warmOnes = all.filter(function (l) { return reg[l.id] || said[l.id] || ['Interested', 'Follow-up', 'Ready to Register', 'Waiting for Batch', 'Registered'].indexOf(l.stage) > -1; });
    var count = function (of) { var c = {}; of.forEach(function (x) { if (x[0]) (c[x[0]] = c[x[0]] || []).push(x[1]); }); return Object.keys(c).map(function (k) { return [k, c[k]]; }).sort(function (x, y) { return y[1].length - x[1].length; }); };
    return {
      key: key, all: all, replied: all.filter(function (l) { return l.first_contact || l.stage !== 'New Lead'; }), warm: warmOnes, paid: paid, cold: warmOnes.filter(function (l) { return !reg[l.id]; }),
      got: d().payments.filter(function (p) { return on(p.paid_on); }), owing: d().registrations.filter(function (r) { return !r.status && Number(r.left) > 0; }), back: d().registrations.filter(function (r) { return r.status === 'Refunded' && on(r.refunded_at); }),
      sources: count(all.map(function (l) { return [l.source, l]; })), lost: count(all.filter(function (l) { return l.stage === 'Lost'; }).map(function (l) { return [l.lost_reason, l]; }))
    };
  }
  function ids(list) { return list.map(function (l) { return l.id; }); }
  function bar(text, list, max, title, warm) {
    return el('button', { type: 'button', 'class': 'barrow', click: function () { a.go('people', { title: title || text, ids: ids(list), task: warm }); } }, [div('between', [el('span', { text: text }), div('row', [el('b', { text: String(list.length) }), ic('chev', 14)])]), div('hbar', el('i', { style: 'width:' + Math.round(list.length / Math.max(1, max) * 100) + '%' }))]);
  }
  function month(v, back, small) {
    var x = monthData(back), money = sums(x.got, function (p) { return p.amount; }), left = sums(x.owing, function (r) { return r.left; }), refund = sums(x.back, function (r) { return r.refunded; }), n = x.all.length;
    var got = moneyTiles(money, 'اتحصّلت', true, function (c) { return function () { a.go('list', { title: 'اتحصّلت في ' + monthName(x.key), sub: a.money(money[c] || 0, c), lines: function () { return payLines(x.got.filter(function (p) { return p.currency === c; })); } }); }; });
    var due = moneyTiles(left, 'لسه باقية', false, function (c) { return function () { a.go('people', { title: 'لسه عليهم باقي', ids: x.owing.filter(function (r) { return r.currency === c; }).map(function (r) { return r.lead_id; }) }); }; });
    if (a.can('money')) a.add(v, small || got.length + due.length < 3 ? div('stats', got.concat(due)) : [div('stats', got), div('stats', due)]);
    if (!a.can('customers')) { if (!a.can('money')) v.appendChild(a.empty('الأرقام بتظهر من الأقسام المفتوحة ليك')); return; }
    if (x.back.length && a.can('money')) v.appendChild(a.note('undo', 'اترد في الشهر: ' + Object.keys(refund).map(function (c) { return a.money(refund[c], c); }).join('، ')));
    a.add(v, [a.sec('العملاء وقفوا فين', small ? monthName(x.key) : ''), n ? a.card([bar('سألوا', x.all, n, 'كل اللي سألوا'), bar('اتردّ عليهم', x.replied, n), bar('مهتمين', x.warm, n), bar('دفعوا', x.paid, n)]) : a.empty('لسه مفيش عملاء في الشهر ده')]);
    if (small) return;
    if (x.cold.length) v.appendChild(a.card(li(av('users'), 'مهتمين وما دفعوش', x.cold.length + ' من ' + x.warm.length + ' مهتم', null, function () { a.go('people', { title: 'مهتمين وما دفعوش', ids: ids(x.cold), task: true }); }), 'flat'));
    if (x.sources.length) a.add(v, [a.sec('جايين منين'), a.card(x.sources.map(function (s) { return bar(ops.source(s[0]), s[1], n); }))]);
    if (x.lost.length) a.add(v, [a.sec('ليه ما كملوش'), div('chips', x.lost.map(function (s) { var name = ops.REASONS[s[0]] || s[0]; return el('button', { type: 'button', 'class': 'chip', text: name + ' ' + s[1].length, click: function () { a.go('people', { title: 'ما كملوش: ' + name, ids: ids(s[1]) }); } }); }))]);
  }
  function monthName(key) { return a.MONTHS[Number(key.slice(5)) - 1]; }
  function monthScreen(v, back) {
    /* A page of its own for someone the numbers are open to. */
    if (back === undefined) back = state.month;
    v.appendChild(a.seg([[0, monthName(monthOf(0))], [1, monthName(monthOf(1))]], back || 0, 'الشهر', function (x) { if (top('month')) state.stack[state.stack.length - 1][1] = x; else state.month = x; a.render(); }));
    month(v, back || 0);
    return { title: 'ملخص الشهر', sub: monthName(monthOf(back || 0)) + (back ? '' : ' · لحد النهاردة') };
  }
  function peopleScreen(v, x) {
    var list = x.ids.map(function (id) { return one(d().leads, id); }).filter(Boolean);
    a.add(v, list.length ? a.card(list.map(function (l) { return ops.personLine(l); }), 'flat') : a.empty('مفيش حد هنا'));
    if (x.task && list.length && a.owner()) a.add(v, [btns(btn('ابعتها مهمة لـ ' + a.her(), 'p', function () { a.sheet('مهمة لـ ' + a.her(), ownerAdd({ title: a.verb('', 'كلّمي: ', 'كلّم: ') + x.title, text: list.map(function (l) { return '- ' + l.name + (l.course ? '، ' + l.course : ''); }).join('\n') })); }, 'send'))]);
    return { title: x.title, sub: list.length + (list.length === 1 ? ' عميل' : list.length > 2 && list.length < 11 ? ' عملاء' : ' عميل') };
  }

  return {
    work: work, turns: turns, hers: hers, ownerAdd: ownerAdd, closeTurn: closeTurn, finish: finish, heroStrip: function () { var x = work()[0]; return x ? { done: doneItems().length, all: doneItems().length + work().length, x: x } : null; }, openItem: function (x) { if (x.open) x.open(); else a.go('item', x.key); },
    screens: { home: function (v) { return a.owner() ? ceoHome(v) : firstPage(v); }, all: allScreen, item: itemScreen, myday: function (v) { return myEnd(v); }, turns: turnsScreen, turn: turnScreen, day: dayScreen, month: monthScreen, people: peopleScreen, list: listScreen }
  };
};
