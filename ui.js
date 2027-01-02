/* YCS - Training team app: the building blocks of every screen. All typed or received text is written with textContent only. */
window.YCSUi = function () {
  'use strict';
  /* Own simple line drawings; constant text from this file only. */
  var P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 5a3.5 3.5 0 010 6.5M18 14.8c2 .8 3.2 2.6 3.6 5.2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    spark: '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
    day: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12l3 3 5-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
    send: '<path d="M4 12l16-8-6 16-3-6z"/><path d="M11 14l9-10"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M4 15V6a2 2 0 012-2h9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.7"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 16.5h4"/>',
    cert: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-2.5 5 2.5-1.5-7"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.5"/>',
    edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    refresh: '<path d="M20 11a8 8 0 00-14-4.5L4 9"/><path d="M4 4v5h5M4 13a8 8 0 0014 4.5l2-2.5"/><path d="M20 20v-5h-5"/>',
    out: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    alert: '<path d="M12 4l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.1"/>',
    paste: '<rect x="5" y="5" width="14" height="16" rx="2.5"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    chev: '<path d="M14.5 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    bell: '<path d="M6 10a6 6 0 0112 0c0 5 2 6.5 2 6.5H4S6 15 6 10z"/><path d="M10 20a2.2 2.2 0 004 0"/>',
    look: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor"/>',
    idcard: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.3" cy="10.8" r="2"/><path d="M5.2 16c.5-1.7 1.6-2.5 3.1-2.5s2.6.8 3.1 2.5M14.5 10h4M14.5 14h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'
  };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (props[k] === undefined || props[k] === null) return;
      if (k === 'text') n.textContent = props[k];
      else if (k === 'click') n.addEventListener('click', props[k]);
      else n.setAttribute(k, props[k]);
    });
    add(n, kids);
    return n;
  }
  /* kids may be nodes, plain text, or empty */
  function add(n, kids) {
    (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (Array.isArray(c)) add(n, c);
      else if (c || c === 0) n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return n;
  }
  function div(cls, kids) { return el('div', { 'class': cls }, kids); }
  function ic(name, size, width) {
    var box = document.createElement('div');
    box.innerHTML = '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (width || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[name] + '</svg>';
    return box.firstChild;
  }
  function btn(text, cls, fn, icon, name) {
    return el('button', { type: 'button', 'class': 'btn ' + (cls || ''), click: fn, 'aria-label': name }, [icon ? ic(icon, 20) : null, text ? el('span', { text: text }) : null]);
  }
  function btns() { return div('btns', [].slice.call(arguments)); }
  function ltr(text) { return el('bdi', { dir: 'ltr', text: text }); }
  function bdi(text) { return el('bdi', { text: text }); }
  /* small text made of pieces with a dot between them; empty pieces drop out */
  function bits(list) {
    var out = [];
    list.forEach(function (x) { if (x) { if (out.length) out.push(' · '); out.push(typeof x === 'string' ? bdi(x) : x); } });
    return out;
  }
  function m(kids, cls) { return div('m ' + (cls || ''), kids); }
  function t(kids, cls) { return div('t ' + (cls || ''), kids); }
  function av(what, cls) { return div('av ' + (cls || ''), what && P[what] ? ic(what, /sm/.test(cls) ? 17 : 21) : what); }
  function letter(name) { return String(name || '؟').trim().charAt(0).toUpperCase(); }
  function tag(text, cls, icon) { return el('span', { 'class': 'tag ' + (cls || '') }, [icon ? ic(icon, 13, 3) : null, text]); }
  function turn(text, me) { return el('span', { 'class': 'turn' + (me ? ' me' : ''), text: text }); }
  function card(kids, cls) { return div('card ' + (cls || ''), kids); }
  function hero(kids) { return div('hero stack s', kids); }
  function sec(text, side, fn) {
    return div('sec', [el('span', { text: text }), fn ? el('button', { type: 'button', 'class': 'more', text: side, click: fn }) : side ? el('small', { text: side }) : null]);
  }
  /* One line of a list. With fn it is a button and shows the little arrow. */
  function li(lead, title, sub, end, fn) {
    return el(fn ? 'button' : 'div', { 'class': 'li', type: fn ? 'button' : null, click: fn || null }, [lead,
      div('grow', [t(title), sub && (!Array.isArray(sub) || sub.length) ? m(sub) : null]), end || (fn ? ic('chev', 20) : null)]);
  }
  function note(icon, text) { return div('note', [ic(icon, 21), el('span', {}, text)]); }
  function kv(name, value) { return value ? div('kv', [el('span', { 'class': 'm', text: name }), el('span', { 'class': 't' }, typeof value === 'string' ? bdi(value) : value)]) : null; }
  function stat(n, label, main, fn) {
    return el(fn ? 'button' : 'div', { 'class': 'stat' + (main ? ' p' : ''), type: fn ? 'button' : null, click: fn || null }, [el('b', { text: n, 'class': String(n).length > 6 ? 'long' : '' }), el('span', { text: label })]);
  }
  function empty(text) { return div('empty', text); }
  function diam() { return div('diam', el('i')); }

  function ring(done, all, size) {
    var c = 2 * Math.PI * 24, box = document.createElement('div');
    box.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 60 60" role="img"><circle cx="30" cy="30" r="24" fill="none" style="stroke:var(--track)" stroke-width="7"/><circle cx="30" cy="30" r="24" fill="none" stroke="#A6CE5D" stroke-width="7" stroke-linecap="round" stroke-dasharray="' +
      (all ? c * Math.min(1, done / all) : 0) + ' ' + c + '" transform="rotate(-90 30 30)"/><text x="30" y="35" text-anchor="middle" font-family="Arial" font-weight="700" font-size="15" style="fill:var(--ring)" direction="ltr">' + Number(done) + '/' + Number(all) + '</text></svg>';
    var s = box.firstChild;
    s.setAttribute('aria-label', done + ' من ' + all);
    if (!done) s.querySelectorAll('circle')[1].remove();
    return s;
  }
  /* steps before "now" are done; now = steps.length means all are done */
  function rail(steps, now) {
    var out = [];
    steps.forEach(function (s, i) {
      if (i) out.push(div('bar' + (i <= now ? ' done' : '')));
      out.push(div('st' + (i < now ? ' done' : i === now ? ' now' : ''), [el('i', { text: i < now ? '✓' : String(i + 1) }), s]));
    });
    return div('rail' + (steps.length > 3 ? ' five' : ''), out);
  }
  function prog(list) { return div('prog', list.map(function (x) { return el('i', { 'class': x }); })); }

  /* ---------- choosing and typing. Every control has get() and set(). ---------- */

  function options(list) { return list.map(function (o) { return Array.isArray(o) ? o : [o, o]; }); }
  function choose(cls, list, value, label, pick, make) {
    var cur = value, all = [], box = el('div', { 'class': cls, role: 'group', 'aria-label': label || null });
    var paint = function () { all.forEach(function (b) { b.node.setAttribute('aria-pressed', String(b.v === cur)); if (make) make(b.node, b.v === cur, b.o); }); };
    options(list).forEach(function (o) {
      var b = el('button', { type: 'button', 'class': cls === 'chips' ? 'chip' : '', click: function () { cur = o[0]; paint(); box.dispatchEvent(new Event('input', { bubbles: true })); if (pick) pick(cur); } });
      if (!make) b.textContent = o[1];
      all.push({ node: b, v: o[0], o: o }); box.appendChild(b);
    });
    paint();
    box.get = function () { return cur; };
    box.set = function (v) { cur = v; paint(); };
    return box;
  }
  function chips(list, value, label, pick) {
    return choose('chips', list, value, label, pick, function (b, on, o) { b.replaceChildren(); add(b, [on ? ic('check', 15, 3) : o[2] ? ic(o[2], 16) : null, bdi(o[1])]); });
  }
  function seg(list, value, label, pick) { return choose('seg', list, value, label, pick); }
  /* the whose-turn bar: [key, text, count, 'up' for the circle above] */
  function turnSeg(list, value, pick) {
    var s = choose('seg', list, value, 'مين عليه الدور', pick, function (b, on, o) { b.replaceChildren(); add(b, [o[1], o[2] ? el('span', { 'class': 'cnt' + (o[3] ? ' up' : ''), text: o[2] }) : null]); });
    s.classList.add('has-up');
    return s;
  }
  var n = 0;
  function field(label, input, end, cls) {
    var find = input.type === 'search';
    input.id = input.id || 'f' + (++n);
    if (find) { input.placeholder = label; input.setAttribute('aria-label', label); }
    var box = div('field ' + (cls || ''), [find ? end : null, div('grow', [find ? null : el('label', { 'for': input.id, text: label }), input]), find ? null : end || null]);
    box.get = function () { return input.value; };
    box.set = function (v) { input.value = v; };
    box.input = input;
    return box;
  }
  function shown(label, value, end) { return div('field', [div('grow', [el('span', { 'class': 'k', text: label }), el('b', {}, value)]), end || null]); }
  function input(props, value) { var i = el('input', props); i.value = value || ''; return i; }
  function area(value, name, cls) {
    var x = el('textarea', { 'class': cls === undefined ? 'bubble' : cls, 'aria-label': name || 'النص' });
    x.value = value || '';
    /* browsers without field-sizing: grow by hand */
    if (!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'))) {
      var fit = function () { x.style.height = 'auto'; if (x.scrollHeight) x.style.height = Math.min(x.scrollHeight + 4, window.innerHeight * 0.48) + 'px'; };
      x.addEventListener('input', fit); setTimeout(fit, 0);
    }
    return x;
  }
  /* A note that stays closed until it is wanted. */
  function extra(text, value) {
    var x = area(value, text), open = el('button', { type: 'button', 'class': 'more', text: '+ ' + text, click: function () { x.hidden = false; open.hidden = true; x.focus(); } });
    x.hidden = !value; open.hidden = !!value;
    var box = div('', [open, x]);
    box.get = function () { return x.hidden ? '' : x.value; };
    return box;
  }
  /* Days as buttons, and a calendar for any other day. list = [[day, text]] */
  function dayPick(list, value, label, limits, pick) {
    var known = list.some(function (o) { return o[0] === value; });
    var cal = field('اختار اليوم', input(Object.assign({ type: 'date' }, limits), known ? '' : value));
    var c = chips(list.concat([['other', 'يوم تاني', 'cal']]), known || !value ? value : 'other', label, function (v) { cal.hidden = v !== 'other'; if (pick) pick(box.get()); });
    cal.hidden = known || !value;
    cal.input.addEventListener('change', function () { if (pick) pick(box.get()); });
    var box = div('stack s', [c, cal]);
    box.get = function () { return c.get() === 'other' ? cal.get() : c.get() || ''; };
    box.set = function (v) { var k = list.some(function (o) { return o[0] === v; }); c.set(k || !v ? v : 'other'); cal.hidden = k || !v; if (!k) cal.set(v || ''); };
    return box;
  }
  /* A file button that shows what was chosen. */
  function filePick(text, sub, accept) {
    var i = el('input', { type: 'file', accept: accept || null, 'aria-label': text }), title = t(text), under = m(sub), mark = div('av ok sm', ic('check', 17, 3.4));
    mark.hidden = true;
    i.addEventListener('change', function () { var f = i.files[0]; mark.hidden = !f; under.textContent = f ? f.name : sub; });
    var box = div('white row file', [ic(accept ? 'img' : 'file', 30), div('grow', [title, under]), mark, i]);
    box.input = i;
    return box;
  }
  function checkbox(on, text) {
    var b = el('button', { type: 'button', 'class': 'pick', role: 'checkbox', 'aria-checked': String(!!on), click: function () { b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); b.dispatchEvent(new Event('input', { bubbles: true })); } },
      [div('check', ic('check', 18, 3.4)), typeof text === 'string' ? el('span', { 'class': 't', text: text }) : text]);
    b.get = function () { return b.getAttribute('aria-checked') === 'true'; };
    b.set = function (v) { b.setAttribute('aria-checked', String(!!v)); };
    return b;
  }

  /* ---------- days and money ---------- */

  function parts(day) { return day.split('-').map(Number); }
  function addDays(day, k) { var p = parts(day); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + k)).toISOString().slice(0, 10); }
  function weekday(day) { return new Date(day + 'T00:00:00Z').getUTCDay(); }
  function dayName(day) { var p = parts(day); return DAYS[weekday(day)] + ' ' + p[2] + ' ' + MONTHS[p[1] - 1]; }
  /* today, tomorrow, yesterday, or the day's name */
  function near(day, today) {
    if (!day) return '';
    day = day.slice(0, 10);
    return day === today ? 'النهاردة' : day === addDays(today, 1) ? 'بكرة' : day === addDays(today, -1) ? 'امبارح' : dayName(day);
  }
  function when(at, today) { return near(at, today) + (at.length > 10 ? ' ' + clock(at.slice(11, 16)) : ''); }
  function clock(c) { var h = +c.slice(0, 2), x = c.slice(3); return (h % 12 || 12) + (x === '00' ? '' : ':' + x) + (h < 12 ? ' ص' : ' م'); }
  function num(v) { return String(v).replace(/\.00$/, '').replace(/\B(?=(\d{3})+(\.|$))/g, ','); }
  function cur(c) { return c === 'SAR' ? 'ريال' : 'جنيه'; }
  function money(v, c) { return num(v) + ' ' + cur(c); }

  return { el: el, add: add, div: div, ic: ic, btn: btn, btns: btns, ltr: ltr, bdi: bdi, bits: bits, m: m, t: t, av: av, letter: letter, tag: tag, turn: turn, card: card, hero: hero, sec: sec, li: li, note: note, kv: kv, stat: stat, empty: empty, diam: diam,
    ring: ring, rail: rail, prog: prog, chips: chips, seg: seg, turnSeg: turnSeg, field: field, shown: shown, input: input, area: area, extra: extra, dayPick: dayPick, filePick: filePick, checkbox: checkbox,
    addDays: addDays, weekday: weekday, dayName: dayName, near: near, when: when, clock: clock, num: num, cur: cur, money: money, DAYS: DAYS, MONTHS: MONTHS };
};
