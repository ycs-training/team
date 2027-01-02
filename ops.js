/* YCS - Training team app: customers, follow-up, payments, receipts. No data, price or reply text lives in this public file. */
window.YCSOps = function (a) {
  'use strict';
  var el = a.el, div = a.div, btn = a.btn, btns = a.btns, t = a.t, m = a.m, tag = a.tag, li = a.li, av = a.av, ic = a.ic, state = a.state, d = a.d, g = a.g;

  var STAGES = {
    'New Lead': 'جديد', 'Contacted': 'اتبعتله أول رد', 'Interested': 'مهتم', 'Follow-up': 'بيفكر', 'Ready to Register': 'عايز يسجل',
    'Waiting for Batch': 'مستني باتش', 'Registered': 'مسجّل', 'Lost': 'اتقفل'
  };
  /* the five buttons above the list, and which recorded stages each one holds */
  var GROUPS = { fresh: ['جديد', 'late', ['New Lead', 'Contacted']], warm: ['مهتم', 'gold', ['Interested', 'Ready to Register', 'Waiting for Batch']], think: ['بيفكر', '', ['Follow-up']], paid: ['مسجّل', 'ok', ['Registered']], lost: ['اتقفل', '', ['Lost']] };
  var OUTCOMES = [['interested', 'مهتم وبيسأل'], ['thinking', 'بيفكر'], ['join', 'عايز يسجل'], ['waiting', 'مستني باتش'], ['lost', 'مش هيكمل'], ['stop', 'طلب ما نكلموش']];
  var DAYS = { interested: 3, thinking: 3, join: 1, waiting: 30 };
  var REASONS = {
    'Price': 'السعر', 'Schedule / timing': 'المواعيد', 'Location / delivery': 'المكان أو أونلاين وأوفلاين', 'Level or fit': 'المستوى مش مناسب',
    'Chose another provider': 'اختار مكان تاني', 'Not a real inquiry': 'مش استفسار حقيقي', 'Not offered': 'مش بنقدمه', 'Other': 'سبب تاني', 'Asked not to be contacted': 'طلب ما نكلموش',
    'No response': 'مردش', 'Withdrew (refunded)': 'انسحب ورجعله فلوسه', 'Batch cancelled by YCS': 'المجموعة اتلغت'
  };
  var SOURCES = { 'WhatsApp Business': 'WhatsApp', 'Referral': 'ترشيح', 'Alumni': 'خريج', 'Phone / walk-in': 'تليفون أو زيارة', 'Other': 'تاني' };
  var METHODS = { 'Mobile wallet': 'محفظة', 'Bank transfer': 'تحويل بنكي' };
  var KINDS = { lead: 'عميل جديد', contact: 'رد من عميل', payment: 'دفعة وصلت' };

  function today() { return d().today; }
  function one(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function leadOf(id) { return one(d().leads, id) || { id: id, name: '', course: '' }; }
  function source(s) { return SOURCES[s] || s; }
  function method(s) { return METHODS[s] || s; }
  function pairs(list, name) { return list.map(function (x) { return [x, name(x)]; }); }
  function currency(l) { return l.market === 'SA' ? 'SAR' : 'EGP'; }
  function phone(l) { return a.ltr('+' + l.phone); }
  function regOf(id) { return d().registrations.filter(function (r) { return r.lead_id === id && !r.status; })[0]; }
  function busy(id) { return d().requests.filter(function (r) { return r.status === 'new' && r.lead_id === id; })[0]; }
  function titleOf(r) {
    var name = r.data.title || r.data.name || r.data.name_en || leadOf(r.lead_id).name;
    if (r.kind === 'payment') return 'دفعة من ' + leadOf(r.lead_id).name;
    return r.kind === 'message' ? name : (KINDS[r.kind] || a.batches.KINDS[r.kind]) + ': ' + a.batches.named(name);
  }
  function wa(to, text) { window.open('https://wa.me/' + to + '?text=' + encodeURIComponent(text || ''), '_blank', 'noopener'); }
  function groupOf(l) { return Object.keys(GROUPS).filter(function (k) { return GROUPS[k][2].indexOf(l.stage) > -1; })[0] || 'fresh'; }
  function gone(v) { v.appendChild(a.empty('دي اتعملت قبل كده، أو مش موجودة')); return { title: 'مش موجودة' }; }
  /* What was sent back opens again with everything already written in it. */
  function again(r) {
    var p = r.data, x = { replaces: r.id };
    if (r.kind === 'payment') return a.go('payment', { leadId: r.lead_id, old: p, replaces: r.id });
    if (r.kind === 'message') return a.go('message', { leadId: r.lead_id, batchId: p.batch_id, text: p.message, title: p.title, replaces: r.id });
    if (r.kind === 'enroll') return a.send('submit', { kind: 'dismiss', replaces: r.id }, '', function () { a.go('addStudents', p.batch_id); });
    a.go(r.kind, Object.assign(x, { id: p.session_id || p.student_id || r.lead_id, states: p.states, ids: p.ids, link: p.link, note: p.note }));
  }

  /* ---------- a new customer ---------- */

  function leadForm(v) {
    var name = a.field('الاسم', a.input({ autocomplete: 'off' })), tel = a.field('رقم الموبايل', a.input({ type: 'tel', dir: 'ltr', autocomplete: 'off', style: 'text-align:right' }), a.paste(function () { return tel; }));
    var where = a.seg([['Online', 'أونلاين'], ['Offline', 'أوفلاين']], 'Online', 'أونلاين ولا أوفلاين'), type = a.seg(['Group', 'Private'], 'Group', 'النوع');
    var market = a.seg([['EG', 'مصر'], ['SA', 'السعودية']], 'EG', 'البلد', function (x) { where.hidden = x === 'SA'; });
    var from = a.chips(pairs(d().lists.sources, source), null, 'جه منين'), course = a.chips(a.batches.courses().concat([['', 'لسه']]), null, 'الكورس'), note = a.extra('ملاحظة');
    /* A Saudi number chooses the country by itself. */
    tel.input.addEventListener('input', function () { var n = tel.get().replace(/\D/g, ''); if (/^(00)?966/.test(n) || /^05\d/.test(n)) { market.set('SA'); where.hidden = true; } else if (/^(00)?20|^01/.test(n)) { market.set('EG'); where.hidden = false; } });
    type.classList.add('grow'); where.classList.add('grow');
    a.add(v, [tel, name, market, div('lbl', 'جه منين'), from, div('lbl', 'الكورس'), course, div('row', [type, where]), note, btns(btn('سجّليها', 'p', function () {
      if (!from.get()) return a.say('اختاري جه منين');
      if (course.get() === null) return a.say('اختاري الكورس، أو «لسه»');
      a.send('submit', { kind: 'lead', name: name.get(), phone: tel.get(), market: market.get(), source: from.get(), course: course.get(), format: type.get(), delivery: where.get(), note: note.get() }, 'اتسجل، والرد عليه أول حاجة عليكي', function () {
        state.focus = d().leads[0].id; a.home();
      });
    }, 'check')), m('بعدها: رسالة الترحيب تبقى أول حاجة عليكي', 'center')]);
    return { title: 'عميل جديد', sub: 'كله تقريبا بالضغط' };
  }

  /* ---------- what the customer said ---------- */

  function days() { return [[a.addDays(today(), 1), 'بكرة'], [a.addDays(today(), 3), 'بعد 3 أيام'], [a.addDays(today(), 7), 'بعد أسبوع']]; }
  function contact(l) {
    var when = a.dayPick(days(), a.addDays(today(), 3), 'نكلمه تاني إمتى', { min: today() }, function () { show(); }), said = null, field = el('b', {}, '');
    var box = div('stack s', [div('lbl', 'نكلمه تاني إمتى'), div('field', [ic('cal', 24), div('grow', [el('span', { 'class': 'k', text: 'التطبيق حدده لوحده' }), field])]), when]);
    var course = a.chips(a.batches.courses(), l.course || null, 'الكورس'), why = a.chips(d().lists.lostReasons.map(function (r) { return [r, REASONS[r]]; }), null, 'السبب'), note = a.extra('ملاحظة');
    var more = l.course ? el('button', { type: 'button', 'class': 'chip', text: 'تغيير الكورس', click: function () { all.hidden = false; few.hidden = true; } }) : null;
    var few = div('chips', [l.course ? el('span', { 'class': 'chip', 'aria-pressed': 'true' }, [ic('check', 15, 3), a.bdi(l.course)]) : null, more]), all = div('', course), reasons = div('stack s', [div('lbl', 'ليه؟'), why]), rest = div('stack s', [div('lbl', 'الكورس'), few, all]);
    all.hidden = !!l.course; few.hidden = !l.course; reasons.hidden = true; box.hidden = true;
    function show() { field.textContent = when.get() ? a.dayName(when.get()) : 'اختاري اليوم'; }
    var pick = a.chips(OUTCOMES, null, 'العميل قال إيه', function (x) {
      said = x; reasons.hidden = x !== 'lost'; box.hidden = !DAYS[x]; rest.hidden = x === 'stop';
      if (DAYS[x]) { when.set(a.addDays(today(), DAYS[x])); show(); }
    });
    a.sheet('العميل قال إيه؟', [pick, reasons, box, rest, note, btns(btn('سجّلي', 'p', function () {
      if (!said) return a.say('اختاري قال إيه الأول');
      if (said === 'lost' && !why.get()) return a.say('اختاري السبب');
      a.send('submit', { kind: 'contact', leadId: l.id, outcome: said, course: course.get() || '', reason: why.get() || '', next: DAYS[said] ? when.get() : '', note: note.get() }, 'اتسجل', function () { if (said !== 'lost') state.focus = l.id; });
    }, 'check'))]);
  }

  /* A customer whose day has come: the approved text, or another day. */
  function later(l) {
    var x = a.dayPick(days(), a.addDays(today(), 1), 'نكلمه إمتى', { min: a.addDays(today(), 1) });
    a.sheet('نكلم ' + l.name + ' إمتى؟', [x, btns(btn('أجّلي', 'p', function () { a.send('follow', { id: l.id, ok: false, next: x.get() }, 'اتأجلت', a.home); }, 'clock'))]);
  }
  function follow(f) {
    var l = leadOf(f.id);
    if (!f.message) {
      var x = a.dayPick([[a.addDays(today(), 7), 'بعد أسبوع'], [a.addDays(today(), 14), 'بعد أسبوعين']], null, 'نكلمه إمتى', { min: a.addDays(today(), 1) });
      return [a.note('clock', 'مستني باتش يفتح. حددي ميعاد تاني.'), x, btns(btn('احفظي الميعاد', 'p', function () { a.send('follow', { id: f.id, ok: false, next: x.get() }, 'اتأجلت', a.home); }, 'check'), btn('العميل رد', '', function () { contact(l); }, 'chat'))];
    }
    return [f.step === 'close' ? a.note('alert', 'مردش بعد 3 متابعات. دي آخر رسالة والموضوع هيتقفل.') : null, div('bubble', f.message),
      btns(btn('هبعتها', 'p', function () { a.send('follow', { id: f.id, ok: true }, 'الرسالة جاهزة، ابعتيها على واتساب', function () { state.focus = f.id; a.home(); }); }, 'send'), btn('أجّلي', '', function () { later(l); }, 'clock')),
      btns(btn('العميل رد', 's', function () { contact(l); }, 'chat'))];
  }

  /* ---------- a registration from the link ---------- */

  /* A picture kept on the Google side, asked for once. */
  function picture(id) {
    var key = 'i' + id;
    if (state.cache[key]) return Promise.resolve(state.cache[key]);
    return a.call('image', { id: id }).then(function (out) {
      if (!out.ok || !/^data:image\/jpeg;base64,/.test(out.image)) throw new Error(out.error || 'image');
      return (state.cache[key] = out.image);
    });
  }
  /* The photo he sent for his card. It is a public form, so she sees it before it goes on a card. */
  function faceRow(r, skip) {
    var img = el('img', { alt: 'صورته', style: 'width:66px;height:82px;border-radius:10px;object-fit:cover;flex:none;background:var(--track)' }), text = m('هتتحط على كارت الـ ID بتاعه');
    picture(r.data.photo_id).then(function (x) { img.src = x; }, function () { text.textContent = 'الصورة ما فتحتش. اتأكدي من النت'; });
    var b = el('button', { type: 'button', 'class': 'chip', 'aria-pressed': 'false', click: function () { state.dirty = true; skip.on = !skip.on; b.setAttribute('aria-pressed', String(skip.on)); img.style.opacity = skip.on ? '.3' : ''; text.textContent = skip.on ? 'الكارت هيتعمل من غير صورة' : 'هتتحط على كارت الـ ID بتاعه'; } }, 'من غير الصورة دي');
    return div('row', [img, div('grow stack s', [div('', [t('صورته'), text]), div('chips', b)])]);
  }
  function signup(r, short) {
    var p = r.data, skip = { on: false };
    return [div('between', [r.lead_id ? tag('عميل عندنا قبل كده', 'gold') : tag('عميل جديد، مش مكرر', 'ok'), short ? null : a.turn('دورك', true)]), short ? null : div('big', a.ltr(p.name_en)), m(a.bits([phone(p), p.market === 'SA' ? 'السعودية' : 'مصر'])),
      div('', [a.kv('الكورس', p.course), a.kv('النوع', p.format + ' · ' + (p.delivery === 'Offline' ? 'أوفلاين' : 'أونلاين')), a.kv('جه منين', source(p.source)), a.kv('ملاحظة', p.note)]), p.photo_id ? faceRow(r, skip) : null,
      btns(btn('البيانات تمام، سجّليه', 'p', function () {
        a.send('decide', { id: r.id, ok: true, nophoto: skip.on }, 'اتسجل، والرد عليه جاهز', function () { var l = d().leads.filter(function (x) { return x.phone === p.phone; })[0]; state.focus = l ? l.id : ''; a.home(); });
      }, 'check')),
      btns(btn('ناقص حاجة', 's', function () { missing(r); }, 'edit'), btn('اقفلي الطلب', 's', function () {
        a.batches.sure('تقفلي الطلب؟', 'لو مكرر أو مش جد. هيتقفل من غير ما يتسجل.', 'اقفليه', function () { a.send('decide', { id: r.id, ok: false }, 'اتقفل', a.home); });
      }, 'x'))];
  }
  /* The message is built from the approved text: its first line, the lines chosen, and the customer's link. */
  function missing(r) {
    var p = r.data, parts = p.fix.split('\n\n'), link = parts.pop(), lines = parts.join('\n').split('\n'), asks = lines.filter(function (x) { return /^\d\)/.test(x); }).map(function (x) { return x.replace(/^\d\)\s*/, ''); }), head = lines.filter(function (x) { return !/^\d\)/.test(x); }).join('\n');
    asks.push(p.market === 'SA' ? 'Group أو Private' : 'Group ولا Private');
    var on = {}, text = a.area(p.fix, 'الرسالة'), chips = div('chips', asks.map(function (x, i) {
      var b = el('button', { type: 'button', 'class': 'chip', 'aria-pressed': 'false', click: function () {
        on[i] = !on[i]; b.setAttribute('aria-pressed', String(on[i])); b.replaceChildren(); a.add(b, [on[i] ? ic('check', 15, 3) : null, x.replace(/\s*\(.*/, '')]);
        var chosen = asks.filter(function (_, k) { return on[k]; });
        text.value = chosen.length ? head + '\n' + chosen.map(function (c) { return '• ' + c; }).join('\n') + '\n\n' + link : p.fix;
        text.dispatchEvent(new Event('input', { bubbles: true }));
      } }, x.replace(/\s*\(.*/, ''));
      return b;
    }));
    a.sheet('ناقص إيه؟', [m('دوسي على الناقص، والرسالة تتكتب لوحدها'), chips, div('lbl', 'هتتبعت كده'), text, div('row m', [ic('edit', 18), 'تقدري تعدّلي النص قبل الإرسال']), btns(btn('جهّزي الرسالة', 'p', function () {
      a.send('decide', { id: r.id, ok: false, fix: true, message: text.value }, 'الرسالة جاهزة عليكي، ابعتيها', function () { state.focus = 'T-' + r.id.slice(2); a.home(); });
    }, 'chat'))]);
  }
  function signupScreen(v, id) {
    var r = one(d().requests, id);
    if (!r || r.status !== 'new') return gone(v);
    a.add(v, [a.hero(signup(r)), a.card(li(ic('send', 26), 'بعد التسجيل', 'رسالة الرد تبقى جاهزة في «اللي عليكي»'), 'flat')]);
    return { title: 'طلب من اللينك', sub: 'وصل ' + a.when(r.created_at, today()) };
  }

  /* ---------- a payment ---------- */

  /* A transfer screenshot becomes a small readable picture that fits in the sheet. */
  function shrink(file) {
    if (!file) return Promise.resolve('');
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onerror = no;
      img.onload = function () {
        URL.revokeObjectURL(url);
        var width = 900, out = '';
        do {
          var k = Math.min(1, width / img.width, 1800 / img.height);
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', 0.6);
          width *= 0.8;
        } while (out.length > 175000 && width > 150);
        ok(out);
      };
      img.src = url;
    });
  }
  function two(v) { return String(Math.round(v * 100) / 100); }

  function paymentForm(v, f) {
    var l = leadOf(f.leadId), old = f.old || {}, reg = regOf(f.leadId), cur = currency(l);
    if (!l.name) return gone(v);
    var amount = a.field('المبلغ بالـ' + a.cur(cur), a.input({ inputmode: 'decimal', dir: 'ltr', autocomplete: 'off' }, old.amount), null, 'num'), sums = div(''), name = a.field('الاسم بالإنجليزي، للإيصال والشهادة', a.input({ dir: 'ltr', autocomplete: 'off' }, old.name_en || l.name_en));
    /* The usual amounts by one press; any other amount that really arrived is typed as it is. */
    function offer(c) {
      var list = [], price = Number(l.format === 'Group' ? d().prices[c + ' ' + cur] : 0);
      if (reg) list = Number(reg.left) > 0 ? [[reg.left, 'الباقي كله']] : [];
      else if (price) list = [[two(price / 10), 'العربون ' + a.num(two(price / 10))], [String(price), 'المبلغ كامل ' + a.num(price)]];
      var known = list.some(function (x) { return x[0] === amount.get(); });
      sums.replaceChildren();
      if (!list.length) return;
      if (!known && !old.amount) amount.set(reg ? reg.left : '');
      sums.appendChild(a.chips(list.concat([['', 'مبلغ تاني']]), known || !old.amount ? amount.get() || null : '', 'المبلغ', function (x) { amount.set(x); if (!x) amount.input.focus(); }));
    }
    var course = a.chips(a.batches.courses(), old.course || l.course || null, 'الكورس', offer);
    var how = a.chips(pairs(d().lists.methods[l.market], method), old.method || null, 'إزاي'), day = a.dayPick([[today(), 'النهاردة'], [a.addDays(today(), -1), 'امبارح']], old.paid_on || today(), 'إمتى', { max: today() });
    var file = a.filePick('صورة التحويل', 'دوسي عشان ترفعيها', 'image/*'), note = a.extra('ملاحظة', old.note);
    offer(reg ? reg.course : course.get());
    a.add(v, [a.card(a.rail(['تسجيلك', 'تأكيد الـ CEO', 'الإيصال'], 0)), reg ? (Number(reg.left) > 0 ? a.shown('الباقي عليه', a.money(reg.left, cur)) : a.note('alert', 'العميل ده دافع المبلغ كامل. لو وصل منه مبلغ تاني، سجّليه زي ما وصل.')) : [name, div('lbl', 'الكورس'), course], div('lbl', 'وصل كام؟'), amount, sums, m('اكتبي اللي وصل بالظبط، حتى لو أقل أو أكتر من المطلوب'), div('lbl', 'إزاي؟'), how, div('lbl', 'إمتى؟'), day, file, note,
      btns(btn('ابعتي للـ CEO', 'p', function () {
        if (!how.get()) return a.say('اختاري وصلت إزاي');
        shrink(file.input.files[0]).then(function (img) {
          a.send('submit', { kind: 'payment', leadId: l.id, replaces: f.replaces || '', name_en: name.get(), course: reg ? reg.course : course.get(), amount: amount.get(), method: how.get(), paid_on: day.get(), image: img, note: note.get() }, 'اتبعتت، مستنية تأكيد الـ CEO', function () {
            var under = state.stack[state.stack.length - 2]; a.leave(under && under[0] === 'payer' ? 2 : 1);
          });
        }, function () { a.say('الصورة مش راضية تفتح، جرّبي صورة تانية'); });
      }, 'send'))]);
    return { title: 'دفعة من ' + l.name, sub: a.bits([reg ? reg.course : l.course, l.format]) };
  }
  function canPay(l) { return l.stage !== 'Lost' && !busy(l.id); }
  function owes(l) { var r = regOf(l.id); return !r || Number(r.left) > 0; }
  function payerScreen(v) {
    var box = a.field('دوّري بالاسم أو الرقم', a.input({ type: 'search' }), ic('search')), out = div('stack');
    var fill = function () {
      var list = found(box.get()).filter(canPay);
      out.replaceChildren(list.length ? a.card(list.slice(0, 40).map(function (l) {
        var r = regOf(l.id);
        return li(av(a.letter(l.name)), l.name, a.bits([l.course, !r ? '' : Number(r.left) > 0 ? 'باقي ' + a.num(r.left) : 'دفع كامل']), null, function () { a.go('payment', { leadId: l.id }); });
      }), 'flat') : a.empty('مفيش عميل بالاسم أو الرقم ده'));
    };
    box.input.addEventListener('input', fill);
    a.add(v, [box, out]); fill();
    return { title: 'الدفعة من مين؟', sub: 'اختاري العميل' };
  }

  /* ---------- the owner's side of a payment ---------- */

  function photo(id) {
    var box = div('white', [div('between', [m('صورة التحويل'), ic('eye', 20)])]), shot = null;
    var put = function (src) { if (shot) shot.remove(); shot = el('img', { 'class': 'shot', src: src, alt: 'صورة التحويل', style: 'margin-top:8px;max-height:60vh;object-fit:contain' }); box.appendChild(shot); };
    var fail = function () { if (shot) shot.remove(); shot = btn('الصورة ما فتحتش، جرّب تاني', 's', load); box.appendChild(shot); };
    function load() {
      if (shot) shot.remove(); shot = m('لحظة...'); box.appendChild(shot);
      picture(id).then(put, fail);
    }
    if (state.cache['i' + id]) put(state.cache['i' + id]); else load();
    return box;
  }
  function approve(v, r, close) {
    var p = r.data, l = leadOf(r.lead_id), reg = regOf(l.id), price = reg ? Number(reg.left) : Number(l.format === 'Group' ? d().prices[p.course + ' ' + p.currency] || 0 : 0), after = reg || price ? two(price - Number(p.amount)) : '';
    var text = a.area(p.message, 'رسالة التأكيد'), full = p.needPrice ? a.field('سعر الكورس كامل، انت اللي بتحدده', a.input({ inputmode: 'decimal', dir: 'ltr' })) : null;
    a.add(v, [p.image_id ? photo(p.image_id) : a.note('img', 'من غير صورة تحويل'), a.hero([
      div('row', [av(a.letter(l.name)), div('grow', [t(l.name), m(a.bits([p.course, method(p.method)]))]), div('money', [a.num(p.amount), el('small', { text: ' ' + a.cur(p.currency) })])]),
      Number(after) < 0 ? a.note('alert', 'المبلغ ده زيادة ' + a.num(-after) + ' ' + a.cur(p.currency) + ' عن اللي عليه') : null, div('', [after !== '' ? a.kv('الباقي بعدها', Number(after) > 0 ? a.money(after, p.currency) : 'مفيش، دفع كامل') : null, a.kv('تاريخ الدفع', a.near(p.paid_on, today())), a.kv('الاسم في الإيصال', a.ltr(p.name_en)), a.kv('ملاحظة', p.note)]), full,
      div('between', [m('رسالة التأكيد للعميل'), ic('edit', 18)]), text, a.note('alert', 'أكّد بعد ما تشوف المبلغ في حسابك'),
      btns(btn('الفلوس وصلت', 'p', function () { a.send('decide', { id: r.id, ok: true, message: text.value, price: full ? full.get() : '' }, 'اتأكدت، والإيصال عند ' + a.who(a.sender(r.by)), close); }, 'check'), btn('رجّعها', '', function () { giveBack(r); }, 'undo'))]),
    a.card([li(ic('receipt', 26), 'بعد التأكيد', 'الإيصال يتعمل لوحده ويروح لـ ' + a.who(a.sender(r.by))), li(ic('undo', 26), 'لو رجّعتها', 'تكتب السبب، و' + a.who(r.by) + a.verb(r.by, ' تشوفه', ' يشوفه'))], 'flat')]);
    return { title: 'تأكيد دفعة', sub: 'من ' + a.who(r.by) + ' · ' + a.when(r.created_at, today()) };
  }
  var BACK = { payment: ['المبلغ مش زي اللي في الحساب', 'الفلوس لسه ما وصلتش', 'الصورة مش واضحة'], session: ['الحضور فيه غلط'], homework: ['فيه اسم غلط'], recording: ['اللينك مش شغال'], project: ['الملف مش واصل'] };
  function giveBack(r) {
    var why = a.area('', 'السبب');
    a.sheet('ترجع ليه؟', [m(titleOf(r)), a.chips((BACK[r.kind] || []).concat(['البيانات ناقصة', ['', 'سبب تاني']]), null, 'السبب', function (x) { why.value = x; if (!x) why.focus(); }), why,
      btns(btn('رجّعها لـ ' + a.who(r.by), 'p', function () { a.send('decide', { id: r.id, ok: false, note: why.value }, 'رجعت', a.work.closeTurn); }, 'undo'))]);
  }

  /* He corrects a payment he already confirmed. */
  function fixForm(v, id) {
    var p = one(d().payments, id), l = p && leadOf(p.lead_id);
    if (!p) return gone(v);
    var now = el('b', { style: 'font:700 30px Arial;color:var(--accent)', text: '؟' }), amount = a.field('المبلغ الصح', a.input({ inputmode: 'decimal', dir: 'ltr', autocomplete: 'off', style: 'text-align:right' }, p.amount), ic('edit'));
    var paint = function () { now.textContent = amount.get() ? a.num(amount.get()) : '؟'; };
    amount.input.addEventListener('input', paint); paint();
    var how = a.chips(pairs(d().lists.methods[l.market], method), p.method, 'طريقة الدفع'), day = a.field('تاريخ الدفع', a.input({ type: 'date', max: today() }, p.paid_on), ic('cal')), why = a.area('', 'سبب التصحيح');
    var waits = d().tasks.some(function (x) { return x.payment_id === p.id && x.status === 'open'; }), text = a.area(d().fixText[l.market].replace('{name}', l.name.split(' ')[0]), 'رسالة العميل');
    a.add(v, [a.card(div('row', [div('grow center', [m('المسجل'), el('b', { style: 'font:700 30px Arial;text-decoration:line-through;color:var(--muted)', text: a.num(p.amount) })]), ic('chev', 26), div('grow center', [m('الصح'), now])])), amount, div('lbl', 'طريقة الدفع'), how, day, div('lbl', 'سبب التصحيح (لازم)'),
      a.chips(['اتكتب غلط', 'وصل مبلغ أقل', 'وصل مبلغ أكتر', ['', 'سبب تاني']], null, 'السبب', function (x) { why.value = x; if (!x) why.focus(); }), why, a.note('receipt', 'الإيصال بنفس رقمه، ومكتوب عليه «مصحح». القديم والسبب بيتسجلوا.'),
      waits ? m('الإيصال لسه ما اتبعتش للعميل، فهيتبعت له المتصحح على طول.') : [div('lbl', 'رسالة العميل مع الإيصال المتصحح'), text],
      btns(btn('احفظ التصحيح', 'p', function () { a.send('fixPayment', { id: p.id, amount: amount.get(), method: how.get(), paid_on: day.get(), note: why.value, message: text.value }, 'الدفعة اتصححت', function () { a.leave(); }); }, 'check')),
      a.card(li(ic('send', 26), 'لو الإيصال اتبعت قبل كده', a.her() + a.verb('', ' تلاقي مهمة تبعت المتصحح', ' يلاقي مهمة يبعت المتصحح')), 'flat')]);
    return { title: 'تصحيح دفعة', sub: a.bits([l.name, a.ltr(p.receipt_no)]) };
  }

  /* ---------- customers ---------- */

  function found(q) {
    q = q.trim().toLowerCase();
    var num = q.replace(/\D/g, '').replace(/^0+/, '');
    return d().leads.filter(function (l) { return !q || l.name.toLowerCase().indexOf(q) > -1 || (num.length > 2 && l.phone.indexOf(num) > -1); });
  }
  function nextOf(l) {
    var b = busy(l.id), r = regOf(l.id);
    if (b) return b.kind === 'signup' ? 'سجّل من اللينك' : 'مستني الـ CEO';
    if (r) return Number(r.left) > 0 ? 'باقي ' + a.num(r.left) : '';
    if (l.stage === 'Lost') return REASONS[l.lost_reason] || l.lost_reason;
    if (!l.next_follow_up) return l.stage === 'Waiting for Batch' ? 'مستني باتش' : '';
    return l.next_follow_up < today() ? 'متأخرة' : 'المتابعة ' + a.near(l.next_follow_up, today());
  }
  function stageTag(l) { var x = GROUPS[groupOf(l)]; return tag(x[0], x[1]); }
  function personLine(l) { return li(av(a.letter(l.name)), l.name, a.bits([l.course, nextOf(l)]), stageTag(l), a.can('customers') ? function () { a.go('customer', l.id); } : null); }
  function signupLine(r) { return li(av(a.letter(r.data.name_en)), r.data.name_en, 'من اللينك · مستني مراجعتك', tag('جديد', 'late'), function () { a.go('signup', r.id); }); }

  /* The money page, for someone who works on the money and not on the customers, or who only looks at it. */
  function moneyPage(v) {
    var due = d().registrations.filter(function (r) { return !r.status && Number(r.left) > 0; }), got = d().payments.slice(0, 40), open = function (id) { return a.can('customers') ? function () { a.go('customer', id); } : null; };
    if (a.can('money', 2)) v.appendChild(btns(btn('دفعة وصلت', 'p', function () { a.go('payer'); }, 'money')));
    a.add(v, [a.sec('لسه عليهم باقي', String(due.length)), due.length ? a.card(due.map(function (r) { var l = leadOf(r.lead_id); return li(av(a.letter(l.name)), l.name, r.course, el('div', { 'class': 'money', style: 'font-size:18px' }, a.money(r.left, r.currency)), open(r.lead_id)); }), 'flat') : a.empty('مفيش حد عليه باقي')]);
    a.add(v, [a.sec('آخر الدفعات', 'كل دفعة بإيصالها'), got.length ? a.card(got.map(function (p) { var l = leadOf(p.lead_id); return li(av('receipt'), l.name + '، ' + a.money(p.amount, p.currency), a.bits([method(p.method), a.near(p.paid_on, today())]), null, function () { paperSheet('receipt', p.id); }); }), 'flat') : a.empty('لسه مفيش دفعات')]);
    return { title: 'الفلوس', sub: a.can('money', 2) ? 'التأكيد عند رئيس مجلس الإدارة' : 'مين دفع، ومين لسه عليه' };
  }

  function customers(v) {
    var wide = a.wide(), him = a.owner(), all = d().leads, asks = d().requests.filter(function (r) { return r.kind === 'signup' && r.status === 'new'; });
    var box = a.field(g('دوّري بالاسم أو الرقم', 'دوّر بالاسم أو الرقم'), a.input({ type: 'search' }, state.search), ic('search')), out = div('stack'), main = div('stack grow'), side = null, chosen = null;
    var tabs = [['', 'الكل ' + all.length]].concat(Object.keys(GROUPS).map(function (k) { return [k, GROUPS[k][0] + ' ' + all.filter(function (l) { return groupOf(l) === k; }).length]; }));
    var list = function () { return found(state.search).filter(function (l) { return !state.stage || groupOf(l) === state.stage; }); };
    if (wide) { chosen = one(all, state.pick) || list()[0]; side = div(''); side.style.flex = '0 0 380px'; }
    var fill = function () {
      var x = list(), top = state.stage && state.stage !== 'fresh' || state.search.trim() ? [] : asks;
      out.replaceChildren();
      if (!x.length && !top.length) return out.appendChild(a.empty(all.length ? 'مفيش عميل هنا' : 'لسه مفيش عملاء'));
      if (!wide) out.appendChild(a.card(top.map(signupLine).concat(x.slice(0, 60).map(personLine)), 'flat'));
      else {
        if (top.length) out.appendChild(a.card(top.map(signupLine), 'flat'));
        out.appendChild(a.card(el('table', {}, [el('thead', {}, el('tr', {}, ['العميل', 'الكورس', 'الحالة', 'المتابعة'].concat(a.can('money') ? ['الباقي'] : []).map(function (h) { return el('th', { text: h }); }))), el('tbody', {}, x.slice(0, 60).map(row))]), 'flat'));
      }
      if (x.length > 60) out.appendChild(a.empty('فيه عملاء تانيين، دوّر بالاسم أو الرقم'));
    };
    var row = function (l) {
      var r = regOf(l.id), open = function () { state.pick = l.id; a.render(); };
      return el('tr', { 'class': 'go' + (chosen && chosen.id === l.id ? ' sel' : ''), click: open }, [el('td', {}, el('button', { type: 'button', 'class': 'row', click: function (e) { e.stopPropagation(); open(); } }, [av(a.letter(l.name), 'sm'), t(l.name)])), el('td', {}, a.bdi(l.course || '—')), el('td', {}, stageTag(l)),
        el('td', { text: (r && !busy(l.id) ? '' : nextOf(l).replace('المتابعة ', '')) || '—' }), a.can('money') ? el('td', { text: r && Number(r.left) > 0 ? a.num(r.left) : '—' }) : null]);
    };
    box.input.addEventListener('input', function () { state.search = box.get(); fill(); });
    if (wide && !him) {
      var s = a.work.heroStrip();
      if (s) main.appendChild(a.hero(div('row', [a.ring(s.done, s.all, 56), div('grow', [t('اللي عليكي دلوقتي: ' + s.x.title), s.x.sub && s.x.sub.length ? m(s.x.sub) : null]), btn('افتحيها', 'p fit', function () { a.work.openItem(s.x); }, 'eye')])));
    }
    box.classList.add('grow');
    a.add(main, [wide && !him && a.can('customers', 2) ? div('row', [box, btn('عميل جديد', 'p fit', function () { a.go('lead'); }, 'plus')]) : box, a.chips(tabs, state.stage, 'الحالة', function (x) { state.stage = x; state.dirty = false; fill(); }), out]);
    fill();
    if (wide) {
      if (chosen) { var inside = a.hero([div('row', [av(a.letter(chosen.name)), div('grow', [t(chosen.name), m(a.bits([phone(chosen), chosen.course]))])])]); record(inside, chosen, true); side.appendChild(inside); }
      v.appendChild(div('cols', [main, side]));
    } else v.appendChild(main);
    return { title: 'العملاء', sub: all.length + (all.length > 2 && all.length < 11 ? ' عملاء' : ' عميل'), wide: true, end: him || !a.can('customers', 2) ? null : el('button', { type: 'button', 'class': 'round', 'aria-label': 'انسخي لينك التسجيل', click: function () { a.copy(d().joinUrl); } }, ic('link')) };
  }

  /* where the customer stands on the way from the first question to the certificate */
  function stepOf(l, reg, cert) {
    if (cert) return 5;
    if (reg) return Number(reg.left) > 0 ? 3 : 4;
    return { 'New Lead': 0, 'Contacted': 1, 'Lost': l.first_contact ? 1 : 0 }[l.stage] === undefined ? 2 : { 'New Lead': 0, 'Contacted': 1, 'Lost': l.first_contact ? 1 : 0 }[l.stage];
  }
  function story(l) {
    var hers = function () { return av(a.letter(a.owner() ? a.who(l.by || 'assistant') : a.her()), 'her sm'); }, out = [[l.created_at, hers(), 'اتسجل: سؤال من ' + source(l.source), l.note]];
    d().contacts.forEach(function (c) {
      if (c.lead_id !== l.id) return;
      var said = OUTCOMES.filter(function (o) { return o[0] === c.outcome; })[0];
      out.push([c.at, hers(), c.type === 'First reply' ? 'اتبعتله أول رد' : c.type === 'Registration link' ? 'سجّل من اللينك' : c.type === 'Follow-up' ? (c.outcome === 'close' ? 'اتبعتله آخر رسالة' : 'اتبعتله متابعة') : 'رد: ' + (said ? said[1] : ''), c.note]);
    });
    d().payments.forEach(function (p) { if (p.lead_id === l.id) out.push([p.created_at, av('ر', 'ceo sm'), 'دفع ' + a.money(p.amount, p.currency), '']); });
    d().registrations.forEach(function (r) { if (r.lead_id === l.id && r.status === 'Refunded') out.push([r.refunded_at, av('ر', 'ceo sm'), 'اتردله ' + a.money(r.refunded, r.currency), '']); });
    d().students.forEach(function (s) { if (s.lead_id === l.id) { out.push([s.created_at, av('layers', 'sm'), 'دخل مجموعة ' + a.batches.courseOf(s.batch_id), '']); if (s.cert_no) out.push([s.cert_date || '9', av('cert', 'sm'), 'أخد الشهادة', '']); } });
    out.forEach(function (x, i) { x.push(i); });
    return out.sort(function (x, y) { return x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : y[4] - x[4]; }).map(function (x) { return li(x[1], x[2], a.bits([x[0].length > 1 ? a.when(x[0], today()) : '', x[3]])); });
  }
  function record(v, l, inside) {
    var him = a.owner(), reg = regOf(l.id), b = busy(l.id), paid = d().payments.filter(function (p) { return p.lead_id === l.id; }), st = d().students.filter(function (s) { return s.lead_id === l.id; }), cert = st.some(function (s) { return s.cert_no; });
    var list = function (kids) { return inside ? div('', kids) : a.card(kids, 'flat'); }, rail = a.rail(['سؤال', 'رد', 'مهتم', 'دفع', 'شهادة'], stepOf(l, reg, cert));
    v.appendChild(inside ? rail : a.hero(rail));
    if (l.stage === 'Lost') v.appendChild(a.note('x', 'اتقفل: ' + (REASONS[l.lost_reason] || l.lost_reason)));
    if (b) v.appendChild(b.kind === 'signup' ? a.card(li(av('user'), 'سجّل من اللينك', 'راجعي طلبه', null, function () { a.go('signup', b.id); }), 'flat') : a.note('clock', 'فيه حاجة ليه مستنية ' + (him ? 'قرارك' : 'الـ CEO')));
    var talks = a.can('customers', 2), sends = talks && a.can('replies', 2), pays = a.can('money', 2);
    if (b && b.kind !== 'signup' && !him && sends && (reg || l.opt_out !== 'Yes')) v.appendChild(btns(btn('رسالة جاهزة', 's', function () { a.go('message', { leadId: l.id }); }, 'send'), btn('', 's sq', function () { more(l, reg); }, 'more', 'حاجات تانية')));
    if (!b && !him && (talks || pays)) a.add(v, [btns(!reg && talks ? btn('العميل رد', 'p', function () { contact(l); }, 'chat') : null, pays && canPay(l) && owes(l) ? btn('دفع', reg || !talks ? 'p' : '', function () { a.go('payment', { leadId: l.id }); }, 'money') : null),
      !talks ? null : btns(sends && (reg || l.opt_out !== 'Yes') ? btn('رسالة جاهزة', 's', function () { a.go('message', { leadId: l.id }); }, 'send') : null, btn('', 's sq', function () { more(l, reg); }, 'more', 'حاجات تانية'))]);
    if (reg && Number(reg.left) > 0) v.appendChild(a.shown('الباقي عليه', a.money(reg.left, reg.currency)));
    if (l.next_follow_up && !reg && l.stage !== 'Lost') v.appendChild(a.shown('المتابعة الجاية', a.near(l.next_follow_up, today()), ic('cal')));
    a.add(v, [a.sec('حكايته من الأول'), list(story(l))]);
    var same = paid.map(function (p) { return li(ic('receipt', 24), 'إيصال ' + a.money(p.amount, p.currency), p.fix_note ? 'اتصححت. ' + p.fix_note.split('\n').pop() : a.bits([method(p.method), a.near(p.paid_on, today())]), null, function () { paperSheet('receipt', p.id, false, him && !refunded(p) ? p : null); }); })
      .concat(st.map(function (s) { return li(ic('layers', 24), 'في المجموعة', a.bits([a.batches.courseOf(s.batch_id)]), null, function () { a.go('student', s.id); }); }));
    if (!him && pays && reg && !b) same.push(li(ic('undo', 24), 'عايز ينسحب', 'يروح للـ CEO يقرر', null, function () { a.go('withdraw', { id: l.id }); }));
    if (same.length) a.add(v, [a.sec('من نفس الملف'), list(same)]);
  }
  function refunded(p) { return d().registrations.some(function (r) { return r.id === p.registration_id && r.status === 'Refunded'; }); }
  function more(l) {
    a.sheet(l.name, div('white', [li(ic('chat', 24), 'افتحي واتساب', phone(l), null, function () { wa(l.phone, ''); }), li(ic('copy', 24), 'انسخي الرقم', '', null, function () { a.copy('+' + l.phone); })]));
  }
  function customerScreen(v, id) {
    var l = one(d().leads, id);
    if (!l) return gone(v);
    record(v, l);
    return { title: l.name, sub: a.bits([phone(l), l.course]) };
  }

  /* ---------- receipt and certificate ---------- */

  /* Draws one document from the server's answer. The blank card is asked for once and kept while the app is open. */
  function make(kind, out, print) {
    if (!out.ok) throw new Error(out.error);
    if (kind === 'receipt') return window.YCSReceipt.make(out.receipt, out.assets);
    if (kind !== 'card') return window.YCSReceipt.certificate(out.certificate, out.assets, !!print);
    if (out.assets) state.cache.blankCard = out.assets;
    return window.YCSReceipt.card(out.card, out.assets || state.cache.blankCard);
  }
  function paper(kind, id, print) {
    var x = one(kind === 'receipt' ? d().payments : d().students, id) || {}, key = [kind, id, !!print, x.fixed_at, x.name_en, x.photo_id].join('|'), keep = state.cache;
    if (!keep[key]) {
      keep[key] = a.call(kind, { id: id, light: kind === 'card' && !!keep.blankCard }).then(function (out) { return make(kind, out, print); });
      keep[key].catch(function () { delete keep[key]; });
    }
    return keep[key];
  }
  function save(made) { var x = el('a', { href: URL.createObjectURL(made.file), download: made.file.name }); document.body.appendChild(x); x.click(); x.remove(); }
  /* A card goes to WhatsApp as two pictures, front and back; the other papers as their PDF. */
  function given(made) { return made.pictures || [made.file]; }
  function canShare(made) { return !!(navigator.canShare && navigator.canShare({ files: given(made) })); }
  function share(made) { navigator.share({ files: given(made) }).catch(function () {}); }
  var NAMES = { receipt: 'الإيصال', certificate: 'الشهادة', card: 'وش الكارت' };
  function face(src, name) { return el('img', { src: src, alt: name, style: 'width:100%;display:block;border-radius:12px;box-shadow:0 3px 10px rgba(3,10,28,.3)' }); }
  function sheetOfPaper(kind, made) { return kind === 'card' ? div('stack s', [face(made.preview, NAMES.card), face(made.back, 'ضهر الكارت')]) : div('paper', el('img', { src: made.preview, alt: NAMES[kind] })); }

  function paperSheet(kind, id, print, fix) {
    var box = div('stack', div('empty', kind === 'receipt' ? 'بجهّز الإيصال...' : 'بجهّز الشهادة...'));
    a.sheet(kind === 'receipt' ? 'الإيصال' : print ? 'نسخة الطباعة' : 'الشهادة', box);
    paper(kind, id, print).then(function (made) {
      box.replaceChildren();
      a.add(box, [sheetOfPaper(kind, made), btns(canShare(made) ? btn(g('ابعتيه على واتساب', 'ابعته على واتساب'), 'p', function () { share(made); }, 'send') : null, btn(g('نزّليه PDF', 'نزّله PDF'), canShare(made) ? '' : 'p', function () { save(made); }, 'file')),
        fix ? btns(btn('صحّح الدفعة', 's', function () { a.go('fixPayment', fix.id); }, 'edit')) : null]);
    }).catch(function () { box.replaceChildren(a.note('alert', 'ما اتجهزش، جرّب تاني')); });
  }

  /* ---------- the student ID card, inside the student's page ---------- */

  function cardPart(s, name) {
    var box = div('stack s', div('empty', 'بجهّز الكارت...')), pick = el('input', { type: 'file', accept: 'image/*', hidden: '', 'aria-label': 'صورة الطالب' });
    pick.addEventListener('change', function () {
      var f = pick.files[0];
      if (!f) return;
      window.YCSPhoto(f).then(function (img) { a.send('photo', { id: s.id, image: img }, 'الصورة اتحطت، والكارت اتعمل من جديد بنفس رقمه'); }, function () { a.say(g('الصورة مش راضية تفتح، جرّبي صورة تانية', 'الصورة مش راضية تفتح، جرّب صورة تانية')); });
      pick.value = '';
    });
    paper('card', s.id).then(function (made) {
      var img = face(made.preview, NAMES.card), side = div('stack s', [a.wide() ? t(name) : null, m(s.card_saved ? ['اتحفظ في فولدر المجموعة: ', a.ltr('3 ID Cards')] : ['هيتحفظ لوحده في فولدر المجموعة: ', a.ltr('3 ID Cards')]),
        btns(btn(g('افتحي الكارت', 'افتح الكارت'), a.wide() ? 'p s' : 'p', function () {
          a.sheet('كارت ' + name, [face(made.preview, NAMES.card), face(made.back, 'ضهر الكارت'), btns(btn(g('نزّلي الكارت', 'نزّل الكارت'), 'p', function () { save(made); }, 'file'), btn(g('اقفلي', 'اقفل'), '', a.closeSheet, 'x'))]);
        }, 'eye'), !a.can('customers', 2) && !a.can('batches', 2) ? null : btn(s.photo_id ? g('غيّري الصورة', 'غيّر الصورة') : g('ضيفي صورة', 'ضيف صورة'), a.wide() ? 's' : '', function () { pick.click(); }, 'img'))]);
      if (a.wide()) { img.style.width = '250px'; img.style.flex = 'none'; side.style.flex = '1'; }
      box.replaceChildren(a.wide() ? div('row', [img, side]) : div('stack s', [img, side]));
    }).catch(function () { box.replaceChildren(a.note('alert', g('الكارت ما اتجهزش. اتأكدي من النت', 'الكارت ما اتجهزش. اتأكد من النت')), btns(btn(g('جرّبي تاني', 'جرّب تاني'), 's', a.render, 'refresh'))); });
    return div('stack', [a.sec('كارت الـ ID', s.card_no), a.card([box, pick])]);
  }

  /* A confirmed payment, a new certificate or a student card: look at it, send it, mark it. */
  function paperScreen(v, id) {
    var x = one(d().tasks, id);
    if (!x || x.status !== 'open') return gone(v);
    var l = leadOf(x.lead_id), isCert = !!x.cert_id, isCard = !!x.card_id, box = div('stack', a.card(div('empty', isCert ? 'بجهّز الشهادة...' : isCard ? 'بجهّز الكارت...' : 'بجهّز الإيصال...')));
    if (isCard) return cardScreen(v, x, l, box);
    if (isCert) {
      var st = one(d().students, x.cert_id), all = d().students.filter(function (s) { return s.batch_id === st.batch_id && s.cert_no; }), open = d().tasks.filter(function (y) { return y.status === 'open' && y.cert_id && all.some(function (s) { return s.id === y.cert_id; }); }).length;
      v.appendChild(a.card([div('between', [t('شهادات المجموعة'), m('بعتّي ' + (all.length - open) + ' من ' + all.length)]), div('hbar', el('i', { style: 'width:' + Math.round((all.length - open) / all.length * 100) + '%' }))]));
    } else v.appendChild(a.card(a.rail(['تسجيلك', 'تأكيد الـ CEO', 'الإيصال'], 2)));
    a.add(v, [box, x.approved_text ? div('bubble', x.approved_text) : null]);
    var send = div('stack s');
    v.appendChild(send);
    paper(isCert ? 'certificate' : 'receipt', x.cert_id || x.payment_id).then(function (made) {
      box.replaceChildren(sheetOfPaper(isCert ? 'certificate' : 'receipt', made));
      if (!isCert) box.appendChild(a.note('check', 'بيتحفظ لوحده في فولدر المجموعة أول ما يبقى ليه مجموعة'));
      var can = canShare(made);
      a.add(send, [can ? btns(btn(isCert ? 'ابعتي الشهادة على واتساب' : 'ابعتي الإيصال على واتساب', 'p', function () { share(made); }, 'send')) : null,
        btns(btn('ابعتي النص', can ? 's' : 'p', function () { wa(x.phone, x.approved_text); }, 'chat'), btn('نزّليه PDF', can ? 's' : '', function () { save(made); }, 'file')), btns(btn(isCert ? 'بعتّ النص والشهادة' : 'بعتّ النص والإيصال', 's', function () { a.work.finish(x); }, 'check'))]);
    }).catch(function () { box.replaceChildren(a.note('alert', 'ما اتجهزش. اتأكدي من النت'), btns(btn('جرّبي تاني', 'p', a.render, 'refresh'))); });
    return { title: isCert ? 'ابعتي الشهادة' : 'ابعتي الإيصال', sub: a.bits([l.name, isCert ? '' : 'الـ CEO أكّد الدفعة']) };
  }

  function cardScreen(v, x, l, box) {
    var send = div('stack s');
    a.add(v, [box, x.approved_text ? div('bubble', x.approved_text) : null, send]);
    paper('card', x.card_id).then(function (made) {
      var can = canShare(made);
      box.replaceChildren(sheetOfPaper('card', made));
      a.add(send, [can ? btns(btn('ابعتي الكارت على واتساب', 'p', function () { share(made); }, 'send')) : null,
        btns(btn(x.approved_text ? 'ابعتي النص' : 'افتحي الشات', 's', function () { wa(x.phone, x.approved_text); }, 'chat'), btn('نزّلي الكارت', can ? 's' : 's p', function () { save(made); }, 'file')), btns(btn(x.approved_text ? 'بعتّ النص والكارت' : 'بعتّ الكارت', 's', function () { a.work.finish(x); }, 'check'))]);
    }).catch(function () { box.replaceChildren(a.note('alert', 'ما اتجهزش. اتأكدي من النت'), btns(btn('جرّبي تاني', 'p', a.render, 'refresh'))); });
    return { title: 'ابعتي كارت الـ ID', sub: a.bits([l.name, a.batches.courseOf(x.batch_id)]) };
  }

  /* Approved receipts, certificates and student cards go to their batch folder by themselves. What fails is tried again next time the owner opens the app. */
  var filing = false;
  function fileAll() {
    var list = ((state.data && state.data.unfiled) || []).slice();
    if (filing || !list.length) return;
    filing = true;
    a.say('بحفظ في فولدر المجموعة...');
    list.reduce(function (before, f) {
      var saved = function (out) { if (!out.ok) throw new Error(out.error); if (state.data) { state.data.unfiled = (state.data.unfiled || []).filter(function (x) { return x.id !== f.id; }); if (f.kind === 'card') state.data.students.forEach(function (s) { if (s.id === f.ref) s.card_saved = '1'; }); } };
      /* The transfer picture is already on the Google side: nothing to draw here. */
      if (f.kind === 'proof') return before.then(function () { return a.call('file', { id: f.id }); }).then(saved);
      var kind = f.kind === 'print' || f.kind === 'cert' ? 'certificate' : f.kind;
      return before.then(function () { return a.call(kind, { id: f.ref, light: kind === 'card' && !!state.cache.blankCard }); }).then(function (out) { return make(kind, out, f.kind === 'print'); }).then(function (made) { return window.YCSReceipt.encode(made.file); })
        .then(function (pdf) { return a.call('file', { id: f.id, pdf: pdf }); })
        .then(saved);
    }, Promise.resolve()).then(function () {
      filing = false; a.say('اتحفظ في فولدر المجموعة');
    }).catch(function () { filing = false; a.say('الحفظ في الفولدر ما كملش، هيتجرب تاني لما تفتح التطبيق'); });
  }

  return {
    STAGES: STAGES, REASONS: REASONS, leadOf: leadOf, source: source, titleOf: titleOf, wa: wa, again: again, follow: follow, signup: signup, approve: approve, giveBack: giveBack, personLine: personLine, paperSheet: paperSheet, cardPart: cardPart, fileAll: fileAll,
    screens: { money: moneyPage, customers: customers, customer: customerScreen, lead: leadForm, payer: payerScreen, payment: paymentForm, signup: signupScreen, fixPayment: fixForm, paper: paperScreen }
  };
};
