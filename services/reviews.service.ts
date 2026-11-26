import { authApiClient } from "@/lib/api/auth-client";
import type {
    // HostelReviewAPIResponse, // Commented out - focusing on hotels and vacation rentals
    HotelReviewAPIResponse,
    VacationRentalReviewAPIResponse,
    UnifiedReview,
} from "@/types/reviews.types";

export async function fetchGuestReviews(
    propertyType?: "all" | "hotel" | "vacation_rental" | "hostel"
): Promise<UnifiedReview[]> {
    try {
        const fetchHotel = !propertyType || propertyType === "all" || propertyType === "hotel";
        const fetchRental = !propertyType || propertyType === "all" || propertyType === "vacation_rental";

        const promises: Promise<any>[] = [];
        if (fetchHotel) {
            promises.push(
                authApiClient.get<HotelReviewAPIResponse[]>("/api/reviews/hotels/", { params: { user: "me" } })
            );
        }
        if (fetchRental) {
            promises.push(
                authApiClient.get<VacationRentalReviewAPIResponse[]>("/api/reviews/vacation-rentals/", { params: { user: "me" } })
            );
        }

        const results = await Promise.allSettled(promises);
        const unified: UnifiedReview[] = [];

        let resultIdx = 0;
        if (fetchHotel) {
            const hotelRes = results[resultIdx++];
            const hotelItems: HotelReviewAPIResponse[] =
                hotelRes && hotelRes.status === "fulfilled"
                    ? Array.isArray(hotelRes.value)
                        ? hotelRes.value
                        : ((hotelRes.value as any)?.results && Array.isArray((hotelRes.value as any).results))
                        ? (hotelRes.value as any).results
                        : []
                    : [];

            hotelItems.forEach((r) => {
                unified.push({
                    id: `hotel_${r.id}`,
                    bookingId: r.booking,
                    bookingReference: r.booking_reference,
                    propertyType: "hotel",
                    propertyId: r.hotel,
                    propertyName: r.hotel_name || "Hotel Stay",
                    propertySlug: r.hotel_slug,
                    rating: r.rating || 5.0,
                    comment: r.comment || "",
                    userName: r.user_name || "Guest",
                    createdAt: r.created_at,
                    breakdown: {
                        Cleanliness: r.cleanliness_rating || 5,
                        Comfort: r.comfort_rating || 5,
                        Service: r.service_rating || 5,
                        Location: r.location_rating || 5,
                    },
                });
            });
        }

        if (fetchRental) {
            const rentalRes = results[resultIdx++];
            const rentalItems: VacationRentalReviewAPIResponse[] =
                rentalRes && rentalRes.status === "fulfilled"
                    ? Array.isArray(rentalRes.value)
                        ? rentalRes.value
                        : ((rentalRes.value as any)?.results && Array.isArray((rentalRes.value as any).results))
                        ? (rentalRes.value as any).results
                        : []
                    : [];

            rentalItems.forEach((r) => {
                unified.push({
                    id: `rental_${r.id}`,
                    bookingId: r.booking,
                    bookingReference: r.booking_reference,
                    propertyType: "vacation_rental",
                    propertyId: r.rental,
                    propertyName: r.rental_title || "Vacation Rental Stay",
                    propertySlug: r.rental_slug,
                    rating: r.rating || 5.0,
                    comment: r.comment || "",
                    userName: r.user_name || "Guest",
                    createdAt: r.created_at,
                    breakdown: {
                        Cleanliness: r.cleanliness_rating || 5,
                        Accuracy: r.accuracy_rating || 5,
                        CheckIn: r.checkin_rating || 5,
                        Communication: r.communication_rating || 5,
                        Location: r.location_rating || 5,
                        Value: r.value_rating || 5,
                    },
                });
            });
        }

        return unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (err) {
        console.error("fetchGuestReviews failed:", err);
        return [];
    }
}

export async function fetchOwnerReviews(): Promise<UnifiedReview[]> {
    try {
        const [/* hostelRes, */ hotelRes, rentalRes] = await Promise.allSettled([
            // Hostel reviews commented out - platform exclusively supports Hotels and Vacation Rentals
            // authApiClient.get<HostelReviewAPIResponse[]>("/api/reviews/", { params: { owner: "me" } }),
            authApiClient.get<HotelReviewAPIResponse[]>("/api/reviews/hotels/", { params: { owner: "me" } }),
            authApiClient.get<VacationRentalReviewAPIResponse[]>("/api/reviews/vacation-rentals/", { params: { owner: "me" } }),
        ]);

        const unified: UnifiedReview[] = [];

        /*
        // Hostel reviews commented out
        if (hostelRes.status === "fulfilled" && Array.isArray(hostelRes.value)) {
            hostelRes.value.forEach((r) => {
                unified.push({
                    id: `hostel_${r.id}`,
                    bookingId: r.booking,
                    bookingReference: r.booking_reference,
                    propertyType: "hostel",
                    propertyId: r.hostel,
                    propertyName: r.hostel_name || "Hostel Stay",
                    propertySlug: r.hostel_slug,
                    rating: r.rating || 5.0,
                    comment: r.comment || "",
                    userName: r.user_name || "Guest",
                    createdAt: r.created_at,
                    breakdown: {
                        Food: r.food_rating || 5,
                        Room: r.room_rating || 5,
                    },
                });
            });
        }
        */

        const hotelItems: HotelReviewAPIResponse[] =
            hotelRes.status === "fulfilled"
                ? Array.isArray(hotelRes.value)
                    ? hotelRes.value
                    : ((hotelRes.value as any)?.results && Array.isArray((hotelRes.value as any).results))
                    ? (hotelRes.value as any).results
                    : []
                : [];

        hotelItems.forEach((r) => {
            unified.push({
                id: `hotel_${r.id}`,
                bookingId: r.booking,
                bookingReference: r.booking_reference,
                propertyType: "hotel",
                propertyId: r.hotel,
                propertyName: r.hotel_name || "Hotel Stay",
                propertySlug: r.hotel_slug,
                rating: r.rating || 5.0,
                comment: r.comment || "",
                userName: r.user_name || "Guest",
                createdAt: r.created_at,
                breakdown: {
                    Cleanliness: r.cleanliness_rating || 5,
                    Comfort: r.comfort_rating || 5,
                    Service: r.service_rating || 5,
                    Location: r.location_rating || 5,
                },
            });
        });

        const rentalItems: VacationRentalReviewAPIResponse[] =
            rentalRes.status === "fulfilled"
                ? Array.isArray(rentalRes.value)
                    ? rentalRes.value
                    : ((rentalRes.value as any)?.results && Array.isArray((rentalRes.value as any).results))
                    ? (rentalRes.value as any).results
                    : []
                : [];

        rentalItems.forEach((r) => {
            unified.push({
                id: `rental_${r.id}`,
                bookingId: r.booking,
                bookingReference: r.booking_reference,
                propertyType: "vacation_rental",
                propertyId: r.rental,
                propertyName: r.rental_title || "Vacation Rental",
                propertySlug: r.rental_slug,
                rating: r.rating || 5.0,
                comment: r.comment || "",
                userName: r.user_name || "Guest",
                createdAt: r.created_at,
                breakdown: {
                    Cleanliness: r.cleanliness_rating || 5,
                    Accuracy: r.accuracy_rating || 5,
                    CheckIn: r.checkin_rating || 5,
                    Communication: r.communication_rating || 5,
                    Location: r.location_rating || 5,
                    Value: r.value_rating || 5,
                },
            });
        });

        return unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (err) {
        console.error("fetchOwnerReviews failed:", err);
        return [];
    }
}
