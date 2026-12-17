"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, MapPin, Star } from "lucide-react";
import type { Hotel } from "@/types/hotel.types";
import { getHotelsPaginated } from "@/services/hotelservices/hotel.service";
import { isExternalImage } from "@/lib/utils";

interface SimilarHotelsProps {
    readonly hotel: Hotel;
}

/**
 * Displays up to 3 compact vertical cards for other hotels in the same city
 * (with fallback to other top hotels) below the main hotel detail section.
 */
export default function SimilarHotels({ hotel }: SimilarHotelsProps) {
    const [items, setItems] = useState<Hotel[]>([]);
    const [hasCityMatches, setHasCityMatches] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function loadSimilar() {
            setIsLoading(true);
            try {
                const cityRes = hotel.city
                    ? await getHotelsPaginated({ city: hotel.city, page_size: 7 })
                    : { results: [] as Hotel[] };

                const cityFiltered = (cityRes.results || []).filter(
                    (h) => h.id !== hotel.id
                );

                let combined = cityFiltered.slice(0, 3);
                if (combined.length < 3) {
                    const fallbackRes = await getHotelsPaginated({ page_size: 7 });
                    const existingIds = new Set([hotel.id, ...combined.map((h) => h.id)]);
                    const extras = (fallbackRes.results || []).filter(
                        (h) => !existingIds.has(h.id)
                    );
                    combined = [...combined, ...extras].slice(0, 3);
                }

                if (!cancelled) {
                    setHasCityMatches(cityFiltered.length > 0);
                    setItems(combined);
                }
            } catch (err) {
                console.error("Failed to fetch similar hotels:", err);
                if (!cancelled) setItems([]);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        loadSimilar();
        return () => {
            cancelled = true;
        };
    }, [hotel.id, hotel.city]);

    if (!isLoading && items.length === 0) {
        return null;
    }

    const heading =
        hasCityMatches && hotel.city_name
            ? `Similar Stays in ${hotel.city_name}`
            : "More Hotels You May Like";

    return (
        <section className="mt-12 pt-10 border-t border-[#D2CABC]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1A1916] tracking-tight">
                        {heading}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#686259] mt-0.5">
                        Explore other verified hotels and stays nearby.
                    </p>
                </div>
                <Link
                    href="/hotels/"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1F1E1B] hover:underline shrink-0"
                >
                    <span>View all hotels</span>
                    <ArrowRight size={15} />
                </Link>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            className="h-60 rounded-xl bg-[#E5DFD4] border border-[#D2CABC] animate-pulse"
                        />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {items.map((item) => {
                        const primaryImg =
                            item.images?.find((img) => img.is_primary) || item.images?.[0];
                        const imageUrl = primaryImg?.image || null;
                        const priceNum = parseFloat(
                            item.dynamic_starting_price_per_night ||
                                item.starting_price_per_night ||
                                "0"
                        );
                        const locationLabel = [item.area_name, item.city_name]
                            .filter(Boolean)
                            .join(", ");

                        return (
                            <Link
                                key={item.id}
                                href={`/hotels/${item.slug}/`}
                                className="group block rounded-xl overflow-hidden bg-[#E5DFD4] border border-[#D2CABC] hover:border-[#1F1E1B]/40 shadow-2xs hover:shadow-md transition-all duration-200"
                            >
                                <div className="relative h-44 w-full overflow-hidden bg-[#DBD5C8]">
                                    {imageUrl ? (
                                        <Image
                                            src={imageUrl}
                                            alt={item.name}
                                            fill
                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                            unoptimized={isExternalImage(imageUrl)}
                                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#686259]">
                                            <Building2 size={28} />
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
                                    {priceNum > 0 && (
                                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-xs text-white text-xs font-semibold">
                                            ₹{priceNum.toLocaleString("en-IN")}
                                            <span className="text-[10px] font-normal text-white/80"> / nt</span>
                                        </span>
                                    )}
                                </div>

                                <div className="p-3 space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-sm font-bold text-[#1A1916] truncate group-hover:text-[#312E81] transition-colors">
                                            {item.name}
                                        </h3>
                                        {Number(item.rating_avg) > 0 && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A1916] shrink-0">
                                                <Star size={11} className="fill-amber-500 text-amber-500" />
                                                {Number(item.rating_avg).toFixed(1)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-[#686259] truncate">
                                        <MapPin size={12} className="shrink-0 text-[#312E81]" />
                                        <span className="truncate">{locationLabel || "India"}</span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
