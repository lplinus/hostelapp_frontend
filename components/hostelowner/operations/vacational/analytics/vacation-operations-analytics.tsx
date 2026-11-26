"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getLiveOperationsAnalytics } from "@/services/liveoperationsservices/liveoperations.service";
import type { LiveOperationsAnalytics } from "@/types/liveoperations.types";
import {
    BarChart3,
    TrendingUp,
    Calendar,
    Users,
    DollarSign,
    Palmtree,
    Download,
    Percent,
    Sparkles,
    Filter,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsAnalyticsProps {
    rentals?: VacationRental[];
}

export default function VacationOperationsAnalytics({ rentals = [] }: VacationOperationsAnalyticsProps) {
    const [dateRange, setDateRange] = useState("30d");
    const [selectedRental, setSelectedRental] = useState("all");

    const { data: analytics } = useQuery<LiveOperationsAnalytics>({
        queryKey: ["liveOperationsAnalytics", "vacation_rental"],
        queryFn: () => getLiveOperationsAnalytics({ stream: "vacation_rental" }),
    });

    const totalRentals = rentals.length;
    const occupancy = analytics?.occupancy_rate_percent ?? 0;
    const alos = analytics?.average_length_of_stay ?? 0;
    const adr = analytics?.average_daily_rate ?? 0;
    const monthlyRev = analytics?.vacation_rental_revenue ?? 0;

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Bar: Context (Left) & Filters / Export (Straight Right Side) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60">
                        <BarChart3 size={12} />
                        <span>Vacation Rental Performance KPIs</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">
                        Revenue, Occupancy & Stay Length
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Monthly revenue tracking, average length of stay (ALOS), booking channels, and turnaround fee recovery.
                    </p>
                </div>

                {/* Straight Right Side Filters & Actions */}
                <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                    {/* Timeframe Filter */}
                    <Select value={dateRange} onValueChange={setDateRange}>
                        <SelectTrigger className="h-8 text-xs w-[130px] bg-background">
                            <SelectValue placeholder="Timeframe" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="7d">Last 7 Days</SelectItem>
                            <SelectItem value="30d">Last 30 Days</SelectItem>
                            <SelectItem value="90d">This Quarter</SelectItem>
                        </SelectContent>
                    </Select>

                    {/* Property Filter */}
                    <Select value={selectedRental} onValueChange={setSelectedRental}>
                        <SelectTrigger className="h-8 text-xs w-[150px] bg-background">
                            <SelectValue placeholder="All Properties" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Properties</SelectItem>
                            {rentals.map((r) => (
                                <SelectItem key={r.id} value={String(r.id)}>
                                    {r.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Badge variant="outline" className="hidden sm:inline-flex text-[11px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                        Live Sync
                    </Badge>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toast.success("Exporting performance analytics report...")}
                        className="h-8 text-xs font-semibold gap-1.5 rounded-md cursor-pointer"
                    >
                        <Download size={13} />
                        <span className="hidden sm:inline">Export PDF</span>
                    </Button>
                </div>
            </div>

            {/* KPI Cards Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Card className="p-4 border border-border/80 rounded-md shadow-2xs">
                    <span className="text-xs text-muted-foreground font-semibold">Average Occupancy</span>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-2xl font-extrabold text-foreground tracking-tight">{occupancy}%</span>
                        <span className="text-[11px] text-emerald-600 font-semibold">+8.4%</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Across {totalRentals} listed properties</p>
                </Card>

                <Card className="p-4 border border-border/80 rounded-md shadow-2xs">
                    <span className="text-xs text-muted-foreground font-semibold">Average Length of Stay</span>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-2xl font-extrabold text-foreground tracking-tight">{alos}</span>
                        <span className="text-xs font-semibold text-muted-foreground">Nights</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Higher weekend turnaround</p>
                </Card>

                <Card className="p-4 border border-border/80 rounded-md shadow-2xs">
                    <span className="text-xs text-muted-foreground font-semibold">Avg Daily Rate (ADR)</span>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-2xl font-extrabold text-foreground tracking-tight">₹{adr.toLocaleString("en-IN")}</span>
                        <span className="text-[11px] text-emerald-600 font-semibold">+5.1%</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Weighted across all villas</p>
                </Card>

                <Card className="p-4 border border-border/80 rounded-md shadow-2xs">
                    <span className="text-xs text-muted-foreground font-semibold">Total Monthly Revenue</span>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-2xl font-extrabold text-foreground tracking-tight">₹{monthlyRev.toLocaleString("en-IN")}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Live current month earnings</p>
                </Card>
            </div>

            {/* Performance by Property */}
            <Card className="border border-border/80 p-4 rounded-md shadow-2xs space-y-3">
                <h3 className="font-bold text-sm text-foreground">Occupancy & Revenue by Property</h3>
                <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-sm border bg-muted/20 space-y-1.5">
                        <div className="flex justify-between font-semibold">
                            <span>Sunset Cliff Ocean Villa</span>
                            <span className="font-bold text-emerald-700">₹94,500 (82% Booked)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: "82%" }} />
                        </div>
                    </div>

                    <div className="p-3 rounded-sm border bg-muted/20 space-y-1.5">
                        <div className="flex justify-between font-semibold">
                            <span>Palm Heritage Garden Cottage</span>
                            <span className="font-bold text-emerald-700">₹58,200 (71% Booked)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: "71%" }} />
                        </div>
                    </div>

                    <div className="p-3 rounded-sm border bg-muted/20 space-y-1.5">
                        <div className="flex justify-between font-semibold">
                            <span>The Indiranagar Penthouse Loft</span>
                            <span className="font-bold text-emerald-700">₹69,000 (76% Booked)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: "76%" }} />
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
}
