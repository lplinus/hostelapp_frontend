"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
    DollarSign,
    Calendar,
    Sparkles,
    Utensils,
    Tag,
    Clock,
    Plus,
    CheckCircle2,
    Trash2,
    SlidersHorizontal,
    TrendingUp,
    BedDouble,
    ArrowRight,
    Search,
    Edit3,
    Hotel as HotelIcon,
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

interface HotelDynamicPricingProps {
    hotels?: Hotel[];
}

export default function HotelDynamicPricing({ hotels = [] }: HotelDynamicPricingProps) {
    const [searchQuery, setSearchQuery] = useState("");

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

    // 2. Meal Plans State
    const [mealPlans, setMealPlans] = useState<Array<{ id: string; code: string; name: string; surcharge: number; active: boolean; desc: string }>>([]);

    // 3. Seasonal Surge Rules
    const [surgeRules, setSurgeRules] = useState<Array<{ id: string; name: string; multiplier: string; dates: string; active: boolean }>>([]);

    // 4. Minimum Stay Rules
    const [minStayDays, setMinStayDays] = useState("1");
    const [weekendMinStay, setWeekendMinStay] = useState("2");

    // 5. Promotions / Coupons
    const [coupons, setCoupons] = useState<Array<{ code: string; discount: string; minNights: number; active: boolean; usageCount: number }>>([]);

    const [newCouponCode, setNewCouponCode] = useState("");
    const [newCouponDiscount, setNewCouponDiscount] = useState("");

    const handleAddCoupon = () => {
        if (!newCouponCode.trim() || !newCouponDiscount.trim()) {
            toast.error("Please enter a coupon code and discount percentage/amount.");
            return;
        }
        setCoupons((prev) => [
            ...prev,
            {
                code: newCouponCode.toUpperCase().trim(),
                discount: newCouponDiscount.trim(),
                minNights: 2,
                active: true,
                usageCount: 0,
            },
        ]);
        setNewCouponCode("");
        setNewCouponDiscount("");
        toast.success("New promotional coupon activated!");
    };

    const toggleMealPlan = (id: string) => {
        setMealPlans((prev) =>
            prev.map((mp) => (mp.id === id ? { ...mp, active: !mp.active } : mp))
        );
        toast.info("Rate plan configuration updated.");
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header / Intro */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Sparkles size={11} className="text-amber-500" />
                        <span>Dynamic Tariff Engine</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">Hotel Room Rates & Dynamic Tariffs</h2>
                    <p className="text-xs text-muted-foreground">
                        Configure meal plans (EP/CP/MAP), weekend surcharges, promo vouchers, and manage room category base tariffs.
                    </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                    <Button
                        asChild
                        size="sm"
                        className="h-8 text-xs font-semibold bg-[#312E81] text-white hover:bg-[#1E1B4B] gap-1.5 cursor-pointer"
                    >
                        <Link href="/hotel/rooms">
                            <span>Edit in Rooms & Units</span>
                            <ArrowRight size={13} />
                        </Link>
                    </Button>
                </div>
            </div>

            {/* 1. Meal Plans (EP / CP / MAP / AP) */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <Utensils size={14} className="text-[#312E81] dark:text-indigo-400" />
                        Meal Plans & Tariff Matrix
                    </h3>
                    <span className="text-[11px] text-muted-foreground">Automated guest package rates</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {mealPlans.map((mp) => (
                        <Card key={mp.id} className={cn("border transition-all shadow-2xs", mp.active ? "border-border/80 bg-card" : "opacity-60 bg-muted/40")}>
                            <CardContent className="p-3.5 flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-[10px] font-bold bg-[#312E81]/10 text-[#312E81] border-[#312E81]/30">
                                            {mp.code}
                                        </Badge>
                                        <span className="text-xs font-bold text-foreground">{mp.name}</span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground leading-snug">{mp.desc}</p>
                                    <div className="pt-1.5 text-xs font-semibold text-foreground">
                                        Surcharge: <span className="font-bold text-[#312E81] dark:text-indigo-400 tabular-nums">{mp.surcharge === 0 ? "Included in Base Rate" : `+ ₹${mp.surcharge} / guest / night`}</span>
                                    </div>
                                </div>
                                <Switch checked={mp.active} onCheckedChange={() => toggleMealPlan(mp.id)} />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

            {/* 2. Seasonal Dynamic Multipliers & MinLOS */}
            <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-[#312E81] dark:text-indigo-400" />
                    Seasonal Dynamic Multipliers & MinLOS
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {surgeRules.map((sr) => (
                        <Card key={sr.id} className="border border-border/80 bg-card shadow-2xs">
                            <CardContent className="p-3.5 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-foreground">{sr.name}</span>
                                    <Badge className="text-[10px] bg-emerald-600 text-white font-bold tabular-nums">
                                        {sr.multiplier}
                                    </Badge>
                                </div>
                                <p className="text-[11px] text-muted-foreground">{sr.dates}</p>
                                <div className="flex items-center justify-between pt-1 border-t text-[11px]">
                                    <span className="text-muted-foreground">Status</span>
                                    <span className={cn("font-bold", sr.active ? "text-emerald-600" : "text-muted-foreground")}>
                                        {sr.active ? "Active" : "Disabled"}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Min Stay Restrictions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <Card className="border border-border/80 bg-card shadow-2xs">
                        <CardContent className="p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-xs font-bold">Standard Min Length of Stay (MinLOS)</Label>
                                <p className="text-[11px] text-muted-foreground">Minimum consecutive nights for regular weekday bookings</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={1}
                                    max={7}
                                    value={minStayDays}
                                    onChange={(e) => setMinStayDays(e.target.value)}
                                    className="w-16 h-8 text-xs text-center font-bold tabular-nums"
                                />
                                <span className="text-[11px] text-muted-foreground">Night(s)</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/80 bg-card shadow-2xs">
                        <CardContent className="p-3.5 flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-xs font-bold">Weekend Minimum Stay</Label>
                                <p className="text-[11px] text-muted-foreground">Mandatory minimum nights for Friday/Saturday check-ins</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={1}
                                    max={7}
                                    value={weekendMinStay}
                                    onChange={(e) => setWeekendMinStay(e.target.value)}
                                    className="w-16 h-8 text-xs text-center font-bold tabular-nums"
                                />
                                <span className="text-[11px] text-muted-foreground">Night(s)</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* 3. Promotional Coupons & Discount Vouchers */}
            <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Tag size={14} className="text-[#312E81] dark:text-indigo-400" />
                    Promotional Discount Vouchers & Coupons
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    {coupons.map((c) => (
                        <div key={c.code} className="p-3.5 rounded-xl border border-dashed border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 flex flex-col justify-between gap-2 shadow-2xs">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-xs px-2.5 py-0.5 rounded bg-[#312E81] text-white tracking-wider">
                                    {c.code}
                                </span>
                                <Badge variant="secondary" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border-emerald-200">
                                    {c.discount}
                                </Badge>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                Min Stay: {c.minNights} nights • Used {c.usageCount} times
                            </div>
                        </div>
                    ))}
                </div>

                {/* Add New Coupon Bar */}
                <div className="flex flex-col sm:flex-row items-center gap-2 p-3 bg-muted/40 rounded-xl border">
                    <Input
                        placeholder="Coupon code (e.g. MONSOON20)..."
                        value={newCouponCode}
                        onChange={(e) => setNewCouponCode(e.target.value)}
                        className="h-8 text-xs uppercase font-semibold tracking-wider flex-1 bg-background"
                    />
                    <Input
                        placeholder="Discount (e.g. 20% OFF or ₹500 Flat)..."
                        value={newCouponDiscount}
                        onChange={(e) => setNewCouponDiscount(e.target.value)}
                        className="h-8 text-xs flex-1 bg-background"
                    />
                    <Button size="sm" onClick={handleAddCoupon} className="h-8 text-xs font-semibold gap-1 bg-[#312E81] text-white hover:bg-[#1E1B4B] w-full sm:w-auto cursor-pointer">
                        <Plus size={13} /> Add Coupon
                    </Button>
                </div>
            </div>

            {/* 4. Hotel Room Types & Tariffs Tabular Matrix */}
            <div className="bg-card border border-border/80 rounded-xl overflow-hidden shadow-2xs">
                <div className="p-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/30">
                    <div>
                        <h3 className="text-xs font-bold text-foreground">Hotel Room Types & Base Tariff Matrix</h3>
                        <p className="text-[10px] text-muted-foreground">
                            Standard room category pricing. Base rates and inventory allocations are configured in Rooms & Units.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="relative w-48 sm:w-60">
                            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Filter room type or category..."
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
                            <TableHead className="font-bold">Room Category & Bed</TableHead>
                            <TableHead className="font-bold">Weekday Rate</TableHead>
                            <TableHead className="font-bold">Weekend Rate</TableHead>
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
                                const weekendRate = parseFloat(
                                    rt.weekend_price_per_night || String(Math.round(baseRate * 1.2))
                                );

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
                                                <span className="font-bold text-foreground tabular-nums">
                                                    ₹{Math.round(baseRate).toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground block">/ night</span>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="space-y-0.5">
                                                <span className="font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                                                    ₹{Math.round(weekendRate).toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block">+20% Fri – Sun</span>
                                            </div>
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
        </div>
    );
}
