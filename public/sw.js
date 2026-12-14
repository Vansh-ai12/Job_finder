/* Service worker required to receive Web Push when the page is closed. */
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "New internship", body: event.data?.text() || "A new role is available." };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "New internship", {
      body: payload.body || "A new internship is available.",
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: payload.url || payload.title || "internship",
      data: { url: payload.url || "/internships" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/internships", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url === target);
      return existing ? existing.focus() : self.clients.openWindow(target);
    })
  );
});
