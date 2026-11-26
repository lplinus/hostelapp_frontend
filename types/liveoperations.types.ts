export interface HousekeepingTask {
    id: number | string;
    stream: "hotel" | "vacation_rental";
    hotel?: string | null;
    vacation_rental?: string | null;
    property_name?: string;
    unit_identifier: string;
    floor?: string;
    status: "clean" | "dirty" | "in_progress" | "inspection_needed" | "ready";
    status_display?: string;
    priority: "normal" | "high" | "low";
    priority_display?: string;
    linen_changed: boolean;
    restocked: boolean;
    inspected: boolean;
    assigned_staff: string;
    notes?: string;
    next_check_in?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface PropertyDateBlock {
    id: number | string;
    stream: "hotel" | "vacation_rental";
    hotel?: string | null;
    vacation_rental?: string | null;
    property_name?: string;
    unit_identifier: string;
    start_date: string; // YYYY-MM-DD
    end_date: string;   // YYYY-MM-DD
    reason: "maintenance" | "owner_stay" | "blackout" | "seasonal_closure";
    reason_display?: string;
    notes?: string;
    created_at?: string;
    updated_at?: string;
}

export interface DigitalGuestAccess {
    id: number | string;
    stream: "hotel" | "vacation_rental";
    hotel_booking?: string | null;
    vacation_booking?: string | null;
    property_name?: string;
    guest_name?: string;
    guest_mobile?: string;
    access_code: string;
    wifi_ssid?: string;
    wifi_password?: string;
    instructions_sent: boolean;
    instructions_sent_at?: string | null;
    kyc_status: "pending" | "verified" | "rejected";
    kyc_status_display?: string;
    created_at?: string;
    updated_at?: string;
}

export interface SecurityDepositLedger {
    id: number | string;
    vacation_booking?: string | null;
    booking_reference?: string;
    rental_title?: string;
    guest_name?: string;
    amount: string | number;
    status: "held" | "released" | "deducted";
    status_display?: string;
    deduction_amount?: string | number;
    deduction_reason?: string;
    released_at?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface LiveCalendarBooking {
    id: string | number;
    booking_reference: string;
    property_id: string;
    unit_identifier: string;
    guest_name: string;
    check_in: string; // YYYY-MM-DD
    check_out: string; // YYYY-MM-DD
    status: string;
    amount: number;
}

export interface LiveCalendarProperty {
    id: string;
    name: string;
    type: "hotel" | "vacation_rental";
    category?: string;
    category_display?: string;
    bedrooms?: number;
    rooms?: Array<{
        id: number | string;
        name: string;
        room_number?: string;
        category?: string;
        category_display?: string;
        price_per_night?: string;
    }>;
    price_per_night?: string;
    cleaning_fee?: string;
    security_deposit?: string;
}

export interface LiveCalendarMatrix {
    start_date: string;
    end_date: string;
    days_count: number;
    hotels: LiveCalendarProperty[];
    vacation_rentals: LiveCalendarProperty[];
    hotel_bookings: LiveCalendarBooking[];
    vacation_bookings: LiveCalendarBooking[];
    blocks: PropertyDateBlock[];
}

export interface LiveOperationsAnalytics {
    period: string;
    hotel_revenue: number;
    vacation_rental_revenue: number;
    total_revenue: number;
    occupancy_rate_percent: number;
    average_daily_rate: number;
    average_length_of_stay: number;
}

export interface LiveMealPlan {
    id: number | string;
    hotel?: string | null;
    code: string;
    name: string;
    surcharge: string | number;
    desc: string;
    active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface LiveSeasonalMultiplier {
    id: number | string;
    stream?: "hotel" | "vacation_rental";
    hotel?: string | null;
    vacation_rental?: string | null;
    name: string;
    multiplier: string;
    dates: string;
    active: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface LiveMinStayRule {
    id: number | string;
    stream?: "hotel" | "vacation_rental";
    hotel?: string | null;
    vacation_rental?: string | null;
    standard_min_nights: number;
    weekend_min_nights: number;
    created_at?: string;
    updated_at?: string;
}

export interface LivePromoCoupon {
    id: number | string;
    stream?: "hotel" | "vacation_rental";
    hotel?: string | null;
    vacation_rental?: string | null;
    code: string;
    discount: string;
    min_nights: number;
    active: boolean;
    usage_count: number;
    created_at?: string;
    updated_at?: string;
}
