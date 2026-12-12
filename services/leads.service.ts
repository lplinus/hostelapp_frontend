import { apiClient } from "@/lib/api/client";
import { tokenManager } from "@/lib/token";

export interface VisitorLocationData {
    id: string;
    session_id: string;
    latitude: string;
    longitude: string;
    area: string;
    city: string;
    state: string;
    country: string;
    formatted_address: string;
    is_active: boolean;
    updated_at: string;
}

const SESSION_STORAGE_KEY = "staynest_visitor_session_id";

export function getVisitorSessionId(): string {
    if (typeof window === "undefined") return "";
    let sid = window.localStorage.getItem(SESSION_STORAGE_KEY) || "";
    if (!sid) {
        sid = `vs_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem(SESSION_STORAGE_KEY, sid);
    }
    return sid;
}

function getAuthHeaders(): Record<string, string> | undefined {
    const token = tokenManager.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : undefined;
}

export async function fetchVisitorLocation(): Promise<VisitorLocationData | null> {
    const session_id = getVisitorSessionId();
    if (!session_id) return null;
    try {
        const res = await apiClient.get<{ location: VisitorLocationData | null }>("/api/leads/location/", {
            params: { session_id },
            headers: getAuthHeaders(),
        });
        return res?.location ?? null;
    } catch {
        return null;
    }
}

export async function saveVisitorLocation(payload: {
    latitude: number;
    longitude: number;
    area?: string;
    city?: string;
    state?: string;
    country?: string;
    formatted_address?: string;
}): Promise<VisitorLocationData | null> {
    const session_id = getVisitorSessionId();
    try {
        const res = await apiClient.post<{ location: VisitorLocationData }>(
            "/api/leads/location/",
            {
                session_id,
                ...payload,
            },
            { headers: getAuthHeaders() }
        );
        return res?.location ?? null;
    } catch {
        return null;
    }
}

export async function logVisitorActivity(payload: {
    event_type:
        | "page_view"
        | "search"
        | "category_switch"
        | "property_view"
        | "click"
        | "scroll"
        | "availability_check"
        | "lead_captured"
        | "otp_requested"
        | "booking_created"
        | "payment_initiated"
        | "booking_confirmed"
        | "booking_expired"
        | "booking_cancelled";
    property_type?: "hotel" | "vacation_rental" | "hostel" | "general";
    property_id?: string;
    property_slug?: string;
    property_name?: string;
    category?: string;
    search_id?: string;
    search_query?: string;
    filters_json?: Record<string, unknown>;
    results_count?: number;
    latitude?: number;
    longitude?: number;
    guest_email?: string;
    guest_phone?: string;
    booking_id?: string;
    booking_reference?: string;
    outcome_status?: "browsing" | "lead" | "pending" | "abandoned" | "expired" | "confirmed" | "cancelled";
    metadata?: Record<string, unknown>;
}): Promise<void> {
    const session_id = getVisitorSessionId();
    if (!session_id) return;
    try {
        let autoContext: Record<string, string> = {};
        if (typeof window !== "undefined") {
            const sp = new URLSearchParams(window.location.search);
            autoContext = {
                page_url: window.location.pathname + window.location.search,
                referrer: document.referrer || "",
                utm_source: sp.get("utm_source") || "",
                utm_medium: sp.get("utm_medium") || "",
                utm_campaign: sp.get("utm_campaign") || "",
            };
        }
        await apiClient.post(
            "/api/leads/activity/",
            {
                session_id,
                ...autoContext,
                ...payload,
            },
            { headers: getAuthHeaders() }
        );
    } catch {
        // Non-blocking analytics/lead logging
    }
}
