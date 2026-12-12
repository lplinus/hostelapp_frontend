"use client";

import { useState, useEffect, useCallback } from "react";
import {
    fetchVisitorLocation,
    saveVisitorLocation,
    type VisitorLocationData,
} from "@/services/leads.service";

export type LocationPermissionStatus = "idle" | "prompt" | "granted" | "denied" | "unavailable";

const LOCATION_EVENT = "staynest-visitor-location-updated";
const LOCATION_CACHE_KEY = "staynest_visitor_location_cache";

export interface CachedVisitorLocation {
    lat: number;
    lng: number;
    area: string;
    city: string;
    state: string;
    formatted_address: string;
}

function readCachedLocation(): CachedVisitorLocation | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.sessionStorage.getItem(LOCATION_CACHE_KEY);
        return raw ? (JSON.parse(raw) as CachedVisitorLocation) : null;
    } catch {
        return null;
    }
}

function writeCachedLocation(loc: CachedVisitorLocation | null) {
    if (typeof window === "undefined") return;
    try {
        if (loc) {
            window.sessionStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(loc));
        } else {
            window.sessionStorage.removeItem(LOCATION_CACHE_KEY);
        }
    } catch {
        // ignore storage errors
    }
}

function toCached(data: VisitorLocationData): CachedVisitorLocation {
    return {
        lat: Number(data.latitude),
        lng: Number(data.longitude),
        area: data.area || "",
        city: data.city || "",
        state: data.state || "",
        formatted_address: data.formatted_address || "",
    };
}

export function useVisitorLocation() {
    const [location, setLocation] = useState<CachedVisitorLocation | null>(() => readCachedLocation());
    const [status, setStatus] = useState<LocationPermissionStatus>("idle");
    const [isLocating, setIsLocating] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const syncFromEvent = () => {
            setLocation(readCachedLocation());
        };
        window.addEventListener(LOCATION_EVENT, syncFromEvent);

        // Check browser geolocation permission state
        if (!navigator.geolocation) {
            setStatus("unavailable");
        } else if (navigator.permissions?.query) {
            navigator.permissions
                .query({ name: "geolocation" })
                .then((perm) => {
                    setStatus(perm.state as LocationPermissionStatus);
                    perm.onchange = () => {
                        setStatus(perm.state as LocationPermissionStatus);
                    };
                })
                .catch(() => setStatus("prompt"));
        } else {
            setStatus("prompt");
        }

        // Restore saved backend location for this session if not cached yet
        if (!readCachedLocation()) {
            fetchVisitorLocation().then((serverLoc) => {
                if (serverLoc) {
                    const cached = toCached(serverLoc);
                    writeCachedLocation(cached);
                    setLocation(cached);
                    setStatus("granted");
                    window.dispatchEvent(new Event(LOCATION_EVENT));
                }
            });
        } else {
            setStatus("granted");
        }

        return () => {
            window.removeEventListener(LOCATION_EVENT, syncFromEvent);
        };
    }, []);

    const requestLocation = useCallback((): Promise<CachedVisitorLocation | null> => {
        return new Promise((resolve) => {
            if (typeof navigator === "undefined" || !navigator.geolocation) {
                setStatus("unavailable");
                resolve(null);
                return;
            }

            setIsLocating(true);
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    setStatus("granted");

                    const saved = await saveVisitorLocation({ latitude: lat, longitude: lng });
                    const resolved: CachedVisitorLocation = saved
                        ? toCached(saved)
                        : { lat, lng, area: "", city: "", state: "", formatted_address: "" };

                    writeCachedLocation(resolved);
                    setLocation(resolved);
                    setIsLocating(false);
                    window.dispatchEvent(new Event(LOCATION_EVENT));
                    resolve(resolved);
                },
                (err) => {
                    if (err.code === err.PERMISSION_DENIED) {
                        setStatus("denied");
                    } else {
                        setStatus("unavailable");
                    }
                    setIsLocating(false);
                    resolve(null);
                },
                { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
            );
        });
    }, []);

    const displayLabel = location
        ? [location.area, location.city].filter(Boolean).join(", ") ||
          location.state ||
          `${location.lat.toFixed(2)}, ${location.lng.toFixed(2)}`
        : "";

    return {
        location,
        displayLabel,
        status,
        isLocating,
        requestLocation,
    };
}
