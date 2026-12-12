"use client";

import {
    Sparkles,
    Flame,
    TrendingUp,
    BookmarkCheck,
    Navigation,
    Award,
    Star,
    Clock,
    SlidersHorizontal,
    type LucideIcon,
} from "lucide-react";

export type HotelCategorySlug =
    | "all"
    | "popular"
    | "most-booked"
    | "trending"
    | "near-you"
    | "best"
    | "featured"
    | "new";

interface HotelTabItem {
    key: HotelCategorySlug;
    label: string;
    icon: LucideIcon;
}

const HOTEL_COLLECTION_TABS: readonly HotelTabItem[] = [
    { key: "all", label: "All Hotels", icon: Sparkles },
    { key: "near-you", label: "Near Me", icon: Navigation },
    { key: "popular", label: "Popular", icon: Flame },
    { key: "most-booked", label: "Most Booked", icon: BookmarkCheck },
    { key: "trending", label: "Trending", icon: TrendingUp },
    { key: "best", label: "Best Hotels", icon: Award },
    { key: "featured", label: "Featured", icon: Star },
    { key: "new", label: "New", icon: Clock },
];

interface HotelCategoryTabsBarProps {
    readonly activeTab: HotelCategorySlug;
    readonly onTabChange: (tab: HotelCategorySlug) => void;
    readonly activeFiltersCount: number;
    readonly onOpenMobileFilters: () => void;
}

export default function HotelCategoryTabsBar({
    activeTab,
    onTabChange,
    activeFiltersCount,
    onOpenMobileFilters,
}: HotelCategoryTabsBarProps) {
    return (
        <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <div className="flex items-center justify-between gap-2.5 py-2.5 sm:py-3">
                    {/* Mobile Sticky Filter Button */}
                    <button
                        type="button"
                        onClick={onOpenMobileFilters}
                        className="lg:hidden shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#1E1B4B] text-white shadow-xs hover:bg-[#312E81] active:scale-95 transition-all cursor-pointer"
                    >
                        <SlidersHorizontal size={13} className="text-indigo-300" />
                        <span>Filters</span>
                        {activeFiltersCount > 0 && (
                            <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                                {activeFiltersCount}
                            </span>
                        )}
                    </button>

                    <div className="h-5 w-px bg-slate-200 lg:hidden shrink-0" />

                    {/* Discovery Category Tabs */}
                    <div className="flex-1 min-w-0 flex items-center justify-start md:justify-center gap-2 overflow-x-auto scrollbar-none no-scrollbar">
                        {HOTEL_COLLECTION_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => onTabChange(tab.key)}
                                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                        isActive
                                            ? "bg-indigo-50 text-[#312E81] border border-indigo-300/90 shadow-2xs font-bold"
                                            : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border border-transparent"
                                    }`}
                                >
                                    <Icon size={14} className={isActive ? "text-[#312E81]" : "text-slate-500"} />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
