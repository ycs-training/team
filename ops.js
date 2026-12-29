/* Customers, follow-up, payments and approvals. Used by app.js. No data, price or reply text lives in this public file. */
window.YCSOps = function (a) {
  'use strict';
  var el = a.el, btn = a.btn, say = a.say, send = a.send, state = a.state;

  var STAGES = {
    'New Lead': 'جديد', 'Contacted': 'اتبعتله أول رد', 'Interested': 'مهتم', 'Follow-up': 'بيفكر', 'Ready to Register': 'عايز يسجل',
    'Waiting for Batch': 'مستني باتش', 'Registered': 'مسجّل', 'Lost': 'اتقفل'
  };
  var OUTCOMES = [['interested', 'مهتم وبيسأل'], ['thinking', 'بيفكر'], ['join', 'عايز يسجل'], ['waiting', 'مستني باتش يفتح'], ['lost', 'مش هيكمل'], ['stop', 'طلب ما نكلموش تاني']];
  var REASONS = {
    'Price': 'السعر', 'Schedule / timing': 'المواعيد', 'Location / delivery': 'المكان أو أونلاين وأوفلاين', 'Level or fit': 'المستوى مش مناسب',
    'Chose another provider': 'اختار مكان تاني', 'Not a real inquiry': 'مش استفسار حقيقي', 'Not offered': 'مش بنقدمه', 'Other': 'سبب تاني', 'Asked not to be contacted': 'طلب ما نكلموش تاني',
    'No response': 'مردش', 'Withdrew (refunded)': 'انسحب ورجعله فلوسه'
  };
  var KINDS = { lead: 'عميل جديد', contact: 'رد من عميل', payment: 'دفعة وصلت' };

  function leadOf(id) { return state.data.leads.filter(function (l) { return l.id === id; })[0] || { name: '', course: '' }; }
  function ltr(text) { return el('bdi', { dir: 'ltr', text: text }); }
  function line(name, value) {
    return value ? el('div', {}, [el('span', { 'class': 'meta', text: name + ': ' }), typeof value === 'string' ? el('bdi', { text: value }) : value]) : null;
  }
  function money(amount, currency) { return ltr(String(amount).replace(/\B(?=(\d{3})+(\.|$))/g, ',') + ' ' + currency); }
  var n = 0;
  function field(name, input) {
    input.id = 'f' + (++n);
    return el('div', {}, [el('label', { 'for': input.id, text: name }), input]);
  }
  function select(options, value) {
    var s = el('select', {}, options.map(function (o) {
      return typeof o === 'string' ? el('option', { value: o, text: o }) : el('option', { value: o[0], text: o[1] });
    }));
    if (value) s.value = value;
    return s;
  }
  function input(props, value) { var i = el('input', props); i.value = value || ''; return i; }
  function area(value, name) { var t = el('textarea', { 'aria-label': name || 'النص' }); t.value = value || ''; return t; }
  function open(form) { state.form = form; a.render(); window.scrollTo(0, 0); }
  function wa(phone, text) { window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(text), '_blank', 'noopener'); }

  /* ---------- forms (assistant) ---------- */

  /* The owner corrects a payment that is already approved. */
  function fixForm(view) {
    var f = state.form, d = state.data, p = d.payments.filter(function (x) { return x.id === f.paymentId; })[0], lead = leadOf(p.lead_id);
    var card = el('div', { 'class': 'card' }), add = function (node) { card.appendChild(node); return node; };
    var amount = input({ inputmode: 'decimal', dir: 'ltr', autocomplete: 'off' }, p.amount), method = select(d.lists.methods[lead.market], p.method), day = input({ type: 'date', max: d.today }, p.paid_on), why = area('');
    var waiting = d.tasks.some(function (t) { return t.payment_id === p.id && t.status === 'open'; });
    var message = area(d.fixText[lead.market].replace('{name}', lead.name.split(' ')[0]));
    view.appendChild(el('h2', { text: 'تصحيح دفعة: ' + lead.name }));
    add(line('المسجل دلوقتي', money(p.amount, p.currency))); add(line('الإيصال', ltr(p.receipt_no)));
    add(field('المبلغ الصح (' + (lead.market === 'SA' ? 'ريال' : 'جنيه') + ')', amount)); add(field('طريقة الدفع', method)); add(field('تاريخ الدفع', day)); add(field('سبب التصحيح', why));
    if (waiting) add(el('div', { 'class': 'meta', text: 'الإيصال لسه ما اتبعتش للعميل، فهيتبعت له المتصحح على طول.' }));
    else add(field('الرسالة اللي هتتبعت للعميل مع الإيصال المتصحح', message));
    add(el('div', { 'class': 'warn', text: 'الإيصال بيفضل بنفس رقمه، والتصحيح والسبب بيتسجلوا.' }));
    add(el('div', { 'class': 'row' }, [
      btn('احفظ التصحيح', 'main', function () {
        send('fixPayment', { id: p.id, amount: amount.value, method: method.value, paid_on: day.value, note: why.value, message: message.value }, 'الدفعة اتصححت', function () { state.form = null; });
      }),
      btn('رجوع', '', function () { state.form = null; a.render(); })
    ]));
    view.appendChild(card);
  }

  function formView(view) {
    if (state.form.kind === 'fixPayment') return fixForm(view);
    if (!KINDS[state.form.kind]) return batches.formView(view);
    var f = state.form, old = f.old || {}, d = state.data, today = d.today;
    var lead = f.leadId ? leadOf(f.leadId) : null;
    var card = el('div', { 'class': 'card' });
    var add = function (node) { card.appendChild(node); return node; };
    var get;
    var courses = [['', 'لسه مش محدد']].concat(d.lists.courses);
    view.appendChild(el('h2', { text: KINDS[f.kind] + (lead ? ': ' + lead.name : '') }));

    if (f.kind === 'lead') {
      var name = input({ autocomplete: 'off' }, old.name);
      var phone = input({ type: 'tel', dir: 'ltr', autocomplete: 'off' }, old.phone && '+' + old.phone);
      var market = select([['EG', 'مصر'], ['SA', 'السعودية']], old.market);
      var source = select(d.lists.sources, old.source);
      var course = select(courses, old.course);
      var format = select([['Group', 'Group، جماعي'], ['Private', 'Private، فردي']], old.format);
      var delivery = select([['Online', 'أونلاين'], ['Offline', 'أوفلاين']], old.delivery);
      var note = area(old.note);
      add(field('الاسم', name)); add(field('البلد', market)); add(field('رقم الموبايل', phone)); add(field('جه منين', source));
      add(field('الكورس', course)); add(field('نوع التدريب', format));
      var where = add(field('أونلاين ولا أوفلاين', delivery)); add(field('ملاحظة (لو فيه)', note));
      var sync = function () { where.hidden = market.value === 'SA'; };
      market.addEventListener('change', sync); sync();
      get = function () { return { name: name.value, phone: phone.value, market: market.value, source: source.value, course: course.value, format: format.value, delivery: delivery.value, note: note.value }; };
    }

    if (f.kind === 'contact') {
      var outcome = select(OUTCOMES, old.outcome);
      var course2 = select(courses, old.course || lead.course);
      var reason = select(d.lists.lostReasons.map(function (r) { return [r, REASONS[r]]; }), old.reason);
      var next = input({ type: 'date', min: today }, old.next);
      var note2 = area(old.note);
      add(field('العميل قال إيه', outcome)); add(field('الكورس', course2));
      var why = add(field('السبب', reason));
      var when = add(field('نكلمه تاني إمتى (سيبها فاضية والتطبيق يحددها)', next));
      add(field('ملاحظة (لو فيه)', note2));
      var sync2 = function () { why.hidden = outcome.value !== 'lost'; when.hidden = outcome.value === 'lost' || outcome.value === 'stop'; };
      outcome.addEventListener('change', sync2); sync2();
      get = function () { return { outcome: outcome.value, course: course2.value, reason: reason.value, next: when.hidden ? '' : next.value, note: note2.value }; };
    }

    if (f.kind === 'payment') {
      var reg = d.registrations.filter(function (r) { return r.lead_id === lead.id && !r.status; })[0];
      var nameEn = input({ dir: 'ltr', autocomplete: 'off' }, old.name_en || lead.name_en);
      var course3 = select(courses, old.course || lead.course);
      var amount = input({ inputmode: 'decimal', dir: 'ltr', autocomplete: 'off' }, old.amount);
      var method = select(d.lists.methods[lead.market], old.method);
      var day = input({ type: 'date', max: today }, old.paid_on || today);
      var file = el('input', { type: 'file', accept: 'image/*' });
      var note3 = area(old.note);
      if (reg) {
        var paid = d.payments.filter(function (p) { return p.registration_id === reg.id; });
        add(line('الكورس', reg.course)); add(line('الباقي عليه', money(paid[0].remaining, reg.currency)));
      } else {
        add(field('الاسم بالإنجليزي، زي ما هيظهر في الإيصال والشهادة', nameEn)); add(field('الكورس', course3));
      }
      add(field('المبلغ اللي وصل (' + (lead.market === 'SA' ? 'ريال' : 'جنيه') + ')', amount)); add(field('طريقة الدفع', method));
      add(field('تاريخ الدفع', day)); add(field('صورة التحويل', file)); add(field('ملاحظة (لو فيه)', note3));
      get = function () {
        return shrink(file.files[0]).then(function (img) {
          return { name_en: nameEn.value, course: course3.value, amount: amount.value, method: method.value, paid_on: day.value, image: img, note: note3.value };
        });
      };
    }

    card.appendChild(el('div', { 'class': 'row' }, [
      btn(f.kind === 'payment' ? 'ابعت للـ CEO' : 'سجّل', 'main', function () {
        Promise.resolve(get()).then(function (values) {
          values.kind = f.kind; values.leadId = f.leadId || ''; values.replaces = f.replaces || '';
          send('submit', values, f.kind === 'payment' ? 'اتبعت، مستني موافقة رئيس مجلس الإدارة' : 'اتسجل', function () { state.form = null; });
        }).catch(function () { say('الصورة مش راضية تفتح، جرب صورة تانية'); });
      }),
      btn('رجوع', '', function () { state.form = null; a.render(); })
    ]));
    view.appendChild(card);
  }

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

  /* ---------- customers ---------- */

  var batches = window.YCSBatches(a, { field: field, select: select, input: input, area: area, line: line, ltr: ltr, open: open, show: show });
  function kindOf(r) { return KINDS[r.kind] || batches.KINDS[r.kind]; }
  function titleOf(r) { return kindOf(r) + ': ' + (r.data.title || r.data.name || r.data.name_en || leadOf(r.lead_id).name); }

  function customersView(view, owner) {
    var d = state.data;
    if (!owner) {
      view.appendChild(el('div', { 'class': 'row' }, [btn('+ عميل جديد', 'fill', function () { open({ kind: 'lead' }); })]));
      view.appendChild(el('div', { 'class': 'row' }, [btn('انسخ لينك التسجيل العام', 'gold', function () { a.copy(d.joinUrl); })]));
      var mine = d.requests.filter(function (r) { return r.status === 'rejected'; });
      var waiting = d.requests.filter(function (r) { return r.status === 'new' && r.kind !== 'signup'; });
      batches.signups(view);
      followUps(view);
      if (mine.length) view.appendChild(el('h2', { text: 'رجعت من رئيس مجلس الإدارة' }));
      mine.forEach(function (r) {
        view.appendChild(el('div', { 'class': 'card' }, [
          el('div', { 'class': 'title', text: titleOf(r) }),
          el('div', { 'class': 'text', text: r.note }),
          el('div', { 'class': 'row' }, [
            /* Everything else is entered again from the batch page, already filled with what is recorded. */
            !KINDS[r.kind] ? null : btn('عدّل وابعت تاني', 'main', function () { open({ kind: r.kind, leadId: r.lead_id, old: r.data, replaces: r.id }); }),
            btn('تمام، اقفلها', '', function () { send('submit', { kind: 'dismiss', replaces: r.id }, 'اتقفلت'); })
          ])
        ]));
      });
      if (waiting.length) view.appendChild(el('h2', { text: 'مستنية موافقة رئيس مجلس الإدارة' }));
      waiting.forEach(function (r) {
        view.appendChild(el('div', { 'class': 'card' }, [
          el('div', { 'class': 'title', text: titleOf(r) }),
          el('div', { 'class': 'meta', text: 'اتبعتت ' + r.created_at })
        ]));
      });
    }
    view.appendChild(el('h2', { text: 'العملاء' }));
    var search = input({ type: 'search', placeholder: 'دوّر بالاسم أو الرقم', 'aria-label': 'بحث' }, state.search);
    var list = el('div');
    var fill = function () {
      state.search = search.value;
      var q = search.value.trim().toLowerCase(), num = q.replace(/\D/g, '').replace(/^0+/, '');
      var found = d.leads.filter(function (l) { return !q || l.name.toLowerCase().indexOf(q) > -1 || (num.length > 2 && l.phone.indexOf(num) > -1); });
      list.replaceChildren.apply(list, found.slice(0, 40).map(function (l) { return customer(l, owner); }));
      if (!found.length) list.appendChild(el('div', { 'class': 'empty', text: q ? 'مفيش عميل بالاسم أو الرقم ده' : 'لسه مفيش عملاء' }));
      if (found.length > 40) list.appendChild(el('div', { 'class': 'empty', text: 'فيه عملاء تانيين، دوّر بالاسم أو الرقم' }));
    };
    search.addEventListener('input', fill);
    if (d.leads.length > 3) view.appendChild(search);
    view.appendChild(list); fill();
  }

  function customer(l, owner) {
    var d = state.data;
    var busy = d.requests.filter(function (r) { return r.status === 'new' && r.lead_id === l.id; })[0];
    var paid = d.payments.filter(function (p) { return p.lead_id === l.id; });
    var reg = d.registrations.filter(function (r) { return r.lead_id === l.id && !r.status; })[0];
    var now = reg && paid.filter(function (p) { return p.registration_id === reg.id; })[0];
    var card = el('div', { 'class': 'card' }, [
      el('div', { 'class': 'title', text: l.name }),
      line('الحالة', (STAGES[l.stage] || l.stage) + (l.lost_reason ? '، ' + (REASONS[l.lost_reason] || l.lost_reason) : '')),
      line('الكورس', l.course), line('الموبايل', ltr('+' + l.phone)), line('المتابعة الجاية', l.next_follow_up), line('ملاحظة', l.note),
      now ? line('الباقي عليه', money(now.remaining, now.currency)) : null
    ]);
    var row = el('div', { 'class': 'row' });
    if (busy) card.appendChild(el('div', { 'class': 'meta', text: busy.kind === 'signup' ? 'سجّل من اللينك، راجع طلبه فوق' : 'فيه حاجة ليه مستنية موافقة الـ CEO' }));
    else if (!owner) {
      if (l.stage !== 'Registered' || !reg) row.appendChild(btn('العميل رد', 'main', function () { open({ kind: 'contact', leadId: l.id }); }));
      if (l.stage !== 'Lost' && (!now || Number(now.remaining) > 0)) row.appendChild(btn('دفع', '', function () { open({ kind: 'payment', leadId: l.id }); }));
      if (reg || l.opt_out !== 'Yes') row.appendChild(btn('رسالة جاهزة', '', function () { open({ kind: 'message', leadId: l.id }); }));
      if (reg) row.appendChild(btn('عايز ينسحب', '', function () { open({ kind: 'withdraw', leadId: l.id }); }));
    }
    paid.forEach(function (p) {
      row.appendChild(receiptButton(p.id, 'إيصال ' + p.amount));
      var back = d.registrations.some(function (r) { return r.id === p.registration_id && r.status === 'Refunded'; });
      if (owner && !back) row.appendChild(btn(paid.length > 1 ? 'صحح دفعة ' + p.amount : 'صحح الدفعة', '', function () { open({ kind: 'fixPayment', paymentId: p.id }); }));
      if (owner && p.fix_note) card.appendChild(el('div', { 'class': 'meta', text: 'دفعة ' + p.amount + ' اتصححت، ' + p.fix_note.split('\n').pop() }));
    });
    if (row.childNodes.length) card.appendChild(row);
    return card;
  }

  /* ---------- receipt ---------- */

  function receiptButton(id, text) {
    return btn(text || 'الإيصال', '', function () {
      say('بجهز الإيصال...');
      a.call('receipt', { id: id }).then(function (out) {
        if (!out.ok) throw new Error(out.error);
        return window.YCSReceipt.make(out.receipt, out.assets);
      }).then(function (made) { say('الإيصال جاهز'); show(made, 'الإيصال'); })
        .catch(function () { say('الإيصال مااتجهزش، جرب تاني'); });
    });
  }
  function show(made, name) {
    var box = el('dialog', { 'aria-label': name });
    var save = function () {
      var link = el('a', { href: URL.createObjectURL(made.file), download: made.file.name });
      document.body.appendChild(link); link.click(); link.remove();
    };
    var row = el('div', { 'class': 'row' });
    if (navigator.canShare && navigator.canShare({ files: [made.file] })) {
      row.appendChild(btn('ابعته على واتساب', 'main', function () { navigator.share({ files: [made.file] }).catch(function () {}); }));
    }
    row.appendChild(btn('نزّله PDF', '', save));
    row.appendChild(btn('اقفل', '', function () { box.close(); }));
    box.appendChild(row);
    box.appendChild(el('img', { src: made.preview, alt: name }));
    box.addEventListener('close', function () { box.remove(); });
    document.body.appendChild(box);
    box.showModal();
  }

  /* ---------- approvals (owner) ---------- */

  function approvals(view) {
    var d = state.data;
    var list = d.requests;
    if (d.link && d.link.error) view.appendChild(el('div', { 'class': 'warn', text: 'الشيتات لسه ما اتحدثتش' + (d.link.at ? ' من ' + d.link.at : '') + '. بيتجرب تاني لوحده كل خمس دقايق.' }));
    view.appendChild(el('h2', { text: 'مستني موافقتك' + (list.length ? ' (' + list.length + ')' : '') }));
    if (!list.length) view.appendChild(el('div', { 'class': 'empty', text: 'مفيش حاجة مستنياك' }));
    list.forEach(function (r) {
      var p = r.data, lead = r.lead_id ? leadOf(r.lead_id) : p;
      var card = el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: titleOf(r) }), el('div', { 'class': 'meta', text: r.created_at })
      ]);
      var put = function (node) { if (node) card.appendChild(node); };
      var price;
      if (r.kind === 'payment') {
        put(line('المبلغ', money(p.amount, p.currency))); put(line('الطريقة', p.method)); put(line('تاريخ الدفع', p.paid_on));
        put(line('الكورس', p.course)); put(line('الاسم في الإيصال', ltr(p.name_en)));
        if (p.image_id) {
          var see = btn('شوف صورة التحويل', '', function () {
            say('لحظة...');
            a.call('image', { id: p.image_id }).then(function (out) {
              if (!out.ok || !/^data:image\/jpeg;base64,/.test(out.image)) return say('الصورة مش موجودة');
              say(''); see.replaceWith(el('img', { src: out.image, alt: 'صورة التحويل' }));
            }).catch(function () { say('مفيش اتصال، جرب تاني'); });
          });
          put(see);
        } else put(el('div', { 'class': 'meta', text: 'من غير صورة تحويل' }));
        if (p.needPrice) { price = input({ inputmode: 'decimal', dir: 'ltr' }); put(field('سعر الكورس كامل (انت اللي بتحدده)', price)); }
        put(el('div', { 'class': 'warn', text: 'وافق بعد ما تشوف المبلغ في حسابك' }));
      }
      put(line('ملاحظة', p.note));
      var answers = KINDS[r.kind] ? null : batches.approval(r, put);
      var message = area(p.message, 'الرسالة');
      if (!answers) put(field('رسالة التأكيد', message));
      var why = area('', 'السبب');
      var back = el('div', {}, [field('ترجع ليه؟', why), el('div', { 'class': 'row' }, [btn('رجّعها', 'main', function () {
        send('decide', { id: r.id, ok: false, note: why.value }, 'رجعت');
      })])]);
      back.hidden = true;
      put(el('div', { 'class': 'row' }, [
        btn('موافق', 'main', function () {
          var out = answers ? answers() : { message: message.value, price: price ? price.value : '' };
          out.id = r.id; out.ok = true;
          send('decide', out, 'تمت الموافقة');
        }),
        btn('رجّعها', '', function () { back.hidden = false; why.focus(); })
      ]));
      put(back);
      view.appendChild(card);
    });

    batches.due(view);
  }

  /* Customers whose follow-up day has come: she sends the approved text or sets another day. */
  function followUps(view) {
    var d = state.data;
    if (d.follow.length) view.appendChild(el('h2', { text: 'متابعات ميعادها جه (' + d.follow.length + ')' }));
    d.follow.forEach(function (f) {
      var l = leadOf(f.id), next = input({ type: 'date', min: d.today });
      var later = el('div', {}, [field('نكلمه إمتى', next), el('div', { 'class': 'row' }, [btn('أجّل', 'main', function () {
        send('follow', { id: f.id, ok: false, next: next.value }, 'اتأجلت');
      })])]);
      later.hidden = !!f.message;
      view.appendChild(el('div', { 'class': 'card' }, [
        el('div', { 'class': 'title', text: l.name }), line('الحالة', STAGES[l.stage]), line('الكورس', l.course),
        f.step === 'close' && f.message ? el('div', { 'class': 'warn', text: 'مردش بعد تلات متابعات. بعد الرسالة دي الموضوع هيتقفل.' }) : null,
        f.message ? el('div', { 'class': 'text', text: f.message }) : el('div', { 'class': 'meta', text: 'مستني باتش يفتح. حدد ميعاد تاني.' }),
        f.message ? el('div', { 'class': 'row' }, [
          btn('ابعتها', 'main', function () { send('follow', { id: f.id, ok: true }, 'الرسالة في المهام'); }),
          btn('أجّل', '', function () { later.hidden = false; next.focus(); })
        ]) : null, later
      ]));
    });
  }

  /* Approved receipts and certificates go to their batch folder by themselves. What fails is tried again next time the owner opens the app. */
  var filing = false;
  function fileAll() {
    var list = (state.data.unfiled || []).slice();
    if (filing || !list.length) return;
    filing = true;
    say('بحفظ في فولدر الباتش...');
    list.reduce(function (before, f) {
      return before.then(function () { return a.call(f.kind === 'receipt' ? 'receipt' : 'certificate', { id: f.ref }); }).then(function (out) {
        if (!out.ok) throw new Error(out.error);
        return f.kind === 'receipt' ? window.YCSReceipt.make(out.receipt, out.assets) : window.YCSReceipt.certificate(out.certificate, out.assets, f.kind === 'print');
      }).then(function (made) { return window.YCSReceipt.encode(made.file); })
        .then(function (pdf) { return a.call('file', { id: f.id, pdf: pdf }); })
        .then(function (out) { if (!out.ok) throw new Error(out.error); if (state.data) state.data.unfiled = (state.data.unfiled || []).filter(function (x) { return x.id !== f.id; }); });
    }, Promise.resolve()).then(function () {
      filing = false; say('اتحفظ في فولدر الباتش');
    }).catch(function () { filing = false; say('الحفظ في الفولدر ما كملش، هيتجرب تاني لما تفتح التطبيق'); });
  }

  function moneyToday() {
    var sums = {};
    state.data.payments.forEach(function (p) {
      if (p.created_at.slice(0, 10) === state.data.today) sums[p.currency] = (sums[p.currency] || 0) + Number(p.amount);
    });
    var keys = Object.keys(sums);
    return el('div', {}, [el('span', { text: 'فلوس وافقت عليها النهاردة: ' })].concat(
      keys.length ? keys.map(function (k, i) { return el('span', {}, [i ? el('span', { text: '، ' }) : null, money(Math.round(sums[k] * 100) / 100, k)]); }) : [el('span', { text: 'مفيش' })]));
  }

  return { fileAll: fileAll, formView: formView, customersView: customersView, approvals: approvals, moneyToday: moneyToday, batches: batches, receiptButton: receiptButton, wa: wa };
};
