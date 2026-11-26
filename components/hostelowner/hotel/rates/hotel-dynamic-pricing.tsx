"use client";

import { useState } from "react";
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
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Hotel } from "@/types/hotel.types";

interface HotelDynamicPricingProps {
    hotels?: Hotel[];
}

export default function HotelDynamicPricing({ hotels = [] }: HotelDynamicPricingProps) {
    // 1. Meal Plans State
    const [mealPlans, setMealPlans] = useState([
        { id: "ep", code: "EP", name: "European Plan (Room Only)", surcharge: 0, active: true, desc: "Only room tariff without complimentary food" },
        { id: "cp", code: "CP", name: "Continental Plan (Bed & Breakfast)", surcharge: 450, active: true, desc: "Includes complimentary buffet breakfast for all adults" },
        { id: "map", code: "MAP", name: "Modified American Plan (Breakfast + Dinner)", surcharge: 1100, active: true, desc: "Includes breakfast and multi-course chef's dinner" },
        { id: "ap", code: "AP", name: "American Plan (All Meals Included)", surcharge: 1800, active: false, desc: "Includes all 3 meals (breakfast, lunch, dinner)" },
    ]);

    // 2. Seasonal Surge Rules
    const [surgeRules, setSurgeRules] = useState([
        { id: "1", name: "Weekend Surge (Fri - Sun)", multiplier: "+20%", dates: "Every Weekend", active: true },
        { id: "2", name: "New Year & Peak Holiday Surcharge", multiplier: "+45%", dates: "Dec 24 – Jan 02", active: true },
        { id: "3", name: "Summer Monsoon Special Discount", multiplier: "-15%", dates: "Jul 15 – Aug 30", active: false },
    ]);

    // 3. Minimum Stay Rules
    const [minStayDays, setMinStayDays] = useState("1");
    const [weekendMinStay, setWeekendMinStay] = useState("2");

    // 4. Promotions / Coupons
    const [coupons, setCoupons] = useState([
        { code: "EARLYBIRD15", discount: "15% OFF", minNights: 3, active: true, usageCount: 42 },
        { code: "WEEKENDRETREAT", discount: "₹1,000 Flat", minNights: 2, active: true, usageCount: 88 },
        { code: "LONGSTAY25", discount: "25% OFF", minNights: 7, active: true, usageCount: 19 },
    ]);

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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card p-4 sm:p-4.5 rounded-xl border border-border/80 shadow-2xs">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <Sparkles size={11} className="text-amber-500" />
                        <span>Dynamic Tariff Engine</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">Pricing, Rate Plans & Promotions</h2>
                    <p className="text-xs text-muted-foreground">
                        Configure meal plans (EP/CP/MAP), weekend tariffs, MinLOS rules, and guest discount vouchers.
                    </p>
                </div>
                <Button size="sm" onClick={() => toast.success("Rate rules saved successfully!")} className="h-8 text-xs font-semibold bg-[#312E81] text-white hover:bg-[#1E1B4B]">
                    Save Rate Rules
                </Button>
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
                                        Surcharge: <span className="font-bold text-[#312E81] dark:text-indigo-400">{mp.surcharge === 0 ? "Included in Base Rate" : `+ ₹${mp.surcharge} / guest / night`}</span>
                                    </div>
                                </div>
                                <Switch checked={mp.active} onCheckedChange={() => toggleMealPlan(mp.id)} />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

            {/* 2. Seasonal Surcharges & MinLOS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Seasonal Surge Rules */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-[#312E81] dark:text-indigo-400" />
                        Seasonal Multipliers & Surge Rates
                    </h3>
                    <div className="space-y-2">
                        {surgeRules.map((rule) => (
                            <div key={rule.id} className="p-3 rounded-lg border bg-card flex items-center justify-between text-xs shadow-2xs">
                                <div className="space-y-0.5">
                                    <div className="font-bold text-foreground">{rule.name}</div>
                                    <div className="text-[11px] text-muted-foreground">{rule.dates}</div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-extrabold text-[#312E81] dark:text-indigo-400 text-sm tabular-nums">
                                        {rule.multiplier}
                                    </span>
                                    <Switch checked={rule.active} onCheckedChange={() => {
                                        setSurgeRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, active: !r.active } : r));
                                        toast.info(`${rule.name} updated.`);
                                    }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Min Length of Stay (MinLOS) */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        <Clock size={14} className="text-[#312E81] dark:text-indigo-400" />
                        Stay Length Restrictions (MinLOS)
                    </h3>
                    <Card className="border border-border/80 bg-card shadow-2xs">
                        <CardContent className="p-4 space-y-4 text-xs">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <Label className="text-xs font-bold">Standard Weekday Min Stay</Label>
                                    <p className="text-[11px] text-muted-foreground">Minimum consecutive nights required (Mon–Thu)</p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Input
                                        type="number"
                                        min="1"
                                        max="30"
                                        value={minStayDays}
                                        onChange={(e) => setMinStayDays(e.target.value)}
                                        className="w-16 h-8 text-xs text-center font-bold"
                                    />
                                    <span className="text-[11px] text-muted-foreground">Night(s)</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-2 border-t">
                                <div>
                                    <Label className="text-xs font-bold">Weekend Peak Min Stay</Label>
                                    <p className="text-[11px] text-muted-foreground">Prevent 1-night orphan gaps over peak weekends (Fri–Sun)</p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Input
                                        type="number"
                                        min="1"
                                        max="7"
                                        value={weekendMinStay}
                                        onChange={(e) => setWeekendMinStay(e.target.value)}
                                        className="w-16 h-8 text-xs text-center font-bold"
                                    />
                                    <span className="text-[11px] text-muted-foreground">Night(s)</span>
                                </div>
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
                                <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[#312E81] text-white tracking-wider">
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
                        className="h-8 text-xs uppercase font-mono flex-1 bg-background"
                    />
                    <Input
                        placeholder="Discount (e.g. 20% OFF or ₹500 Flat)..."
                        value={newCouponDiscount}
                        onChange={(e) => setNewCouponDiscount(e.target.value)}
                        className="h-8 text-xs flex-1 bg-background"
                    />
                    <Button size="sm" onClick={handleAddCoupon} className="h-8 text-xs font-semibold gap-1 bg-[#312E81] text-white hover:bg-[#1E1B4B] w-full sm:w-auto">
                        <Plus size={13} /> Add Coupon
                    </Button>
                </div>
            </div>
        </div>
    );
}
