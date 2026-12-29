/* Batches, attendance, tasks, projects, certificates and ready messages. Used by app.js. No data or message text lives in this public file. */
window.YCSBatches = function (a, ui) {
  'use strict';
  var el = a.el, btn = a.btn, say = a.say, send = a.send, state = a.state;
  var field = ui.field, select = ui.select, input = ui.input, area = ui.area, line = ui.line, open = ui.open;

  var KINDS = {
    signup: 'سجّل من اللينك', message: 'رسالة جاهزة', enroll: 'إضافة لمجموعة', session: 'حضور', recording: 'لينك تسجيل', homework: 'تاسكات وصلت',
    project: 'مشروع تخرج وصل', withdraw: 'عايز ينسحب'
  };
  var B_STATUS = { Planned: 'لسه ما بدأتش', Running: 'شغالة', Closed: 'خلصت', Cancelled: 'اتلغت' };
  var S_STATUS = { Active: '', Certified: 'أخد الشهادة', 'Not completed': 'ما كملش', Withdrawn: 'انسحب' };
  var PROJECT = { Accepted: 'المشروع اتقبل', 'Needs changes': 'المشروع محتاج تعديل' };
  var SEEN = { present: 'حضر', absent: 'غاب', recording: 'شاف التسجيل' };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function d() { return state.data; }
  function one(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function weekday(day) { return new Date(day + 'T00:00:00Z').getUTCDay(); }
  function dayText(day) { var p = day.split('-'); return DAYS[weekday(day)] + ' ' + (+p[2]) + '/' + (+p[1]); }
  function clock(t) { var h = +t.slice(0, 2); return (h % 12 || 12) + ':' + t.slice(3) + (h < 12 ? ' ص' : ' م'); }
  function sessionsOf(id) { return d().sessions.filter(function (s) { return s.batch_id === id; }).sort(function (x, y) { return x.no - y.no; }); }
  function studentsOf(id) { return d().students.filter(function (s) { return s.batch_id === id; }); }
  function nameOf(st) { var l = one(d().leads, st.lead_id); return l ? l.name : st.name_en; }
  function waiting(kind, sessionId) { return d().requests.some(function (r) { return r.status === 'new' && r.kind === kind && r.data.session_id === sessionId; }); }
  function received(s, st) { return d().homework.some(function (h) { return h.id === s.id + '|' + st.id; }); }
  function row(kids) { return el('div', { 'class': 'row' }, kids); }
  function back() { return btn('رجوع', '', function () { state.form = null; a.render(); }); }
  function meta(text) { return el('div', { 'class': 'meta', text: text }); }
  function warn(text) { return el('div', { 'class': 'warn', text: text }); }
  function check(text, on) {
    var box = el('input', { type: 'checkbox' }); box.checked = !!on;
    return { box: box, node: el('label', { 'class': 'check' }, [box, el('span', { text: text })]) };
  }
  function submit(values, form) {
    values.replaces = (form && form.replaces) || '';
    send('submit', values, 'اتبعت، مستني موافقة رئيس مجلس الإدارة', function () { state.form = null; });
  }

  /* Files go up one by one; a file that went up is not sent again if a later step fails. */
  var uploading = false;
  function upload(list, then) {
    if (uploading) return;
    if (!list.length) return then();
    if (list.some(function (x) { return x.input.files[0].size > 14000000; })) return say(a.error({ error: 'file' }));
    uploading = true;
    say('برفع الملفات...');
    list.reduce(function (before, x) {
      return before.then(function () { return window.YCSReceipt.encode(x.input.files[0]); }).then(function (body) {
        return a.call('upload', { studentId: x.studentId, sessionId: x.sessionId || '', name: x.input.files[0].name, file: body });
      }).then(function (out) { if (!out.ok) throw out; x.input.value = ''; });
    }, Promise.resolve()).then(function () { uploading = false; then(); })
      .catch(function (out) { uploading = false; say(out && out.error ? a.error(out) : 'الملف مااترفعش، جرب تاني'); });
  }

  /* ---------- list and one batch ---------- */

  function view(v, owner) {
    var b = state.batch && one(d().batches, state.batch);
    if (b) return batch(v, b, owner);
    if (owner) v.appendChild(row([btn('+ مجموعة جديدة', 'fill', function () { open({ kind: 'batch', key: String(Math.random()).slice(2) + Date.now() }); })]));
    v.appendChild(el('h2', { text: 'المجموعات' }));
    if (!d().batches.length) v.appendChild(el('div', { 'class': 'empty', text: owner ? 'لسه مفيش مجموعات' : 'لسه مفيش مجموعات، رئيس مجلس الإدارة هو اللي بيفتحها' }));
    d().batches.forEach(function (b) {
      var all = sessionsOf(b.id), done = all.filter(function (s) { return s.status === 'done'; }).length;
      var next = all.filter(function (s) { return s.status !== 'done'; })[0];
      v.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: b.course }), line('الكود', ui.ltr(b.id)), line('الحالة', B_STATUS[b.status]),
        line('الطلبة', String(studentsOf(b.id).filter(function (s) { return s.status !== 'Withdrawn'; }).length)),
        all.length ? line('السيشنز', 'خلص ' + done + ' من ' + all.length) : null,
        next && b.status !== 'Cancelled' ? line('السيشن الجاية', dayText(next.date) + '، ' + clock(b.time)) : null,
        row([btn('افتحها', 'main', function () { state.batch = b.id; a.render(); window.scrollTo(0, 0); })])
      ]));
    });
  }

  function batch(v, b, owner) {
    var all = sessionsOf(b.id), students = studentsOf(b.id), live = b.status === 'Planned' || b.status === 'Running';
    var done = all.filter(function (s) { return s.status === 'done'; });
    v.appendChild(row([btn('كل المجموعات', 'gold', function () { state.batch = ''; a.render(); })]));
    v.appendChild(el('h2', { text: b.course }));
    v.appendChild(el('div', { 'class': 'card' }, [
      line('الكود', ui.ltr(b.id)), line('الحالة', B_STATUS[b.status]), line('النوع', (b.delivery === 'Offline' ? 'أوفلاين' : 'أونلاين') + '، ' + (b.type === 'P' ? 'Private' : 'Group')),
      line('الميعاد', clock(b.time) + ' بتوقيت مصر'), line('اللينك أو المكان', b.place || 'لسه مش محدد'),
      owner ? manage(b, all, done) : null,
      !owner && b.status !== 'Cancelled' && students.length ? row([btn('رسالة جاهزة للمجموعة', '', function () { open({ kind: 'message', batchId: b.id }); })]) : null
    ]));

    v.appendChild(el('h2', { text: 'الطلبة (' + students.filter(function (s) { return s.status !== 'Withdrawn'; }).length + ')' }));
    if (!owner && live) {
      var free = d().registrations.filter(function (r) {
        return !r.status && r.course === b.course && r.format === (b.type === 'P' ? 'Private' : 'Group') && !d().students.some(function (s) { return s.registration_id === r.id; });
      });
      if (free.length) {
        var pick = select(free.map(function (r) { var l = one(d().leads, r.lead_id); return [r.lead_id, l.name + (l.delivery !== b.delivery ? (l.delivery === 'Offline' ? '، كان عايز أوفلاين' : '، كان عايز أونلاين') : '')]; }));
        v.appendChild(el('div', { 'class': 'card' }, [field('مسجلين ولسه من غير مجموعة', pick), row([btn('ضيفه للمجموعة', 'main', function () { submit({ kind: 'enroll', leadId: pick.value, batchId: b.id }); })])]));
      }
    }
    if (!students.length) v.appendChild(el('div', { 'class': 'empty', text: 'لسه مفيش طلبة في المجموعة' }));
    students.forEach(function (s) { v.appendChild(student(s, b, done, owner)); });

    v.appendChild(el('h2', { text: 'السيشنز' }));
    all.forEach(function (s) { v.appendChild(session(s, b, students, owner)); });
  }

  function student(s, b, done, owner) {
    var tasks = done.filter(function (x) { return received(x, s); }).length;
    var gaps = owner && d().gaps[s.id];
    var card = el('div', { 'class': 'card' }, [
      el('div', { 'class': 'title', text: nameOf(s) }), line('الاسم في الشهادة', ui.ltr(s.name_en)), line('رقم الطالب', ui.ltr(s.student_no)), line('الحالة', S_STATUS[s.status]),
      done.length && s.status !== 'Withdrawn' ? line('التاسكات', tasks + ' من ' + done.length) : null, line('المشروع', PROJECT[s.project]), s.cert_no ? line('رقم الشهادة', ui.ltr(s.cert_no)) : null,
      gaps && b.status !== 'Planned' ? line('الشهادة', gaps.length ? gaps.join('، ') : 'جاهزة تطلع') : null
    ]);
    var r = row([]);
    if (s.cert_no) { r.appendChild(certButton(s.id)); if (b.delivery === 'Offline') r.appendChild(certButton(s.id, true)); }
    if (!owner && s.status !== 'Withdrawn' && s.project !== 'Accepted' && done.length) {
      r.appendChild(btn('مشروعه وصل', '', function () { open({ kind: 'project', studentId: s.id }); }));
    }
    if (owner && s.status !== 'Withdrawn') r.appendChild(btn('تصحيح الاسم', '', function () { open({ kind: 'fixName', studentId: s.id }); }));
    if (r.childNodes.length) card.appendChild(r);
    return card;
  }

  function session(s, b, students, owner) {
    var seen = {};
    d().attendance.forEach(function (x) { if (x.id.indexOf(s.id + '|') === 0) seen[x.id.split('|')[1]] = x.state; });
    var away = students.filter(function (x) { return seen[x.id] && seen[x.id] !== 'present'; });
    var here = students.filter(function (x) { return seen[x.id] === 'present'; }).length;
    var got = students.filter(function (x) { return received(s, x); }).length;
    var isDone = s.status === 'done', today = d().today;
    var card = el('div', { 'class': 'card' }, [
      el('div', { 'class': 'title', text: 'سيشن ' + s.no + '، ' + dayText(s.date) }),
      isDone ? line('حضر', here + ' من ' + Object.keys(seen).length) : null,
      away.length ? line('ما حضروش', away.map(function (x) { return nameOf(x) + (seen[x.id] === 'recording' ? ' (شاف التسجيل)' : ''); }).join('، ')) : null,
      isDone ? line('التاسكات اللي وصلت', String(got)) : null, isDone ? line('التسجيل', s.recording ? 'اتبعت' : 'لسه') : null
    ]);
    var r = row([]);
    if (!owner && b.status !== 'Cancelled') {
      var pending = ['session', 'recording', 'homework'].filter(function (k) { return waiting(k, s.id); });
      if (pending.length) card.appendChild(meta('مستني موافقة الـ CEO: ' + pending.map(function (k) { return KINDS[k]; }).join('، ')));
      if (s.date <= today && !waiting('session', s.id)) r.appendChild(btn(isDone ? 'تعديل الحضور' : 'سجّل الحضور', isDone ? '' : 'main', function () { open({ kind: 'session', sessionId: s.id }); }));
      if (isDone && !waiting('homework', s.id)) r.appendChild(btn('تاسكات وصلت', '', function () { open({ kind: 'homework', sessionId: s.id }); }));
      if (isDone && !waiting('recording', s.id)) r.appendChild(btn(s.recording ? 'غيّر لينك التسجيل' : 'لينك التسجيل', '', function () { open({ kind: 'recording', sessionId: s.id }); }));
    }
    if (owner && !isDone && b.status !== 'Cancelled') r.appendChild(btn('غيّر الميعاد', '', function () { open({ kind: 'moveSession', sessionId: s.id }); }));
    if (r.childNodes.length) card.appendChild(r);
    return card;
  }

  /* Owner's buttons for one batch. */
  function manage(b, all, done) {
    if (b.status === 'Cancelled') return null;
    var live = b.status === 'Planned' || b.status === 'Running', finished = all.length && done.length === all.length;
    var mine = studentsOf(b.id).filter(function (s) { return d().gaps[s.id]; });
    var ready = mine.filter(function (s) { return !d().gaps[s.id].length; });
    var r = row([]);
    if (ready.length) {
      r.appendChild(btn('طلّع الشهادات (' + ready.length + ')', 'main', function () {
        var rest = mine.length - ready.length;
        if (window.confirm('تطلع الشهادة لـ: ' + ready.map(nameOf).join('، ') + (rest ? '\n\nفيه طلبة لسه ما كملوش: ' + rest + '. القاعدة إن الشهادات تطلع للمجموعة مع بعض. تكمل؟' : ''))) {
          send('certify', { id: b.id }, 'الشهادات طلعت، والرسايل في المهام');
        }
      }));
    }
    if (live) {
      r.appendChild(btn('اللينك أو المكان', '', function () { open({ kind: 'batchPlace', batchId: b.id }); }));
      r.appendChild(btn('عدد السيشنز', '', function () { open({ kind: 'sessionCount', batchId: b.id }); }));
    }
    if (finished && b.status === 'Running') {
      r.appendChild(btn('اقفل المجموعة', '', function () { if (window.confirm('اللي ما كملش هيتسجل «ما كملش»، ويقدر ياخد شهادته بعدين لو كمّل. تقفلها؟')) send('closeBatch', { id: b.id }, 'اتقفلت'); }));
    }
    if (live && !finished) {
      r.appendChild(btn('إلغاء المجموعة', '', function () { if (window.confirm('تلغي المجموعة ' + b.id + '؟ كل اللي دفع ليه استرداد كامل. مش هتقدر ترجّعها.')) send('cancelBatch', { id: b.id }, 'اتلغت'); }));
    }
    return r.childNodes.length ? r : null;
  }

  /* ---------- forms ---------- */

  function formView(v) {
    var f = state.form, card = el('div', { 'class': 'card' });
    var add = function (n) { if (n) card.appendChild(n); return n; };
    var title = function (t) { v.appendChild(el('h2', { text: t })); };
    var end = function (text, fn) { add(row([btn(text, 'main', fn), back()])); v.appendChild(card); };
    var own = function (action, values, done) { send(action, values, done, function () { state.form = null; }); };
    var s = f.sessionId && one(d().sessions, f.sessionId), b = one(d().batches, f.batchId || (s && s.batch_id)), st = f.studentId && one(d().students, f.studentId);

    if (f.kind === 'session') {
      title('حضور سيشن ' + s.no);
      add(meta('كله «حضر». غيّر بس اللي غاب.'));
      var states = {}, old = {};
      d().attendance.forEach(function (x) { old[x.id] = x.state; });
      var kinds = ['present', 'absent'].concat(b.delivery === 'Online' ? ['recording'] : []);
      studentsOf(b.id).filter(function (x) { return x.status === 'Active'; }).forEach(function (x) {
        states[x.id] = select(kinds.map(function (k) { return [k, SEEN[k]]; }), old[s.id + '|' + x.id] || 'present');
        add(field(nameOf(x), states[x.id]));
      });
      return end('ابعت للـ CEO', function () {
        var out = {};
        Object.keys(states).forEach(function (k) { out[k] = states[k].value; });
        submit({ kind: 'session', sessionId: s.id, states: out }, f);
      });
    }
    if (f.kind === 'homework') {
      title('تاسك سيشن ' + s.no + ' وصل من مين؟');
      var boxes = {}, files = {};
      studentsOf(b.id).filter(function (x) { return x.status !== 'Withdrawn'; }).forEach(function (x) {
        if (received(s, x)) return add(meta('✓ ' + nameOf(x) + '، متسجل'));
        var c = check(nameOf(x)), pick = el('input', { type: 'file', 'aria-label': 'ملف ' + nameOf(x) });
        pick.addEventListener('change', function () { if (pick.files[0]) c.box.checked = true; });
        boxes[x.id] = c.box; files[x.id] = pick; add(c.node); add(pick);
      });
      add(meta('الملف اختياري، ولو اخترته هيتحفظ في فولدر الباتش.'));
      return end('ابعت للـ CEO', function () {
        var ids = Object.keys(boxes).filter(function (k) { return boxes[k].checked; });
        upload(ids.filter(function (k) { return files[k].files[0]; }).map(function (k) { return { input: files[k], studentId: k, sessionId: s.id }; }), function () {
          submit({ kind: 'homework', sessionId: s.id, ids: ids }, f);
        });
      });
    }
    if (f.kind === 'recording') {
      title('تسجيل سيشن ' + s.no);
      var link = input({ type: 'url', dir: 'ltr', placeholder: 'https://' }, s.recording);
      add(field('لينك التسجيل على Google Drive', link)); add(meta('التطبيق هيجهز رسالة الجروب ورسالة لكل واحد غاب.'));
      return end('ابعت للـ CEO', function () { submit({ kind: 'recording', sessionId: s.id, link: link.value }, f); });
    }
    if (f.kind === 'project') {
      title('مشروع تخرج: ' + nameOf(st));
      var note = area('', 'ملاحظة'), work = el('input', { type: 'file' });
      add(meta('رئيس مجلس الإدارة هيشوف المشروع ويقرر: اتقبل، أو محتاج تعديل.')); add(field('ملف المشروع، هيتحفظ في فولدر الباتش', work)); add(field('ملاحظة (لو فيه)', note));
      return end('ابعت للـ CEO', function () {
        upload(work.files[0] ? [{ input: work, studentId: st.id }] : [], function () { submit({ kind: 'project', studentId: st.id, note: note.value }, f); });
      });
    }
    if (f.kind === 'withdraw') {
      var lead = one(d().leads, f.leadId), why = area('', 'السبب');
      title('عايز ينسحب: ' + lead.name);
      add(meta('من غير أي وعد للعميل. رئيس مجلس الإدارة هو اللي بيقرر، والرد هيظهر في المهام.')); add(field('قال إيه', why));
      return end('ابعت للـ CEO', function () { submit({ kind: 'withdraw', leadId: lead.id, note: why.value }, f); });
    }
    if (f.kind === 'message') return messageForm(f, b, card, title, add, end);

    /* the owner's own forms */
    if (f.kind === 'batch') {
      title('مجموعة جديدة');
      var course = select(d().lists.courses), type = select([['G', 'Group، جماعي'], ['P', 'Private، فردي']]), delivery = select([['Online', 'أونلاين'], ['Offline', 'أوفلاين']]);
      var start = input({ type: 'date' }), time = input({ type: 'time' }, '19:00'), count = input({ inputmode: 'numeric', dir: 'ltr' }), place = input({}, '');
      var days = DAYS.map(function (x) { return check(x); });
      var hint = el('label', {}), sync = function () { var c = d().counts[course.value]; hint.textContent = 'عدد السيشنز، من ' + c[0] + ' إلى ' + c[1]; };
      course.addEventListener('change', sync); sync();
      count.id = 'b-count'; hint.setAttribute('for', 'b-count');
      add(field('الكورس', course)); add(field('النوع', type)); add(field('أونلاين ولا أوفلاين', delivery)); add(field('أول سيشن', start)); add(field('الساعة بتوقيت مصر', time));
      add(el('div', {}, [el('label', { text: 'أيام السيشنز في الأسبوع' })].concat(days.map(function (x) { return x.node; }))));
      add(el('div', {}, [hint, count])); add(field('اللينك أو المكان (ممكن بعدين)', place));
      start.addEventListener('change', function () { if (start.value) days[weekday(start.value)].box.checked = true; });
      return end('افتح المجموعة', function () {
        own('batch', { key: f.key, course: course.value, type: type.value, delivery: delivery.value, start: start.value, time: time.value, count: count.value, place: place.value,
          days: days.map(function (x, i) { return x.box.checked ? i : -1; }).filter(function (i) { return i > -1; }) }, 'المجموعة اتفتحت');
      });
    }
    if (f.kind === 'moveSession') {
      title('ميعاد جديد لسيشن ' + s.no);
      var to = input({ type: 'date', min: d().today });
      add(line('الميعاد الحالي', dayText(s.date))); add(field('الميعاد الجديد', to));
      add(meta('لو الميعاد الجديد عدّى سيشن بعدها، التطبيق هيزق الباقي على نفس أيام المجموعة. ورسالة الجروب هتستنى موافقتك.'));
      return end('غيّر', function () { own('moveSession', { id: s.id, date: to.value }, 'اتغيّر'); });
    }
    if (f.kind === 'batchPlace') {
      title('اللينك أو المكان');
      var where = input({}, b.place); add(field('هيظهر في رسالة المواعيد', where));
      return end('احفظ', function () { own('batchPlace', { id: b.id, place: where.value }, 'اتحفظ'); });
    }
    if (f.kind === 'sessionCount') {
      title('عدد السيشنز');
      var c2 = d().counts[b.course], n = input({ inputmode: 'numeric', dir: 'ltr' }, String(sessionsOf(b.id).length));
      add(field('من ' + c2[0] + ' إلى ' + c2[1], n));
      return end('احفظ', function () { own('sessionCount', { id: b.id, count: n.value }, 'اتحفظ'); });
    }
    if (f.kind === 'fixName') {
      title('تصحيح الاسم: ' + nameOf(st));
      var nameEn = input({ dir: 'ltr', autocomplete: 'off' }, st.name_en); add(field('الاسم بالإنجليزي', nameEn));
      if (st.cert_no) add(meta('الشهادة هتتصلّح بنفس الرقم، ورسالة للطالب هتنزل في المهام.'));
      return end('احفظ', function () { own('fixName', { id: st.id, name_en: nameEn.value }, 'اتصلّح'); });
    }
  }

  function messageForm(f, b, card, title, add, end) {
    var lead = f.leadId && one(d().leads, f.leadId);
    title('رسالة جاهزة: ' + (lead ? lead.name : b.course));
    var fits = d().ready.filter(function (r) {
      if (b) return r[2] === 'batch';
      var reg = d().registrations.some(function (x) { return x.lead_id === lead.id && !x.status; }), cert = d().students.some(function (x) { return x.lead_id === lead.id && x.cert_no; });
      return r[2] === 'any' || (r[2] === 'lead' && !reg) || (r[2] === 'student' && reg) || (r[2] === 'certified' && cert);
    });
    var key = select([['', 'اختار الرسالة']].concat(fits)), text = area('', 'نص الرسالة');
    var load = function () {
      text.value = '';
      if (!key.value) return;
      var wanted = key.value;
      say('لحظة...');
      a.call('preview', { key: wanted, leadId: f.leadId || '', batchId: f.batchId || '' }).then(function (out) {
        if (key.value !== wanted) return;
        if (!out.ok) return say(a.error(out));
        say(''); text.value = out.text;
      }).catch(function () { say('مفيش اتصال، جرب تاني'); });
    };
    key.addEventListener('change', load);
    add(field('الرسالة', key)); add(field('النص', text)); add(meta('لو فيه خانة بين { } اكتب مكانها قبل ما تبعت.'));
    end('ابعت للـ CEO', function () { submit({ kind: 'message', key: key.value, leadId: f.leadId || '', batchId: f.batchId || '', text: text.value }, f); });
  }

  /* ---------- owner: approval cards and due messages ---------- */

  /* Adds what is special about this kind; returns the extra answers for the "approve" button. */
  function approval(r, put) {
    var p = r.data, message = area(p.message, 'الرسالة'), answers = function () { return { message: message.value }; };
    if (r.kind === 'session') {
      put(line('حضر', p.present + ' من ' + p.total)); put(line('ما حضروش', p.away.length ? p.away.join('، ') : 'محدش'));
      return function () { return {}; };
    } else if (r.kind === 'homework') {
      put(line('وصل من', p.names.join('، ')));
      return function () { return {}; };
    } else if (r.kind === 'recording') {
      put(el('a', { href: p.link, target: '_blank', rel: 'noopener', text: 'افتح التسجيل' }));
      var texts = p.messages.map(function (m) { var t = area(m.text, m.title); put(field(m.title, t)); return t; });
      put(meta('لو مش عايز رسالة تتبعت، امسح نصها.'));
      return function () { return { messages: texts.map(function (t) { return t.value; }) }; };
    } else if (r.kind === 'project' || r.kind === 'withdraw') {
      var isProject = r.kind === 'project';
      if (!isProject) { put(line('دفع', p.paid + ' ' + p.currency)); }
      var choice = select(isProject ? [['', 'اختار'], ['accepted', 'المشروع اتقبل'], ['changes', 'محتاج تعديل']]
        : [['', 'اختار'], ['refund', 'انسحاب مع رد المبلغ كامل'], ['leave', 'انسحاب من غير رد فلوس'], ['reply', 'رد عليه بس، ولسه مكمّل']]);
      var box = field('الرسالة اللي هتتبعت', message); box.hidden = true;
      choice.addEventListener('change', function () {
        box.hidden = !choice.value;
        message.value = choice.value === 'changes' ? p.fix : choice.value === 'leave' || choice.value === 'reply' ? p.reply : p.message;
      });
      put(field('قرارك', choice)); put(box);
      if (!isProject) put(warn('رد المبلغ متاح قبل بداية السيشن التانية، أو لو احنا اللي لغينا. لو انسحب، شيله كمان من فولدر Drive.'));
      return function () { return { result: choice.value, message: message.value }; };
    } else {
      if (r.kind === 'enroll' && p.over) put(warn('المجموعة هتبقى ' + p.count + ' طالب، أكتر من المعتاد.'));
      put(field('الرسالة اللي هتتبعت', message));
    }
    return answers;
  }

  function due(v) {
    var list = d().due;
    v.appendChild(el('h2', { text: 'رسايل المجموعات اللي ميعادها جه' + (list.length ? ' (' + list.length + ')' : '') }));
    if (!list.length) v.appendChild(el('div', { 'class': 'empty', text: 'مفيش رسايل دلوقتي' }));
    list.forEach(function (x) {
      var t = area(x.message, 'الرسالة');
      v.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: x.title }), line('المجموعة', ui.ltr(x.batch_id)), field('الرسالة', t),
        row([
          btn('موافق', 'main', function () { send('remind', { id: x.id, ok: true, message: t.value }, 'اتبعتت للمهام'); }),
          btn('مش محتاجينها', '', function () { send('remind', { id: x.id, ok: false }, 'اتشالت'); })
        ])
      ]));
    });
  }

  /* ---------- assistant: what is waiting for her ---------- */

  /* Registrations from the customer's link: she checks, then accepts, sends back or closes. */
  function signups(v) {
    var list = d().requests.filter(function (r) { return r.kind === 'signup' && r.status === 'new'; });
    if (list.length) v.appendChild(el('h2', { text: 'سجّلوا من اللينك، محتاجين مراجعتك (' + list.length + ')' }));
    list.forEach(function (r) {
      var p = r.data, text = area(p.fix, 'الرسالة');
      var fix = el('div', {}, [field('اكتب إيه اللي ناقص، وهتتبعتله مع اللينك', text), row([btn('جهّز الرسالة', 'main', function () {
        send('decide', { id: r.id, ok: false, fix: true, message: text.value }, 'الرسالة في المهام، ابعتها للعميل');
      })])]);
      fix.hidden = true;
      v.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: p.name_en }), meta(r.created_at), line('الموبايل', ui.ltr('+' + p.phone)), line('البلد', p.market === 'SA' ? 'السعودية' : 'مصر'),
        line('الكورس', p.course), line('النوع', (p.delivery === 'Offline' ? 'أوفلاين' : 'أونلاين') + '، ' + p.format), line('جه منين', p.source), line('ملاحظة', p.note),
        meta(r.lead_id ? 'العميل ده متسجل عندنا قبل كده' : 'عميل جديد'),
        row([
          btn('البيانات تمام، سجّله', 'main', function () { send('decide', { id: r.id, ok: true }, 'اتسجل، والرد عليه في المهام'); }),
          btn('ناقص حاجة', '', function () { fix.hidden = false; text.focus(); }),
          btn('اقفله', '', function () { if (window.confirm('الطلب ده مكرر أو مش جد؟ هيتقفل من غير ما يتسجل.')) send('decide', { id: r.id, ok: false }, 'اتقفل'); })
        ]), fix
      ]));
    });
  }

  function todo(v) {
    var fresh = d().requests.filter(function (r) { return r.kind === 'signup' && r.status === 'new'; }).length, calls = d().follow.length;
    if (fresh || calls) {
      v.appendChild(el('div', { 'class': 'card' }, [
        fresh ? line('سجّلوا من اللينك ومستنيين مراجعتك', String(fresh)) : null, calls ? line('عملاء ميعاد متابعتهم جه', String(calls)) : null,
        row([btn('افتح العملاء', 'main', function () { state.tab = 'customers'; a.render(); window.scrollTo(0, 0); })])
      ]));
    }
    d().batches.forEach(function (b) {
      if (b.status !== 'Planned' && b.status !== 'Running') return;
      if (!studentsOf(b.id).some(function (s) { return s.status === 'Active'; })) return;
      var all = sessionsOf(b.id), next = all.filter(function (s) { return s.status !== 'done'; })[0];
      var ask = function (text, form) {
        v.appendChild(el('div', { 'class': 'card' }, [el('div', { 'class': 'title', text: text }), line('المجموعة', ui.ltr(b.id)),
          row([btn('سجّل', 'main', function () { open(form); })])]));
      };
      if (next && next.date <= d().today && !waiting('session', next.id)) ask('حضور سيشن ' + next.no + '، ' + dayText(next.date), { kind: 'session', sessionId: next.id });
      all.forEach(function (s) {
        if (s.status === 'done' && !s.recording && !waiting('recording', s.id)) ask('لينك تسجيل سيشن ' + s.no, { kind: 'recording', sessionId: s.id });
      });
    });
  }

  function certButton(id, print) {
    return btn(print ? 'نسخة الطباعة' : 'الشهادة PDF', '', function () {
      say('بجهز الشهادة...');
      a.call('certificate', { id: id }).then(function (out) {
        if (!out.ok) throw new Error(out.error);
        return window.YCSReceipt.certificate(out.certificate, out.assets, !!print);
      }).then(function (made) { say('الشهادة جاهزة'); ui.show(made, 'الشهادة'); }).catch(function () { say('الشهادة مااتجهزتش، جرب تاني'); });
    });
  }

  return { KINDS: KINDS, view: view, formView: formView, approval: approval, due: due, todo: todo, signups: signups, certButton: certButton };
};
