import { useEffect } from "react";
import { getToken } from "firebase/messaging";
import { isFirebaseConfigured, messaging } from "../../firebase";
import api from "./api";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

function usePushNotifications(user, appType) {
    useEffect(() => {
        if (!user || !isFirebaseConfigured || !messaging || !VAPID_KEY) return;
        if (typeof window === "undefined" || !("Notification" in window)) return;

        const register = async () => {
            try {
                if (Notification.permission === "denied") {
                    console.log("Notifications blocked");
                    return;
                }

                let permission = Notification.permission;

                if (permission !== "granted") {
                    permission = await Notification.requestPermission();
                }

                if (permission !== "granted") {
                    console.log("Notification permission denied");
                    return;
                }

                const token = await getToken(messaging, { vapidKey: VAPID_KEY });

                if (!token) return;

                await api.post("/push/register", { token, appType });

                console.log("Push token registered");
            } catch (err) {
                console.error("Push registration failed:", err);
            }
        };

        register();
    }, [user, appType]);
}

export default usePushNotifications;
