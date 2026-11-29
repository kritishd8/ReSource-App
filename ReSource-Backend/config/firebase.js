import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let configured = false;

/**
 * Loads the Firebase service account from either:
 *   1. FIREBASE_SERVICE_ACCOUNT_JSON  - full JSON string (PaaS / CI friendly)
 *   2. FIREBASE_SERVICE_ACCOUNT_PATH  - path to a JSON file (local development)
 *   3. ./serviceAccountKey.json       - default local path
 */
function loadServiceAccount() {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    }

    const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
        ? path.resolve(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
        : path.join(__dirname, "serviceAccountKey.json");

    if (!fs.existsSync(keyPath)) {
        throw new Error(
            `Firebase service account key not found at ${keyPath}. ` +
            "Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON.",
        );
    }

    return JSON.parse(fs.readFileSync(keyPath, "utf8"));
}

if (!admin.apps.length) {
    try {
        admin.initializeApp({
            credential: admin.credential.cert(loadServiceAccount()),
        });
        configured = true;
    } catch (error) {
        console.warn(
            "Firebase Admin is not configured. Push notifications are disabled.",
            error.message,
        );
    }
} else {
    configured = true;
}

export function isFirebaseConfigured() {
    return configured;
}

export default admin;
