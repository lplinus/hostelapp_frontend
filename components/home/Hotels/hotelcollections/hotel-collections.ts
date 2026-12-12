import type { Hotel } from "@/types/hotel.types";

export type HotelCollectionKey = "all" | "popular" | "near_you" | "best" | "new";

export interface UserCoordinates {
    lat: number;
    lng: number;
}

function toNumber(value: unknown, fallback = 0): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function haversineKm(a: UserCoordinates, bLat: number, bLng: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(bLat - a.lat);
    const dLng = toRad(bLng - a.lng);
    const sinLat = Math.sin(dLat / 2);
    const sinLng = Math.sin(dLng / 2);
    const h =
        sinLat * sinLat +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(bLat)) * sinLng * sinLng;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Partitions hotels into mutually exclusive discovery collections on the client
 * (without extra backend APIs), guaranteeing zero duplicate hotel IDs across
 * `popular`, `near_you`, `best`, and `new`, while `all` contains every hotel.
 */
export function partitionHotelsByCollection(
    hotels: readonly Hotel[],
    userCoords: UserCoordinates | null = null
): Record<HotelCollectionKey, Hotel[]> {
    const all = [...hotels];
    const seenIds = new Set<string>();

    const takeUnique = (candidates: Hotel[], limit?: number): Hotel[] => {
        const picked: Hotel[] = [];
        for (const h of candidates) {
            if (seenIds.has(h.id)) continue;
            seenIds.add(h.id);
            picked.push(h);
            if (limit !== undefined && picked.length >= limit) break;
        }
        return picked;
    };

    const bucketTarget = Math.max(1, Math.ceil(all.length / 4));

    // 1. Popular: featured or most reviewed
    const popularCandidates = [...all]
        .filter((h) => h.is_featured || (h.rating_count ?? 0) > 0)
        .sort((a, b) => {
            if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
            const countDiff = (b.rating_count ?? 0) - (a.rating_count ?? 0);
            if (countDiff !== 0) return countDiff;
            return toNumber(b.rating_avg) - toNumber(a.rating_avg);
        });
    const popular = takeUnique(popularCandidates, bucketTarget);

    // 2. Near You: closest by geolocation if available, otherwise geo-tagged stays
    const nearCandidates = [...all]
        .filter((h) => !seenIds.has(h.id))
        .sort((a, b) => {
            if (userCoords) {
                const aHasCoords = a.latitude != null && a.longitude != null;
                const bHasCoords = b.latitude != null && b.longitude != null;
                if (aHasCoords && bHasCoords) {
                    return (
                        haversineKm(userCoords, toNumber(a.latitude), toNumber(a.longitude)) -
                        haversineKm(userCoords, toNumber(b.latitude), toNumber(b.longitude))
                    );
                }
                if (aHasCoords !== bHasCoords) return aHasCoords ? -1 : 1;
            }
            return toNumber(b.rating_avg) - toNumber(a.rating_avg);
        });
    const near_you = takeUnique(nearCandidates, bucketTarget);

    // 3. Best Hotels: top-rated or highest guest review score
    const bestCandidates = [...all]
        .filter((h) => !seenIds.has(h.id))
        .sort((a, b) => {
            if (a.is_toprated !== b.is_toprated) return a.is_toprated ? -1 : 1;
            const ratingDiff = toNumber(b.rating_avg) - toNumber(a.rating_avg);
            if (ratingDiff !== 0) return ratingDiff;
            return (b.star_rating ?? 0) - (a.star_rating ?? 0);
        });
    const best = takeUnique(bestCandidates, bucketTarget);

    // 4. New: remaining newest hotels by created_at
    const newCandidates = [...all]
        .filter((h) => !seenIds.has(h.id))
        .sort((a, b) => {
            const aTime = a.created_at ? Date.parse(a.created_at) : 0;
            const bTime = b.created_at ? Date.parse(b.created_at) : 0;
            return bTime - aTime;
        });
    const newest = takeUnique(newCandidates);

    return {
        all,
        popular,
        near_you,
        best,
        new: newest,
    };
}
