/* YCS - Training team app: notifications on this phone. On and off from the name menu, and opening the thing itself when one is pressed. */
window.YCSPush = function (a) {
  'use strict';
  var d = a.d, wanted = '', checked = false;
  var apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function works() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function key() { var s = d().pushKey.replace(/-/g, '+').replace(/_/g, '/'), x = atob(s + '='.repeat((4 - s.length % 4) % 4)), b = new Uint8Array(x.length); for (var i = 0; i < x.length; i++) b[i] = x.charCodeAt(i); return b; }
  function sub() { return works() ? navigator.serviceWorker.getRegistration('./').then(function (r) { return r ? r.pushManager.getSubscription() : null; }) : Promise.resolve(null); }
  function isOn() { return works() && Notification.permission === 'granted' ? sub().then(Boolean) : Promise.resolve(false); }

  function on() {
    if (!works()) return apple ? steps() : a.say('المتصفح ده مش بيدعم الإشعارات، ' + a.g('افتحي', 'افتح') + ' البرنامج من Chrome');
    if (Notification.permission === 'denied') return blocked();
    /* The first time a browser may take half a minute: the word stays until there is an answer. */
    var text = 'بنشغّل الإشعارات، لحظة...', stay = setInterval(function () { a.say(text); }, 3000);
    a.say(text);
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') return p === 'denied' ? blocked() : a.say('الإشعارات لسه مقفولة');
      return navigator.serviceWorker.register('sw.js', { scope: './' }).then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
        return r.pushManager.getSubscription().then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() }); });
      }).then(function (s) { return a.call('pushOn', { url: s.endpoint }); }).then(function (out) { a.say(out.ok ? 'الإشعارات اشتغلت، هيوصلك أول واحد دلوقتي' : a.error(out)); });
    }).catch(function (e) { if (window.console) console.error(e); a.say('الإشعارات ما اشتغلتش، جرّب تاني'); }).then(function () { clearInterval(stay); });
  }
  function off() {
    return sub().then(function (s) { if (!s) return; return a.call('pushOff', { url: s.endpoint }).then(function () { return s.unsubscribe(); }); }).then(function () { a.say('الإشعارات اتقفلت على الجهاز ده'); }).catch(function () { a.say('مفيش اتصال، جرّب تاني'); });
  }
  /* What is on the phone's screen was seen once the app itself is open. */
  function clear() { if (works()) navigator.serviceWorker.getRegistration('./').then(function (r) { return r ? r.getNotifications() : []; }).then(function (l) { l.forEach(function (n) { n.close(); }); }).catch(function () {}); }
  /* Signing out: this phone stops receiving, with the code that is still in hand. */
  function leave() { clear(); sub().then(function (s) { if (s) s.unsubscribe(); }).catch(function () {}); }

  function blocked() { a.sheet('الإشعارات مقفولة من المتصفح', [a.m(a.g('افتحي', 'افتح') + ' إعدادات الموقع من علامة القفل اللي جنب العنوان، و' + a.g('اسمحي', 'اسمح') + ' بالإشعارات، وبعدها ' + a.g('ارجعي', 'ارجع') + ' هنا.')]); }
  function steps() {
    a.sheet('على الآيفون، خطوة واحدة الأول', [a.card([
      a.li(a.av('1'), a.g('دوسي', 'دوس') + ' على زرار المشاركة', 'المربع اللي فيه سهم لفوق، تحت في Safari'),
      a.li(a.av('2'), a.g('اختاري', 'اختار') + ' «إضافة إلى الشاشة الرئيسية»', 'Add to Home Screen'),
      a.li(a.av('3'), a.g('افتحي', 'افتح') + ' البرنامج من الأيقونة الجديدة', a.g('وفعّلي', 'وفعّل') + ' الإشعارات من هناك')], 'flat')]);
  }

  /* The line in the name menu. */
  function row() {
    var end = a.tag('', ''), line = a.li(a.ic('bell', 24), 'الإشعارات', 'على الجهاز ده', end, function () { a.closeSheet(); isOn().then(function (x) { return x ? off() : on(); }); });
    isOn().then(function (x) { end.textContent = x ? 'شغالة' : 'مقفولة'; if (x) end.classList.add('ok'); });
    return d().pushKey ? line : null;
  }

  /* Opens the thing the notification was about, unless something half written is open. */
  function open(page) {
    if (!page) return;
    wanted = page;
    if (d()) a.send('load', null, '', function () { setTimeout(show, 0); });
  }
  function show() {
    var p = wanted.split('|'); wanted = '';
    if (!p[0] || !d() || a.state.dirty) return;
    if (p[0] === 'gm') return a.tab('gm');
    a.tab('home', function () { if (p[0] === 'turns' || p[0] === 'all') a.state.turn = 'me'; a.go(p[0], p[1]); });
  }
  /* After the first load of a visit: this phone is known by the name of who is in now. */
  function ready() {
    if (wanted) setTimeout(show, 0);
    if (checked || !d().pushKey) return;
    checked = true; clear();
    isOn().then(function (x) { return x && sub().then(function (s) { return a.call('pushOn', { url: s.endpoint }); }); }).catch(function () {});
  }
  if (works()) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.page !== undefined) open(e.data.page); });
  if (/^#(turn|signup|item|turns|all|gm)(%7C|$)/.test(location.hash)) { wanted = decodeURIComponent(location.hash.slice(1)); history.replaceState(history.state, '', location.pathname + location.search); }

  return { row: row, ready: ready, leave: leave };
};
