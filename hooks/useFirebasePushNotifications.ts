"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    registerDashboardFcmToken,
    subscribeForegroundFcmMessages,
} from "@/lib/firebase-messaging";

/**
 * Registers browser FCM push notifications and listens for foreground messages
 * on the Guest and Owner dashboards.
 */
export function useFirebasePushNotifications(enabled: boolean) {
    const queryClient = useQueryClient();
    const registeredRef = useRef(false);

    useEffect(() => {
        if (!enabled) return;

        let isMounted = true;
        let unsubscribe = () => {};

        const setup = async () => {
            try {
                if (!registeredRef.current) {
                    const token = await registerDashboardFcmToken();
                    if (token && isMounted) {
                        registeredRef.current = true;
                    }
                }
                const unsub = await subscribeForegroundFcmMessages((payload) => {
                    if (!isMounted) return;
                    if (payload.title || payload.body) {
                        toast.info(payload.title || "Notification", {
                            description: payload.body,
                        });
                        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
                            new Notification(payload.title || "Notification", {
                                body: payload.body || "",
                                icon: "/favicon.ico",
                            });
                        }
                    }
                    queryClient.invalidateQueries({ queryKey: ["unreadNotificationsCount"] });
                    queryClient.invalidateQueries({ queryKey: ["notifications"] });
                    window.dispatchEvent(new Event("fcm-notification-received"));
                });
                if (isMounted) {
                    unsubscribe = unsub;
                } else {
                    unsub();
                }
            } catch (err) {
                console.warn("[FCM] Push setup skipped:", err);
            }
        };

        setup();

        return () => {
            isMounted = false;
            unsubscribe();
        };
    }, [enabled, queryClient]);
}
