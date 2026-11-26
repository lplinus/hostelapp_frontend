"use client";

import {
    Palmtree,
    BedDouble,
    Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardTopTabsProps {
    localTab: "properties" | "rooms" | "bookings";
    handleTabChange: (tab: "properties" | "rooms" | "bookings") => void;
    myRentalsCount: number;
    hostedBookingsCount: number;
}

export function DashboardTopTabs({
    localTab,
    handleTabChange,
}: DashboardTopTabsProps) {
    return (
        <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
            {/* 1. Vacation Properties */}
            <button
                type="button"
                onClick={() => handleTabChange("properties")}
                className={cn(
                    "px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap",
                    localTab === "properties"
                        ? "bg-primary text-primary-foreground dark:bg-indigo-600 shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
            >
                <Palmtree size={13} />
                <span className="sm:hidden">Rentals</span><span className="hidden sm:inline">Vacation Properties</span>
            </button>

            {/* 2. Rooms & Units */}
            <button
                type="button"
                onClick={() => handleTabChange("rooms")}
                className={cn(
                    "px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap",
                    localTab === "rooms"
                        ? "bg-primary text-primary-foreground dark:bg-indigo-600 shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
            >
                <BedDouble size={13} />
                <span className="sm:hidden">Rooms</span><span className="hidden sm:inline">Rooms &amp; Units</span>
            </button>

            {/* 3. Vacation Stays (Bookings) */}
            <button
                type="button"
                onClick={() => handleTabChange("bookings")}
                className={cn(
                    "px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap",
                    localTab === "bookings"
                        ? "bg-primary text-primary-foreground dark:bg-indigo-600 shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
            >
                <Calendar size={13} />
                <span className="sm:hidden">Bookings</span><span className="hidden sm:inline">Vacation Stays (Bookings)</span>
            </button>
        </div>
    );
}

