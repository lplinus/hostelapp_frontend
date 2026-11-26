"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, ChevronLeft, ChevronRight, MapPin, Star, ArrowRight, Palmtree } from "lucide-react";
import { getActiveSponsoredAds, trackAdImpression, trackAdClick } from "@/services/adsense.service";
import type { AdCampaignItem } from "@/types/adsense.types";
import { isExternalImage } from "@/lib/utils";

interface VacationRentalAdBannerProps {
    readonly activeCity?: string;
    readonly searchId?: string;
    readonly onSponsoredLoaded?: (campaigns: AdCampaignItem[]) => void;
}

export default function VacationRentalAdBanner({
    activeCity,
    searchId,
    onSponsoredLoaded,
}: VacationRentalAdBannerProps) {
    const router = useRouter();
    const [campaigns, setCampaigns] = useState<AdCampaignItem[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [bgImageIndex, setBgImageIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const trackedImpressions = useRef<Set<string | number>>(new Set());

    // ── Fetch dynamic active ads for Vacation Rentals filtered by city ─────────
    useEffect(() => {
        let isMounted = true;
        const fetchAds = async () => {
            setIsLoading(true);
            try {
                const ads = await getActiveSponsoredAds({
                    property_type: "vacation_rental",
                    city: activeCity?.trim() || undefined,
                    limit: 4,
                    search_id: searchId,
                });
                if (!isMounted) return;
                setCampaigns(ads);
                setCurrentIndex(0);
                if (onSponsoredLoaded) {
                    onSponsoredLoaded(ads);
                }
            } catch (err) {
                console.error("[VacationRentalAdBanner] Failed to fetch sponsored ads:", err);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        fetchAds();
        return () => {
            isMounted = false;
        };
    }, [activeCity, onSponsoredLoaded]);

    // ── Compulsory Auto-Change Rotation (every 5 seconds) ──────────────────
    useEffect(() => {
        if (campaigns.length <= 1 || isHovered) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % campaigns.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [campaigns.length, isHovered]);

    // ── Real-time Impression Tracking & Rotational Background ─────────────
    const activeCampaign = campaigns[currentIndex];

    // Collect all background images for the active property
    const activeImages = useMemo(() => {
        if (!activeCampaign) return [];
        const imgs = (activeCampaign.property_images && activeCampaign.property_images.length > 0)
            ? activeCampaign.property_images
            : [activeCampaign.banner_image_url || activeCampaign.property_image_url].filter(Boolean) as string[];
        return imgs;
    }, [activeCampaign]);

    // Reset rotation on campaign slide switch
    useEffect(() => {
        setBgImageIndex(0);
    }, [currentIndex]);

    // Smooth rotational images in the background frame (every 3.5 seconds)
    useEffect(() => {
        if (activeImages.length <= 1 || isHovered) return;
        const timer = setInterval(() => {
            setBgImageIndex((prev) => (prev + 1) % activeImages.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [activeImages.length, isHovered]);

    useEffect(() => {
        if (!activeCampaign) return;
        if (!trackedImpressions.current.has(activeCampaign.id)) {
            trackedImpressions.current.add(activeCampaign.id);
            trackAdImpression(activeCampaign.id).catch(() => { });
        }
    }, [activeCampaign]);

    const handlePrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + campaigns.length) % campaigns.length);
    }, [campaigns.length]);

    const handleNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % campaigns.length);
    }, [campaigns.length]);

    const handleClickAd = (campaign: AdCampaignItem) => {
        trackAdClick(campaign.id).catch(() => { });
    };

    const handleBannerClick = (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest("[data-carousel-control='true']")) {
            return;
        }
        handleClickAd(activeCampaign);
        router.push(targetUrl);
    };

    if (isLoading) {
        return (
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-1">
                <div className="w-full h-32 sm:h-36 md:h-44 rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse border border-slate-200/80" />
            </div>
        );
    }

    if (!campaigns.length || !activeCampaign) {
        return null;
    }

    const currentSlug = activeCampaign.target_property_slug || activeCampaign.vacation_rental;
    const targetUrl = activeCampaign.destination_url || (currentSlug ? `/vacanationalrental/${currentSlug}/` : "#");
    const currentBgImg = activeImages[bgImageIndex] || activeCampaign.banner_image_url || activeCampaign.property_image_url;
    const priceFormatted = activeCampaign.target_property_price
        ? `₹${Number(activeCampaign.target_property_price).toLocaleString("en-IN")}`
        : null;

    return (
        <section
            className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-3"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            aria-label="Sponsored Vacation Rental Promotions"
        >
            <div
                onClick={handleBannerClick}
                className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#047857] border border-emerald-800/60 shadow-md text-white group cursor-pointer transition-all hover:shadow-lg"
            >
                {/* Content Container: Flex row with Clear Photo Card on left + Details on right */}
                <div className="relative z-10 w-full p-3 sm:p-4 md:p-5 flex flex-col md:flex-row items-center gap-4 sm:gap-5 md:gap-6">
                    {/* 1. Clear Dedicated Photo Card (Like normal card, 100% clear, No zoom on hover) */}
                    <div className="relative w-full md:w-[240px] lg:w-[280px] h-44 sm:h-48 md:h-[155px] rounded-xl overflow-hidden shrink-0 shadow-md border border-white/10 bg-emerald-950">
                        {currentBgImg ? (
                            <Image
                                key={currentBgImg}
                                src={currentBgImg}
                                alt={activeCampaign.target_property_title || activeCampaign.campaign_name}
                                fill
                                priority
                                unoptimized={isExternalImage(currentBgImg)}
                                className="object-cover object-center transition-opacity duration-500"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-emerald-950 text-emerald-300">
                                <span className="text-xs">Featured Stay</span>
                            </div>
                        )}

                        {/* Badges on the Photo Card */}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10 pointer-events-none">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase bg-gradient-to-r from-amber-300 to-amber-400 text-emerald-950 shadow-xs">
                                <Sparkles size={10} className="fill-emerald-950 text-emerald-950" /> Featured
                            </span>
                            {activeCampaign.target_property_rating && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-white/95 text-slate-900 backdrop-blur-md border border-white/80 shadow-xs">
                                    <Star size={10} className="fill-[#070707] text-[#070707]" />
                                    <span>{activeCampaign.target_property_rating.toFixed(1)}</span>
                                </span>
                            )}
                        </div>

                        {activeImages.length > 1 && (
                            <div className="absolute bottom-2 right-2 z-10 pointer-events-none">
                                <span className="text-[10px] text-white/90 font-medium px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs border border-white/10">
                                    {bgImageIndex + 1}/{activeImages.length}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* 2. Property Details & Pricing */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-1 w-full gap-3">
                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                                    Featured Villa Partner
                                </span>
                                {activeCampaign.target_property_city && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-100 bg-white/10 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-white/10">
                                        <MapPin size={10} className="text-amber-300" />
                                        {activeCampaign.target_property_city}
                                    </span>
                                )}
                            </div>

                            <h3 className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight text-white line-clamp-1">
                                {activeCampaign.target_property_title || activeCampaign.campaign_name}
                            </h3>

                            <p className="text-xs sm:text-sm text-emerald-100 line-clamp-1 flex items-center gap-2">
                                <span className="truncate">{activeCampaign.target_property_address || "Handpicked private holiday villa with verified luxury stay guarantees."}</span>
                            </p>
                        </div>

                        <div className="flex items-center justify-between gap-4 pt-1 flex-wrap sm:flex-nowrap border-t border-white/10 sm:border-0">
                            <div>
                                {priceFormatted && (
                                    <p className="text-xs text-emerald-200">
                                        Starts at <span className="text-base sm:text-lg font-extrabold text-amber-300">{priceFormatted}</span>
                                        <span className="text-xs text-emerald-200"> / night</span>
                                    </p>
                                )}
                            </div>

                            <div
                                data-action="explore-btn"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-emerald-950 bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 transition-all shadow-md shrink-0 cursor-pointer"
                            >
                                <span>View Vacation Stay</span>
                                <ArrowRight size={13} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Carousel Controls (when multiple campaigns exist) */}
                {campaigns.length > 1 && (
                    <>
                        <button
                            type="button"
                            data-carousel-control="true"
                            onClick={(e) => {
                                e.stopPropagation();
                                handlePrev();
                            }}
                            aria-label="Previous promotional slide"
                            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                            <ChevronLeft size={14} />
                        </button>
                        <button
                            type="button"
                            data-carousel-control="true"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleNext();
                            }}
                            aria-label="Next promotional slide"
                            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                            <ChevronRight size={14} />
                        </button>

                        {/* Dot indicator pills */}
                        <div
                            data-carousel-control="true"
                            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1"
                        >
                            {campaigns.map((c, i) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setCurrentIndex(i);
                                    }}
                                    aria-label={`Go to slide ${i + 1}`}
                                    className={`h-1 rounded-full transition-all cursor-pointer ${i === currentIndex ? "w-5 bg-amber-300" : "w-1.5 bg-white/40 hover:bg-white/70"
                                        }`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
