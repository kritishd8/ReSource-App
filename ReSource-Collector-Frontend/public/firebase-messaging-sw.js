importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js");

// `firebase-config.js` is generated from `firebase-config.example.js` and is
// intentionally gitignored. If it is missing, the app still works but push
// notifications are disabled.
let firebaseConfig = null;
try {
    importScripts("/firebase-config.js");
    firebaseConfig = self.FIREBASE_CONFIG;
} catch {
    console.warn("Firebase config not found. Push notifications are disabled.");
}

if (firebaseConfig && firebaseConfig.apiKey) {
    firebase.initializeApp(firebaseConfig);

    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
        const data = payload.data || {};

        self.registration.showNotification(data.title || "ReSource Collector", {
            body: data.body || "",
            icon: "/pwa-192x192.png",
            data: {
                url: data.url || "/",
            },
        });
    });
}

self.addEventListener("notificationclick", function (event) {
    event.notification.close();

    const url = event.notification.data?.url || "/";

    event.waitUntil(clients.openWindow(url));
});
