import admin, { isFirebaseConfigured } from "../../config/firebase.js";

export async function sendPush(tokens, title, body, url) {
    if (!isFirebaseConfigured() || !tokens?.length) return;

    try {
        await admin.messaging().sendEachForMulticast({
            tokens,
            data: {
                title,
                body,
                url,
            },
        });

        console.log(`Push sent to ${tokens.length} devices`);
    } catch (err) {
        console.error("Push error:", err);
    }
}
