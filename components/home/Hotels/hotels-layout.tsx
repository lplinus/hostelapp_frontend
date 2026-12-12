"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { motion } from "framer-motion";
import HotelGrid from "./hotel-grid";
import HotelFiltersSidebar, { HotelFilterState } from "./hotel-filters-sidebar";
import HotelAdBanner from "./addbanner/hotel-ad-banner";
import HotelCategoryTabsBar, { type HotelCategorySlug } from "./hotelcollections/HotelCategoryTabsBar";
import { Hotel } from "@/types/hotel.types";
import { getHotels, getHotelsByCategory } from "@/services/hotelservices/hotel.service";
import { getVisitorSessionId, logVisitorActivity } from "@/services/leads.service";
import { useVisitorLocation } from "@/hooks/useVisitorLocation";
import { Search, X, Sparkles, SlidersHorizontal, MapPin } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetClose,
} from "@/components/ui/sheet";

interface HotelsLayoutProps {
    readonly hotels: readonly Hotel[];
    readonly initialSearchId?: string;
}

const INITIAL_FILTERS: HotelFilterState = {
    searchQuery: "",
    starRatings: [],
    hotelTypes: [],
    maxPrice: 250000,
    freeCancellationOnly: false,
    petsAllowedOnly: false,
    selectedAmenities: [],
};

export default function HotelsLayout({ hotels: initialHotels, initialSearchId }: HotelsLayoutProps) {
    const { data: hotels = initialHotels as Hotel[] } = useQuery({
        queryKey: ["publicHotelsList"],
        queryFn: () => getHotels({ search_id: initialSearchId }),
        initialData: initialHotels as Hotel[],
        refetchOnWindowFocus: true,
        refetchOnMount: "always",
        refetchInterval: 5000,
        staleTime: 0,
    });
    const searchIdRef = useRef<string>(initialSearchId || `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const [appliedFilters, setAppliedFilters] = useState<HotelFilterState>(INITIAL_FILTERS);
    const [stagedFilters, setStagedFilters] = useState<HotelFilterState>(INITIAL_FILTERS);
    const [searchInput, setSearchInput] = useState(appliedFilters.searchQuery);
    const [backendHotels, setBackendHotels] = useState<Hotel[] | null>(null);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<HotelCategorySlug>("all");
    const {
        location: visitorLocation,
        displayLabel: locationLabel,
        status: locationStatus,
        isLocating,
        requestLocation,
    } = useVisitorLocation();
    const [isFiltering, setIsFiltering] = useState(false);
    const isInitialMount = useRef(true);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        setIsFiltering(true);
        const timer = setTimeout(async () => {
            try {
                const params: Record<string, string | number | boolean | undefined> = {
                    search_id: searchIdRef.current,
                };
                if (appliedFilters.searchQuery.trim()) {
                    params.search = appliedFilters.searchQuery.trim();
                }
                if (appliedFilters.starRatings.length > 0) {
                    params.star_rating = appliedFilters.starRatings.join(",");
                }
                if (appliedFilters.hotelTypes.length > 0) {
                    params.hotel_type = appliedFilters.hotelTypes.join(",");
                }
                if (appliedFilters.maxPrice < 250000) {
                    params.max_price = appliedFilters.maxPrice;
                }
                if (appliedFilters.freeCancellationOnly) {
                    params.free_cancellation = true;
                }
                if (appliedFilters.petsAllowedOnly) {
                    params.allows_pets = true;
                }
                if (appliedFilters.selectedAmenities.length > 0) {
                    params.amenities = appliedFilters.selectedAmenities.join(",");
                }
                const sessionId = getVisitorSessionId();
                if (sessionId) {
                    params.session_id = sessionId;
                }
                if (visitorLocation) {
                    params.lat = visitorLocation.lat;
                    params.lng = visitorLocation.lng;
                }

                const res =
                    activeTab === "all"
                        ? await getHotels(params)
                        : await getHotelsByCategory(activeTab, params);
                if (Array.isArray(res)) {
                    setBackendHotels(res);
                }

                logVisitorActivity({
                    event_type: appliedFilters.searchQuery.trim() ? "search" : "category_switch",
                    property_type: "hotel",
                    category: activeTab,
                    search_id: searchIdRef.current,
                    search_query: appliedFilters.searchQuery.trim(),
                    filters_json: {
                        star_ratings: appliedFilters.starRatings,
                        hotel_types: appliedFilters.hotelTypes,
                        max_price: appliedFilters.maxPrice,
                        free_cancellation: appliedFilters.freeCancellationOnly,
                        allows_pets: appliedFilters.petsAllowedOnly,
                        amenities: appliedFilters.selectedAmenities,
                    },
                    results_count: Array.isArray(res) ? res.length : undefined,
                    latitude: visitorLocation?.lat,
                    longitude: visitorLocation?.lng,
                });
            } catch (err) {
                console.error("Backend filtering request failed, using client fallback:", err);
            } finally {
                setIsFiltering(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [appliedFilters, activeTab, visitorLocation]);

    // Properties directly served by backend API (with backend banner mutual exclusion)
    const filteredHotels = backendHotels ?? hotels;
    const finalHotels = filteredHotels;

    const handleTabChange = useCallback(
        (tab: HotelCategorySlug) => {
            setActiveTab(tab);
            if (tab === "near-you" && !visitorLocation) {
                requestLocation();
            }
        },
        [visitorLocation, requestLocation]
    );

    const hasPendingChanges = useMemo(() => {
        return JSON.stringify(stagedFilters) !== JSON.stringify(appliedFilters);
    }, [stagedFilters, appliedFilters]);

    const activeFiltersCount = useMemo(() => {
        let count = 0;
        if (appliedFilters.starRatings.length > 0) count += appliedFilters.starRatings.length;
        if (appliedFilters.hotelTypes.length > 0) count += appliedFilters.hotelTypes.length;
        if (appliedFilters.maxPrice < 250000) count += 1;
        if (appliedFilters.freeCancellationOnly) count += 1;
        if (appliedFilters.petsAllowedOnly) count += 1;
        if (appliedFilters.selectedAmenities.length > 0) count += appliedFilters.selectedAmenities.length;
        if (appliedFilters.searchQuery.trim()) count += 1;
        return count;
    }, [appliedFilters]);

    const stagedFiltersCount = useMemo(() => {
        let count = 0;
        if (stagedFilters.starRatings.length > 0) count += stagedFilters.starRatings.length;
        if (stagedFilters.hotelTypes.length > 0) count += stagedFilters.hotelTypes.length;
        if (stagedFilters.maxPrice < 250000) count += 1;
        if (stagedFilters.freeCancellationOnly) count += 1;
        if (stagedFilters.petsAllowedOnly) count += 1;
        if (stagedFilters.selectedAmenities.length > 0) count += stagedFilters.selectedAmenities.length;
        if (stagedFilters.searchQuery.trim()) count += 1;
        return count;
    }, [stagedFilters]);

    const handleApplyFilters = () => {
        setAppliedFilters(stagedFilters);
        setIsMobileFilterOpen(false);
    };

    const handleResetFilters = () => {
        setStagedFilters(INITIAL_FILTERS);
        setAppliedFilters(INITIAL_FILTERS);
        setActiveTab("all");
        setSearchInput("");
        setBackendHotels(null);
    };

    return (
        <div className="min-h-screen bg-slate-50/60 pb-20">
            {/* HERO / SEARCH HEADER - Matches Home Hero Background & Colors */}
            <section className="relative min-h-[410px] sm:min-h-[440px] md:min-h-[470px] pt-[84px] sm:pt-[92px] md:pt-[104px] pb-10 sm:pb-12 md:pb-14 flex items-center justify-center bg-[#0F172A] z-[5] overflow-hidden">
                {/* 1. BACKGROUND - High-Clarity Luxury Hotel Visual & Crisp Scrim */}
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <Image
                        src="/images/hero-hotel-luxury.webp"
                        alt="Hotels & Luxury Suites Hero Background"
                        fill
                        priority
                        quality={85}
                        sizes="100vw"
                        className="object-cover object-center scale-[1.01] transform transition-transform duration-1000 filter contrast-[1.04] saturate-[1.05]"
                    />
                    {/* High-Clarity Scrim - Preserves rich daylight & turquoise pool clarity */}
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/65 via-[#0B1120]/30 to-[#0B1120]/80" />
                    <div className="absolute inset-0 bg-radial-[at_center] from-transparent via-transparent to-[#0B1120]/35 pointer-events-none" />
                </div>

                {/* 2. CONTENT CONTAINER (Centered in the middle, balanced responsive spacing) */}
                <div className="relative z-10 container mx-auto px-4 sm:px-6 py-2 md:py-3 max-w-5xl flex flex-col items-center text-center overflow-visible">
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="w-full max-w-4xl mx-auto flex flex-col items-center text-center"
                    >
                        {/* TOP TAG */}
                        <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-black/40 backdrop-blur-md rounded-md mb-2 md:mb-2.5 border border-white/20">
                            <Sparkles size={13} className="text-amber-300" />
                            <span className="text-[10px] md:text-[11px] font-medium tracking-wider uppercase text-white drop-shadow-sm">
                                Premium Hospitality &amp; Daily Tariffs
                            </span>
                        </div>

                        {/* HEADLINE */}
                        <h1 className="font-sans text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-medium text-white leading-[1.15] mb-2 md:mb-2.5 tracking-tight text-center drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                            Hotels &amp; Luxury Suites
                        </h1>

                        {/* SUBTEXT */}
                        <p className="font-sans text-sm sm:text-base md:text-lg text-slate-100 max-w-xl font-normal leading-relaxed mb-6 md:mb-7 text-center mx-auto drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
                            Reserve verified luxury suites, boutique stays, and executive business hotels with daily check-ins and world-class service.
                        </p>

                        {/* [RECTANGULAR SEARCH BAR] - Crisp rectangular layout with clean edges */}
                        <div className="w-full max-w-4xl mx-auto relative z-30">
                            <div className="relative flex items-center bg-white rounded-md p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.35)] border border-slate-300 focus-within:border-black focus-within:ring-1 focus-within:ring-black transition-all">
                                <div className="pl-3.5 pr-2 text-slate-400 shrink-0">
                                    <Search className="w-5 h-5 text-slate-400" />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search by hotel name, city (e.g. Hyderabad), area, or landmark..."
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            const trimmed = searchInput.trim();
                                            setStagedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                            setAppliedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                            const section = document.getElementById("hotels-listing-section");
                                            if (section) {
                                                section.scrollIntoView({ behavior: "smooth" });
                                            }
                                        }
                                    }}
                                    className="w-full py-2.5 sm:py-3 pr-3 text-slate-900 placeholder:text-slate-400 text-sm md:text-[15px] font-medium bg-transparent border-0 focus:outline-none"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchInput("");
                                            setStagedFilters((prev) => ({ ...prev, searchQuery: "" }));
                                            setAppliedFilters((prev) => ({ ...prev, searchQuery: "" }));
                                        }}
                                        className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                                        aria-label="Clear search"
                                    >
                                        <X size={18} />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        const trimmed = searchInput.trim();
                                        setStagedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                        setAppliedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                        const section = document.getElementById("hotels-listing-section");
                                        if (section) {
                                            section.scrollIntoView({ behavior: "smooth" });
                                        }
                                    }}
                                    className="hidden sm:inline-flex items-center gap-2 px-6 py-2.5 bg-[#312E81] hover:bg-[#1E1B4B] text-white font-medium text-sm rounded transition-all shadow-md active:scale-95 shrink-0"
                                >
                                    <Search size={16} strokeWidth={2.5} />
                                    <span>Search</span>
                                </button>
                            </div>

                            {/* Popular Location Data Chips */}
                            <div className="flex items-center justify-center gap-2 flex-wrap mt-3.5 md:mt-4 text-xs">
                                <span className="text-gray-300 font-medium">Popular:</span>
                                {["Hyderabad", "Bengaluru", "Chennai", "Mumbai", "Pune", "Delhi"].map((city) => (
                                    <button
                                        key={city}
                                        type="button"
                                        onClick={() => {
                                            setSearchInput(city);
                                            setStagedFilters((prev) => ({ ...prev, searchQuery: city }));
                                            setAppliedFilters((prev) => ({ ...prev, searchQuery: city }));
                                        }}
                                        className={`px-2.5 py-1 rounded-md backdrop-blur-sm border transition-all font-medium text-xs active:scale-95 ${appliedFilters.searchQuery.toLowerCase() === city.toLowerCase()
                                            ? "bg-white text-[#0F172A] border-white font-semibold"
                                            : "bg-white/10 hover:bg-white/20 text-white border-white/10"
                                            }`}
                                    >
                                        {city}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* DYNAMIC TOP ROTATING AD BANNER (Location-Aware) */}
            <HotelAdBanner activeCity={appliedFilters.searchQuery} searchId={searchIdRef.current} />

            {/* DISCOVERY CATEGORY PILLS BAR (Sticky at Top, matching Vacation Rentals) */}
            <HotelCategoryTabsBar
                activeTab={activeTab}
                onTabChange={handleTabChange}
                activeFiltersCount={activeFiltersCount}
                onOpenMobileFilters={() => setIsMobileFilterOpen(true)}
            />

            {/* MAIN CONTENT AREA */}
            <div id="hotels-listing-section" className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 sm:pb-16 scroll-mt-6">
                <div className="grid grid-cols-12 gap-8">
                    {/* LEFT / MAIN LISTINGS GRID (8 cols on lg) */}
                    <div className="col-span-12 lg:col-span-8 space-y-4">
                        {activeTab === "near-you" && !visitorLocation && (
                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-2.5">
                                    <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                    <div className="text-xs text-amber-900">
                                        <p className="font-semibold">
                                            {locationStatus === "denied"
                                                ? "Location access is blocked in your browser"
                                                : "Enable your current location for accurate Near Me results"}
                                        </p>
                                        <p className="text-amber-800/90 mt-0.5">
                                            {locationStatus === "denied"
                                                ? "Click the lock/tune icon in your browser address bar, set Location to Allow, then click Retry."
                                                : "Allow location permission so we can show hotels closest to where you are right now."}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={isLocating}
                                    onClick={() => requestLocation()}
                                    className="shrink-0 px-3.5 py-1.5 rounded-lg bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                                >
                                    {isLocating
                                        ? "Locating..."
                                        : locationStatus === "denied"
                                        ? "Retry Location"
                                        : "Allow Location"}
                                </button>
                            </div>
                        )}
                        {activeTab === "near-you" && visitorLocation && locationLabel && (
                            <div className="px-3.5 py-2 rounded-lg bg-indigo-50/70 border border-indigo-200/80 flex items-center gap-2 text-xs text-[#312E81]">
                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                    Showing hotels nearest to <strong>{locationLabel}</strong>
                                </span>
                            </div>
                        )}
                        <HotelGrid
                            hotels={finalHotels}
                            isFiltering={isFiltering}
                            onResetFilters={handleResetFilters}
                        />
                    </div>

                    {/* RIGHT / STICKY FILTER SIDEBAR (4 cols on lg) - Stretches full grid height so sticky locks in place */}
                    <div className="hidden lg:block lg:col-span-4 h-full">
                        <div className="sticky top-20">
                            <HotelFiltersSidebar
                                filters={stagedFilters}
                                onFilterChange={setStagedFilters}
                                onReset={handleResetFilters}
                                onApply={handleApplyFilters}
                                hasPendingChanges={hasPendingChanges}
                                totalCount={hotels.length}
                                filteredCount={filteredHotels.length}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* OFF-CANVAS RIGHT-SIDE SLIDE-OVER DRAWER (Fully Mobile-Optimized) */}
            <Sheet
                open={isMobileFilterOpen}
                onOpenChange={(open) => {
                    setIsMobileFilterOpen(open);
                    if (!open) {
                        setStagedFilters(appliedFilters);
                    }
                }}
            >
                <SheetContent
                    side="right"
                    showCloseButton={false}
                    className="w-full sm:max-w-md p-0 flex flex-col h-full bg-white border-l border-slate-200 shadow-2xl gap-0 z-50 overflow-hidden"
                >
                    {/* Sticky Header */}
                    <SheetHeader className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex flex-row items-center justify-between space-y-0 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-[#312E81] flex items-center justify-center shrink-0">
                                <SlidersHorizontal className="w-4 h-4 text-[#312E81]" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <SheetTitle className="text-sm sm:text-base font-extrabold text-slate-950 tracking-tight truncate">
                                        Filter Stays
                                    </SheetTitle>
                                    {stagedFiltersCount > 0 && (
                                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-full shrink-0">
                                            {stagedFiltersCount} selected
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] font-semibold text-slate-500 truncate">
                                    {filteredHotels.length} of {hotels.length} stays available
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                            {stagedFiltersCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="text-xs font-semibold text-[#1E1B4B] hover:underline cursor-pointer"
                                >
                                    Reset
                                </button>
                            )}
                            <SheetClose className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer" aria-label="Close filters">
                                <X className="w-5 h-5" />
                            </SheetClose>
                        </div>
                    </SheetHeader>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        <HotelFiltersSidebar
                            filters={stagedFilters}
                            onFilterChange={setStagedFilters}
                            onReset={handleResetFilters}
                            onApply={handleApplyFilters}
                            hasPendingChanges={hasPendingChanges}
                            totalCount={hotels.length}
                            filteredCount={filteredHotels.length}
                            isDrawerMode={true}
                        />
                    </div>

                    {/* Sticky Bottom Actions (With safe-area inset & proper clearance) */}
                    <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur-md border-t border-slate-100 px-4 sm:px-5 py-3 sm:py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-2.5 sm:gap-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            disabled={stagedFiltersCount === 0}
                            className={`px-3.5 py-2.5 text-xs font-bold rounded-lg transition-colors border cursor-pointer ${stagedFiltersCount > 0
                                ? "text-slate-800 hover:text-slate-950 hover:bg-slate-100 border-slate-200"
                                : "text-slate-300 border-slate-100 cursor-not-allowed opacity-60"
                                }`}
                        >
                            Reset All
                        </button>
                        <button
                            type="button"
                            onClick={handleApplyFilters}
                            className={`flex-1 py-2.5 px-4 text-white text-xs sm:text-sm font-bold rounded-lg transition-all shadow-md active:scale-98 cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                                hasPendingChanges
                                    ? "bg-[#1E1B4B] hover:bg-[#312E81] ring-2 ring-indigo-300/50"
                                    : "bg-[#1E1B4B] hover:bg-[#312E81]"
                            }`}
                        >
                            <span>Show Stays</span>
                            {hasPendingChanges && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            )}
                        </button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
