// Loaded by the service worker: tapping a class alarm opens the app.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((tabs) => (tabs.length > 0 ? tabs[0].focus() : self.clients.openWindow('/'))),
  );
});
