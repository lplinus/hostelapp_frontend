export interface BaseReviewAPIResponse {
    id: number | string;
    booking?: number | string | null;
    user?: number | string | null;
    name?: string | null;
    user_name?: string;
    rating: number;
    comment: string;
    created_at: string;
    booking_reference?: string;
}

export interface HostelReviewAPIResponse extends BaseReviewAPIResponse {
    hostel: number | string;
    hostel_name?: string;
    hostel_slug?: string;
    hostel_rating?: number;
    food_rating?: number;
    room_rating?: number;
}

export interface HotelReviewAPIResponse extends BaseReviewAPIResponse {
    hotel: number | string;
    hotel_name?: string;
    hotel_slug?: string;
    cleanliness_rating?: number;
    comfort_rating?: number;
    service_rating?: number;
    location_rating?: number;
}

export interface VacationRentalReviewAPIResponse extends BaseReviewAPIResponse {
    rental: number | string;
    rental_title?: string;
    rental_slug?: string;
    cleanliness_rating?: number;
    accuracy_rating?: number;
    checkin_rating?: number;
    communication_rating?: number;
    location_rating?: number;
    value_rating?: number;
}

export interface UnifiedReview {
    id: string;
    bookingId?: string | number | null;
    bookingReference?: string;
    propertyType: "hotel" | "vacation_rental" | "hostel";
    propertyId: string | number;
    propertyName: string;
    propertySlug?: string;
    rating: number;
    comment: string;
    userName: string;
    createdAt: string;
    breakdown?: Record<string, number>;
    ownerResponse?: string;
    ownerRespondedAt?: string;
}
