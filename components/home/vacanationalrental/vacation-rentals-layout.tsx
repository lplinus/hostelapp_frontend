"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import VacationRentalGrid from "./vacation-rental-grid";
import VacationRentalFiltersSidebar, { VacationRentalFilterState } from "./vacation-rental-filters-sidebar";
import VacationRentalAdBanner from "./vacanational_addbanner/vacation-rental-ad-banner";
import type { VacationRental } from "@/types/vacationrental.types";
import { getVacationRentals } from "@/services/vacanatinalrentalservices/vacationrental.service";
import { getVisitorSessionId, logVisitorActivity } from "@/services/leads.service";
import { useVisitorLocation } from "@/hooks/useVisitorLocation";
import {
    Search,
    X,
    Sparkles,
    Palmtree,
    Waves,
    Trees,
    Home,
    Building,
    SlidersHorizontal
} from "lucide-react";
import TouristPlacesMarquee from "@/components/home/tourist-places-marquee";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetClose,
} from "@/components/ui/sheet";

interface VacationRentalsLayoutProps {
    readonly rentals: readonly VacationRental[];
    readonly initialSearchId?: string;
}

const INITIAL_FILTERS: VacationRentalFilterState = {
    searchQuery: "",
    categories: [],
    maxPrice: 35000,
    minBedrooms: 0,
    instantBookOnly: false,
    petsAllowedOnly: false,
    superhostOnly: false,
    selectedAmenities: [],
};

const CATEGORY_TABS = [
    { key: "all", label: "All Properties", icon: Sparkles },
    { key: "villa", label: "Villas", icon: Palmtree },
    { key: "beach_house", label: "Beach Houses", icon: Waves },
    { key: "cabin", label: "Cabins", icon: Trees },
    { key: "farmhouse", label: "Farmhouses", icon: Home },
    { key: "penthouse", label: "Penthouses", icon: Building },
    { key: "cottage", label: "Cottages", icon: Home },
];

export default function VacationRentalsLayout({ rentals: initialRentals, initialSearchId }: VacationRentalsLayoutProps) {
    const { data: rentals = initialRentals as VacationRental[] } = useQuery({
        queryKey: ["publicVacationRentalsList"],
        queryFn: () => getVacationRentals({ search_id: initialSearchId }),
        initialData: initialRentals as VacationRental[],
        refetchOnWindowFocus: true,
        refetchOnMount: "always",
        refetchInterval: 5000,
        staleTime: 0,
    });
    const searchIdRef = useRef<string>(initialSearchId || `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    const [appliedFilters, setAppliedFilters] = useState<VacationRentalFilterState>(INITIAL_FILTERS);
    const [stagedFilters, setStagedFilters] = useState<VacationRentalFilterState>(INITIAL_FILTERS);
    const [searchInput, setSearchInput] = useState(appliedFilters.searchQuery);
    const [backendRentals, setBackendRentals] = useState<VacationRental[] | null>(null);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<string>("all");
    const { location: visitorLocation } = useVisitorLocation();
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
                const activeCategory = activeTab !== "all" ? activeTab : "";
                const selectedCats = appliedFilters.categories.length > 0 ? appliedFilters.categories.join(",") : activeCategory;
                if (selectedCats) {
                    params.category = selectedCats;
                }
                if (appliedFilters.maxPrice < 35000) {
                    params.max_price = appliedFilters.maxPrice;
                }
                if (appliedFilters.minBedrooms > 0) {
                    params.min_bedrooms = appliedFilters.minBedrooms;
                }
                if (appliedFilters.instantBookOnly) {
                    params.instant_book = true;
                }
                if (appliedFilters.petsAllowedOnly) {
                    params.allows_pets = true;
                }
                if (appliedFilters.superhostOnly) {
                    params.is_superhost = true;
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

                const res = await getVacationRentals(params);
                if (Array.isArray(res)) {
                    setBackendRentals(res);
                }

                logVisitorActivity({
                    event_type: appliedFilters.searchQuery.trim() ? "search" : "category_switch",
                    property_type: "vacation_rental",
                    category: activeTab,
                    search_id: searchIdRef.current,
                    search_query: appliedFilters.searchQuery.trim(),
                    filters_json: {
                        categories: appliedFilters.categories,
                        max_price: appliedFilters.maxPrice,
                        min_bedrooms: appliedFilters.minBedrooms,
                        instant_book: appliedFilters.instantBookOnly,
                        allows_pets: appliedFilters.petsAllowedOnly,
                        is_superhost: appliedFilters.superhostOnly,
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
    const finalRentals = backendRentals ?? rentals;

    const hasPendingChanges = useMemo(() => {
        return JSON.stringify(stagedFilters) !== JSON.stringify(appliedFilters);
    }, [stagedFilters, appliedFilters]);

    const activeFiltersCount = useMemo(() => {
        let count = 0;
        if (appliedFilters.categories.length > 0) count += appliedFilters.categories.length;
        if (appliedFilters.maxPrice < 35000) count += 1;
        if (appliedFilters.minBedrooms > 0) count += 1;
        if (appliedFilters.instantBookOnly) count += 1;
        if (appliedFilters.petsAllowedOnly) count += 1;
        if (appliedFilters.superhostOnly) count += 1;
        if (appliedFilters.selectedAmenities.length > 0) count += appliedFilters.selectedAmenities.length;
        if (appliedFilters.searchQuery.trim()) count += 1;
        return count;
    }, [appliedFilters]);

    const stagedFiltersCount = useMemo(() => {
        let count = 0;
        if (stagedFilters.categories.length > 0) count += stagedFilters.categories.length;
        if (stagedFilters.maxPrice < 35000) count += 1;
        if (stagedFilters.minBedrooms > 0) count += 1;
        if (stagedFilters.instantBookOnly) count += 1;
        if (stagedFilters.petsAllowedOnly) count += 1;
        if (stagedFilters.superhostOnly) count += 1;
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
        setBackendRentals(null);
    };

    return (
        <div className="min-h-screen bg-slate-50/70 pb-20 font-sans">
            {/* 1. HERO HEADER */}
            <section className="relative min-h-[390px] sm:min-h-[420px] md:min-h-[450px] pt-[84px] sm:pt-[92px] md:pt-[104px] pb-10 sm:pb-12 md:pb-14 flex items-center justify-center bg-[#0F172A] z-[5] overflow-hidden">
                {/* Background Image Scrim */}
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <Image
                        src="/images/hero-home-nature.webp"
                        alt="Vacation Rentals Hero"
                        fill
                        priority
                        quality={85}
                        sizes="100vw"
                        className="object-cover object-center scale-[1.01] transform transition-transform duration-1000 filter contrast-[1.04] saturate-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/65 via-[#0B1120]/30 to-[#0B1120]/80" />
                    <div className="absolute inset-0 bg-radial-[at_center] from-transparent via-transparent to-[#0B1120]/35 pointer-events-none" />
                </div>

                <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 py-2 md:py-3 text-center space-y-3.5 sm:space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-semibold backdrop-blur-md">
                        <Palmtree size={14} className="text-rose-400" />
                        <span>Curated Airbnb &amp; Boutique Escapes</span>
                    </div>

                    <h1 className="font-sans text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-medium text-white leading-[1.15] tracking-tight drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                        Private Villas, Cottages &amp; Beach Escapes
                    </h1>

                    <p className="font-sans max-w-xl mx-auto text-sm sm:text-base md:text-lg text-slate-100 font-normal leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.8)]">
                        Discover luxury waterfront estates, misty mountain cabins, and heritage havelis across India with verified hosts and instant booking.
                    </p>

                    {/* Integrated Quick Search Bar - Crisp rectangular modern design */}
                    <div className="w-full max-w-4xl mx-auto pt-3">
                        <div className="relative bg-white rounded-md shadow-xl p-1.5 flex items-center gap-2 border border-slate-300 focus-within:border-black focus-within:ring-1 focus-within:ring-black transition-all">
                            <div className="pl-3 text-slate-400 flex items-center">
                                <Search size={18} />
                            </div>
                            <input
                                type="text"
                                placeholder="Search by destination (Goa, Udaipur, Mumbai...), villa name or area..."
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        const trimmed = searchInput.trim();
                                        setStagedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                        setAppliedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                    }
                                }}
                                className="w-full text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent pr-2"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput("");
                                        setStagedFilters((prev) => ({ ...prev, searchQuery: "" }));
                                        setAppliedFilters((prev) => ({ ...prev, searchQuery: "" }));
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded"
                                >
                                    <X size={15} />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    const trimmed = searchInput.trim();
                                    setStagedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                    setAppliedFilters((prev) => ({ ...prev, searchQuery: trimmed }));
                                }}
                                className="px-5 py-2.5 rounded bg-[#1E1B4B] hover:bg-[#312E81] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0 shadow-sm"
                            >
                                Search
                            </button>
                        </div>

                        {/* Infinite Scrolling Tourist Places in India */}
                        <TouristPlacesMarquee
                            selectedPlace={searchInput}
                            onSelectPlace={(place) => {
                                setSearchInput(place);
                            }}
                        />
                    </div>
                </div>
            </section>

            {/* DYNAMIC TOP ROTATING AD BANNER (Location-Aware) */}
            <VacationRentalAdBanner
                activeCity={appliedFilters.searchQuery}
                searchId={searchIdRef.current}
            />

            {/* 2. CATEGORY PILLS BAR + STICKY MOBILE FILTER (Sticky at Top) */}
            <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="flex items-center justify-between gap-2.5 py-2.5 sm:py-3">
                        {/* Mobile Sticky Filter Button */}
                        <button
                            type="button"
                            onClick={() => setIsMobileFilterOpen(true)}
                            className="lg:hidden shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#1E1B4B] text-white shadow-xs hover:bg-[#312E81] active:scale-95 transition-all cursor-pointer"
                        >
                            <SlidersHorizontal size={13} className="text-rose-300" />
                            <span>Filters</span>
                            {activeFiltersCount > 0 && (
                                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                                    {activeFiltersCount}
                                </span>
                            )}
                        </button>

                        <div className="h-5 w-px bg-slate-200 lg:hidden shrink-0" />

                        {/* Category Tabs */}
                        <div className="flex-1 min-w-0 flex items-center justify-start md:justify-center gap-2 overflow-x-auto scrollbar-none no-scrollbar">
                            {CATEGORY_TABS.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        onClick={() => setActiveTab(tab.key)}
                                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${isActive
                                            ? "bg-rose-50 text-rose-700 border border-rose-300/90 shadow-2xs font-bold"
                                            : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border border-transparent"
                                            }`}
                                    >
                                        <Icon size={14} className={isActive ? "text-rose-600" : "text-slate-500"} />
                                        <span>{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. MAIN CONTENT: GRID + RIGHT-SIDE SIDEBAR */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
                <div className="flex items-start gap-8">
                    {/* Results Grid (Left Column - Flexible) */}
                    <div className="flex-1 min-w-0">
                        <VacationRentalGrid
                            rentals={finalRentals}
                            isFiltering={isFiltering}
                            onResetFilters={handleResetFilters}
                        />
                    </div>

                    {/* Desktop Sidebar (Right Column - 280px, Sticky & Self-Contained) */}
                    <div className="hidden lg:block w-[280px] shrink-0 sticky top-32 self-start">
                        <VacationRentalFiltersSidebar
                            filters={stagedFilters}
                            onFilterChange={setStagedFilters}
                            onResetFilters={handleResetFilters}
                            onApply={handleApplyFilters}
                            hasPendingChanges={hasPendingChanges}
                            totalCount={rentals.length}
                            filteredCount={finalRentals.length}
                        />
                    </div>
                </div>
            </main>

            {/* 4. OFF-CANVAS RIGHT-SIDE SLIDE-OVER DRAWER (Uniform with Hotels) */}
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
                    <SheetHeader className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-5 py-4 border-b border-slate-200 flex flex-row items-center justify-between space-y-0 shrink-0">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                                <SlidersHorizontal className="w-4 h-4 text-rose-600" />
                            </div>
                            <div>
                                <SheetTitle className="text-base font-extrabold text-slate-950 tracking-tight">
                                    Filter Vacation Rentals
                                </SheetTitle>
                                {stagedFiltersCount > 0 && (
                                    <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded-full shrink-0">
                                        {stagedFiltersCount} selected
                                    </span>
                                )}
                                <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                    {finalRentals.length} of {rentals.length} properties available
                                </p>
                            </div>
                        </div>
                        <SheetClose className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer" aria-label="Close filters">
                            <X className="w-5 h-5" />
                        </SheetClose>
                    </SheetHeader>

                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto px-5 py-5 overscroll-contain">
                        <VacationRentalFiltersSidebar
                            filters={stagedFilters}
                            onFilterChange={setStagedFilters}
                            onResetFilters={handleResetFilters}
                            onApply={handleApplyFilters}
                            hasPendingChanges={hasPendingChanges}
                            totalCount={rentals.length}
                            filteredCount={finalRentals.length}
                            isDrawerMode={true}
                        />
                    </div>

                    {/* Sticky Bottom Actions */}
                    <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur-md border-t border-slate-200 px-5 py-3.5 flex items-center gap-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            disabled={stagedFiltersCount === 0}
                            className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-colors border cursor-pointer ${
                                stagedFiltersCount > 0
                                    ? "text-slate-700 hover:text-slate-950 hover:bg-slate-100 border-slate-200"
                                    : "text-slate-300 border-slate-100 cursor-not-allowed opacity-60"
                            }`}
                        >
                            Reset All
                        </button>
                        <button
                            type="button"
                            onClick={handleApplyFilters}
                            className={`flex-1 py-2.5 px-4 text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-md active:scale-98 cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                                hasPendingChanges
                                    ? "bg-[#1E1B4B] hover:bg-[#312E81] ring-2 ring-rose-300/50"
                                    : "bg-[#1E1B4B] hover:bg-[#312E81]"
                            }`}
                        >
                            <span>Show Properties</span>
                            {hasPendingChanges && (
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                            )}
                        </button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
