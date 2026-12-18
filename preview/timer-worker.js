'use strict';

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(event.notification.data?.url ?? './', self.registration.scope);
    const windows = await clients.matchAll({type: 'window', includeUncontrolled: true});
    const existing = windows.find(client => new URL('./', client.url).href === new URL('./', target).href);
    if (existing) {
      existing.postMessage({type: target.searchParams.get('view') === 'study' ? 'apex-open-timer' : 'apex-open-planner'});
      return existing.focus();
    }
    return clients.openWindow(target.href);
  })());
});
