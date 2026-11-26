"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    Sparkles,
    Utensils,
    Tag,
    Plus,
    TrendingUp,
    ArrowRight,
    Search,
    Edit3,
    Check,
    RotateCcw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Hotel, HotelRoomType } from "@/types/hotel.types";
import {
    getLiveMealPlans,
    updateLiveMealPlan,
    getLiveSeasonalMultipliers,
    getLiveMinStayRules,
    saveLiveMinStayRule,
    getLivePromoCoupons,
    createLivePromoCoupon,
    updateDynamicPrice,
} from "@/services/liveoperationsservices/liveoperations.service";

interface HotelDynamicPricingProps {
    hotels?: Hotel[];
    viewMode?: "full" | "dashboard" | "table" | "coupons" | "settings";
}

export default function HotelDynamicPricing({ hotels = [], viewMode = "full" }: HotelDynamicPricingProps) {
    const queryClient = useQueryClient();
    const [searchQuery, setSearchQuery] = useState("");
    const [draftDynamicPrices, setDraftDynamicPrices] = useState<Record<number, string>>({});
    const [savingRoomId, setSavingRoomId] = useState<number | null>(null);

    // 1. Hotel Room Types State & Data
    const displayedRoomTypes: HotelRoomType[] = useMemo(() => {
        return hotels.flatMap((h) => h.room_types || []);
    }, [hotels]);

    const filteredRoomTypes = displayedRoomTypes.filter((rt) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            rt.name.toLowerCase().includes(q) ||
            (rt.category_display && rt.category_display.toLowerCase().includes(q)) ||
            (rt.bed_type && rt.bed_type.toLowerCase().includes(q))
        );
    });

    // 2. Meal Plans
    const { data: mealPlans = [] } = useQuery({
        queryKey: ["liveMealPlans"],
        queryFn: getLiveMealPlans,
    });

    const toggleMealPlanMutation = useMutation({
        mutationFn: ({ id, active }: { id: number | string; active: boolean }) =>
            updateLiveMealPlan(id, { active }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["liveMealPlans"] });
            toast.info("Rate plan configuration updated.");
        },
        onError: () => toast.error("Failed to update meal plan."),
    });

    // 3. Seasonal Surge Rules
    const { data: surgeRules = [] } = useQuery({
        queryKey: ["liveSeasonalMultipliers", "hotel"],
        queryFn: () => getLiveSeasonalMultipliers({ stream: "hotel" }),
    });

    // 4. Minimum Stay Rules
    const { data: minStayRules = [] } = useQuery({
        queryKey: ["liveMinStayRules", "hotel"],
        queryFn: () => getLiveMinStayRules({ stream: "hotel" }),
    });
    const activeMinStayRule = minStayRules[0];
    const [minStayDays, setMinStayDays] = useState("1");
    const [weekendMinStay, setWeekendMinStay] = useState("2");

    useEffect(() => {
        if (activeMinStayRule) {
            setMinStayDays(String(activeMinStayRule.standard_min_nights ?? 1));
            setWeekendMinStay(String(activeMinStayRule.weekend_min_nights ?? 2));
        }
    }, [activeMinStayRule]);

    const saveMinStayMutation = useMutation({
        mutationFn: (payload: { standard_min_nights: number; weekend_min_nights: number }) =>
            saveLiveMinStayRule(activeMinStayRule?.id ?? null, {
                stream: "hotel",
                ...payload,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["liveMinStayRules", "hotel"] });
            toast.success("Minimum stay rule saved.");
        },
        onError: () => toast.error("Failed to save minimum stay rule."),
    });

    // 5. Promotions / Coupons
    const { data: coupons = [] } = useQuery({
        queryKey: ["livePromoCoupons", "hotel"],
        queryFn: () => getLivePromoCoupons({ stream: "hotel" }),
    });

    const [newCouponCode, setNewCouponCode] = useState("");
    const [newCouponDiscount, setNewCouponDiscount] = useState("");

    const createCouponMutation = useMutation({
        mutationFn: (payload: { code: string; discount: string; min_nights: number }) =>
            createLivePromoCoupon({ stream: "hotel", active: true, ...payload }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["livePromoCoupons", "hotel"] });
            setNewCouponCode("");
            setNewCouponDiscount("");
            toast.success("New promotional coupon activated!");
        },
        onError: () => toast.error("Failed to create promotional coupon."),
    });

    const handleAddCoupon = () => {
        if (!newCouponCode.trim() || !newCouponDiscount.trim()) {
            toast.error("Please enter a coupon code and discount percentage/amount.");
            return;
        }
        createCouponMutation.mutate({
            code: newCouponCode.toUpperCase().trim(),
            discount: newCouponDiscount.trim(),
            min_nights: Number(minStayDays) || 1,
        });
    };

    // 6. Dynamic Price Updates
    const handleSaveDynamicPrice = async (rt: HotelRoomType, resetToBase = false) => {
        const rawValue = resetToBase ? null : draftDynamicPrices[rt.id];
        if (!resetToBase && (rawValue === undefined || rawValue === null || rawValue.trim() === "")) {
            toast.error("Enter a dynamic price or click Reset to use base price.");
            return;
        }
        if (!resetToBase && Number(rawValue) < 0) {
            toast.error("Dynamic price cannot be negative.");
            return;
        }

        setSavingRoomId(rt.id);
        try {
            await updateDynamicPrice({
                stream: "hotel",
                item_id: rt.id,
                dynamic_price_per_night: resetToBase ? null : Number(rawValue),
            });
            await queryClient.invalidateQueries({ queryKey: ["myHotelsOperations"] });
            setDraftDynamicPrices((prev) => {
                const next = { ...prev };
                delete next[rt.id];
                return next;
            });
            toast.success(
                resetToBase
                    ? `${rt.name} reverted to base price.`
                    : `Dynamic price updated for ${rt.name}.`
            );
        } catch {
            toast.error("Failed to update dynamic price.");
        } finally {
            setSavingRoomId(null);
        }
    };

    const handleApplyMultiplierToAll = async (multiplierStr: string) => {
        const parsed = parseFloat(multiplierStr.replace(/[^0-9.]/g, ""));
        if (!parsed || parsed <= 0) {
            toast.error("Invalid multiplier value.");
            return;
        }
        try {
            await updateDynamicPrice({ stream: "hotel", multiplier: parsed });
            await queryClient.invalidateQueries({ queryKey: ["myHotelsOperations"] });
            setDraftDynamicPrices({});
            toast.success(`Applied ${parsed}x multiplier to all hotel room dynamic prices.`);
        } catch {
            toast.error("Failed to apply multiplier.");
        }
    };

    const dynamicActiveCount = displayedRoomTypes.filter(
        (rt) => rt.dynamic_price_per_night !== null && rt.dynamic_price_per_night !== undefined
    ).length;

    const avgActiveRate = Math.round(
        displayedRoomTypes.reduce(
            (sum, rt) =>
                sum + parseFloat(String(rt.dynamic_price_per_night ?? rt.base_price_per_night ?? rt.price_per_night ?? "0")),
            0
        ) / (displayedRoomTypes.length || 1)
    );

    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            {viewMode === "full" && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card border border-border/80 rounded-lg p-4 shadow-2xs">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                        <Sparkles size={11} className="text-amber-500" />
                        <span>Dynamic Tariff Engine</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                        Hotel Room Rates & Dynamic Tariffs
                    </h2>
                    <p className="text-xs text-muted-foreground">
                        Manage live dynamic room prices, minimum stay restrictions, and promotional vouchers from one place.
                    </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs font-semibold rounded-md border-border/80 bg-background hover:bg-muted text-foreground gap-1.5 cursor-pointer"
                    >
                        <Link href="/hotel/rooms">
                            <span>Edit in Rooms & Units</span>
                            <ArrowRight size={13} />
                        </Link>
                    </Button>
                </div>
            </div>
            )}

            {(viewMode === "full" || viewMode === "dashboard") && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Room Categories
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {displayedRoomTypes.length}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Active room types</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-[#312E81]/10 text-[#312E81] dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Sparkles size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Dynamic Overrides
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {dynamicActiveCount}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                                {dynamicActiveCount > 0 ? "Live rates active" : "Using base rates"}
                            </p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <TrendingUp size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Avg Active Rate
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                ₹{avgActiveRate.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Per night</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <TrendingUp size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Min Stay Policy
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {minStayDays}N / {weekendMinStay}N
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">Weekday / Weekend</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <Tag size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>
            )}

            {(viewMode === "full" || viewMode === "settings") && (
            <>
            {/* 1. Meal Plans (when configured) */}
            {mealPlans.length > 0 && (
                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                                <Utensils size={13} className="text-[#312E81] dark:text-indigo-400" />
                                Meal Plans & Package Surcharges
                            </h3>
                            <span className="text-[11px] text-muted-foreground">Automated guest package rates</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {mealPlans.map((mp) => (
                                <div
                                    key={mp.id}
                                    className={cn(
                                        "p-3 rounded-md border flex items-start justify-between gap-3 transition-all",
                                        mp.active ? "border-border/80 bg-background" : "opacity-60 bg-muted/40 border-border/50"
                                    )}
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-[10px] font-bold bg-[#312E81]/10 text-[#312E81] border-[#312E81]/30">
                                                {mp.code}
                                            </Badge>
                                            <span className="text-xs font-bold text-foreground">{mp.name}</span>
                                        </div>
                                        <p className="text-[11px] text-muted-foreground leading-snug">{mp.desc}</p>
                                        <div className="pt-1 text-xs font-semibold text-foreground">
                                            Surcharge:{" "}
                                            <span className="font-bold text-[#312E81] dark:text-indigo-400 tabular-nums">
                                                {Number(mp.surcharge) === 0 ? "Included in Base Rate" : `+ ₹${mp.surcharge} / guest / night`}
                                            </span>
                                        </div>
                                    </div>
                                    <Switch
                                        checked={mp.active}
                                        onCheckedChange={(checked) =>
                                            toggleMealPlanMutation.mutate({ id: mp.id, active: checked })
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* 2. Seasonal Multipliers (when configured) */}
            {surgeRules.length > 0 && (
                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-4 space-y-3">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                            <TrendingUp size={13} className="text-[#312E81] dark:text-indigo-400" />
                            Seasonal Dynamic Multipliers
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {surgeRules.map((sr) => (
                                <div key={sr.id} className="p-3 rounded-md border border-border/80 bg-background space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-foreground">{sr.name}</span>
                                        <Badge variant="outline" className="text-[10px] font-bold tabular-nums">
                                            {sr.multiplier}
                                        </Badge>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">{sr.dates}</p>
                                    <div className="flex items-center justify-between pt-1.5 border-t border-border/60 text-[11px]">
                                        <span className={cn("font-semibold", sr.active ? "text-emerald-600" : "text-muted-foreground")}>
                                            {sr.active ? "Active" : "Disabled"}
                                        </span>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleApplyMultiplierToAll(sr.multiplier)}
                                            className="h-6 px-2 text-[10px] font-semibold rounded-md border-border/80 cursor-pointer"
                                        >
                                            Apply to Rooms
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
            </>
            )}

            {/* 3. Rules & Promotions */}
            <div className={cn("grid grid-cols-1 gap-4", viewMode === "full" && "lg:grid-cols-2")}>
                {/* Left: Min Stay Restrictions */}
                {(viewMode === "full" || viewMode === "settings") && (
                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                    Minimum Length of Stay (MinLOS)
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    Auto-saves when you update weekday or weekend nights
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-3 p-2.5 rounded-md border border-border/60 bg-background">
                                <div className="space-y-0.5">
                                    <Label className="text-xs font-semibold text-foreground">Standard Weekday Stay</Label>
                                    <p className="text-[11px] text-muted-foreground">Minimum nights for regular bookings</p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={7}
                                        value={minStayDays}
                                        onChange={(e) => setMinStayDays(e.target.value)}
                                        onBlur={() =>
                                            saveMinStayMutation.mutate({
                                                standard_min_nights: Number(minStayDays) || 1,
                                                weekend_min_nights: Number(weekendMinStay) || 2,
                                            })
                                        }
                                        className="w-14 h-8 text-xs text-center font-semibold rounded-md border-border/80 bg-card tabular-nums shadow-none"
                                    />
                                    <span className="text-[11px] text-muted-foreground">Nights</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 p-2.5 rounded-md border border-border/60 bg-background">
                                <div className="space-y-0.5">
                                    <Label className="text-xs font-semibold text-foreground">Weekend Stay (Fri – Sun)</Label>
                                    <p className="text-[11px] text-muted-foreground">Mandatory minimum nights on weekends</p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <Input
                                        type="number"
                                        min={1}
                                        max={7}
                                        value={weekendMinStay}
                                        onChange={(e) => setWeekendMinStay(e.target.value)}
                                        onBlur={() =>
                                            saveMinStayMutation.mutate({
                                                standard_min_nights: Number(minStayDays) || 1,
                                                weekend_min_nights: Number(weekendMinStay) || 2,
                                            })
                                        }
                                        className="w-14 h-8 text-xs text-center font-semibold rounded-md border-border/80 bg-card tabular-nums shadow-none"
                                    />
                                    <span className="text-[11px] text-muted-foreground">Nights</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                )}

                {/* Right: Promotional Coupons & Discount Vouchers */}
                {(viewMode === "full" || viewMode === "coupons") && (
                <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                    <CardContent className="p-4 space-y-3 flex flex-col justify-between h-full">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                                        <Tag size={12} className="text-[#312E81] dark:text-indigo-400" />
                                        Promotional Coupons & Vouchers
                                    </h3>
                                    <p className="text-[11px] text-muted-foreground">
                                        Create instant discount codes for direct guest bookings
                                    </p>
                                </div>
                                <Badge variant="outline" className="text-[10px] font-semibold">
                                    {coupons.length} Active
                                </Badge>
                            </div>

                            {coupons.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {coupons.map((c) => (
                                        <div
                                            key={c.code}
                                            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-border/80 bg-background text-xs"
                                        >
                                            <span className="font-bold tracking-wider text-foreground">{c.code}</span>
                                            <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border-emerald-200">
                                                {c.discount}
                                            </Badge>
                                            <span className="text-[10px] text-muted-foreground">
                                                {c.min_nights}N+ • {c.usage_count} used
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-[11px] text-muted-foreground py-2">
                                    No active promo coupons yet. Add one below to boost direct bookings.
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-border/60">
                            <Input
                                placeholder="Code (e.g. MONSOON20)"
                                value={newCouponCode}
                                onChange={(e) => setNewCouponCode(e.target.value)}
                                className="h-8 text-xs uppercase font-semibold tracking-wider flex-1 rounded-md border-border/80 bg-background shadow-none"
                            />
                            <Input
                                placeholder="Discount (e.g. 20% OFF)"
                                value={newCouponDiscount}
                                onChange={(e) => setNewCouponDiscount(e.target.value)}
                                className="h-8 text-xs flex-1 rounded-md border-border/80 bg-background shadow-none"
                            />
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleAddCoupon}
                                disabled={createCouponMutation.isPending}
                                className="h-8 px-3 text-xs font-semibold gap-1 rounded-md border-border/80 bg-background hover:bg-muted text-foreground w-full sm:w-auto cursor-pointer shadow-none"
                            >
                                <Plus size={13} /> Add Coupon
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                )}
            </div>
            {(viewMode === "full" || viewMode === "table") && (
            <div className="bg-card border border-border/80 rounded-lg overflow-hidden shadow-2xs">
                <div className="p-4 border-b border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/25">
                    <div className="space-y-0.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                            Hotel Room Types & Dynamic Tariff Matrix
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                            Enter a new dynamic nightly rate and click the check icon to publish it live without changing your base rate.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="relative w-48 sm:w-64">
                            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Filter room type or category..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 h-8 text-xs rounded-md border-border/80 bg-background shadow-none"
                            />
                        </div>
                    </div>
                </div>

                <Table>
                    <TableHeader className="bg-muted/50 text-[11px]">
                        <TableRow>
                            <TableHead className="font-bold">Room Category & Bed</TableHead>
                            <TableHead className="font-bold">Base Rate</TableHead>
                            <TableHead className="font-bold">Dynamic Price (Live)</TableHead>
                            <TableHead className="font-bold">Occupancy</TableHead>
                            <TableHead className="font-bold">Inventory</TableHead>
                            <TableHead className="font-bold">Breakfast Plan</TableHead>
                            <TableHead className="font-bold text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                        {filteredRoomTypes.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                                    No hotel room types found matching &ldquo;{searchQuery}&rdquo;.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredRoomTypes.map((rt) => {
                                const baseRate = parseFloat(rt.base_price_per_night || rt.price_per_night || "0");
                                const hasDynamic = rt.dynamic_price_per_night !== null && rt.dynamic_price_per_night !== undefined;
                                const activeRate = hasDynamic ? parseFloat(String(rt.dynamic_price_per_night)) : baseRate;
                                const draftVal = draftDynamicPrices[rt.id] ?? "";
                                const isSaving = savingRoomId === rt.id;

                                return (
                                    <TableRow key={rt.id} className="hover:bg-muted/30 transition-colors">
                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-foreground">{rt.name}</span>
                                                    <span className="text-[10px] px-1.5 py-0.2 font-bold rounded-xs bg-[#312E81] text-white uppercase tracking-wide">
                                                        {rt.category_display || rt.room_category || "Suite"}
                                                    </span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    {rt.bed_type || "King Bed"} • {rt.features || "AC, WiFi"}
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className={cn("font-bold tabular-nums", hasDynamic ? "text-muted-foreground line-through" : "text-foreground")}>
                                                    ₹{Math.round(baseRate).toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground block">/ night</span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="flex items-center gap-1.5">
                                                <div className="relative w-24">
                                                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground font-medium">₹</span>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        value={draftVal}
                                                        onChange={(e) =>
                                                            setDraftDynamicPrices((prev) => ({
                                                                ...prev,
                                                                [rt.id]: e.target.value,
                                                            }))
                                                        }
                                                        className="h-8 pl-6 pr-2 text-xs font-medium rounded-md border border-border/80 bg-background tabular-nums shadow-none"
                                                    />
                                                </div>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={isSaving}
                                                    onClick={() => handleSaveDynamicPrice(rt, false)}
                                                    className="h-8 w-8 p-0 rounded-md border-border/80 bg-background hover:bg-muted text-foreground cursor-pointer shadow-none"
                                                    title="Save Dynamic Price"
                                                >
                                                    <Check size={13} />
                                                </Button>
                                                {hasDynamic && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        disabled={isSaving}
                                                        onClick={() => handleSaveDynamicPrice(rt, true)}
                                                        className="h-7.5 px-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                                                        title="Reset to Base Price"
                                                    >
                                                        <RotateCcw size={12} />
                                                    </Button>
                                                )}
                                            </div>
                                            {hasDynamic && (
                                                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 block mt-0.5">
                                                    Live: ₹{Math.round(activeRate).toLocaleString("en-IN")} / night
                                                </span>
                                            )}
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className="font-semibold text-foreground tabular-nums">
                                                    {rt.max_adults || 2} Adults
                                                </span>
                                                <span className="text-[10px] text-muted-foreground block">
                                                    {rt.max_children ? `+${rt.max_children} Child` : "Adults only"}
                                                </span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className="font-semibold text-foreground tabular-nums">
                                                    {rt.total_rooms || 10} Units
                                                </span>
                                                <span className="text-[10px] text-emerald-600 block">
                                                    {rt.rooms_available ?? 8} Available
                                                </span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "text-[10px] font-semibold",
                                                    rt.includes_breakfast
                                                        ? "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200"
                                                        : "text-muted-foreground border-border/80"
                                                )}
                                            >
                                                {rt.includes_breakfast ? "Buffet Included" : "Room Only (EP)"}
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="text-right">
                                            <Button
                                                asChild
                                                size="sm"
                                                variant="outline"
                                                className="h-7.5 text-xs px-2.5 font-semibold gap-1 hover:bg-indigo-50 hover:text-indigo-900 dark:hover:bg-indigo-950/40 cursor-pointer"
                                            >
                                                <Link href="/hotel/rooms">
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
            )}
        </div>
    );
}
