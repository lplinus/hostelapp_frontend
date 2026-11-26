"use client";

import { useState, useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getMyHotels } from "@/services/hotelservices/hotel.service";
import { getMyVacationRentals, getHostedVacationRentalBookings } from "@/services/vacanatinalrentalservices/vacationrental.service";
import { authApiClient } from "@/lib/api/auth-client";
import type { Hotel } from "@/types/hotel.types";
import type { VacationRental } from "@/types/vacationrental.types";

// Dedicated Hotel Operations Modules
import {
    HotelOperationsCalendar,
    HotelOperationsRates,
    HotelOperationsGuests,
    HotelOperationsHousekeeping,
    HotelOperationsBilling,
    HotelOperationsAnalytics,
} from "./hotels";

// Dedicated Vacation Rental Operations Modules
import {
    VacationOperationsCalendar,
    VacationOperationsRates,
    VacationOperationsGuests,
    VacationOperationsHousekeeping,
    VacationOperationsBilling,
    VacationOperationsAnalytics,
} from "./vacational";

import {
    CalendarDays,
    TrendingUp,
    Users,
    Sparkles,
    Receipt,
    BarChart3,
    Hotel as HotelIcon,
    Palmtree,
    Layers,
    RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type OperationTab =
    | "calendar"
    | "rates"
    | "guests"
    | "housekeeping"
    | "billing"
    | "analytics";

export type StreamFilter = "all" | "hotel" | "vacation_rental";

interface OperationsDashboardProps {
    op?: OperationTab;
}

export default function OperationsDashboard({ op }: OperationsDashboardProps = {}) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const streamParam = (searchParams.get("stream") as StreamFilter) || "all";
    const opParam = op || (searchParams.get("op") as OperationTab) || "calendar";

    const activeStream: StreamFilter = ["all", "hotel", "vacation_rental"].includes(streamParam)
        ? streamParam
        : "all";
    const activeOp: OperationTab = ["calendar", "rates", "guests", "housekeeping", "billing", "analytics"].includes(opParam)
        ? opParam
        : "calendar";

    const { data: hotels = [], isLoading: hotelsLoading, refetch: refetchHotels, isRefetching: isRefetchingHotels } = useQuery<Hotel[]>({
        queryKey: ["myHotelsOperations"],
        queryFn: () => getMyHotels(),
    });

    const { data: vacationRentals = [], isLoading: rentalsLoading, refetch: refetchRentals, isRefetching: isRefetchingRentals } = useQuery<VacationRental[]>({
        queryKey: ["myRentalsOperations"],
        queryFn: () => getMyVacationRentals(),
    });

    const { data: hotelBookings = [], refetch: refetchHotelBookings, isRefetching: isRefetchingHotelBookings } = useQuery<any[]>({
        queryKey: ["hostedHotelBookingsOperations"],
        queryFn: async () => {
            const data = await authApiClient.get<any>("/api/hotels/bookings/hosted-bookings/");
            if (Array.isArray(data)) return data;
            if (data && Array.isArray(data.results)) return data.results;
            return [];
        },
    });

    const { data: vacationBookings = [], refetch: refetchVacationBookings, isRefetching: isRefetchingVacationBookings } = useQuery<any[]>({
        queryKey: ["hostedVacationBookingsOperations"],
        queryFn: async () => {
            const data: any = await getHostedVacationRentalBookings();
            if (Array.isArray(data)) return data;
            if (data && Array.isArray(data.results)) return data.results;
            return [];
        },
    });

    const handleStreamChange = (stream: StreamFilter) => {
        const params = new URLSearchParams(searchParams.toString());
        if (stream === "all") {
            params.delete("stream");
        } else {
            params.set("stream", stream);
        }
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
    };

    const isRefreshing = isRefetchingHotels || isRefetchingRentals || isRefetchingHotelBookings || isRefetchingVacationBookings;
    const handleRefresh = () => {
        refetchHotels();
        refetchRentals();
        refetchHotelBookings();
        refetchVacationBookings();
    };

    const opMeta = useMemo(() => {
        switch (activeOp) {
            case "rates":
                return {
                    badge: "Dynamic Rates",
                    icon: TrendingUp,
                    title: "Dynamic Rates & Tariffs",
                    description: "Configure meal plans, weekend tariffs, seasonal surge multipliers, minimum stays, and fee policies.",
                };
            case "guests":
                return {
                    badge: "Front Desk CRM",
                    icon: Users,
                    title: "Front Desk & Guest CRM",
                    description: "Manage in-house staying guests, digital access codes, Aadhaar/Passport KYC badges, and room allocations.",
                };
            case "housekeeping":
                return {
                    badge: "Housekeeping",
                    icon: Sparkles,
                    title: "Housekeeping & Turnovers",
                    description: "Real-time room cleanliness tracking, property turnover sanitation, out-of-order blocks, and staff tickets.",
                };
            case "billing":
                return {
                    badge: "Billing & Folio",
                    icon: Receipt,
                    title: "Billing, Folio & Payouts",
                    description: "Generate itemized tax invoices with GST breakdown, security deposit holds/releases, and track platform payouts.",
                };
            case "analytics":
                return {
                    badge: "Reports & Analytics",
                    icon: BarChart3,
                    title: "Operations Reports & Analytics",
                    description: "Daily arrivals, departures, live occupancy %, RevPAR, ADR, length of stay, and exportable statements.",
                };
            case "calendar":
            default:
                return {
                    badge: "Calendar",
                    icon: CalendarDays,
                    title: "Live Operations Calendar",
                    description: "Visual timeline and tape chart with reservations, check-ins/outs, drag reassignments, and date blocking.",
                };
        }
    }, [activeOp]);

    const OpIcon = opMeta.icon;

    return (
        <div className="space-y-5">
            {/* Top Bar: Dedicated Dynamic Heading & Stream Switcher (All / Hotels / Vacation Rentals) */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3.5 bg-card border border-border/80 rounded-xl p-4 sm:p-4.5 shadow-2xs">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-[#312E81]/10 text-[#312E81] dark:bg-indigo-950/60 dark:text-indigo-300 border border-[#312E81]/20">
                        <OpIcon size={12} />
                        <span>{opMeta.badge}</span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                        {opMeta.title}
                    </h1>
                    <p className="text-xs text-muted-foreground">
                        {opMeta.description}
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap self-stretch sm:self-auto">
                    {/* Individual Stream Switching Buttons (No combined outer container) */}
                    <button
                        type="button"
                        onClick={() => handleStreamChange("all")}
                        className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border shadow-2xs",
                            activeStream === "all"
                                ? "bg-[#312E81] text-white border-[#312E81] shadow-xs"
                                : "bg-card text-muted-foreground hover:text-foreground border-border/80 hover:bg-muted/50"
                        )}
                    >
                        <Layers size={13} />
                        <span>All</span>
                        <span
                            className={cn(
                                "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                                activeStream === "all"
                                    ? "bg-white/20 text-white"
                                    : "bg-muted text-muted-foreground"
                            )}
                        >
                            {hotelBookings.length + vacationBookings.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleStreamChange("hotel")}
                        className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border shadow-2xs",
                            activeStream === "hotel"
                                ? "bg-[#312E81] text-white border-[#312E81] shadow-xs"
                                : "bg-card text-muted-foreground hover:text-foreground border-border/80 hover:bg-muted/50"
                        )}
                    >
                        <HotelIcon size={13} />
                        <span>Hotels</span>
                        <span
                            className={cn(
                                "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                                activeStream === "hotel"
                                    ? "bg-white/20 text-white"
                                    : "bg-muted text-muted-foreground"
                            )}
                        >
                            {hotelBookings.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleStreamChange("vacation_rental")}
                        className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border shadow-2xs",
                            activeStream === "vacation_rental"
                                ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                                : "bg-card text-muted-foreground hover:text-foreground border-border/80 hover:bg-muted/50"
                        )}
                    >
                        <Palmtree size={13} />
                        <span>Vacation Rentals</span>
                        <span
                            className={cn(
                                "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                                activeStream === "vacation_rental"
                                    ? "bg-white/20 text-white"
                                    : "bg-muted text-muted-foreground"
                            )}
                        >
                            {vacationBookings.length}
                        </span>
                    </button>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="gap-1.5 text-xs font-semibold rounded-lg h-8 px-3 cursor-pointer bg-card border-border/80 shadow-2xs"
                    >
                        <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
                        <span>Refresh</span>
                    </Button>
                </div>
            </div>

            {/* Active Operation Module View (Cleanly modularized under hotels/ and vacational/) */}
            <div className="space-y-8">
                {(activeStream === "hotel" || activeStream === "all") && (
                    <div className="space-y-4">
                        {activeStream === "all" && (
                            <div className="flex items-center gap-2 pb-2 border-b border-border/70">
                                <HotelIcon size={15} className="text-[#312E81] dark:text-indigo-400" />
                                <h2 className="text-sm font-bold tracking-tight text-foreground uppercase">
                                    Hotels Operations ({hotels.length} Properties)
                                </h2>
                            </div>
                        )}
                        {activeOp === "calendar" && <HotelOperationsCalendar hotels={hotels} />}
                        {activeOp === "rates" && <HotelOperationsRates hotels={hotels} />}
                        {activeOp === "guests" && <HotelOperationsGuests hotels={hotels} />}
                        {activeOp === "housekeeping" && <HotelOperationsHousekeeping hotels={hotels} />}
                        {activeOp === "billing" && <HotelOperationsBilling hotels={hotels} />}
                        {activeOp === "analytics" && <HotelOperationsAnalytics hotels={hotels} />}
                    </div>
                )}

                {(activeStream === "vacation_rental" || activeStream === "all") && (
                    <div className="space-y-4">
                        {activeStream === "all" && (
                            <div className="flex items-center gap-2 pb-2 border-b border-border/70 pt-2">
                                <Palmtree size={15} className="text-emerald-700 dark:text-emerald-400" />
                                <h2 className="text-sm font-bold tracking-tight text-foreground uppercase">
                                    Vacation Rentals Operations ({vacationRentals.length} Properties)
                                </h2>
                            </div>
                        )}
                        {activeOp === "calendar" && <VacationOperationsCalendar rentals={vacationRentals} />}
                        {activeOp === "rates" && <VacationOperationsRates rentals={vacationRentals} />}
                        {activeOp === "guests" && <VacationOperationsGuests rentals={vacationRentals} />}
                        {activeOp === "housekeeping" && <VacationOperationsHousekeeping rentals={vacationRentals} />}
                        {activeOp === "billing" && <VacationOperationsBilling rentals={vacationRentals} />}
                        {activeOp === "analytics" && <VacationOperationsAnalytics rentals={vacationRentals} />}
                    </div>
                )}
            </div>
        </div>
    );
}
