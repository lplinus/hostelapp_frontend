"use client";

import { useState } from "react";
import Link from "next/link";
import {
    TrendingUp,
    Palmtree,
    BedDouble,
    ArrowRight,
    Search,
    Edit3,
    DollarSign,
    Shield,
    Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsRatesProps {
    rentals?: VacationRental[];
}

export default function VacationOperationsRates({ rentals = [] }: VacationOperationsRatesProps) {
    const [searchQuery, setSearchQuery] = useState("");

    const displayedRentals: VacationRental[] = rentals;

    const filteredRentals = displayedRentals.filter((r) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            r.title.toLowerCase().includes(q) ||
            (r.category_display && r.category_display.toLowerCase().includes(q)) ||
            (r.address && r.address.toLowerCase().includes(q))
        );
    });

    const avgWeekday = Math.round(
        displayedRentals.reduce((sum, r) => sum + parseFloat(r.price_per_night || "0"), 0) /
            (displayedRentals.length || 1)
    );
    const avgWeekend = Math.round(
        displayedRentals.reduce(
            (sum, r) =>
                sum +
                parseFloat(r.weekend_price_per_night || String(parseFloat(r.price_per_night || "0") * 1.25)),
            0
        ) / (displayedRentals.length || 1)
    );

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60">
                        <TrendingUp size={12} />
                        <span>Vacation Seasonal Tariffs & Fees</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">
                        Property Pricing & Fee Policies
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Live tariff matrix across vacation properties. Base tariffs and inventory are configured under Rooms & Units.
                    </p>
                </div>

                <Button
                    asChild
                    size="sm"
                    className="h-8 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shrink-0 gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                    <Link href="/vacationrental/rooms">
                        <span>Edit in Rooms & Units</span>
                        <ArrowRight size={13} />
                    </Link>
                </Button>
            </div>

            {/* Top Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Listed Properties</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {displayedRentals.length}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Active villas</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <Palmtree size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Avg Weekday Tariff</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                ₹{avgWeekday.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Per night</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <DollarSign size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Avg Weekend Tariff</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                                ₹{avgWeekend.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-emerald-600 truncate">Weekend surge</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <TrendingUp size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Turnover Coverage</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                100%
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Fee protected</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
                            <Shield size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabular Tariff Matrix */}
            <div className="bg-card border border-border/80 rounded-xl overflow-hidden shadow-2xs">
                <div className="p-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/30">
                    <div>
                        <h3 className="text-xs font-bold text-foreground">Active Vacation Tariff & Fee Matrix</h3>
                        <p className="text-[10px] text-muted-foreground">
                            Base per-night rates, weekend markups, turnover cleaning fees, and security deposit mandates.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="relative w-48 sm:w-60">
                            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Filter villa or category..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 h-8 text-xs bg-background"
                            />
                        </div>
                    </div>
                </div>

                <Table>
                    <TableHeader className="bg-muted/50 text-[11px]">
                        <TableRow>
                            <TableHead className="font-bold">Villa / Property</TableHead>
                            <TableHead className="font-bold">Weekday Rate</TableHead>
                            <TableHead className="font-bold">Weekend Rate</TableHead>
                            <TableHead className="font-bold">Min Stay</TableHead>
                            <TableHead className="font-bold text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                        {filteredRentals.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-28 text-center text-muted-foreground">
                                    No vacation rentals found matching &ldquo;{searchQuery}&rdquo;.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredRentals.map((rental) => {
                                const baseRate = parseFloat(rental.price_per_night || "0");
                                const weekendRate = parseFloat(
                                    rental.weekend_price_per_night || String(Math.round(baseRate * 1.25))
                                );

                                return (
                                    <TableRow key={rental.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-foreground">{rental.title}</span>
                                                    <span className="text-[10px] px-1.5 py-0.2 font-bold rounded-xs bg-emerald-700 text-white uppercase tracking-wide">
                                                        {rental.category_display || rental.category || "Rental"}
                                                    </span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {rental.bedrooms || 1} Bed • {rental.bathrooms || 1} Bath • Max {rental.max_guests || 4} Guests • {rental.address || "India"}
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className="font-bold text-foreground tabular-nums">
                                                    ₹{Math.round(baseRate).toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground block">/ night</span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                                    ₹{Math.round(weekendRate).toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-emerald-600 block">Fri – Sun</span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground border-border/80">
                                                {rental.min_nights || 1} Night(s)
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="text-right">
                                            <Button
                                                asChild
                                                size="sm"
                                                variant="outline"
                                                className="h-7.5 text-xs px-2.5 font-semibold gap-1 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:bg-emerald-950/40 cursor-pointer"
                                            >
                                                <Link href="/vacationrental/rooms">
                                                    <Edit3 size={11} />
                                                    <span>Edit in Rooms</span>
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
