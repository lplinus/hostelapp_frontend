import { authApiClient } from "@/lib/api/auth-client";
import { apiClient } from "@/lib/api/client";
import { tokenManager } from "@/lib/token";

export interface Booking {
    id: string;
    user: number | null;
    user_name?: string;
    owner?: number | null;
    owner_name?: string;
    owner_email?: string;
    hostel: number;
    hostel_name?: string;
    room_type: number;
    room_category?: string;
    guest_name: string;
    guest_email: string;
    mobile_number: string;
    guest_age: number;
    adults: number;
    children: number;
    check_in: string;
    check_out: string;
    guests_count: number;
    status: string;
    total_price: string;
    booking_type: 'stay' | 'visit';
    stay_duration?: 'none' | '1_month' | '2_months' | '3_months' | '4_months' | '5_months' | 'gt_5_months';
    created_at?: string;
    payment_id?: string;
    guest_id_document?: {
        has_document: boolean;
        is_shared: boolean;
        status: "unverified" | "pending" | "verified" | "rejected";
        aadhaar_number?: string | null;
        file_name?: string | null;
        file_url?: string | null;
        verified_at?: string | null;
    } | null;
    payment_status?: string;
    payment_method?: 'online' | 'on_arrival';
}

export interface HostelInquiry {
    id: string;
    hostel: number;
    hostel_name?: string;
    user: number | null;
    guest_name: string;
    guest_email: string;
    mobile_number: string;
    message?: string;
    status: string;
    created_at?: string;
}

export interface BookingRequest {
    hostel: number;
    room_type: number;
    guest_name: string;
    guest_email: string;
    mobile_number: string;
    guest_age: number;
    adults: number;
    children: number;
    check_in: string;
    check_out: string;
    guests_count: number;
    total_price: number;
    booking_type: 'stay' | 'visit';
    stay_duration?: 'none' | '1_month' | '2_months' | '3_months' | '4_months' | '5_months' | 'gt_5_months';
    payment_method?: 'online' | 'on_arrival';
    recaptcha_token?: string;
}

export const getOwnerBookings = async (params?: any): Promise<Booking[]> => {
    return authApiClient.get<Booking[]>("/api/bookings/owner/", { params });
};

export const updateBookingStatus = async (id: number | string, status: string): Promise<Booking> => {
    return authApiClient.patch<Booking>(`/api/bookings/${id}/`, { status });
};

export const deleteBooking = async (id: number | string): Promise<void> => {
    return authApiClient.delete<void>(`/api/bookings/${id}/`);
};

export const createBooking = async (data: BookingRequest): Promise<Booking> => {
    const token = tokenManager.getAccessToken();
    const options: any = {};

    if (token) {
        options.headers = {
            'Authorization': `Bearer ${token}`
        };
    }

    // Use apiClient instead of authApiClient to avoid automatic redirects on auth failure
    const created = await apiClient.post<Booking & { checkout_token?: string }>("/api/bookings/", data, options);
    if (typeof window !== "undefined" && created?.id && created?.checkout_token) {
        try {
            window.sessionStorage.setItem(`staynest_checkout_token_${created.id}`, created.checkout_token);
        } catch {
            // ignore storage errors
        }
    }
    return created;
};

export const checkInBooking = async (booking_id: string): Promise<{ message: string, booking_id: string }> => {
    return authApiClient.post<{ message: string, booking_id: string }>("/api/bookings/checkin/", { booking_id });
};

export const sendBookingOtp = async (phone: string, hostelId?: number): Promise<{ message: string, verified?: boolean }> => {
    return apiClient.post<{ message: string, verified?: boolean }>("/api/bookings/send_otp/", { phone, hostel_id: hostelId });
};

export const verifyBookingOtp = async (phone: string, code: string): Promise<{ message: string }> => {
    return apiClient.post<{ message: string }>("/api/bookings/verify_otp/", { phone, code });
};

export const sendBookingEmailOtp = async (email: string, guestName?: string): Promise<{ message: string, verified?: boolean }> => {
    return apiClient.post<{ message: string, verified?: boolean }>("/api/bookings/send_email_otp/", { email, guest_name: guestName });
};

export const verifyBookingEmailOtp = async (email: string, code: string): Promise<{ message: string, verified?: boolean }> => {
    return apiClient.post<{ message: string, verified?: boolean }>("/api/bookings/verify_email_otp/", { email, code });
};

export const createRazorpayOrder = async (bookingId: string): Promise<any> => {
    const token = tokenManager.getAccessToken();
    const options: any = {};
    if (token) {
        options.headers = { 'Authorization': `Bearer ${token}` };
    }
    return apiClient.post<any>("/api/payments/create_razorpay_order/", { booking_id: bookingId }, options);
};

export const verifyRazorpayPayment = async (data: any): Promise<any> => {
    const token = tokenManager.getAccessToken();
    const options: any = {};
    if (token) {
        options.headers = { 'Authorization': `Bearer ${token}` };
    }
    return apiClient.post<any>("/api/payments/verify_razorpay_payment/", data, options);
};

export const confirmPayAtProperty = async (bookingId: string): Promise<any> => {
    const token = tokenManager.getAccessToken();
    const headers: Record<string, string> = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    let checkoutToken = "";
    if (typeof window !== "undefined") {
        try {
            checkoutToken = window.sessionStorage.getItem(`staynest_checkout_token_${bookingId}`) || "";
        } catch {
            checkoutToken = "";
        }
    }
    if (checkoutToken) {
        headers['X-Checkout-Token'] = checkoutToken;
    }
    const options: any = Object.keys(headers).length ? { headers } : {};
    return apiClient.post<any>(
        `/api/bookings/${bookingId}/confirm_pay_at_property/`,
        checkoutToken ? { checkout_token: checkoutToken } : {},
        options
    );
};

export const createHostelInquiry = async (data: Partial<HostelInquiry>): Promise<HostelInquiry> => {
    const token = tokenManager.getAccessToken();
    const options: any = {};
    if (token) {
        options.headers = { 'Authorization': `Bearer ${token}` };
    }
    return apiClient.post<HostelInquiry>("/api/bookings/inquiries/", data, options);
};

export const getOwnerInquiries = async (params?: any): Promise<HostelInquiry[]> => {
    return authApiClient.get<HostelInquiry[]>("/api/bookings/inquiries/", { params });
};

export const updateInquiryStatus = async (id: string, status: string): Promise<HostelInquiry> => {
    return authApiClient.patch<HostelInquiry>(`/api/bookings/inquiries/${id}/`, { status });
};

export interface CheckHostelAvailabilityParams {
    room_type_id: number;
    check_in: string;
    check_out: string;
    guests_count?: number;
    guest_email?: string;
    mobile_number?: string;
}

export interface CheckAvailabilityResponse {
    available: boolean;
    available_beds?: number;
    requested_beds?: number;
    room_type_id?: number;
    room_type_name?: string;
    message?: string;
    error?: string;
}

export const checkHostelAvailability = async (
    params: CheckHostelAvailabilityParams
): Promise<CheckAvailabilityResponse> => {
    const token = tokenManager.getAccessToken();
    const options: any = { params };
    if (token) {
        options.headers = {
            Authorization: `Bearer ${token}`,
        };
    }
    return apiClient.get<CheckAvailabilityResponse>("/api/bookings/check_availability/", options);
};
