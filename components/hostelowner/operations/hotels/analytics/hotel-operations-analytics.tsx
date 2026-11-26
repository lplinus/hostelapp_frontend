"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getLiveOperationsAnalytics } from "@/services/liveoperationsservices/liveoperations.service";
import type { LiveOperationsAnalytics } from "@/types/liveoperations.types";
import {
    TrendingUp,
    Users,
    BedDouble,
    DollarSign,
    Calendar,
    Download,
    FileSpreadsheet,
    FileText,
    ShieldAlert,
    Sparkles,
    CheckCircle2,
    RefreshCw,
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
import type { Hotel } from "@/types/hotel.types";

interface HotelReportsAnalyticsProps {
    hotels?: Hotel[];
}

export default function HotelReportsAnalytics({ hotels = [] }: HotelReportsAnalyticsProps) {
    const [dateRange, setDateRange] = useState("30d");

    const { data: analytics } = useQuery<LiveOperationsAnalytics>({
        queryKey: ["liveOperationsAnalytics", "hotel"],
        queryFn: () => getLiveOperationsAnalytics({ stream: "hotel" }),
    });

    const occ = analytics?.occupancy_rate_percent ?? 0;
    const adrVal = analytics?.average_daily_rate ?? 0;
    const mRev = analytics?.hotel_revenue ?? 0;

    // Metrics
    const metrics = {
        todaysArrivals: 0,
        todaysDepartures: 0,
        currentOccupancyRate: occ,
        todayRevenue: 0,
        monthlyRevenue: mRev,
        revPar: Math.round(adrVal * (occ / 100)),
        adr: adrVal,
    };

    const handleExport = (type: "csv" | "excel" | "frro") => {
        toast.success(`Generated ${type.toUpperCase()} Report! Download will start shortly.`);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* 1. Live Operations Daily KPI Cards */}
            <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pb-0.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Sparkles size={13} className="text-amber-500" />
                        Live Operations & Daily Metrics
                    </h3>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                        <Select value={dateRange} onValueChange={setDateRange}>
                            <SelectTrigger className="h-7.5 text-xs w-[125px] bg-background">
                                <SelectValue placeholder="Date Range" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="today">Today</SelectItem>
                                <SelectItem value="7d">Last 7 Days</SelectItem>
                                <SelectItem value="30d">Last 30 Days</SelectItem>
                                <SelectItem value="90d">This Quarter</SelectItem>
                            </SelectContent>
                        </Select>
                        <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                            Live Front-Desk Sync
                        </Badge>
                    </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                    <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5 min-w-0">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Today's Arrivals</p>
                                <p className="text-lg sm:text-xl font-bold tracking-tight text-[#312E81] dark:text-indigo-400 tabular-nums leading-none">
                                    {metrics.todaysArrivals} Guests
                                </p>
                                <p className="text-[10px] text-muted-foreground/80 truncate">2 pending check-in</p>
                            </div>
                            <div className="w-8 h-8 rounded-md bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                <Users size={15} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5 min-w-0">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Today's Departures</p>
                                <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                    {metrics.todaysDepartures} Rooms
                                </p>
                                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">1 checked out</p>
                            </div>
                            <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                                <Calendar size={15} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5 min-w-0">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Live Occupancy</p>
                                <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
                                    {metrics.currentOccupancyRate}%
                                </p>
                                <p className="text-[10px] text-muted-foreground/80 truncate">8 of 10 units booked</p>
                            </div>
                            <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                <BedDouble size={15} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5 min-w-0">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">RevPAR / ADR</p>
                                <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                                    ₹{metrics.revPar} <span className="text-xs font-normal text-muted-foreground">/ ₹{metrics.adr}</span>
                                </p>
                                <p className="text-[10px] text-muted-foreground/80 truncate">Per available room</p>
                            </div>
                            <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                                <TrendingUp size={15} />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* 2. Room Category Revenue Breakdown */}
            <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Room Category Revenue Performance
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs">
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold text-muted-foreground">Deluxe King Suites</span>
                            <div className="text-lg font-bold text-foreground tabular-nums">₹2,84,500</div>
                            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                                <div className="bg-[#312E81] h-full rounded-full" style={{ width: "65%" }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground">65% of total booking volume</span>
                        </div>
                    </Card>

                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs">
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold text-muted-foreground">Executive Business Suites</span>
                            <div className="text-lg font-bold text-foreground tabular-nums">₹1,95,000</div>
                            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                                <div className="bg-emerald-600 h-full rounded-full" style={{ width: "45%" }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground">High margin corporate ADR</span>
                        </div>
                    </Card>

                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs">
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold text-muted-foreground">Presidential Suite</span>
                            <div className="text-lg font-bold text-foreground tabular-nums">₹1,63,300</div>
                            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                                <div className="bg-amber-600 h-full rounded-full" style={{ width: "38%" }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground">Luxury VIP long stays</span>
                        </div>
                    </Card>
                </div>
            </div>

            {/* 3. Exportable Tax & Police/FRRO Reports */}
            <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Compliance & Exportable Reports
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <FileSpreadsheet size={16} className="text-emerald-600" />
                                <h4 className="text-xs font-bold text-foreground">Accounting & GST Ledger</h4>
                            </div>
                            <p className="text-[11px] text-muted-foreground">Itemized CSV of all guest tariffs, taxes, and transactions for CA filing.</p>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleExport("csv")}
                            className="w-full text-xs font-semibold gap-1.5"
                        >
                            <Download size={13} /> Export Excel / CSV
                        </Button>
                    </Card>

                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <FileText size={16} className="text-[#312E81] dark:text-indigo-400" />
                                <h4 className="text-xs font-bold text-foreground">Police / FRRO Guest Register</h4>
                            </div>
                            <p className="text-[11px] text-muted-foreground">Daily local law compliance register of Indian & Foreign guests with ID numbers.</p>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleExport("frro")}
                            className="w-full text-xs font-semibold gap-1.5"
                        >
                            <Download size={13} /> Export FRRO PDF
                        </Button>
                    </Card>

                    <Card className="border border-border/80 bg-card p-4 rounded-xl shadow-2xs flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <TrendingUp size={16} className="text-blue-600" />
                                <h4 className="text-xs font-bold text-foreground">Monthly Occupancy Report</h4>
                            </div>
                            <p className="text-[11px] text-muted-foreground">Monthly RevPAR, average length of stay (ALOS), and room performance.</p>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleExport("excel")}
                            className="w-full text-xs font-semibold gap-1.5"
                        >
                            <Download size={13} /> Export Monthly PDF
                        </Button>
                    </Card>
                </div>
            </div>
        </div>
    );
}
