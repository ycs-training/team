/* YCS - Training team app: the AI-GM tab. All typed text is written with textContent only. */
window.YCSGm = function (a) {
  'use strict';
  var el = a.el, btn = a.btn, send = a.send, state = a.state;
  var WAIT = 'مستني رد رئيس مجلس الإدارة', open = {};

  function list() { return state.data.gm || []; }
  function waits() { return list().filter(function (r) { return r.status === 'owner'; }); }
  function row(kids) { return el('div', { 'class': 'row' }, kids); }
  function what(r) { return r.kind === 'idea' ? 'اقتراح' : r.kind === 'note' ? 'تذكير' : r.kind === 'price' ? 'سؤال عن سعر' : 'سؤال'; }

  /* The number on the tab: for her, answers she has not closed; for him, what waits for him. */
  function count(owner) {
    return owner ? 0 : list().filter(function (r) { return !r.done_at && (r.status === 'answered' || r.status === 'rejected'); }).length;
  }

  function write(view, owner) {
    var area = el('textarea', { id: 'gm-text' }), now = el('input', { type: 'checkbox' });
    var go = function (kind, said) { send('gm', { kind: kind, text: area.value, direct: now.checked }, said); };
    view.appendChild(el('div', { 'class': 'card' }, [
      el('label', { 'for': 'gm-text', text: owner ? 'اكتب لـ AI-GM' : 'اسأل AI-GM أو ابعت اقتراح' }), area,
      owner ? null : el('label', { 'class': 'check' }, [now, el('span', { text: 'مستعجل، ابعته لرئيس مجلس الإدارة على طول' })]),
      row([btn(owner ? 'ابعت' : 'ابعت السؤال', 'main', function () { go('ask', 'اتبعت'); }),
        owner ? null : btn('ابعت كاقتراح', '', function () { go('idea', 'اقتراحك اتبعت'); })])
    ]));
  }

  function status(r, owner) {
    if (r.status === 'new') return 'AI-GM بيجهز الرد، بياخد كام دقيقة';
    if (r.status === 'owner') return owner ? 'مستني ردك' : WAIT;
    if (r.status === 'rejected') return owner ? 'ما وافقتش' : 'رئيس مجلس الإدارة ما وافقش';
    return r.answered_by === 'owner' ? (owner ? 'ردك' : 'رد رئيس مجلس الإدارة') : r.kind === 'note' ? 'من AI-GM' : 'رد AI-GM';
  }

  function thread(view, owner) {
    view.appendChild(el('h2', { text: owner ? 'كل الكلام مع AI-GM' : 'كلامي مع AI-GM' }));
    var all = list().slice().reverse();
    if (!all.length) view.appendChild(el('div', { 'class': 'empty', text: 'لسه مفيش كلام' }));
    all.forEach(function (r) {
      if (owner && r.status === 'owner') return decide(view, r);
      var from = !owner || r.who === 'gm' ? '' : r.who === 'owner' ? 'منك، ' : 'من مساعد العمليات، ';
      var card = el('div', { 'class': 'card' }, [
        el('div', { 'class': 'meta', text: from + what(r) + '، ' + r.at }),
        el('div', { 'class': 'title', text: r.text }),
        el('div', {}, [el('span', { 'class': 'tag', text: status(r, owner) })])
      ]);
      if (r.answer) card.appendChild(el('div', { 'class': 'text', text: r.answer }));
      if (r.answer && r.answered_by === 'gm' && r.source) card.appendChild(el('div', { 'class': 'meta', text: 'المصدر: ' + r.source }));
      if (r.done_at) card.appendChild(el('div', { 'class': 'meta', text: '✓ ' + 'اتنفذ ' + r.done_at }));
      if (!owner && r.answer) card.appendChild(row([
        r.done_at ? null : btn('تم', 'main', function () { send('gmDone', { id: r.id }, 'اتسجلت'); }),
        btn('انسخ الرد', '', function () { a.copy(r.answer); })
      ]));
      if (owner && r.who === 'assistant' && r.status === 'answered' && r.kind === 'ask') {
        if (open[r.id]) answerBox(card, r, r.answer);
        else card.appendChild(row([btn('صحح الرد', '', function () { open[r.id] = 1; a.render(); })]));
      }
      view.appendChild(card);
    });
  }

  function answerBox(card, r, text) {
    var area = el('textarea', { 'aria-label': 'ردك' }), keep = el('input', { type: 'checkbox' });
    area.value = text || '';
    keep.checked = r.kind === 'ask';
    var go = function (ok, said) { send('gmDecide', { id: r.id, ok: ok, text: area.value, keep: keep.checked }, said, function () { delete open[r.id]; }); };
    card.appendChild(area);
    if (r.kind === 'ask') card.appendChild(el('label', { 'class': 'check' }, [keep, el('span', { text: 'اعتمده لأي سؤال زيه بعد كده' })]));
    card.appendChild(row(r.kind === 'idea'
      ? [btn('موافق', 'main', function () { go(true, 'اتوافق عليه'); }), btn('مش موافق', '', function () { go(false, 'اتبعت'); })]
      : [btn('ابعت الرد', 'main', function () { go(true, 'ردك اتبعت'); })]));
  }
  /* What waits for the owner: her words, what the AI thinks, and his decision. */
  function decide(view, r) {
    var card = el('div', { 'class': 'card' }, [
      el('div', { 'class': 'meta', text: what(r) + ' من مساعد العمليات، ' + r.at }),
      el('div', { 'class': 'title', text: r.text }),
      el('div', {}, [el('span', { 'class': 'tag', text: 'مستني ردك' })]),
      r.opinion ? el('div', { 'class': 'text', text: 'رأي AI-GM: ' + r.opinion }) : null
    ]);
    answerBox(card, r, r.kind === 'idea' ? '' : r.proposed);
    view.appendChild(card);
  }

  function day(view) {
    var card = el('div', { 'class': 'card' });
    view.appendChild(el('h2', { text: 'اللي حصل النهارده' }));
    var none = state.data.day.filter(function (g) { return !g.items.length; });
    state.data.day.forEach(function (g) {
      if (!g.items.length) return;
      var d = el('details', {}, [el('summary', {}, [el('span', { text: g.label }), el('span', { 'class': 'tag', text: String(g.items.length) })])].concat(
        g.items.map(function (i) { return el('div', { 'class': 'item', text: (i.at ? i.at + '  ' : '') + i.text }); })));
      if (open['day ' + g.key]) d.open = true;
      d.addEventListener('toggle', function () { open['day ' + g.key] = d.open; });
      card.appendChild(d);
    });
    if (none.length) card.appendChild(el('div', { 'class': 'meta', text: 'مفيش النهارده: ' + none.map(function (g) { return g.label; }).join('، ') }));
    view.appendChild(card);
  }

  return {
    count: count, waits: waits,
    view: function (view, owner) {
      if (owner) day(view);
      view.appendChild(el('h2', { text: 'AI-GM' }));
      write(view, owner);
      thread(view, owner);
    },
    waiting: function (view) {
      view.appendChild(el('h2', { text: 'أسئلة واقتراحات من مساعد العمليات' }));
      var all = waits();
      if (!all.length) view.appendChild(el('div', { 'class': 'empty', text: 'مفيش حاجة مستنياك' }));
      all.forEach(function (r) { decide(view, r); });
    }
  };
};
