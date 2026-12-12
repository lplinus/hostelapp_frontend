import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported, type Messaging } from "firebase/messaging";
import { authApiClient } from "@/lib/api/auth-client";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseWebConfigured(): boolean {
    return Boolean(
        firebaseConfig.apiKey &&
            firebaseConfig.projectId &&
            firebaseConfig.messagingSenderId &&
            firebaseConfig.appId &&
            process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
    );
}

function getFirebaseClientApp(): FirebaseApp | null {
    if (!isFirebaseWebConfigured()) return null;
    return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

async function getFirebaseMessagingInstance(): Promise<Messaging | null> {
    if (typeof window === "undefined") return null;
    if (!(await isSupported())) return null;
    const app = getFirebaseClientApp();
    if (!app) return null;
    return getMessaging(app);
}

/**
 * Request browser notification permission, register the FCM service worker,
 * obtain the FCM token, and save it on Django (/api/notifications/devices/).
 */
export async function registerDashboardFcmToken(): Promise<string | null> {
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
        return null;
    }
    if (!isFirebaseWebConfigured()) return null;

    if (Notification.permission === "denied") {
        return null;
    }

    const permission =
        Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();
    if (permission !== "granted") {
        return null;
    }

    const messaging = await getFirebaseMessagingInstance();
    if (!messaging) return null;

    const swParams = new URLSearchParams({
        apiKey: firebaseConfig.apiKey || "",
        authDomain: firebaseConfig.authDomain || "",
        projectId: firebaseConfig.projectId || "",
        storageBucket: firebaseConfig.storageBucket || "",
        messagingSenderId: firebaseConfig.messagingSenderId || "",
        appId: firebaseConfig.appId || "",
    });

    const registration = await navigator.serviceWorker.register(
        `/firebase-messaging-sw.js?${swParams.toString()}`
    );

    const fcmToken = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
        serviceWorkerRegistration: registration,
    });

    if (!fcmToken) return null;

    await authApiClient.post("/api/notifications/devices/", {
        registration_token: fcmToken,
        device_type: "web",
        device_name: navigator.userAgent.slice(0, 120),
    });

    return fcmToken;
}

/**
 * Subscribe to foreground FCM push messages while the dashboard tab is active.
 */
export async function subscribeForegroundFcmMessages(
    onPayload: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void
): Promise<() => void> {
    const messaging = await getFirebaseMessagingInstance();
    if (!messaging) return () => {};

    return onMessage(messaging, (payload) => {
        onPayload({
            title: payload.notification?.title || payload.data?.title,
            body: payload.notification?.body || payload.data?.body,
            data: payload.data,
        });
    });
}
