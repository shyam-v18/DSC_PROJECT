// frontend/public/sw.js

// Listen for the push event from the server
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch (e) {
    data = { title: "New Notification", body: event.data.text() };
  }

  const options = {
    body: data.body || "You have a new update.",
    icon: data.icon || "/vite.svg", // fallback icon
    badge: "/vite.svg",
    data: { url: data.url || "/" }, // store the URL for the click handler
    vibrate: [200, 100, 200],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Handle what happens when the user clicks the notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close(); // close the notification

  const targetUrl = event.notification.data.url || "/";

  // Focus an existing tab if it's open, otherwise open a new one
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});