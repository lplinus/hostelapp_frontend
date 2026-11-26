"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { CustomStarIcon } from "@/components/ui/custom-icons";
import {
    Star,
    Building2,
    Hotel,
    Home,
    Clock,
    CheckCircle2,
    MessageSquare,
    ExternalLink,
    Loader2,
    CalendarDays,
    Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { fetchGuestReviews } from "@/services/reviews.service";
import { getGuestBookings, type GuestBookingAPIResponse } from "@/services/guestservices/guestprofile.service";
import type { UnifiedReview } from "@/types/reviews.types";
import { authApiClient } from "@/lib/api/auth-client";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function GuestRatingReviews() {
    const [reviews, setReviews] = useState<UnifiedReview[]>([]);
    const [unreviewedBookings, setUnreviewedBookings] = useState<GuestBookingAPIResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState<"all" | "hotel" | "vacation_rental"/* | "hostel"*/>("all");

    // Modal state for rating an unreviewed booking
    const [selectedBookingToRate, setSelectedBookingToRate] = useState<GuestBookingAPIResponse | null>(null);
    const [ratingScore, setRatingScore] = useState(5);
    const [ratingComment, setRatingComment] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadData = async (filterType = activeFilter) => {
        setIsLoading(true);
        try {
            const [revs, rawBookings] = await Promise.all([
                fetchGuestReviews(filterType),
                getGuestBookings().catch(() => []),
            ]);
            setReviews(revs);

            const bookingsList = Array.isArray(rawBookings) ? rawBookings : (rawBookings as any)?.results || [];
            // Filter bookings that have not been reviewed yet (Hotels and Vacation Rentals only)
            const reviewedBookingIds = new Set(
                revs.map((r) => String(r.bookingId)).filter(Boolean)
            );
            const pending = bookingsList.filter(
                (b: any) => !b.has_reviewed && !reviewedBookingIds.has(String(b.id)) && (b.booking_type === "hotel" || b.booking_type === "vacation_rental")
            );
            setUnreviewedBookings(pending);
        } catch (err) {
            console.error("Failed to load guest reviews:", err);
            toast.error("Failed to load reviews. Please refresh.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData(activeFilter);
    }, [activeFilter]);

    // Reviews are now filtered directly on the backend
    const filteredReviews = reviews;

    const averageRating = reviews.length > 0
        ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length).toFixed(1)
        : "5.0";

    const getPropertyTypeBadge = (type: UnifiedReview["propertyType"]) => {
        switch (type) {
            case "hotel":
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                        <Hotel size={11} /> Hotel
                    </span>
                );
            case "vacation_rental":
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20">
                        <Home size={11} /> Vacation Rental
                    </span>
                );
        }
    };

    const handleOpenRateModal = (b: GuestBookingAPIResponse) => {
        setSelectedBookingToRate(b);
        setRatingScore(5);
        setRatingComment("");
    };

    const handleSubmitNewReview = async () => {
        if (!selectedBookingToRate) return;
        if (!ratingComment.trim()) {
            toast.error("Please add a short comment describing your stay.");
            return;
        }

        setIsSubmitting(true);
        try {
            const b = selectedBookingToRate;
            if (b.booking_type === "hotel") {
                await authApiClient.post("/api/reviews/hotels/", {
                    booking: b.id,
                    hotel: b.property_id,
                    cleanliness_rating: ratingScore,
                    comfort_rating: ratingScore,
                    service_rating: ratingScore,
                    location_rating: ratingScore,
                    comment: ratingComment.trim(),
                });
            } else if (b.booking_type === "vacation_rental") {
                await authApiClient.post("/api/reviews/vacation-rentals/", {
                    booking: b.id,
                    rental: b.property_id,
                    cleanliness_rating: ratingScore,
                    accuracy_rating: ratingScore,
                    checkin_rating: ratingScore,
                    communication_rating: ratingScore,
                    location_rating: ratingScore,
                    value_rating: ratingScore,
                    comment: ratingComment.trim(),
                });
            } else {
                /*
                // Hostel review submission commented out - focusing on Hotels and Vacation Rentals
                await authApiClient.post("/api/reviews/", {
                    booking: b.id,
                    hostel: b.property_id,
                    food_rating: ratingScore,
                    room_rating: ratingScore,
                    comment: ratingComment.trim(),
                });
                */
                toast.error("Reviews are only supported for Hotels and Vacation Rentals.");
                return;
            }

            toast.success("Thank you! Your stay review has been submitted and verified.");
            setSelectedBookingToRate(null);
            loadData();
        } catch (err: any) {
            console.error("Review submission error:", err);
            const msg = err?.response?.data?.detail || err?.response?.data?.booking?.[0] || "Failed to submit review.";
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="bg-card border border-border/80 rounded-xl p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <CustomStarIcon className="w-5 h-5 text-primary" fill="#070707" />
                    </div>
                    <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                                My Ratings
                            </h1>
                            <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.2 rounded-sm border-primary/30 text-primary">
                                Guest Account
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Verified authentic feedback and star ratings submitted for your personal stays across India.
                        </p>
                    </div>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-border/60">
                    <div className="p-3 bg-muted/30 rounded-lg border border-border/50">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Total Reviews
                        </span>
                        <span className="text-xl font-extrabold text-foreground tabular-nums">
                            {reviews.length}
                        </span>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg border border-border/50">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Average Given
                        </span>
                        <div className="flex items-center gap-1.5">
                            <span className="text-xl font-extrabold text-foreground tabular-nums">
                                {averageRating}
                            </span>
                            <CustomStarIcon className="w-3.5 h-3.5 text-[#070707]" fill="#070707" />
                        </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 p-3 bg-muted/30 rounded-lg border border-border/50">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Pending Reviews
                        </span>
                        <span className="text-xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                            {unreviewedBookings.length}
                        </span>
                    </div>
                </div>
            </div>

            {/* Unreviewed Bookings Callout (if any) */}
            {unreviewedBookings.length > 0 && (
                <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles size={16} className="text-amber-600 dark:text-amber-400" />
                            <h2 className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200">
                                Stays Waiting for Your Review ({unreviewedBookings.length})
                            </h2>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {unreviewedBookings.slice(0, 4).map((b) => (
                            <div
                                key={b.id}
                                className="bg-background rounded-lg p-3 border border-amber-200/60 dark:border-amber-900/30 flex items-center justify-between gap-3 text-xs"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="font-bold text-foreground truncate">{b.property_name}</div>
                                    <div className="text-[11px] text-muted-foreground truncate">
                                        Ref: #{b.booking_reference || b.id.slice(0, 8).toUpperCase()} • {b.booking_type === "hotel" ? "Hotel" : "Vacation Stay"}
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    type="button"
                                    onClick={() => handleOpenRateModal(b)}
                                    className="h-8 text-xs font-semibold bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] rounded-sm shrink-0 gap-1 shadow-2xs"
                                >
                                    <CustomStarIcon className="w-3 h-3" fill="#EDE8DF" /> Rate Stay
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Filter Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-lg text-xs">
                    {(["all", "hotel", "vacation_rental"/*, "hostel"*/] as const).map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveFilter(tab)}
                            className={`px-3 py-1.5 rounded-md font-semibold text-xs transition-colors cursor-pointer ${
                                activeFilter === tab
                                    ? "bg-background text-foreground shadow-2xs"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {tab === "all" ? "All Reviews" : tab === "hotel" ? "Hotels" : "Vacation Rentals" /*: "Hostels"*/}
                        </button>
                    ))}
                </div>
                <span className="text-xs text-muted-foreground font-medium">
                    Showing {filteredReviews.length} {filteredReviews.length === 1 ? "review" : "reviews"}
                </span>
            </div>

            {/* Reviews List */}
            {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 bg-card border border-border/80 rounded-xl">
                    <Loader2 size={24} className="animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground font-medium">Loading your verified reviews...</span>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="py-16 text-center bg-card border border-border/80 rounded-xl space-y-3 p-6">
                    <div className="w-12 h-12 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                        <MessageSquare size={20} />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-sm font-bold text-foreground">No Reviews Submitted Yet</h3>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                            Whenever you complete a stay at a hotel or vacation rental, you can submit an authentic rating and feedback to help other travelers.
                        </p>
                    </div>
                    <Button asChild size="sm" className="mt-2 text-xs bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] rounded-sm">
                        <Link href="/home/guestprofile?tab=bookings">
                            View My Bookings
                        </Link>
                    </Button>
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
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[140px]">
                                    Booking Ref
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[160px]">
                                    Rating Given
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 min-w-[280px]">
                                    Your Feedback
                                </TableHead>
                                <TableHead className="text-xs font-semibold text-foreground uppercase tracking-wider py-3 px-4 text-right min-w-[120px]">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredReviews.map((rev, index) => (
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
                                                <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 text-[10px] gap-1 w-fit">
                                                    <CheckCircle2 size={10} /> Verified
                                                </Badge>
                                            </div>
                                        </div>
                                    </TableCell>

                                    {/* Booking Ref & Date */}
                                    <TableCell className="py-3.5 px-4">
                                        <div className="flex flex-col gap-1">
                                            {rev.bookingReference ? (
                                                <span className="font-mono text-xs font-semibold text-foreground bg-muted/60 px-2 py-0.5 rounded-sm border border-border/60 w-fit">
                                                    #{rev.bookingReference}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">—</span>
                                            )}
                                            <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                                                {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </span>
                                        </div>
                                    </TableCell>

                                    {/* Rating Given */}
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

                                    {/* Your Feedback */}
                                    <TableCell className="py-3.5 px-4 max-w-md">
                                        <p className="text-xs text-foreground/90 leading-relaxed font-normal">
                                            &ldquo;{rev.comment}&rdquo;
                                        </p>
                                    </TableCell>

                                    {/* Action */}
                                    <TableCell className="py-3.5 px-4 text-right">
                                        {rev.propertySlug && (
                                            <Button
                                                asChild
                                                size="sm"
                                                variant="outline"
                                                className="h-7 px-2.5 text-[11px] font-semibold gap-1 rounded-sm shadow-2xs"
                                            >
                                                <Link
                                                    href={
                                                        rev.propertyType === "hotel"
                                                            ? `/hotels/${rev.propertySlug}`
                                                            : `/vacanationalrental/${rev.propertySlug}`
                                                    }
                                                    target="_blank"
                                                >
                                                    <span>View Stay</span>
                                                    <ExternalLink size={10} />
                                                </Link>
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                    {/* Table Footer */}
                    <div className="px-4 py-2.5 bg-muted/20 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Showing {filteredReviews.length} {filteredReviews.length === 1 ? "review" : "reviews"}</span>
                        <span>Verified authentic travel feedback</span>
                    </div>
                </div>
            )}

            {/* Modal for Rating an Unreviewed Stay */}
            <Dialog open={!!selectedBookingToRate} onOpenChange={(open) => !open && setSelectedBookingToRate(null)}>
                <DialogContent className="max-w-md rounded-xl p-5 sm:p-6 bg-card border border-border/80 shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold text-foreground">
                            Rate {selectedBookingToRate?.property_name}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Share your verified stay review and rating with future travelers.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2 text-xs">
                        {/* Interactive Star Picker */}
                        <div className="space-y-1.5 text-center p-3 bg-muted/30 rounded-lg border border-border/60">
                            <span className="text-[11px] font-semibold text-muted-foreground block">
                                Overall Stay Rating
                            </span>
                            <div className="flex items-center justify-center gap-1.5 py-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setRatingScore(star)}
                                        className="p-1 hover:scale-125 transition-transform cursor-pointer"
                                    >
                                        <CustomStarIcon
                                            className="w-6 h-6"
                                            fill={star <= ratingScore ? "#070707" : "#CBD5E1"}
                                        />
                                    </button>
                                ))}
                            </div>
                            <span className="text-sm font-bold text-foreground">
                                {ratingScore}.0 out of 5.0
                            </span>
                        </div>

                        {/* Comment Textarea */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground">
                                Your Feedback & Experience
                            </label>
                            <Textarea
                                value={ratingComment}
                                onChange={(e) => setRatingComment(e.target.value)}
                                placeholder="Describe what you liked, cleanliness, service, location, and tips for future guests..."
                                className="h-24 text-xs rounded-lg border-border/80 resize-none bg-background"
                            />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:justify-end border-t pt-3">
                        <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={() => setSelectedBookingToRate(null)}
                            disabled={isSubmitting}
                            className="text-xs rounded-sm"
                        >
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            type="button"
                            onClick={handleSubmitNewReview}
                            disabled={isSubmitting || !ratingComment.trim()}
                            className="text-xs font-semibold bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] rounded-sm gap-1.5"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={13} className="animate-spin" /> Submitting...
                                </>
                            ) : (
                                "Post Verified Review"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
