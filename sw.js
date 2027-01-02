/* YCS - Training team app: the small part that stays awake on the phone for notifications.
   The knock that arrives is empty. This asks the app's own server what it is, and shows it. It keeps no page and no data. */
self.window = self;
importScripts('config.js');

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  e.waitUntil(self.registration.pushManager.getSubscription().then(function (sub) {
    return fetch(self.YCS_API, { method: 'POST', body: JSON.stringify({ action: 'notice', data: { url: sub ? sub.endpoint : '' } }) }).then(function (r) { return r.json(); });
  }).catch(function () { return {}; }).then(function (n) {
    return self.registration.showNotification('YCS Team', {
      body: n.text || 'فيه حاجة جديدة على البرنامج', tag: n.tag || 'ycs', icon: 'icon-192.png', lang: 'ar', dir: 'rtl', data: { page: n.page || '' }
    });
  }));
});

self.addEventListener('notificationclick', function (e) {
  var page = (e.notification.data && e.notification.data.page) || '';
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    var open = list.filter(function (c) { return !/join\.html/.test(c.url); })[0];
    if (!open) return self.clients.openWindow('./' + (page ? '#' + encodeURIComponent(page) : ''));
    open.postMessage({ page: page });
    return open.focus();
  }));
});
