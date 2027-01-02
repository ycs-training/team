/* YCS - Training team app: the AI-GM tab and the approved replies inside it. */
window.YCSGm = function (a) {
  'use strict';
  var el = a.el, div = a.div, btn = a.btn, btns = a.btns, t = a.t, m = a.m, tag = a.tag, state = a.state, g = a.g;
  var open = {}, part = 'talk', draft = '', query = '', topic = '', wantFocus = false;

  function list() { return state.data.gm || []; }
  function waits() { return list().filter(function (r) { return r.status === 'owner'; }); }
  function ideas() { return state.data.suggestions || []; }
  function what(r) { return r.kind === 'idea' ? 'اقتراح' : r.kind === 'note' ? 'تذكير' : r.kind === 'price' ? 'سؤال عن سعر' : 'سؤال'; }
  function isOpen(r) { return !r.done_at && (r.status === 'answered' || r.status === 'rejected'); }
  function at(r) { return a.when(r.at, state.data.today); }

  /* The number on the tab: for her, answers she has not closed; for him, what waits for him there. */
  function count(owner) { return owner ? waits().length + ideas().length : list().filter(function (r) { return isOpen(r); }).length; }

  function write(v, owner) {
    var box = a.field(owner ? 'اكتب لـ AI-GM' : 'اكتبي سؤال أو اقتراح', a.area(draft, '', ''));
    box.input.removeAttribute('aria-label');
    box.input.addEventListener('input', function () { draft = box.get(); });
    var direct = false;
    var go = function (kind) {
      a.send('gm', { kind: kind, text: box.get(), direct: direct }, kind === 'idea' ? 'اقتراحك اتبعت' : 'اتبعت', function () { draft = ''; });
    };
    var urgent = owner ? null : el('button', { type: 'button', 'class': 'chip', 'aria-pressed': 'false', click: function () { direct = !direct; state.dirty = true; urgent.setAttribute('aria-pressed', String(direct)); } }, [a.ic('alert', 16), 'مستعجل، لرئيس مجلس الإدارة على طول']);
    a.add(v, div('stack s', [box, urgent ? div('chips', urgent) : null,
      btns(btn(owner ? 'ابعت' : 'ابعتي السؤال', 'p s', function () { go('ask'); }, 'send'), owner ? null : btn('ابعتيه كاقتراح', 's', function () { go('idea'); }, 'spark'))]));
    if (wantFocus) { wantFocus = false; setTimeout(function () { box.input.focus(); }, 0); }
    return box;
  }

  function status(r, owner) {
    if (r.status === 'new') return tag('AI-GM بيجهز الرد، كام دقيقة', 'gold', 'clock');
    if (r.status === 'owner') return tag(owner ? 'مستني ردك' : 'مستني رد رئيس مجلس الإدارة', 'gold', 'clock');
    if (r.status === 'rejected') return tag(owner ? 'ما وافقتش' : 'رئيس مجلس الإدارة ما وافقش', 'late');
    return r.answered_by === 'owner' ? tag(owner ? 'ردك' : 'رد رئيس مجلس الإدارة', 'ok') : tag(r.kind === 'note' ? 'من AI-GM' : 'رد AI-GM', 'ok');
  }

  function said(r, owner) {
    var who = !owner ? (r.kind === 'note' ? 'تذكير' : r.kind === 'idea' ? 'اقتراحك' : 'سؤالك') : r.who === 'gm' ? what(r) : what(r) + (r.who === 'owner' ? ' منك' : ' من ' + a.who(r.who));
    var fresh = !owner && isOpen(r);
    var kids = [m([who, ' · ', at(r)]), t(r.text)];
    if (r.answer) kids.push(div('bubble', r.answer));
    kids.push(div('between', [status(r, owner), r.answer && r.answered_by === 'gm' && r.source ? m('المصدر: ' + r.source) : r.done_at ? m('✓ اتنفذ ' + a.when(r.done_at, state.data.today)) : null]));
    if (fresh) kids.push(btns(btn('تم', 'p s', function () { a.send('gmDone', { id: r.id }, 'اتسجلت'); }, 'check'), btn('انسخي الرد', 's', function () { a.copy(r.answer); }, 'copy')));
    if (owner && r.who !== 'owner' && r.who !== 'gm' && r.status === 'answered' && r.kind === 'ask') {
      if (open[r.id]) kids = kids.concat(answer(r, r.answer));
      else kids.push(btns(btn('صحّح الرد', 's', function () { open[r.id] = 1; a.render(); }, 'edit')));
    }
    return fresh ? a.hero(kids) : a.card(div('stack s', kids));
  }

  function answer(r, text) {
    var box = a.field('ردك', a.area(text, '', '')), keep = a.checkbox(r.kind === 'ask', 'اعتمده لأي سؤال زيه');
    box.input.removeAttribute('aria-label');
    var go = function (ok, done) { a.send('gmDecide', { id: r.id, ok: ok, text: box.get(), keep: r.kind === 'ask' && keep.get() }, done, function () { delete open[r.id]; a.work.closeTurn(); }); };
    return [box, r.kind === 'ask' ? keep : null, r.kind === 'idea'
      ? btns(btn('موافق', 'p', function () { go(true, 'اتوافق عليه'); }, 'check'), btn('مش موافق', '', function () { go(false, 'اتبعت'); }, 'x'))
      : btns(btn('ابعت الرد', 'p', function () { go(true, 'ردك اتبعت'); }, 'send'))];
  }
  /* What waits for the owner: her words, what the AI thinks, and his decision. */
  function decide(r) {
    return a.hero([div('between', [m([what(r) + ' من ' + a.who(r.who), ' · ', at(r)]), a.turn('دورك', true)]), t(r.text),
      r.opinion ? a.note('spark', 'رأي AI-GM: ' + r.opinion) : null].concat(answer(r, r.kind === 'idea' ? '' : r.proposed)));
  }
  /* A suggestion reaches her only after the owner approves it. */
  function idea(s) {
    var title = a.field('العنوان', a.input({}, s.title)), text = a.area(s.text, 'النص');
    return a.card(div('stack s', [div('between', [m('اقتراح AI-GM · ' + (s.kind === 'reply' ? 'رد جديد' : 'مهمة' + (s.due ? '، ميعادها ' + a.near(s.due, state.data.today) : ''))), a.turn('دورك', true)]), title, text,
      btns(btn('موافق', 'p s', function () { a.send('approve', { id: s.id, title: title.get(), text: text.value }, s.kind === 'reply' ? 'الرد اتحفظ' : 'المهمة اتبعتت', a.work.closeTurn); }, 'check'),
        btn('ارفض', 's', function () { a.send('reject', { id: s.id }, 'اترفض', a.work.closeTurn); }, 'x'))]));
  }

  /* ---------- approved replies: search, a few topics, copy or send ---------- */

  /* The same word however it is typed: hamza, taa marbuta, yaa, tashkeel, "al", capital letters. */
  function plain(s) {
    return String(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }
  function words(q) { return plain(q).split(/[\s،,.؟?!]+/).map(function (w) { return w.replace(/^ال(?=..)/, ''); }).filter(Boolean); }
  /* A blank like <name>, which she fills before sending. */
  function blank(text) { return /<[^<>"=]+>/.test(text); }
  function replies(v) {
    var all = state.data.replies, box = a.field(g('دوّري في الردود', 'دوّر في الردود'), a.input({ type: 'search' }, query), a.ic('search'));
    var out = div('stack');
    all.forEach(function (r) { if (!r.find) { r.head = plain(r.title + ' ' + (r.topic || '')); r.find = r.head + ' ' + plain(r.text); } });
    var fill = function () {
      query = box.get();
      var ask = words(query), top = function (r) { return ask.every(function (w) { return r.head.indexOf(w) > -1; }) ? 0 : 1; };
      var found = all.filter(function (r) { return (!topic || r.topic === topic) && ask.every(function (w) { return r.find.indexOf(w) > -1; }); });
      if (ask.length) found = found.filter(function (r) { return !top(r); }).concat(found.filter(top));
      out.replaceChildren();
      if (found.length) out.appendChild(m(ask.length || topic ? 'لقيت ' + found.length + ' من ' + all.length : 'كل الردود: ' + all.length));
      found.slice(0, 30).forEach(function (r) {
        out.appendChild(a.card(div('stack s', [div('between', [t(r.title), r.topic ? tag(r.topic) : null]), div('bubble', r.text), blank(r.text) ? a.note('edit', g('املي اللي بين < > قبل ما تبعتي', 'املا اللي بين < > قبل ما تبعت')) : null, btns(btn(g('انسخي', 'انسخ'), 's', function () { a.copy(r.text); }, 'copy'), a.can('replies', 2) ? btn('واتساب', 'p s', function () { a.ops.wa('', r.text); }, 'send') : null)])));
      });
      if (found.length > 30) out.appendChild(a.empty(g('فيه ردود تانية، اكتبي كلمة أو اختاري موضوع', 'فيه ردود تانية، اكتب كلمة أو اختار موضوع')));
      if (!found.length) out.appendChild(a.empty(all.length ? 'مفيش رد بالكلمة دي' : 'لسه مفيش ردود محفوظة'));
    };
    box.input.addEventListener('input', fill);
    var near = all.map(function (r) { return r.topic; }).filter(function (x, i, list) { return x && list.indexOf(x) === i; });
    if (topic && near.indexOf(topic) < 0) topic = '';
    if (all.length) a.add(v, [box, near.length > 1 ? a.chips([['', 'الكل']].concat(near), topic, 'الموضوع', function (x) { topic = x; state.dirty = false; fill(); }) : null]);
    fill(); v.appendChild(out);
  }

  function view(v) {
    var owner = a.owner(), w = owner ? waits() : [];
    if (!a.can('replies')) part = 'talk';
    else v.appendChild(a.seg([['talk', g('اسألي AI-GM', 'الكلام')], ['replies', 'الردود المعتمدة']], part, 'AI-GM', function (x) { part = x; a.render(); }));
    if (part === 'replies') { replies(v); return { title: 'AI-GM', sub: 'ردود معتمدة جاهزة' }; }
    w.forEach(function (r) { v.appendChild(decide(r)); });
    if (owner) ideas().forEach(function (s) { v.appendChild(idea(s)); });
    var all = list().slice().reverse().filter(function (r) { return !(owner && r.status === 'owner'); }), fresh = owner ? [] : all.filter(isOpen);
    fresh.forEach(function (r) { v.appendChild(said(r, owner)); });
    if (!owner) v.appendChild(div('chips', ['الاسترداد', 'الشهادة', 'التسجيلات'].map(function (x) { return el('button', { type: 'button', 'class': 'chip', text: x, click: function () { box.set('إيه القاعدة في ' + x + '؟'); draft = box.get(); state.dirty = true; box.input.focus(); } }); })));
    var box = write(v, owner), rest = all.filter(function (r) { return fresh.indexOf(r) < 0; });
    v.appendChild(a.sec(owner ? 'كل الكلام مع AI-GM' : 'كلامي مع AI-GM'));
    if (!rest.length) v.appendChild(a.empty(fresh.length ? 'مفيش كلام تاني' : 'لسه مفيش كلام'));
    rest.forEach(function (r) { v.appendChild(said(r, owner)); });
    return owner && (w.length || ideas().length) ? { title: 'مستني ردك', sub: 'من ' + a.her() + ' ومن AI-GM' } : { title: 'AI-GM', sub: owner ? 'كل سؤال ورده ومصدره' : 'المعتمد يرد على طول، والباقي للـ CEO' };
  }

  return { screens: { gm: view }, count: count, waits: waits, ideas: ideas, decide: decide, idea: idea, what: what, part: function (x) { part = x; }, focus: function () { wantFocus = true; a.render(); } };
};
