/* The customer's registration form. It only sends; it never receives or shows any customer data. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), k = (q.get('k') || '').slice(0, 20);
  var EG = {
    title: 'سجّل في الكورس', intro: 'املا البيانات دي، وهنرد عليك على واتساب بالخطوة اللي بعدها.', market: 'البلد', phone: 'رقم الواتساب',
    name: 'اسمك بالكامل بالإنجليزي، زي ما يظهر في الشهادة', course: 'الكورس', format: 'نوع التدريب', delivery: 'أونلاين ولا أوفلاين', source: 'عرفتنا منين',
    photo: 'صورتك لكارت الطالب (اختياري)', pick: 'اختار صورة واضحة لوشك. من غيرها الكارت هيتعمل برضه.', chosen: 'كده هتظهر على الكارت. دوس عليها لو عايز تغيّرها.', drop: 'شيل الصورة', badphoto: 'الصورة مش راضية تفتح، جرب صورة تانية أو ابعت من غيرها',
    note: 'عايز تقول حاجة؟ (اختياري)', send: 'ابعت', privacy: 'بياناتك للتواصل معاك والتدريب عند YCS - Training بس، ومش بنشاركها مع أي جهة برا.',
    done: 'وصلتنا بياناتك 👋 هنرد عليك على واتساب. المقعد بيتأكد بعد العربون.', wait: 'لحظة...',
    empty: 'اكتب اسمك واختار الكورس', english: 'اكتب اسمك بحروف إنجليزي', bad: 'رقم الموبايل مش مظبوط', other: 'حصلت مشكلة، جرب تاني أو كلمنا على واتساب', ask: 'عندك سؤال قبل ما تسجل؟', chat: 'كلمنا على واتساب'
  };
  var SA = {
    title: 'التسجيل في الكورس', intro: 'أدخل بياناتك، وسنرد عليك على واتساب بالخطوة التالية.', market: 'البلد', phone: 'رقم الواتساب',
    name: 'اسمك الكامل بالإنجليزية، كما يظهر في الشهادة', course: 'الكورس', format: 'نوع التدريب', delivery: '', source: 'كيف عرفت عنا؟',
    photo: 'صورتك لبطاقة الطالب (اختياري)', pick: 'اختر صورة واضحة لوجهك. ستصدر البطاقة حتى بدون صورة.', chosen: 'هكذا ستظهر على البطاقة. اضغط عليها إذا أردت تغييرها.', drop: 'إزالة الصورة', badphoto: 'تعذر فتح الصورة، جرب صورة أخرى أو أرسل بدونها',
    note: 'هل تود إضافة شيء؟ (اختياري)', send: 'إرسال', privacy: 'نستخدم بياناتك للتواصل معك والتدريب لدى YCS - Training فقط، ولا نشاركها مع أي جهة خارجية.',
    done: 'وصلتنا بياناتك 👋 سنرد عليك على واتساب. يتأكد المقعد بعد العربون.', wait: 'لحظة...',
    empty: 'اكتب اسمك واختر الكورس', english: 'اكتب اسمك بحروف إنجليزية', bad: 'رقم الجوال غير صحيح', other: 'حدثت مشكلة، حاول مرة أخرى أو راسلنا على واتساب', ask: 'هل لديك سؤال قبل التسجيل؟', chat: 'راسلنا على واتساب'
  };
  var t = EG, photo = '';

  function words() {
    t = $('market').value === 'SA' ? SA : EG;
    document.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = t[n.getAttribute('data-t')]; });
    $('where').hidden = t === SA;
    face();
  }
  /* The photo is cut and made small here, and shown as it will be on the card. */
  function face() {
    $('face').hidden = $('nophoto').hidden = !photo; $('figure').style.display = photo ? 'none' : '';
    if (photo) $('face').src = photo; else $('face').removeAttribute('src');
    $('phototext').textContent = photo ? t.chosen : t.pick;
  }
  $('photo').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    $('error').textContent = '';
    window.YCSPhoto(f).then(function (x) { photo = x; face(); }, function () { photo = ''; face(); $('error').textContent = t.badphoto; });
    this.value = '';
  });
  $('nophoto').addEventListener('click', function () { photo = ''; face(); });
  function call(data) {
    if (!window.YCS_API) return Promise.resolve(window.YCS_LOCAL_JOIN(data));
    return fetch(window.YCS_API, { method: 'POST', body: JSON.stringify({ action: 'join', data: data }) }).then(function (r) { return r.json(); });
  }

  /* A course link: join.html?c=data opens with the course already chosen. An unknown word chooses nothing. */
  var COURSE = { commercial: 'Commercial Excel', advanced: 'Excel to Advanced', data: 'Data Analysis', finance: 'Finance & Accounting Bootcamp' }, c = q.get('c') || '';
  if (COURSE.hasOwnProperty(c)) $('course').value = COURSE[c];
  if (q.get('m') === 'sa') $('market').value = 'SA';
  /* A personal link: the number and where the customer came from are already known. */
  if (k) { $('contact').hidden = true; $('from').hidden = true; }
  $('market').addEventListener('change', words);
  words();
  call({ info: 1 }).then(function (out) { $('trial').hidden = !out.trial; }).catch(function () {});

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    $('error').textContent = '';
    $('go').disabled = true; $('go').textContent = t.wait;
    call({
      k: k, market: $('market').value, phone: $('phone').value, name_en: $('name').value, course: $('course').value, format: $('format').value,
      delivery: $('delivery').value, source: k ? '' : $('source').value, note: $('note').value, photo: photo, website: $('website').value
    }).then(function (out) {
      if (!out.ok) throw out;
      $('form').hidden = true; $('done').textContent = t.done; $('done').hidden = false;
    }).catch(function (out) {
      $('error').textContent = { empty: t.empty, english: t.english, phone: t.bad, image: t.badphoto }[out && out.error] || t.other;
      $('go').disabled = false; $('go').textContent = t.send;
    });
  });
})();
