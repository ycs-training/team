/* YCS - Training team app: batches, attendance, tasks, projects, certificates and ready messages. No data or message text lives in this public file. */
window.YCSBatches = function (a) {
  'use strict';
  var el = a.el, div = a.div, btn = a.btn, btns = a.btns, t = a.t, m = a.m, tag = a.tag, li = a.li, av = a.av, ic = a.ic, state = a.state, d = a.d, g = a.g;

  var KINDS = { signup: 'طلب من اللينك', message: 'رسالة جاهزة', enroll: 'إضافة لمجموعة', session: 'حضور', recording: 'لينك تسجيل', homework: 'تاسكات وصلت', project: 'مشروع تخرج', withdraw: 'طلب انسحاب' };
  var ICONS = { payment: 'money', message: 'chat', enroll: 'layers', session: 'cal', recording: 'link', homework: 'file', project: 'file', withdraw: 'undo' };
  var B_STATUS = { Planned: ['لسه ما بدأتش', 'gold'], Running: ['شغالة', 'ok'], Closed: ['خلصت', ''], Cancelled: ['اتلغت', 'late'] };
  var S_STATUS = { Active: '', Certified: 'أخد الشهادة', 'Not completed': 'ما كملش', Withdrawn: 'انسحب' };
  var PROJECT = { Accepted: 'المشروع اتقبل', 'Needs changes': 'المشروع محتاج تعديل' };
  var COURSE_SHORT = { 'Finance & Accounting Bootcamp': 'Finance & Accounting' };
  var CEO = 'الـ CEO';

  function one(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function today() { return d().today; }
  function courseOf(id) { var b = id && one(d().batches, id); return b ? b.course : ''; }
  /* A title that carries a batch number reads better with its course; the number stays when two open batches are the same course. */
  function named(text) {
    return d().batches.reduce(function (out, b) { return d().batches.some(function (x) { return x.id !== b.id && x.course === b.course && live(x); }) ? out : out.split(b.id).join(b.course); }, String(text));
  }
  function courses() { return d().lists.courses.map(function (c) { return [c, COURSE_SHORT[c] || c]; }); }
  function sessionsOf(id) { return d().sessions.filter(function (s) { return s.batch_id === id; }).sort(function (x, y) { return x.no - y.no; }); }
  function studentsOf(id) { return d().students.filter(function (s) { return s.batch_id === id; }); }
  function onRoll(id) { return studentsOf(id).filter(function (s) { return s.status === 'Active'; }); }
  function here(id) { return studentsOf(id).filter(function (s) { return s.status !== 'Withdrawn'; }); }
  function nameOf(st) { var l = one(d().leads, st.lead_id); return l ? l.name : st.name_en; }
  function isDone(s) { return s.status === 'done'; }
  function live(b) { return b.status === 'Planned' || b.status === 'Running'; }
  function waiting(kind, sessionId) { return d().requests.some(function (r) { return r.status === 'new' && r.kind === kind && r.data.session_id === sessionId; }); }
  function received(s, st) { return d().homework.some(function (h) { return h.id === s.id + '|' + st.id; }); }
  function seen(s) { var out = {}; d().attendance.forEach(function (x) { if (x.id.indexOf(s.id + '|') === 0) out[x.id.split('|')[1]] = x.state; }); return out; }
  function left(st) { var r = one(d().registrations, st.registration_id); return r && !r.status ? Number(r.left) : 0; }
  function curOf(st) { var r = one(d().registrations, st.registration_id); return r ? r.currency : 'EGP'; }
  function place(b) { return (b.delivery === 'Offline' ? 'أوفلاين' : 'أونلاين'); }
  function daysOf(b) { return b.days.split(',').filter(Boolean).map(function (x) { return a.DAYS[x]; }).join(' و'); }
  function gone(v) { v.appendChild(a.empty('دي اتعملت قبل كده، أو مش موجودة')); return { title: 'مش موجودة' }; }
  function key(x) { return x && typeof x === 'object' ? x : { id: x }; }
  /* One question before something that cannot be taken back. */
  function sure(title, text, yes, fn) { a.sheet(title, [m(text), btns(btn(yes, 'p', fn, 'check'), btn('رجوع', '', a.closeSheet))]); }
  function submit(values, f) {
    values.replaces = (f && f.replaces) || '';
    a.send('submit', values, 'اتبعتت، مستنية موافقة ' + CEO, function () { a.leave(); });
  }
  function steps(now, third) { return a.card(a.rail([g('اختيارك', 'اختيارها'), 'موافقة ' + CEO, third], now)); }

  /* Files go up one by one; a file that went up is not sent again if a later step fails. */
  var uploading = false;
  function upload(list, then) {
    if (uploading || state.busy) return;
    if (!list.length) return then();
    if (list.some(function (x) { return x.input.files[0].size > 14000000; })) return a.say(a.error({ error: 'file' }));
    uploading = true;
    a.say('برفع الملفات...');
    list.reduce(function (before, x) {
      return before.then(function () { return window.YCSReceipt.encode(x.input.files[0]); }).then(function (body) {
        return a.call('upload', { studentId: x.studentId, sessionId: x.sessionId || '', name: x.input.files[0].name, file: body });
      }).then(function (out) { if (!out.ok) throw out; x.input.value = ''; });
    }, Promise.resolve()).then(function () { uploading = false; then(); })
      .catch(function (out) { uploading = false; a.say(out && out.error ? a.error(out) : 'الملف مااترفعش، جرّب تاني'); });
  }

  /* ---------- what is due from her in the batches ---------- */

  function dueWork() {
    var out = [], now = new Date(), clock = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    if (!a.can('batches', 2)) return out;
    d().batches.forEach(function (b) {
      /* One person is asked for the attendance of each batch. */
      if (!live(b) || !onRoll(b.id).length || (d().taken || {})[b.id]) return;
      var who = (d().keeper || {})[b.id];
      var all = sessionsOf(b.id), next = all.filter(function (s) { return !isDone(s); })[0];
      if (next && next.date <= today() && !waiting('session', next.id)) {
        var late = next.date < today(), ready = late || clock >= b.time, roll = onRoll(b.id);
        out.push({
          who: who, key: 's' + next.id, rank: late ? 1 : ready ? 4.5 : 6.8, at: next.date + ' ' + b.time, late: late, icon: 'cal', title: g('سجّلي حضور سيشن ', 'حضور سيشن ') + next.no, sub: a.bits([b.course, roll.length + ' طلبة', a.near(next.date, today()) + ' ' + a.clock(b.time)]),
          hero: function () { return [div('row', roll.slice(0, 7).map(function (x) { return av(a.letter(nameOf(x)), 'sm'); })), btns(btn('سجّلي الحضور', 'p', function () { a.go('session', next.id); }, 'check'))]; },
          open: function () { a.go('session', next.id); }
        });
      }
      all.forEach(function (s) {
        if (isDone(s) && !s.recording && !waiting('recording', s.id)) out.push({
          who: who, key: 'r' + s.id, rank: 6, at: s.date, late: s.date < today(), icon: 'link', title: 'لينك تسجيل سيشن ' + s.no, sub: a.bits([b.course, a.near(s.date, today())]),
          hero: function () { return [btns(btn('ضيفي اللينك', 'p', function () { a.go('recording', s.id); }, 'link'))]; }, open: function () { a.go('recording', s.id); }
        });
      });
    });
    return out;
  }

  /* ---------- list, and one batch at a glance ---------- */

  function progress(all) { var hit = false; return a.prog(all.map(function (s) { if (isDone(s)) return 'd'; if (!hit) { hit = true; return 'n'; } return ''; })); }
  function rate(id) { var n = 0, all = 0; sessionsOf(id).forEach(function (s) { var x = seen(s); Object.keys(x).forEach(function (k) { all++; if (x[k] === 'present') n++; }); }); return all ? Math.round(n / all * 100) + '%' : '—'; }
  function short(b) {
    var all = sessionsOf(b.id), done = all.filter(isDone).length, next = all.filter(function (s) { return !isDone(s); })[0], n = here(b.id).length;
    return el('button', { type: 'button', 'class': 'card stack s', style: 'text-align:start;color:inherit', click: function () { a.go('batch', b.id); } }, [
      div('between', [t(b.course), tag(B_STATUS[b.status][0], B_STATUS[b.status][1])]), m(a.bits([a.ltr(b.id), place(b), n + (n > 2 && n < 11 ? ' طلبة' : ' طالب')])),
      all.length && b.status !== 'Cancelled' ? progress(all) : null,
      all.length && b.status !== 'Cancelled' ? m(next ? a.bits(['سيشن ' + next.no + ' من ' + all.length, a.near(next.date, today()) + ' ' + a.clock(b.time)]) : 'خلصت ' + done + ' سيشن') : null]);
  }
  function running() { return d().batches.filter(live).map(short); }
  function listView(v) {
    var on = d().batches.filter(live), off = d().batches.filter(function (b) { return !live(b); });
    if (a.owner()) v.appendChild(btns(btn('مجموعة جديدة', 'p', function () { a.go('newBatch', String(Math.random()).slice(2) + Date.now()); }, 'plus')));
    a.add(v, on.map(short));
    if (!d().batches.length) v.appendChild(a.empty(a.owner() ? 'لسه مفيش مجموعات' : 'لسه مفيش مجموعات، رئيس مجلس الإدارة هو اللي بيفتحها'));
    if (off.length) a.add(v, [a.sec('اللي فاتت'), off.map(short)]);
    return { title: 'المجموعات', sub: on.length ? 'شغالة وجاية: ' + on.length : '' };
  }

  /* who needs a word: two tasks in a row missed, or money left */
  function care(b) {
    var done = sessionsOf(b.id).filter(isDone), i = done.length - 2, out = [];
    onRoll(b.id).forEach(function (s) {
      var owes = left(s);
      if (i > 0 && !received(done[i], s) && !received(done[i - 1], s)) out.push([s, 'ما سلّمش تاسكين ورا بعض', 'رسالة', '']);
      if (owes > 0) out.push([s, 'باقي ' + a.money(owes, curOf(s)), 'تذكير', 'balance']);
    });
    return out;
  }
  function free(b) {
    var asked = {};
    d().requests.forEach(function (r) { if (r.status === 'new' && r.kind === 'enroll') asked[r.lead_id] = 1; });
    return d().registrations.filter(function (r) {
      return !r.status && !asked[r.lead_id] && r.course === b.course && r.format === (b.type === 'P' ? 'Private' : 'Group') && !d().students.some(function (s) { return s.registration_id === r.id; });
    });
  }
  function batchView(v, id) {
    var b = one(d().batches, id), him = a.owner(), works = !him && a.can('batches', 2), sends = works && a.can('replies', 2), toOne = !him && a.can('customers', 2) && a.can('replies', 2);
    if (!b) return gone(v);
    var all = sessionsOf(id), done = all.filter(isDone), next = all.filter(function (s) { return !isDone(s); })[0], people = here(id), isLive = live(b), owe = people.filter(function (s) { return left(s) > 0; });
    var num = function (n, text, fn) { return el(fn ? 'button' : 'div', { type: fn ? 'button' : null, click: fn || null }, [el('b', { text: n }), m(text)]); };
    v.appendChild(a.card(div('stack s', [div('between', [t(next ? 'سيشن ' + next.no + ' من ' + all.length : 'خلصت ' + done.length + ' سيشن'), all.length ? m((next ? 'تخلص ' : 'خلصت ') + a.near(all[all.length - 1].date, today())) : null]), progress(all),
      div('four', [num(String(people.length), 'طلبة'), num(rate(id), 'حضور'), num(done.filter(function (s) { return s.recording; }).length + '/' + done.length, 'تسجيلات'), !a.can('money') ? null : num(String(owe.length), 'عليه باقي', owe.length ? function () { a.go('people', { title: 'لسه عليهم باقي', ids: owe.map(function (s) { return s.lead_id; }) }); } : null)])])));
    var mine = d().requests.filter(function (r) { return r.status === 'new' && ((r.data.session_id || '').indexOf(id + '-S') === 0 || r.data.batch_id === id); });
    if (mine.length && !him) v.appendChild(a.note('clock', 'مستني موافقة ' + CEO + ': ' + mine.map(function (r) { return KINDS[r.kind]; }).join('، ')));
    if (him && done.length && people.some(function (s) { return d().gaps[s.id]; })) {
      var ready = people.filter(function (s) { return d().gaps[s.id] && !d().gaps[s.id].length; }).length;
      v.appendChild(a.card(li(av('cert'), 'الشهادات', ready ? 'جاهزين: ' + ready : 'مين ناقصه إيه', ready ? tag('جاهزة', 'ok') : null, function () { a.go('certs', id); }), 'flat'));
    }
    var need = isLive ? care(b) : [];
    if (need.length) a.add(v, [a.sec('محتاجين متابعة', String(need.length)), a.card(need.map(function (x) {
      return li(av(a.letter(nameOf(x[0]))), nameOf(x[0]), x[1], him || toOne ? tag(x[2], 'gold') : null, function () { if (!toOne) a.go('student', x[0].id); else a.go('message', { leadId: x[0].lead_id, key: x[3] }); });
    }), 'flat')]);
    if (done.length && people.length) {
      var got = 0; done.forEach(function (s) { people.forEach(function (x) { if (received(s, x)) got++; }); });
      v.appendChild(a.card([div('between', [t('التاسكات'), m(got + ' من ' + done.length * people.length + ' وصلوا')]), div('hbar', el('i', { style: 'width:' + Math.round(got / (done.length * people.length) * 100) + '%' }))]));
    }
    if (next && b.status !== 'Cancelled') {
      a.add(v, [a.sec('السيشن الجاية'), a.card(div('stack s', [t(a.bits([a.near(next.date, today()), a.clock(b.time) + ' بتوقيت مصر'])), m(b.place ? a.bits([a.bdi(b.place)]) : 'اللينك أو المكان لسه مش محدد'),
        him ? div('chips', [chip('غيّر الميعاد', 'cal', function () { a.go('moveSession', next.id); }), chip(b.delivery === 'Offline' ? 'المكان' : 'اللينك', 'link', function () { a.go('batchPlace', id); }), chip('عدد السيشنز', '', function () { a.go('sessionCount', id); }),
          chip('إلغاء المجموعة', '', function () { sure('تلغي المجموعة؟', 'كل اللي دفع ليه استرداد كامل. مش هتقدر ترجّعها.', 'ألغيها', function () { a.send('cancelBatch', { id: id }, 'اتلغت'); }); }, 'bad')])
          : works && next.date <= today() && onRoll(id).length && !waiting('session', next.id) ? btns(btn('سجّلي الحضور', 'p s', function () { a.go('session', next.id); }, 'check')) : null]))]);
    }
    var out = works && a.can('customers') && isLive ? free(b) : [];
    a.add(v, a.sec('الطلبة', String(people.length)));
    if (out.length) v.appendChild(btns(btn('ضيفي طلبة (' + out.length + ' مستنيين مجموعة)', 'p', function () { a.go('addStudents', id); }, 'plus')));
    var list = studentsOf(id);
    a.add(v, list.length ? a.card(list.map(function (s) {
      var n = done.filter(function (x) { return received(x, s); }).length;
      return li(av(a.letter(nameOf(s))), nameOf(s), a.bits([S_STATUS[s.status], done.length && s.status !== 'Withdrawn' ? 'تاسكات ' + n + ' من ' + done.length : '', PROJECT[s.project]]), null, function () { a.go('student', s.id); });
    }), 'flat') : a.empty('لسه مفيش طلبة في المجموعة'));
    if (sends && b.status !== 'Cancelled' && list.length) v.appendChild(btns(btn('رسالة جاهزة للمجموعة', 's', function () { a.go('message', { batchId: id }); }, 'chat')));
    if (all.length) a.add(v, [a.sec('السيشنز', done.length + ' من ' + all.length), a.card(all.map(function (s) {
      var x = seen(s), ks = Object.keys(x), p = ks.filter(function (k) { return x[k] === 'present'; }).length;
      return li(isDone(s) ? av('check', 'ok sm') : av(s.no, 'sm'), 'سيشن ' + s.no, a.bits([a.near(s.date, today()), isDone(s) ? 'حضر ' + p + ' من ' + ks.length : '', isDone(s) && !s.recording ? 'التسجيل لسه' : '']), null, function () { a.go('sessionInfo', s.id); });
    }), 'flat')]);
    return { title: b.course, sub: a.bits([place(b), b.type === 'P' ? 'Private' : 'Group', daysOf(b) + ' ' + a.clock(b.time), a.ltr(b.id)]), end: null };
  }
  function chip(text, icon, fn, cls) { return el('button', { type: 'button', 'class': 'chip ' + (cls || ''), click: fn }, [icon ? ic(icon, 16) : null, text]); }

  function studentView(v, id) {
    var s = one(d().students, id), him = a.owner();
    if (!s) return gone(v);
    var b = one(d().batches, s.batch_id), done = sessionsOf(s.batch_id).filter(isDone), gaps = him && d().gaps[id], n = done.filter(function (x) { return received(x, s); }).length, owes = left(s);
    var came = done.filter(function (x) { return seen(x)[id] === 'present'; }).length;
    v.appendChild(a.card([a.kv('الاسم في الشهادة', a.ltr(s.name_en)), a.kv('رقم الطالب', a.ltr(s.student_no)), a.kv('الحالة', S_STATUS[s.status]), done.length ? a.kv('الحضور', came + ' من ' + done.length) : null, done.length ? a.kv('التاسكات', n + ' من ' + done.length) : null,
      a.kv('المشروع', PROJECT[s.project]), owes ? a.kv('الباقي عليه', a.money(owes, curOf(s))) : null, s.cert_no ? a.kv('رقم الشهادة', a.ltr(s.cert_no)) : null]));
    if (gaps && b.status !== 'Planned') v.appendChild(a.note(gaps.length ? 'alert' : 'check', gaps.length ? 'الشهادة ناقصها: ' + gaps.join('، ') : 'الشهادة جاهزة تطلع'));
    if (s.cert_no) v.appendChild(btns(certButton(id, false), b.delivery === 'Offline' ? certButton(id, true) : null));
    if (!him && a.can('batches', 2) && s.status !== 'Withdrawn' && s.project !== 'Accepted' && done.length) v.appendChild(btns(btn('مشروع التخرج وصل', 'p', function () { a.go('project', id); }, 'file')));
    if (him && s.status !== 'Withdrawn') v.appendChild(btns(btn('تصحيح الاسم', '', function () { a.go('fixName', id); }, 'edit')));
    if (s.card_no && s.status !== 'Withdrawn') v.appendChild(a.ops.cardPart(s, nameOf(s)));
    if (a.can('customers')) v.appendChild(a.card(li(ic('user', 24), 'ملف العميل', 'الدفع والمتابعة والحكاية كلها', null, function () { a.go('customer', s.lead_id); }), 'flat'));
    return { title: nameOf(s), sub: a.bits([b.course, a.ltr(b.id)]) };
  }

  function sessionInfo(v, id) {
    var s = one(d().sessions, id);
    if (!s) return gone(v);
    var b = one(d().batches, s.batch_id), x = seen(s), list = studentsOf(s.batch_id), away = list.filter(function (y) { return x[y.id] && x[y.id] !== 'present'; }), got = list.filter(function (y) { return received(s, y); }), fin = isDone(s), him = a.owner();
    if (fin) v.appendChild(a.card([a.kv('حضر', list.filter(function (y) { return x[y.id] === 'present'; }).length + ' من ' + Object.keys(x).length),
      a.kv('ما حضروش', away.map(function (y) { return nameOf(y) + (x[y.id] === 'recording' ? ' (شاف التسجيل)' : ''); }).join('، ')), a.kv('تاسكات وصلت', got.length ? got.map(nameOf).join('، ') : 'لسه'), a.kv('التسجيل', s.recording ? 'اتبعت' : 'لسه')]));
    else v.appendChild(a.card([t(a.near(s.date, today()) + ' ' + a.clock(b.time)), m('لسه ما اتسجلش حضورها')]));
    if (!him && a.can('batches', 2) && b.status !== 'Cancelled') {
      var wait = ['session', 'homework', 'recording'].filter(function (k) { return waiting(k, id); });
      if (wait.length) v.appendChild(a.note('clock', 'مستني موافقة ' + CEO + ': ' + wait.map(function (k) { return KINDS[k]; }).join('، ')));
      if (s.date <= today() && !waiting('session', id) && onRoll(s.batch_id).length) v.appendChild(btns(btn(fin ? 'تعديل الحضور' : 'سجّلي الحضور', fin ? '' : 'p', function () { a.go('session', id); }, 'check')));
      if (fin && !waiting('homework', id)) v.appendChild(btns(btn('تاسكات وصلت', '', function () { a.go('homework', id); }, 'file')));
      if (fin && !waiting('recording', id)) v.appendChild(btns(btn(s.recording ? 'غيّري لينك التسجيل' : 'لينك التسجيل', '', function () { a.go('recording', id); }, 'link')));
    }
    if (him && !fin && b.status !== 'Cancelled') v.appendChild(btns(btn('غيّر الميعاد', '', function () { a.go('moveSession', id); }, 'cal')));
    return { title: 'سيشن ' + s.no, sub: a.bits([b.course, a.near(s.date, today())]) };
  }

  /* ---------- her forms ---------- */

  function sessionForm(v, f) {
    f = key(f);
    var s = one(d().sessions, f.id);
    if (!s) return gone(v);
    var b = one(d().batches, s.batch_id), old = f.states || seen(s), states = {}, count = t('');
    var kinds = [['present', 'حضر'], ['absent', 'غاب']].concat(b.delivery === 'Online' ? [['recording', 'تسجيل']] : []);
    var paint = function () {
      var n = { present: 0, absent: 0, recording: 0 };
      Object.keys(states).forEach(function (k) { n[states[k]]++; });
      count.textContent = n.present + ' حضروا · ' + n.absent + ' غاب' + (b.delivery === 'Online' ? ' · ' + n.recording + ' تسجيل' : '');
    };
    var rows = onRoll(b.id).map(function (x) {
      states[x.id] = kinds.some(function (k) { return k[0] === old[x.id]; }) ? old[x.id] : 'present';
      var set = kinds.map(function (k) { return el('button', { type: 'button', 'data-v': k[0], 'aria-pressed': String(states[x.id] === k[0]), text: k[1], click: function () {
        states[x.id] = k[0]; state.dirty = true;
        set.forEach(function (q) { q.setAttribute('aria-pressed', String(q.getAttribute('data-v') === k[0])); }); paint();
      } }); });
      return div('li', [av(a.letter(nameOf(x)), 'sm'), div('grow t', nameOf(x)), el('div', { 'class': 'att', role: 'group', 'aria-label': nameOf(x) }, set)]);
    });
    if (!rows.length) return gone(v);
    paint();
    a.add(v, [a.card(rows, 'flat'), count, btns(btn('ابعتي للـ CEO', 'p', function () { submit({ kind: 'session', sessionId: s.id, states: states }, f); }, 'send')), a.sec('بعد السيشن')]);
    if (isDone(s) && !waiting('recording', s.id)) v.appendChild(a.card(li(ic('link', 24), 'لينك تسجيل السيشن', s.recording ? 'اتبعت، وتقدري تغيّريه' : 'الصقيه والتطبيق يجهز الرسايل', null, function () { a.go('recording', s.id); }), 'flat'));
    else v.appendChild(m('لما الـ CEO يوافق على الحضور، يظهرلك مكان لينك التسجيل. والتطبيق يجهز رسالة الجروب ورسالة لكل واحد غاب.'));
    return { title: 'حضور سيشن ' + s.no, sub: 'الكل «حضر»، غيّري اللي غاب بس' };
  }

  function homeworkForm(v, f) {
    f = key(f);
    var s = one(d().sessions, f.id);
    if (!s) return gone(v);
    var people = here(s.batch_id), rows = {}, head = t(''), line = div('');
    var paint = function () {
      var n = people.filter(function (x) { return received(s, x) || (rows[x.id] && rows[x.id].pick.get()); }).length;
      head.textContent = n + ' من ' + people.length + ' وصلوا';
      line.replaceChildren(a.prog(people.map(function (_, i) { return i < n ? 'd' : ''; })));
    };
    var list = people.map(function (x) {
      if (received(s, x)) return div('li', [div('check on', ic('check', 18, 3.4)), div('grow', [t(nameOf(x)), m('متسجل')])]);
      var sub = m('لسه'), file = el('input', { type: 'file', 'aria-label': 'ملف ' + nameOf(x) });
      var pick = a.checkbox((f.ids || []).indexOf(x.id) > -1, div('grow', [t(nameOf(x)), sub]));
      var say = function () { sub.textContent = file.files[0] ? 'ملف: ' + file.files[0].name : pick.get() ? 'من غير ملف' : 'لسه'; paint(); };
      pick.addEventListener('input', say); file.addEventListener('change', function () { if (file.files[0]) pick.set(true); state.dirty = true; say(); });
      rows[x.id] = { pick: pick, file: file }; if (pick.get()) sub.textContent = 'من غير ملف';
      return div('li', [pick, div('round file', [ic('upload', 19), file])]);
    });
    paint();
    a.add(v, [head, line, a.card(list, 'flat'), m('الملف اختياري، ولو اتحط يتحفظ في فولدر المجموعة'), btns(btn('ابعتي للـ CEO', 'p', function () {
      var ids = Object.keys(rows).filter(function (k) { return rows[k].pick.get(); });
      upload(ids.filter(function (k) { return rows[k].file.files[0]; }).map(function (k) { return { input: rows[k].file, studentId: k, sessionId: s.id }; }), function () { submit({ kind: 'homework', sessionId: s.id, ids: ids }, f); });
    }, 'send')), people.some(function (x) { return x.project !== 'Accepted'; }) ? btns(btn('مشروع تخرج وصل', 's', function () {
      a.sheet('مشروع مين؟', div('white', people.filter(function (x) { return x.project !== 'Accepted'; }).map(function (x) { return li(av(a.letter(nameOf(x))), nameOf(x), PROJECT[x.project], null, function () { a.go('project', x.id); }); })));
    }, 'file')) : null]);
    return { title: 'تاسك سيشن ' + s.no, sub: 'وصل من مين؟' };
  }

  function recordingForm(v, f) {
    f = key(f);
    var s = one(d().sessions, f.id);
    if (!s) return gone(v);
    var box = a.field('لينك التسجيل على Google Drive', a.input({ type: 'url', dir: 'ltr', placeholder: 'https://', autocomplete: 'off' }, f.link || s.recording), a.paste(function () { return box; }));
    a.add(v, [box, m('التطبيق يجهز رسالة الجروب، ورسالة لكل واحد غاب'), btns(btn('ابعتي للـ CEO', 'p', function () { submit({ kind: 'recording', sessionId: s.id, link: box.get() }, f); }, 'send'))]);
    return { title: 'تسجيل سيشن ' + s.no, sub: a.bits([courseOf(s.batch_id), a.near(s.date, today())]) };
  }

  function projectForm(v, f) {
    f = key(f);
    var s = one(d().students, f.id);
    if (!s) return gone(v);
    var file = a.filePick('ملف المشروع', 'يتحفظ في فولدر المجموعة'), note = a.extra('ملاحظة', f.note);
    a.add(v, [a.card(a.rail(['وصل', 'قرار ' + CEO, 'الشهادة'], 0)), file, note, btns(btn('ابعتي للـ CEO', 'p', function () {
      upload(file.input.files[0] ? [{ input: file.input, studentId: s.id }] : [], function () { submit({ kind: 'project', studentId: s.id, note: note.get() }, f); });
    }, 'send'))]);
    return { title: 'مشروع تخرج', sub: a.bits([nameOf(s), courseOf(s.batch_id)]) };
  }

  function withdrawForm(v, f) {
    f = key(f);
    var l = one(d().leads, f.id), why = a.area(f.note, 'قال إيه');
    if (!l) return gone(v);
    a.add(v, [a.note('alert', 'من غير أي وعد للعميل. رئيس مجلس الإدارة هو اللي بيقرر، والرد هيظهرلك جاهز.'), div('lbl', 'قال إيه؟'), why, btns(btn('ابعتي للـ CEO', 'p', function () { submit({ kind: 'withdraw', leadId: l.id, note: why.value }, f); }, 'send'))]);
    return { title: 'عايز ينسحب', sub: l.name };
  }

  /* Several paid students at once: each one goes up on its own, so each gets its own message for approval. */
  function addStudents(v, id) {
    var b = one(d().batches, id);
    if (!b) return gone(v);
    var list = free(b), now = onRoll(id), picks = {}, go = btn('اختاري الأول', 'p', send, 'plus');
    var paint = function () { var n = Object.keys(picks).filter(function (k) { return picks[k].get(); }).length; go.lastChild.textContent = n ? 'ضيفي ' + n + ' للمجموعة' : 'اختاري الأول'; go.disabled = !n; };
    function send() {
      var ids = Object.keys(picks).filter(function (k) { return picks[k].get(); }), last = null, wrong = [];
      if (state.busy) return;
      state.busy = true; a.say('لحظة...');
      ids.reduce(function (before, k) {
        return before.then(function () { return a.call('submit', { kind: 'enroll', leadId: k, batchId: id }); }).then(function (out) { if (out.ok) last = out; else wrong.push(one(d().leads, k).name + ': ' + a.error(out)); });
      }, Promise.resolve()).catch(function () { wrong.push('الاتصال قطع، راجعي القايمة'); }).then(function () {
        state.busy = false;
        if (last) { a.take(last); if (!wrong.length) a.leave(); a.render(); }
        a.say(wrong.length ? wrong.join('، ') : 'اتبعتوا، مستنيين موافقة ' + CEO);
      });
    }
    var rows = list.map(function (r) {
      var l = one(d().leads, r.lead_id);
      picks[l.id] = a.checkbox(l.delivery === b.delivery && (b.type !== 'P' || list.length === 1), div('row grow', [av(a.letter(l.name)), div('grow', [t(l.name), m(a.bits([l.delivery !== b.delivery ? 'كان عايز ' + (l.delivery === 'Offline' ? 'أوفلاين' : 'أونلاين') : place(b), !a.can('money') ? '' : Number(r.left) > 0 ? 'باقي ' + a.num(r.left) : 'دفع كامل']))])]));
      picks[l.id].addEventListener('input', paint);
      return div('li', picks[l.id]);
    });
    a.add(v, [a.sec('دفعوا ولسه من غير مجموعة', String(list.length)), rows.length ? a.card(rows, 'flat') : a.empty('مفيش حد مستني مجموعة في الكورس ده'), rows.length ? btns(go) : null, steps(0, 'رسالة المواعيد'), a.sec('في المجموعة دلوقتي', String(now.length)),
      now.length ? a.card(div('row', [now.slice(0, 5).map(function (x) { return av(a.letter(nameOf(x))); }), div('grow m', now.map(nameOf).join('، '))])) : m('لسه مفيش')]);
    if (rows.length) paint();
    return { title: 'ضيفي طلبة', sub: a.bits([b.course, daysOf(b)]) };
  }

  /* ---------- a ready message, and its blanks ---------- */

  function blanks(text) { var out = []; (text.match(/\{[^{}\n]+\}/g) || []).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); return out; }
  /* A message and a box for every blank in it. A blank named in English is shown by its Arabic name. */
  var HOLES = { refund_method_and_time: 'طريقة وميعاد رد المبلغ', place: 'المكان أو اللينك', form_link: 'لينك الاستبيان', drive_link: 'لينك التسجيل', schedule: 'المواعيد', software: 'البرنامج المطلوب', materials: 'المواد', name: 'الاسم', course: 'الكورس' };
  function arabic(text) { return String(text).replace(/\{([a-z_]+)[^{}\n]*\}/g, function (all, k) { return HOLES[k] ? '{' + HOLES[k] + '}' : all; }); }
  function filler(text) {
    text = arabic(text);
    var base = text, box = a.area(text, 'نص الرسالة'), holes = div('stack s'), values = {};
    var fill = function () { box.value = blanks(base).reduce(function (out, k) { return values[k] ? out.split(k).join(values[k]) : out; }, base); box.dispatchEvent(new Event('fit')); };
    var draw = function () {
      holes.replaceChildren();
      blanks(base).forEach(function (k) { var x = a.field(g('اكتبي: ', 'اكتب: ') + k.slice(1, -1), a.input({ autocomplete: 'off' }, values[k])); x.input.addEventListener('input', function () { values[k] = x.get().trim(); fill(); }); holes.appendChild(x); });
    };
    box.addEventListener('input', function () { base = box.value; values = {}; draw(); });
    draw();
    var out = div('stack s', [box, holes]);
    out.get = function () { return box.value; };
    out.set = function (x) { x = arabic(x); base = x; values = {}; box.value = x; draw(); };
    return out;
  }
  function messageForm(v, f) {
    var l = f.leadId && one(d().leads, f.leadId), b = f.batchId && one(d().batches, f.batchId);
    if (!l && !b) return gone(v);
    var fits = d().ready.filter(function (r) {
      if (b) return r[2] === 'batch';
      var reg = d().registrations.some(function (x) { return x.lead_id === l.id && !x.status; }), cert = d().students.some(function (x) { return x.lead_id === l.id && x.cert_no; });
      var owes = d().registrations.some(function (x) { return x.lead_id === l.id && !x.status && Number(x.left) > 0; });
      return r[2] === 'any' || (r[2] === 'lead' && !reg) || (r[2] === 'student' && owes) || (r[2] === 'certified' && cert);
    }), body = div('stack'), text = null, wanted = '';
    var load = function (k) {
      wanted = k; body.replaceChildren(m('لحظة...'));
      a.call('preview', { key: k, leadId: f.leadId || '', batchId: f.batchId || '' }).then(function (out) {
        if (wanted !== k) return;
        if (!out.ok) { body.replaceChildren(a.note('alert', a.error(out))); return; }
        show(out.text);
      }).catch(function () { body.replaceChildren(a.note('alert', 'مفيش اتصال، جرّبي تاني')); });
    };
    var show = function (x) {
      text = filler(x); body.replaceChildren();
      a.add(body, [div('lbl', 'المعاينة'), text, blanks(x).length ? a.note('edit', 'املي الخانة اللي بين { } قبل ما تبعتي') : null, steps(0, 'واتساب'),
        btns(btn('ابعتي للـ CEO', 'p', function () { submit({ kind: 'message', key: wanted, leadId: f.leadId || '', batchId: f.batchId || '', text: text.get() }, f); }, 'send'))]);
    };
    var first = f.key && fits.some(function (r) { return r[0] === f.key; }) ? f.key : '';
    if (!first && f.title) fits.forEach(function (r) { if (f.title.indexOf(r[1]) === 0) first = r[0]; });
    a.add(v, [div('lbl', 'اختاري الرسالة'), a.chips(fits.map(function (r) { return [r[0], r[1]]; }), first, 'الرسالة', load), body]);
    if (f.text && first) { wanted = first; show(f.text); } else if (first) load(first);
    return { title: 'رسالة جاهزة', sub: l ? 'لـ ' + l.name : a.bits(['للمجموعة', b.course]) };
  }

  /* ---------- his forms ---------- */

  function own(action, values, done) { a.send(action, values, done, function () { a.leave(); }); }
  function nextDay(day, days) { do { day = a.addDays(day, 1); } while (days.indexOf(a.weekday(day)) < 0); return day; }

  function stepper(label, lo, hi, value) {
    var i = a.input({ inputmode: 'numeric', dir: 'ltr', autocomplete: 'off' }, String(value)), step = function (k) { return function () { i.value = String(Math.max(lo, Math.min(hi, (Number(i.value) || lo) + k))); i.dispatchEvent(new Event('input', { bubbles: true })); }; };
    return a.field(label, i, div('row', [btn('', 'sq s', step(-1), 'minus', 'أقل'), btn('', 'sq s', step(1), 'plus', 'أكتر')]));
  }
  function newBatch(v, ref) {
    var course = '', box = div(''), count = null, note = a.note('cal', ''), days = {};
    var type = a.seg([['G', 'Group'], ['P', 'Private']], 'G', 'النوع'), where = a.seg([['Online', 'أونلاين'], ['Offline', 'أوفلاين']], 'Online', 'أونلاين ولا أوفلاين');
    var time = a.chips([['18:00', '6 م'], ['19:00', '7 م'], ['20:00', '8 م'], ['', 'ساعة تانية']], '19:00', 'الساعة', function (x) { other.hidden = !!x; calc(); }), other = a.field('الساعة', a.input({ type: 'time' }, '19:00'));
    other.hidden = true;
    var start = a.field('أول سيشن', a.input({ type: 'date' }), ic('cal')), link = a.field('اللينك أو المكان (ممكن بعدين)', a.input({ autocomplete: 'off' }));
    var week = div('days', a.DAYS.map(function (x, i) {
      var b = el('button', { type: 'button', 'class': 'chip', 'aria-pressed': 'false', 'aria-label': x, text: x === 'السبت' ? 'س' : x === 'الاثنين' ? 'ن' : x === 'الثلاثاء' ? 'ث' : x === 'الأربعاء' ? 'ر' : x === 'الخميس' ? 'خ' : x === 'الجمعة' ? 'ج' : 'ح',
        click: function () { days[i] = !days[i]; b.setAttribute('aria-pressed', String(!!days[i])); state.dirty = true; if (start.get() && !chosen().some(function (k) { return k === a.weekday(start.get()); }) && chosen().length) start.set(nextDay(a.addDays(today(), -1), chosen())); else if (!start.get() && chosen().length) start.set(nextDay(today(), chosen())); calc(); } });
      return b;
    }));
    function chosen() { return a.DAYS.map(function (_, i) { return days[i] ? i : -1; }).filter(function (i) { return i > -1; }); }
    function calc() {
      var s = start.get(), n = count ? Number(count.get()) : 0, list = chosen();
      if (s && list.indexOf(a.weekday(s)) < 0) { days[a.weekday(s)] = true; week.children[a.weekday(s)].setAttribute('aria-pressed', 'true'); list = chosen(); }
      var last = s; for (var i = 1; i < n && s; i++) last = nextDay(last, list);
      note.lastChild.textContent = s && n ? 'التطبيق حسبها: آخر سيشن ' + a.dayName(last) : 'اختار الكورس واليوم، والتطبيق يحسب آخر سيشن';
    }
    var pick = a.chips(courses(), null, 'الكورس', function (c) { course = c; var x = d().counts[c]; count = stepper('عدد السيشنز (من ' + x[0] + ' إلى ' + x[1] + ')', x[0], x[1], x[0]); count.input.addEventListener('input', calc); box.replaceChildren(count); calc(); });
    start.input.addEventListener('change', calc); calc();
    a.add(v, [div('lbl', 'الكورس'), pick, type, where, div('lbl', 'أيام السيشنز'), week, div('lbl', 'الساعة بتوقيت مصر'), time, other, start, box, link, note, btns(btn('افتح المجموعة', 'p', function () {
      own('batch', { key: ref, course: course, type: type.get(), delivery: where.get(), start: start.get(), time: time.get() || other.get(), count: count ? count.get() : '', place: link.get(), days: chosen() }, 'المجموعة اتفتحت');
    }, 'check'))]);
    return { title: 'مجموعة جديدة', sub: 'كله بالضغط' };
  }
  function moveForm(v, id) {
    var s = one(d().sessions, id);
    if (!s) return gone(v);
    var to = a.field('الميعاد الجديد', a.input({ type: 'date', min: today() }), ic('cal'));
    a.add(v, [a.shown('الميعاد الحالي', a.near(s.date, today())), to, a.note('alert', 'لو الميعاد الجديد عدّى سيشن بعدها، التطبيق هيزق الباقي على نفس أيام المجموعة. ورسالة الجروب هتستنى موافقتك.'), btns(btn('غيّر الميعاد', 'p', function () { own('moveSession', { id: id, date: to.get() }, 'اتغيّر'); }, 'check'))]);
    return { title: 'ميعاد جديد لسيشن ' + s.no, sub: courseOf(s.batch_id) };
  }
  function placeForm(v, id) {
    var b = one(d().batches, id), x = a.field('هيظهر في رسالة المواعيد', a.input({ autocomplete: 'off' }, b.place), a.paste(function () { return x; }));
    a.add(v, [x, btns(btn('احفظ', 'p', function () { own('batchPlace', { id: id, place: x.get() }, 'اتحفظ'); }, 'check'))]);
    return { title: 'اللينك أو المكان', sub: b.course };
  }
  function countForm(v, id) {
    var b = one(d().batches, id), c = d().counts[b.course], x = stepper('من ' + c[0] + ' إلى ' + c[1], c[0], c[1], sessionsOf(id).length);
    a.add(v, [x, btns(btn('احفظ', 'p', function () { own('sessionCount', { id: id, count: x.get() }, 'اتحفظ'); }, 'check'))]);
    return { title: 'عدد السيشنز', sub: b.course };
  }
  function nameForm(v, id) {
    var s = one(d().students, id), x = a.field('الاسم بالإنجليزي', a.input({ dir: 'ltr', autocomplete: 'off' }, s.name_en));
    a.add(v, [x, s.cert_no ? a.note('cert', 'الشهادة هتتصلّح بنفس الرقم، ورسالة للطالب هتنزل عند ' + a.her() + '.') : null, s.card_no && s.status !== 'Withdrawn' ? a.note('idcard', 'كارت الـ ID هيتعمل تاني بنفس الرقم.') : null, btns(btn('احفظ', 'p', function () { own('fixName', { id: id, name_en: x.get() }, 'اتصلّح'); }, 'check'))]);
    return { title: 'تصحيح الاسم', sub: nameOf(s) };
  }

  /* who is ready for a certificate, and what the others still miss */
  function certsView(v, id) {
    var b = one(d().batches, id);
    if (!b) return gone(v);
    var list = here(id), ready = list.filter(function (s) { return !s.cert_no && d().gaps[s.id] && !d().gaps[s.id].length; }), miss = list.filter(function (s) { return d().gaps[s.id] && d().gaps[s.id].length; }), out = list.filter(function (s) { return s.cert_no; }), all = sessionsOf(id), fin = all.length && all.every(isDone);
    a.add(v, [div('stats', [a.stat(String(ready.length), 'جاهزين', true), a.stat(String(miss.length), 'ناقصهم حاجة'), out.length ? a.stat(String(out.length), 'خدوها') : null]),
      a.card(ready.concat(miss, out).map(function (s) {
        var g2 = d().gaps[s.id] || [];
        return li(av(a.letter(nameOf(s)), 'sm'), nameOf(s), s.cert_no ? a.bits([a.ltr(s.cert_no)]) : g2.length ? g2.join('، ') : 'تاسكات · مشروع · دفع', s.cert_no ? tag('طلعت', 'gold') : g2.length ? tag('ناقص', 'late') : av('check', 'ok sm'), function () { a.go('student', s.id); });
      }), 'flat'), a.note('alert', 'القاعدة: الشهادات تطلع للمجموعة مع بعض'),
      ready.length ? btns(btn('طلّع ' + (ready.length === 1 ? 'الشهادة' : ready.length === 2 ? 'الشهادتين' : ready.length + (ready.length < 11 ? ' شهادات' : ' شهادة')), 'p', function () {
        sure('تطلّع الشهادات؟', 'لـ: ' + ready.map(nameOf).join('، ') + (miss.length ? '. وفيه ' + miss.length + ' لسه ما كملوش.' : ''), 'طلّعها', function () { a.send('certify', { id: id }, 'الشهادات طلعت، والرسايل عند ' + a.her()); });
      }, 'cert')) : null,
      fin && b.status === 'Running' ? btns(btn('اقفل المجموعة', 's', function () { sure('تقفل المجموعة؟', 'اللي ما كملش هيتسجل «ما كملش»، ويقدر ياخد شهادته بعدين لو كمّل.', 'اقفلها', function () { a.send('closeBatch', { id: id }, 'اتقفلت'); }); }, 'lock')) : null, m('لو اسم فيه غلط، دوس عليه وصححه قبل ما تطلّعها', 'center')]);
    return { title: 'الشهادات', sub: a.bits([b.course, fin ? 'خلصت ' + all.length + ' سيشن' : 'لسه شغالة']) };
  }

  /* ---------- his decision screens ---------- */

  function approve(v, r, close) {
    var p = r.data, name = r.lead_id ? a.ops.leadOf(r.lead_id).name : '', to = a.sender(r.by), by = a.who(r.by), sub = 'من ' + by + ' · ' + a.when(r.created_at, today());
    var ok = function (text, more, icon) { return btn(text, 'p', function () { a.send('decide', Object.assign({ id: r.id, ok: true }, more ? more() : {}), 'تمت الموافقة', close); }, icon || 'check'); };
    var no = function () { return btn('رجّعها', '', function () { a.ops.giveBack(r); }, 'undo'); };
    if (r.kind === 'session' || r.kind === 'homework') {
      a.add(v, [a.card(r.kind === 'session' ? [a.kv('حضر', p.present + ' من ' + p.total), a.kv('ما حضروش', p.away.length ? p.away.join('، ') : 'محدش')] : a.kv('وصل من', p.names.join('، '))), btns(ok('موافق'), no())]);
      return { title: KINDS[r.kind], sub: a.bits([named(p.title), sub]) };
    }
    if (r.kind === 'recording') {
      var texts = p.messages.map(function (x) { return [x.title, filler(x.text)]; });
      a.add(v, [el('a', { href: p.link, target: '_blank', rel: 'noopener', 'class': 'btn' }, [ic('eye', 20), 'افتح التسجيل']), texts.map(function (x) { return [div('lbl', x[0]), x[1]]; }), m('لو مش عايز رسالة تتبعت، امسح نصها'), btns(ok('موافق', function () { return { messages: texts.map(function (x) { return x[1].get(); }) }; }), no())]);
      return { title: 'لينك تسجيل', sub: a.bits([named(p.title), sub]) };
    }
    var text = filler(p.message);
    if (r.kind === 'project') {
      var said = '', box = div('stack', [div('lbl', 'رسالة الطالب (تقدر تعدّلها)'), text]), pair = div('row', [['accepted', 'اتقبل', 'check'], ['changes', 'محتاج تعديل', 'edit']].map(function (x) {
        return el('button', { type: 'button', 'class': 'choice', 'aria-pressed': 'false', click: function () { said = x[0]; state.dirty = true; [].forEach.call(pair.children, function (q, i) { q.setAttribute('aria-pressed', String((i ? 'changes' : 'accepted') === said)); }); text.set(said === 'changes' ? p.fix : p.message); box.hidden = false; } }, [ic(x[2], 28, 2.6), x[1]]);
      }));
      box.hidden = true;
      a.add(v, [a.card(a.rail(['وصل', 'قرارك', 'الشهادة'], 1)), p.file ? el('a', { href: p.file.url, target: '_blank', rel: 'noopener', 'class': 'white row', style: 'text-decoration:none' }, [ic('file', 32), div('grow', [t(a.ltr(p.file.name)), m('محفوظ في فولدر المجموعة')]), tag('افتح')]) : a.note('file', 'من غير ملف مرفوع. لو اتبعت قبل كده هتلاقيه في فولدر المجموعة.'),
        p.note ? div('bubble', 'ملاحظة ' + by + ': «' + p.note + '»') : null, div('lbl', 'قرارك'), pair, box, btns(ok('أكّد القرار', function () { return { result: said, message: text.get() }; }), no()), a.card(li(ic('cert', 26), 'بعد القبول', 'يبقى جاهز للشهادة لو مفيش حاجة ناقصة'), 'flat')]);
      return { title: 'مشروع تخرج', sub: a.bits([named(p.title), sub]) };
    }
    if (r.kind === 'withdraw') {
      /* p.late comes from the server: the second session has started, so a refund is his exception. */
      var over = !!p.late, warn = a.note('alert', 'السيشن التانية بدأت، فالقاعدة إن مفيش رد. لو هترد المبلغ يبقى استثناء منك، وهيتسجل كده.'), what = '', last = div('stack', [div('lbl', 'الرسالة اللي هتتبعت'), text]), opts = el('div', { 'class': 'stack', role: 'radiogroup', 'aria-label': 'قرارك' }, [['refund', 'انسحاب ورد المبلغ كامل', over ? 'استثناء: السيشن التانية بدأت' : 'الإيصالات تفضل في الملف'], ['leave', 'انسحاب من غير رد فلوس', 'يتقفل ملفه في المجموعة'], ['reply', 'رد عليه بس', 'ولسه مكمّل معانا']].map(function (x) {
        return el('button', { type: 'button', 'class': 'card opt', role: 'radio', 'aria-checked': 'false', 'data-v': x[0], click: function () { what = x[0]; state.dirty = true; warn.hidden = !(over && what === 'refund'); [].forEach.call(opts.children, function (q) { q.setAttribute('aria-checked', String(q.getAttribute('data-v') === what)); }); text.set(what === 'refund' ? p.message : p.reply); last.hidden = false; } }, [div('check', ic('check', 18, 3.4)), div('grow', [t(x[1]), m(x[2])])]);
      }));
      last.hidden = warn.hidden = true;
      a.add(v, [p.note ? div('bubble', by + a.verb(r.by, ' كتبت: «', ' كتب: «') + p.note + '»') : null, div('lbl', 'قرارك'), opts, warn, a.note('alert', 'القاعدة للعميل: رد المبلغ قبل بداية السيشن التانية، أو لو احنا اللي لغينا. ولو انسحب، شيله كمان من فولدر Drive.'), last,
        btns(ok('أكّد القرار', function () { return { result: what, message: text.get(), exception: over && what === 'refund' }; }), no()), a.card(li(ic('send', 24), 'بعدها', 'الرسالة تنزل عند ' + a.who(to) + a.verb(to, ' تبعتها', ' يبعتها')), 'flat')]);
      return { title: 'طلب انسحاب', sub: a.bits([name, 'دفع ' + a.money(p.paid, p.currency)]) };
    }
    a.add(v, [p.over ? a.note('alert', 'المجموعة هتبقى ' + p.count + ' طالب، أكتر من المعتاد.') : null, r.kind === 'enroll' ? a.card([a.kv('المجموعة', a.ltr(p.batch_id)), a.kv('الكورس', courseOf(p.batch_id)), a.kv('هيبقى رقم', String(p.count))]) : null, div('lbl', 'الرسالة اللي هتتبعت (تقدر تعدّلها)'), text, btns(ok('موافق', function () { return { message: text.get() }; }), no()), r.kind === 'enroll' ? a.card(li(ic('idcard', 26), 'بعد الموافقة', 'كارت الـ ID بيتعمل لوحده، ويروح لـ ' + a.who(to) + a.verb(to, ' تبعته', ' يبعته')), 'flat') : null]);
    return { title: KINDS[r.kind], sub: a.bits([named(p.title), sub]) };
  }

  function dueMessage(v, r, close) {
    var text = filler(r.message);
    a.add(v, [a.card(a.kv('المجموعة', a.ltr(r.batch_id))), div('lbl', 'الرسالة (تقدر تعدّلها)'), text, btns(btn('موافق', 'p', function () { a.send('remind', { id: r.id, ok: true, message: text.get() }, 'اتبعتت لـ ' + a.her(), close); }, 'check'), btn('مش محتاجينها', '', function () { a.send('remind', { id: r.id, ok: false }, 'اتشالت', close); }, 'x'))]);
    return { title: r.title, sub: courseOf(r.batch_id) };
  }

  function certButton(id, print) { return btn(print ? 'نسخة الطباعة' : 'الشهادة PDF', print ? 's' : 's p', function () { a.ops.paperSheet('certificate', id, print); }, 'cert'); }

  return {
    KINDS: KINDS, ICONS: ICONS, courseOf: courseOf, named: named, courses: courses, dueWork: dueWork, running: running, approve: approve, dueMessage: dueMessage, filler: filler, sure: sure, here: here, nameOf: nameOf,
    screens: { batches: listView, batch: batchView, student: studentView, sessionInfo: sessionInfo, session: sessionForm, homework: homeworkForm, recording: recordingForm, project: projectForm, withdraw: withdrawForm, addStudents: addStudents, message: messageForm,
      newBatch: newBatch, moveSession: moveForm, batchPlace: placeForm, sessionCount: countForm, fixName: nameForm, certs: certsView }
  };
};
