import HotelsLayout from "@/components/home/Hotels/hotels-layout";
import { getHotels } from "@/services/hotelservices/hotel.service";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Hotels & Luxury Suites | Verified Stays across India",
    description: "Browse and reserve handpicked 5-star hotels, luxury suites, and business resorts with daily tariffs and verified amenities.",
    openGraph: {
        title: "Hotels & Luxury Suites | Verified Stays across India",
        description: "Browse and reserve handpicked 5-star hotels, luxury suites, and business resorts with daily tariffs and verified amenities.",
        type: "website",
    },
};

export default async function HotelsPage() {
    const searchId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let hotels: any[] = [];
    try {
        hotels = await getHotels({ search_id: searchId });
    } catch (err) {
        console.error("Failed to fetch hotels for listing:", err);
    }

    return <HotelsLayout hotels={hotels} initialSearchId={searchId} />;
}
