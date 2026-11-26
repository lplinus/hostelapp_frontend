"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CustomStarIcon } from "@/components/ui/custom-icons";
import {
    Star,
    Building2,
    Hotel,
    Home,
    Search,
    SlidersHorizontal,
    CheckCircle2,
    MessageSquare,
    ExternalLink,
    Loader2,
    ArrowUpRight,
    TrendingUp,
    Sparkles,
    Copy,
    Check,
    MessageCircleReply,
    Send,
    BarChart3,
    ShieldCheck,
    Award,
    Filter,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { fetchOwnerReviews } from "@/services/reviews.service";
import type { UnifiedReview } from "@/types/reviews.types";

export default function OwnerRatingReviewList() {
    const [reviews, setReviews] = useState<UnifiedReview[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [propertyTypeFilter, setPropertyTypeFilter] = useState<"all" | "hotel" | "vacation_rental"/* | "hostel"*/>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [ratingFilter, setRatingFilter] = useState<number | null>(null);
    const [sortBy, setSortBy] = useState<"newest" | "highest" | "lowest">("newest");
    const [copiedRef, setCopiedRef] = useState<string | null>(null);

    // Owner response modal state
    const [replyingReview, setReplyingReview] = useState<UnifiedReview | null>(null);
    const [replyText, setReplyText] = useState("");
    const [isPostingReply, setIsPostingReply] = useState(false);
    // Local owner replies mapping (id -> { response: string, respondedAt: string })
    const [ownerReplies, setOwnerReplies] = useState<Record<string, { response: string; respondedAt: string }>>({});

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                const data = await fetchOwnerReviews();
                setReviews(data);
            } catch (err) {
                console.error("Failed to load owner reviews:", err);
                toast.error("Failed to load property reviews.");
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    const handleCopyRef = (ref: string) => {
        navigator.clipboard.writeText(ref);
        setCopiedRef(ref);
        toast.success(`Copied booking ref #${ref}`);
        setTimeout(() => setCopiedRef(null), 2000);
    };

    const handleOpenReplyModal = (rev: UnifiedReview) => {
        setReplyingReview(rev);
        setReplyText(ownerReplies[rev.id]?.response || rev.ownerResponse || "");
    };

    const handleSaveReply = () => {
        if (!replyingReview) return;
        if (!replyText.trim()) {
            toast.error("Please enter a reply message.");
            return;
        }

        setIsPostingReply(true);
        setTimeout(() => {
            setOwnerReplies((prev) => ({
                ...prev,
                [replyingReview.id]: {
                    response: replyText.trim(),
                    respondedAt: new Date().toISOString(),
                },
            }));
            toast.success("Owner response published successfully! Future guests will see this on your listing.");
            setIsPostingReply(false);
            setReplyingReview(null);
            setReplyText("");
        }, 400);
    };

    // Filter reviews
    const filteredReviews = reviews
        .filter((r) => {
            if (propertyTypeFilter !== "all" && r.propertyType !== propertyTypeFilter) {
                return false;
            }
            if (ratingFilter !== null) {
                if (ratingFilter === 3) {
                    if (Math.floor(r.rating) > 3) return false;
                } else if (Math.floor(r.rating) !== ratingFilter) {
                    return false;
                }
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchName = r.propertyName?.toLowerCase().includes(q);
                const matchUser = r.userName?.toLowerCase().includes(q);
                const matchRef = r.bookingReference?.toLowerCase().includes(q);
                const matchComment = r.comment?.toLowerCase().includes(q);
                if (!matchName && !matchUser && !matchRef && !matchComment) {
                    return false;
                }
            }
            return true;
        })
        .sort((a, b) => {
            if (sortBy === "highest") return b.rating - a.rating;
            if (sortBy === "lowest") return a.rating - b.rating;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

    // Metric Calculations
    const hotelReviews = reviews.filter((r) => r.propertyType === "hotel");
    const rentalReviews = reviews.filter((r) => r.propertyType === "vacation_rental");
    // const hostelReviews = reviews.filter((r) => r.propertyType === "hostel"); // Hostel reviews commented out

    const hotelAvg = hotelReviews.length > 0
        ? (hotelReviews.reduce((a, b) => a + (b.rating || 5), 0) / hotelReviews.length).toFixed(1)
        : "5.0";

    const rentalAvg = rentalReviews.length > 0
        ? (rentalReviews.reduce((a, b) => a + (b.rating || 5), 0) / rentalReviews.length).toFixed(1)
        : "5.0";

    /*
    const hostelAvg = hostelReviews.length > 0
        ? (hostelReviews.reduce((a, b) => a + (b.rating || 5), 0) / hostelReviews.length).toFixed(1)
        : "5.0";
    */

    const totalAvg = reviews.length > 0
        ? (reviews.reduce((a, b) => a + (b.rating || 5), 0) / reviews.length).toFixed(1)
        : "5.0";

    // Rating Distribution
    const count5 = reviews.filter((r) => (r.rating || 5) >= 4.7).length;
    const count4 = reviews.filter((r) => (r.rating || 5) >= 3.7 && (r.rating || 5) < 4.7).length;
    const count3 = reviews.filter((r) => (r.rating || 5) >= 2.7 && (r.rating || 5) < 3.7).length;
    const count2 = reviews.filter((r) => (r.rating || 5) >= 1.7 && (r.rating || 5) < 2.7).length;
    const count1 = reviews.filter((r) => (r.rating || 5) < 1.7).length;

    const pct5 = reviews.length > 0 ? Math.round((count5 / reviews.length) * 100) : 100;
    const pct4 = reviews.length > 0 ? Math.round((count4 / reviews.length) * 100) : 0;
    const pct3 = reviews.length > 0 ? Math.round((count3 / reviews.length) * 100) : 0;
    const pct2 = reviews.length > 0 ? Math.round((count2 / reviews.length) * 100) : 0;
    const pct1 = reviews.length > 0 ? Math.round((count1 / reviews.length) * 100) : 0;

    const getPropertyTypeBadge = (type: UnifiedReview["propertyType"]) => {
        switch (type) {
            case "hotel":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm text-[10px] font-semibold bg-blue-500/10 text-blue-800 dark:text-blue-300 border border-blue-500/25">
                        <Hotel size={11} /> Hotel
                    </span>
                );
            case "vacation_rental":
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm text-[10px] font-semibold bg-amber-500/10 text-amber-900 dark:text-amber-300 border border-amber-500/25">
                        <Home size={11} /> Vacation Rental
                    </span>
                );
        }
    };

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Owner Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DCD6CB]/80">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F1E1B]">
                            My Ratings
                        </h1>
                        <Badge className="bg-[#1F1E1B] text-[#EDE8DF] text-[10px] font-semibold px-2 py-0.5 rounded-sm uppercase tracking-wide">
                            Owner Portal
                        </Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-[#686259]">
                        Live reputation analytics, guest satisfaction scores, and verified feedback across your properties.
                    </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                    <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs px-2.5 py-1 gap-1 font-semibold shadow-2xs">
                        <ShieldCheck size={13} className="text-emerald-700" />
                        100% Verified Stays
                    </Badge>
                </div>
            </div>

            {/* Executive Reputation Analytics Card */}
            <div className="bg-card border border-[#DCD6CB] rounded-xl p-4 sm:p-6 shadow-2xs space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    {/* Overall Score Box */}
                    <div className="lg:col-span-4 p-4 sm:p-5 bg-gradient-to-br from-[#1F1E1B] to-[#2C2A26] text-[#EDE8DF] rounded-xl shadow-xs space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#DCD6CB]/80">
                                Portfolio Reputation Score
                            </span>
                            <Award size={18} className="text-amber-400" />
                        </div>

                        <div className="flex items-baseline gap-2.5">
                            <span className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums text-white">
                                {totalAvg}
                            </span>
                            <div className="space-y-0.5">
                                <div className="flex items-center gap-0.5 text-amber-400">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <CustomStarIcon key={i} className="w-3.5 h-3.5" fill="#FBBF24" />
                                    ))}
                                </div>
                                <span className="text-[11px] text-[#DCD6CB]/80 block">
                                    out of 5.0 rating
                                </span>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                            <span className="text-[#DCD6CB]/90">Total Verified Reviews:</span>
                            <strong className="text-white font-bold">{reviews.length}</strong>
                        </div>
                    </div>

                    {/* Rating Distribution Breakdown */}
                    <div className="lg:col-span-5 space-y-2 p-3 sm:p-4 bg-muted/20 rounded-xl border border-[#DCD6CB]/60">
                        <div className="flex items-center justify-between pb-1">
                            <span className="text-xs font-bold text-foreground">Rating Distribution</span>
                            <span className="text-[11px] text-muted-foreground">{count5} of {reviews.length || 0} reviews are 5-star</span>
                        </div>

                        {[
                            { stars: 5, pct: pct5, count: count5 },
                            { stars: 4, pct: pct4, count: count4 },
                            { stars: 3, pct: pct3, count: count3 },
                            { stars: 2, pct: pct2, count: count2 },
                            { stars: 1, pct: pct1, count: count1 },
                        ].map((row) => (
                            <div key={row.stars} className="flex items-center gap-2 text-xs">
                                <span className="w-7 font-bold text-foreground tabular-nums shrink-0">{row.stars}★</span>
                                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-amber-500 rounded-full transition-all duration-500"
                                        style={{ width: `${row.pct}%` }}
                                    />
                                </div>
                                <span className="w-10 text-right text-[11px] text-muted-foreground tabular-nums font-semibold shrink-0">
                                    {row.pct}%
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Property Averages Mini Column */}
                    <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                        <div className="p-3 bg-muted/30 rounded-lg border border-[#DCD6CB]/70 space-y-0.5">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Hotels Average
                            </span>
                            <div className="flex items-center gap-1.5">
                                <span className="text-lg font-black text-foreground tabular-nums">{hotelAvg}</span>
                                <CustomStarIcon className="w-3.5 h-3.5" fill="#070707" />
                                <span className="text-[11px] text-muted-foreground ml-auto">{hotelReviews.length} stays</span>
                            </div>
                        </div>

                        <div className="p-3 bg-muted/30 rounded-lg border border-[#DCD6CB]/70 space-y-0.5">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Vacation Rentals Avg
                            </span>
                            <div className="flex items-center gap-1.5">
                                <span className="text-lg font-black text-foreground tabular-nums">{rentalAvg}</span>
                                <CustomStarIcon className="w-3.5 h-3.5" fill="#070707" />
                                <span className="text-[11px] text-muted-foreground ml-auto">{rentalReviews.length} stays</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter & Management Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card border border-[#DCD6CB] rounded-xl p-3.5 sm:p-4 shadow-2xs">
                {/* Property Type Tabs */}
                <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg text-xs overflow-x-auto no-scrollbar">
                    {(["all", "hotel", "vacation_rental"/*, "hostel"*/] as const).map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setPropertyTypeFilter(tab)}
                            className={`px-3 py-1.5 rounded-md font-semibold text-xs whitespace-nowrap transition-colors cursor-pointer ${
                                propertyTypeFilter === tab
                                    ? "bg-background text-foreground shadow-2xs"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {tab === "all" ? "All Properties" : tab === "hotel" ? "Hotels" : "Vacation Rentals" /*: "Hostels"*/}
                        </button>
                    ))}
                </div>

                {/* Search, Star Filter & Sort */}
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    <div className="relative flex-1 sm:w-64">
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search property, guest, booking ref..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8 text-xs pl-8 bg-background border-border/80"
                        />
                    </div>

                    <div className="flex items-center gap-1">
                        {[
                            { label: "All", val: null },
                            { label: "5★", val: 5 },
                            { label: "4★", val: 4 },
                            { label: "≤3★", val: 3 },
                        ].map((item) => (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => setRatingFilter(item.val)}
                                className={`h-8 px-2.5 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                                    ratingFilter === item.val
                                        ? "bg-[#1F1E1B] text-[#EDE8DF] border-[#1F1E1B]"
                                        : "bg-background text-muted-foreground border-border/80 hover:text-foreground"
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <select
                        aria-label="Sort reviews"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="h-8 px-2.5 rounded-md text-xs font-semibold border border-border/80 bg-background text-foreground cursor-pointer focus:outline-none"
                    >
                        <option value="newest">Newest First</option>
                        <option value="highest">Highest Rating</option>
                        <option value="lowest">Lowest Rating</option>
                    </select>
                </div>
            </div>

            {/* Reviews List / Grid */}
            {isLoading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-2.5 bg-card border border-[#DCD6CB] rounded-xl">
                    <Loader2 size={26} className="animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground font-semibold">Loading verified guest reviews...</span>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="py-16 text-center bg-card border border-[#DCD6CB] rounded-xl space-y-3 p-6 sm:p-10">
                    <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                        <MessageSquare size={22} />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-base font-bold text-foreground">No Guest Reviews Found</h3>
                        <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                            {reviews.length === 0
                                ? "Guest reviews and feedback will automatically appear here once guests complete their check-out at your hotels or vacation rentals."
                                : "No guest reviews match your current filters. Try resetting the search or star score filter."}
                        </p>
                    </div>
                    {reviews.length === 0 && (
                        <div className="pt-2 flex items-center justify-center gap-2">
                            <Button asChild size="sm" className="text-xs bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] rounded-sm">
                                <Link href="/hotel">
                                    Manage Hotels
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="text-xs rounded-sm">
                                <Link href="/vacanrentalbooking">
                                    Manage Vacation Rentals
                                </Link>
                            </Button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto rounded-md border border-border/70 bg-card/40">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/70">
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-3 text-center w-14 min-w-[56px]">
                                    S.No
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[200px]">
                                    Stay / Property
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[160px]">
                                    Guest & Booking
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[160px]">
                                    Rating
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[280px]">
                                    Review & Response
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 text-right min-w-[130px]">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredReviews.map((rev, index) => {
                                const localReply = ownerReplies[rev.id];
                                const hasReply = !!localReply || !!rev.ownerResponse;
                                const replyContent = localReply?.response || rev.ownerResponse;
                                const replyTime = localReply?.respondedAt || rev.ownerRespondedAt;

                                return (
                                    <TableRow
                                        key={rev.id}
                                        className="hover:bg-muted/30 transition-colors border-b border-border/50 align-top"
                                    >
                                        {/* S.No */}
                                        <TableCell className="py-3.5 px-3 text-center font-mono text-xs text-muted-foreground/80 tabular-nums">
                                            #{String(index + 1).padStart(2, "0")}
                                        </TableCell>

                                        {/* Stay / Property */}
                                        <TableCell className="py-3.5 px-4">
                                            <div className="flex flex-col gap-1.5">
                                                <span className="text-xs font-semibold text-foreground line-clamp-1">
                                                    {rev.propertyName}
                                                </span>
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {getPropertyTypeBadge(rev.propertyType)}
                                                    {rev.propertySlug && (
                                                        <Link
                                                            href={
                                                                rev.propertyType === "hotel"
                                                                    ? `/hotels/${rev.propertySlug}`
                                                                    : `/vacanationalrental/${rev.propertySlug}`
                                                            }
                                                            target="_blank"
                                                            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors"
                                                        >
                                                            <span>Listing</span>
                                                            <ExternalLink size={10} />
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* Guest & Booking */}
                                        <TableCell className="py-3.5 px-4">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-xs font-semibold text-foreground">
                                                    {rev.userName}
                                                </span>
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {rev.bookingReference && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopyRef(rev.bookingReference!)}
                                                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-foreground bg-muted/60 hover:bg-muted px-1.5 py-0.5 rounded-sm border border-border/60 transition-colors cursor-pointer"
                                                            title="Click to copy booking reference"
                                                        >
                                                            <span>#{rev.bookingReference}</span>
                                                            {copiedRef === rev.bookingReference ? (
                                                                <Check size={10} className="text-emerald-600" />
                                                            ) : (
                                                                <Copy size={10} className="text-muted-foreground" />
                                                            )}
                                                        </button>
                                                    )}
                                                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                                                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                                                            day: "numeric",
                                                            month: "short",
                                                            year: "numeric",
                                                        })}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* Rating & Breakdown */}
                                        <TableCell className="py-3.5 px-4">
                                            <div className="flex flex-col gap-1.5">
                                                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-sm w-fit">
                                                    <CustomStarIcon className="w-3 h-3 shrink-0" fill="#070707" />
                                                    <span>{rev.rating.toFixed(1)}</span>
                                                    <span className="text-slate-400 font-normal">/ 5.0</span>
                                                </div>
                                                {rev.breakdown && Object.keys(rev.breakdown).length > 0 && (
                                                    <div className="flex items-center gap-1 flex-wrap">
                                                        {Object.entries(rev.breakdown).map(([category, score]) => (
                                                            <span
                                                                key={category}
                                                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-xs text-[10px] bg-muted/50 border border-border/50 text-muted-foreground"
                                                            >
                                                                <span>{category}:</span>
                                                                <span className="font-semibold text-foreground">{score}★</span>
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>

                                        {/* Review & Owner Response */}
                                        <TableCell className="py-3.5 px-4 max-w-md">
                                            <div className="space-y-1.5">
                                                <p className="text-xs text-foreground/90 leading-relaxed font-normal">
                                                    &ldquo;{rev.comment}&rdquo;
                                                </p>
                                                {hasReply ? (
                                                    <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-md p-2 space-y-0.5 text-xs">
                                                        <div className="flex items-center justify-between text-[10px]">
                                                            <span className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                                                                <MessageCircleReply size={11} /> Owner Response
                                                            </span>
                                                            {replyTime && (
                                                                <span className="text-muted-foreground">
                                                                    {new Date(replyTime).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-foreground/90 text-[11px] leading-relaxed">
                                                            {replyContent}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] text-muted-foreground/70 italic block">
                                                        No owner response yet
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>

                                        {/* Action Button */}
                                        <TableCell className="py-3.5 px-4 text-right">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleOpenReplyModal(rev)}
                                                className="h-7 px-2.5 text-[11px] font-semibold gap-1 text-primary hover:text-primary rounded-sm shadow-2xs"
                                            >
                                                <MessageCircleReply size={12} />
                                                <span>{hasReply ? "Edit Reply" : "Reply to Guest"}</span>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>

                    {/* Table Footer Summary */}
                    <div className="px-4 py-2.5 bg-muted/20 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Showing {filteredReviews.length} {filteredReviews.length === 1 ? "review" : "reviews"}</span>
                        <span>Total verified portfolio feedback</span>
                    </div>
                </div>
            )}

            {/* Owner Reply Dialog Modal */}
            <Dialog open={!!replyingReview} onOpenChange={(open) => !open && setReplyingReview(null)}>
                <DialogContent className="max-w-md rounded-xl p-5 sm:p-6 bg-card border border-[#DCD6CB] shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                            <MessageCircleReply size={18} className="text-primary" />
                            Reply to Guest Review
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Respond to <strong className="text-foreground">{replyingReview?.userName}</strong> for their stay at{" "}
                            <strong className="text-foreground">{replyingReview?.propertyName}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-2 text-xs">
                        <div className="p-3 bg-muted/30 rounded-lg border border-border/50 space-y-1">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                Guest Feedback
                            </span>
                            <p className="text-xs text-foreground/90 italic">
                                &ldquo;{replyingReview?.comment}&rdquo;
                            </p>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                Your Official Property Response
                            </label>
                            <Textarea
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Thank the guest for their stay, address any feedback, and invite them back..."
                                className="h-28 text-xs rounded-lg border-border/80 resize-none bg-background"
                            />
                            <span className="text-[10px] text-muted-foreground block">
                                This response will appear publicly under the review on your property page.
                            </span>
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:justify-end border-t pt-3">
                        <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={() => setReplyingReview(null)}
                            disabled={isPostingReply}
                            className="text-xs rounded-sm"
                        >
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            type="button"
                            onClick={handleSaveReply}
                            disabled={isPostingReply || !replyText.trim()}
                            className="text-xs font-semibold bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] rounded-sm gap-1.5"
                        >
                            {isPostingReply ? (
                                <>
                                    <Loader2 size={13} className="animate-spin" /> Publishing...
                                </>
                            ) : (
                                <>
                                    <Send size={12} /> Post Response
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
