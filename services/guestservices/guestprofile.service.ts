import { authApiClient } from "@/lib/api/auth-client";
import type { GuestOccupation, GuestTripSummary } from "@/components/home/guestprofile/guest-profile-types";

// ─── Raw API response types (snake_case from Django) ───────────────────────

export interface GuestDocumentAPIResponse {
    id: string;
    is_primary_guest: boolean;
    member_name: string;
    document_type: "aadhaar" | "passport" | "driving_license" | "voter_id" | "national_id" | "other";
    document_type_name: string;
    document_number: string | null;
    file: string;
    file_url: string;
    file_name: string;
    file_size: number;
    booking_reference: string | null;
    verification_status: "unverified" | "pending" | "verified" | "rejected";
    created_at: string;
    updated_at: string;
}

export interface GuestDocumentsListAPIResponse {
    documents: GuestDocumentAPIResponse[];
    max_allowed: number;
    uploaded_count: number;
    remaining_slots: number;
}

export interface GuestProfileAPIResponse {
    id: string;
    username: string;
    full_name: string | null;
    email: string | null;
    phone_number: string | null;
    profile_picture: string | null;
    date_of_birth: string | null;
    gender: "male" | "female" | "other" | "prefer_not_to_say";
    nationality: string;
    occupation?: GuestOccupation | null;
    address_line: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    emergency_contact_relation: string | null;
    max_document_uploads?: number;
    aadhaar_number: string | null;
    aadhaar_card_file: string | null;
    aadhaar_file_name: string | null;
    aadhaar_file_url: string | null;
    id_verification_status: "unverified" | "pending" | "verified" | "rejected";
    share_id_with_host?: boolean;
    verified_at: string | null;
    rejection_reason: string | null;
    is_email_verified: boolean;
    is_phone_verified: boolean;
    documents?: GuestDocumentAPIResponse[];
    created_at: string;
    updated_at: string;
}

export interface GuestBookingAPIResponse {
    id: string;
    booking_type: "hostel" | "hotel" | "vacation_rental";
    booking_reference: string;
    property_id?: string | number | null;
    property_slug?: string | null;
    property_name: string;
    room_title: string;
    check_in: string | null;
    check_out: string | null;
    status: string;
    total_price: string;
    guests_count: number;
    payment_status: string;
    has_reviewed?: boolean;
    review_rating?: number | null;
    review_comment?: string | null;
    created_at: string | null;
}

export interface GuestBookingCounts {
    all: number;
    hotel: number;
    vacation_rental: number;
    hostel?: number;
    upcoming: number;
    active: number;
    completed: number;
    cancelled?: number;
}

export interface GuestBookingsListResponse {
    results: GuestBookingAPIResponse[];
    counts: GuestBookingCounts;
}

export interface GuestBookingFilterParams {
    status?: "all" | "upcoming" | "active" | "completed" | "cancelled";
    property_type?: "all" | "hotel" | "vacation_rental" | "hostel";
    booking_type?: "all" | "hotel" | "vacation_rental" | "hostel";
    search?: string;
}

// ─── API calls ─────────────────────────────────────────────────────────────

const GUEST_PROFILE_ENDPOINT = "/api/guestprofile/me/";
const GUEST_DOCUMENTS_ENDPOINT = "/api/guestprofile/documents/";
const GUEST_BOOKINGS_ENDPOINT = "/api/guestprofile/bookings/";

/**
 * Fetch the logged-in guest's profile.
 */
export const getGuestProfile = async (): Promise<GuestProfileAPIResponse> => {
    return authApiClient.get<GuestProfileAPIResponse>(GUEST_PROFILE_ENDPOINT);
};

/**
 * Update the logged-in guest's profile (partial update).
 * Supports both JSON data and FormData (for file uploads like Aadhaar).
 */
export const updateGuestProfile = async (
    data: Partial<GuestProfileAPIResponse> | FormData
): Promise<GuestProfileAPIResponse> => {
    return authApiClient.patch<GuestProfileAPIResponse>(GUEST_PROFILE_ENDPOINT, data);
};

/**
 * Fetch guest & member documents with slot calculation.
 */
export const getGuestDocuments = async (bookingRef?: string): Promise<GuestDocumentsListAPIResponse> => {
    const url = bookingRef 
        ? `${GUEST_DOCUMENTS_ENDPOINT}?booking_ref=${encodeURIComponent(bookingRef)}`
        : GUEST_DOCUMENTS_ENDPOINT;
    return authApiClient.get<GuestDocumentsListAPIResponse>(url);
};

/**
 * Upload a document (Primary Guest or Friend/Member).
 */
export const uploadGuestDocument = async (formData: FormData): Promise<GuestDocumentAPIResponse> => {
    return authApiClient.post<GuestDocumentAPIResponse>(GUEST_DOCUMENTS_ENDPOINT, formData);
};

/**
 * Delete a specific guest/member document.
 */
export const deleteGuestDocument = async (id: string): Promise<{ detail: string }> => {
    return authApiClient.delete<{ detail: string }>(`${GUEST_DOCUMENTS_ENDPOINT}${id}/`);
};

/**
 * Update document metadata (member name, category, document number).
 */
export const updateGuestDocument = async (
    id: string,
    data: Partial<GuestDocumentAPIResponse>
): Promise<GuestDocumentAPIResponse> => {
    return authApiClient.patch<GuestDocumentAPIResponse>(`${GUEST_DOCUMENTS_ENDPOINT}${id}/`, data);
};

/**
 * Fetch filtered bookings for the logged-in guest directly from the Django backend.
 * Provides server-side filtered bookings together with aggregated counts.
 */
export const getGuestBookingsWithFilters = async (
    params?: GuestBookingFilterParams
): Promise<GuestBookingsListResponse> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "all") {
        query.set("status", params.status);
    }
    const propType = params?.property_type || params?.booking_type;
    if (propType && propType !== "all") {
        query.set("property_type", propType);
    }
    if (params?.search && params.search.trim()) {
        query.set("search", params.search.trim());
    }

    const qs = query.toString();
    const endpoint = qs ? `${GUEST_BOOKINGS_ENDPOINT}?${qs}` : GUEST_BOOKINGS_ENDPOINT;

    const data = await authApiClient.get<any>(endpoint);
    if (Array.isArray(data)) {
        return {
            results: data,
            counts: {
                all: data.length,
                hotel: data.filter((b) => b.booking_type === "hotel").length,
                vacation_rental: data.filter((b) => b.booking_type === "vacation_rental").length,
                upcoming: data.filter((b) => b.status === "upcoming" || b.status === "confirmed").length,
                active: data.filter((b) => b.status === "active" || b.status === "checked_in").length,
                completed: data.filter((b) => b.status === "completed" || b.status === "checked_out").length,
            },
        };
    }

    return {
        results: data.results || [],
        counts: data.counts || {
            all: (data.results || []).length,
            hotel: 0,
            vacation_rental: 0,
            upcoming: 0,
            active: 0,
            completed: 0,
        },
    };
};

/**
 * Convert backend snake_case booking response to frontend camelCase GuestTripSummary.
 */
export function mapApiBookingToFrontend(api: GuestBookingAPIResponse): GuestTripSummary {
    const statusMap: Record<string, GuestTripSummary["status"]> = {
        upcoming: "upcoming",
        active: "active",
        confirmed: "confirmed",
        pending: "pending",
        completed: "completed",
        cancelled: "cancelled",
        checked_in: "active",
        checked_out: "completed",
    };

    return {
        id: api.id,
        bookingRef: api.booking_reference || api.id.slice(0, 8).toUpperCase(),
        propertyName: api.property_name,
        propertyType: api.booking_type,
        propertyId: api.property_id || undefined,
        propertySlug: api.property_slug || undefined,
        roomTitle: api.room_title,
        checkIn: api.check_in || "",
        checkOut: api.check_out || "",
        status: statusMap[api.status] || "pending",
        totalAmount: parseFloat(api.total_price) || 0,
        paymentStatus: api.payment_status,
        hasReviewed: api.has_reviewed || false,
        reviewRating: api.review_rating ?? null,
        reviewComment: api.review_comment ?? null,
    };
}

/**
 * Fetch all bookings for the logged-in guest (hostel + hotel + vacation rental).
 * Retained for backwards compatibility across older callers.
 */
export const getGuestBookings = async (
    params?: GuestBookingFilterParams
): Promise<GuestBookingAPIResponse[]> => {
    const res = await getGuestBookingsWithFilters(params);
    return res.results;
};
