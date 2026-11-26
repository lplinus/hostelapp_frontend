"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getLiveCalendarMatrix,
    createPropertyDateBlock,
    deletePropertyDateBlock,
} from "@/services/liveoperationsservices/liveoperations.service";
import {
    createVacationRentalBooking,
    approveVacationRentalBooking,
    cancelVacationRentalBooking,
} from "@/services/vacanatinalrentalservices/vacationrental.service";
import type { LiveCalendarMatrix } from "@/types/liveoperations.types";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Search,
    Plus,
    Lock,
    Unlock,
    User,
    CheckCircle2,
    Clock,
    AlertCircle,
    Palmtree,
    Home,
    Shield,
    Sparkles,
    Key,
    DollarSign,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsCalendarProps {
    rentals?: VacationRental[];
}

interface VacationBookingSlot {
    id: string;
    rentalId: string;
    rentalTitle: string;
    guestName: string;
    checkIn: string; // YYYY-MM-DD
    checkOut: string; // YYYY-MM-DD
    status: "confirmed" | "checked_in" | "blocked";
    totalAmount: number;
    securityDeposit: number;
    cleaningFee: number;
    guestsCount: number;
}

export default function VacationOperationsCalendar({ rentals = [] }: VacationOperationsCalendarProps) {
    const queryClient = useQueryClient();
    const [startDateOffset, setStartDateOffset] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    const today = new Date();
    const formatYMD = (d: Date) => d.toISOString().split("T")[0];

    const currentStart = useMemo(() => {
        const d = new Date(today);
        d.setDate(d.getDate() + startDateOffset);
        return formatYMD(d);
    }, [startDateOffset]);

    const { data: matrix } = useQuery<LiveCalendarMatrix>({
        queryKey: ["vacationCalendarMatrix", currentStart],
        queryFn: () => getLiveCalendarMatrix({ stream: "vacation_rental", start_date: currentStart, days: 12 }),
    });

    // Selected Slot Dialog
    const [selectedSlot, setSelectedSlot] = useState<{
        rental: VacationRental;
        date: string;
        booking?: VacationBookingSlot;
    } | null>(null);
    const [bookingForm, setBookingForm] = useState({
        guestName: "",
        guestEmail: "",
        mobileNumber: "",
        checkIn: "",
        checkOut: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [bookings, setBookings] = useState<VacationBookingSlot[]>([]);

    useEffect(() => {
        if (matrix) {
            const liveSlots: VacationBookingSlot[] = [];
            if (matrix.vacation_bookings && matrix.vacation_bookings.length > 0) {
                matrix.vacation_bookings.forEach((b) => {
                    liveSlots.push({
                        id: String(b.id),
                        rentalId: b.property_id,
                        rentalTitle: b.unit_identifier,
                        guestName: b.guest_name,
                        checkIn: b.check_in,
                        checkOut: b.check_out,
                        status: b.status === "checked_in" ? "checked_in" : "confirmed",
                        totalAmount: b.amount,
                        securityDeposit: 5000,
                        cleaningFee: 1500,
                        guestsCount: 4,
                    });
                });
            }
            if (matrix.blocks && matrix.blocks.length > 0) {
                matrix.blocks.forEach((blk) => {
                    liveSlots.push({
                        id: String(blk.id),
                        rentalId: blk.vacation_rental ? String(blk.vacation_rental) : blk.unit_identifier,
                        rentalTitle: blk.unit_identifier,
                        guestName: blk.notes || blk.reason_display || "Blocked",
                        checkIn: blk.start_date,
                        checkOut: blk.end_date,
                        status: "blocked",
                        totalAmount: 0,
                        securityDeposit: 0,
                        cleaningFee: 0,
                        guestsCount: 0,
                    });
                });
            }
            setBookings(liveSlots);
        }
    }, [matrix]);

    // 12 days timeline
    const days = useMemo(() => {
        const arr: Date[] = [];
        for (let i = 0; i < 12; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + startDateOffset + i);
            arr.push(d);
        }
        return arr;
    }, [startDateOffset]);

    // Active displayed properties: use user's rentals
    const displayedRentals: VacationRental[] = useMemo(() => {
        return rentals || [];
    }, [rentals]);

    // Filter rentals
    const filteredRentals = displayedRentals.filter((r) => {
        if (selectedCategory !== "all" && r.category !== selectedCategory) return false;
        if (searchQuery.trim() && !r.title.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false;
        }
        return true;
    });

    const getBookingForSlot = (rentalId: string, dateStr: string) => {
        return bookings.find(
            (b) => (b.rentalId === rentalId || b.rentalTitle === rentalId) && dateStr >= b.checkIn && dateStr < b.checkOut
        );
    };

    const addDaysYMD = (ymd: string, daysToAdd: number) => {
        const d = new Date(`${ymd}T00:00:00`);
        d.setDate(d.getDate() + daysToAdd);
        return d.toISOString().split("T")[0];
    };

    const handleSlotClick = (rental: VacationRental, dateStr: string) => {
        const existing = getBookingForSlot(rental.id, dateStr) || getBookingForSlot(rental.title, dateStr);
        setSelectedSlot({ rental, date: dateStr, booking: existing });
        const minNights = Math.max(1, rental.min_nights || 1);
        setBookingForm({
            guestName: "",
            guestEmail: "",
            mobileNumber: "",
            checkIn: dateStr,
            checkOut: addDaysYMD(dateStr, minNights),
        });
    };

    const handleCreateBooking = async () => {
        if (!selectedSlot) return;
        const guestName = bookingForm.guestName.trim();
        const guestEmail = bookingForm.guestEmail.trim();
        const mobileNumber = bookingForm.mobileNumber.trim();
        if (guestName.length < 3) {
            toast.error("Please enter guest name (at least 3 characters).");
            return;
        }
        if (!guestEmail || !mobileNumber) {
            toast.error("Please enter guest email and mobile number.");
            return;
        }
        if (!bookingForm.checkIn || !bookingForm.checkOut || bookingForm.checkOut <= bookingForm.checkIn) {
            toast.error("Check-out date must be after check-in date.");
            return;
        }

        setIsSubmitting(true);
        try {
            let created = await createVacationRentalBooking({
                rental_id: selectedSlot.rental.id,
                check_in_date: bookingForm.checkIn,
                check_out_date: bookingForm.checkOut,
                guest_name: guestName,
                guest_email: guestEmail,
                mobile_number: mobileNumber,
                adults: 1,
                children: 0,
                infants: 0,
                pets: 0,
                payment_method: "pay_at_property",
            } as any);

            if (created.status === "pending_approval") {
                try {
                    created = await approveVacationRentalBooking(String(created.id));
                } catch {
                    // keep created booking if auto-approve fails
                }
            }

            setBookings((prev) => [
                ...prev,
                {
                    id: String(created.id),
                    rentalId: selectedSlot.rental.id,
                    rentalTitle: selectedSlot.rental.title,
                    guestName,
                    checkIn: bookingForm.checkIn,
                    checkOut: bookingForm.checkOut,
                    status: created.status === "checked_in" ? "checked_in" : "confirmed",
                    totalAmount: Number(created.total_price || 0),
                    securityDeposit: Number(selectedSlot.rental.security_deposit || 0),
                    cleaningFee: Number(selectedSlot.rental.cleaning_fee || 0),
                    guestsCount: 1,
                },
            ]);
            toast.success(`Booked "${selectedSlot.rental.title}" for ${guestName}`);
            setSelectedSlot(null);
            queryClient.invalidateQueries({ queryKey: ["vacationCalendarMatrix"] });
            queryClient.invalidateQueries({ queryKey: ["hostedVacationBookingsOperations"] });
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to create booking";
            toast.error(typeof msg === "string" ? msg : "Failed to create booking");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleBlockDates = async () => {
        if (!selectedSlot) return;
        const sDate = selectedSlot.date;
        const eDate = addDaysYMD(sDate, 1);
        setIsSubmitting(true);
        try {
            const created = await createPropertyDateBlock({
                stream: "vacation_rental",
                vacation_rental: selectedSlot.rental.id,
                unit_identifier: selectedSlot.rental.title,
                start_date: sDate,
                end_date: eDate,
                reason: "maintenance",
                notes: "Scheduled maintenance",
            });
            setBookings((prev) => [
                ...prev,
                {
                    id: String(created.id),
                    rentalId: selectedSlot.rental.id,
                    rentalTitle: selectedSlot.rental.title,
                    guestName: created.notes || "Maintenance",
                    checkIn: sDate,
                    checkOut: eDate,
                    status: "blocked",
                    totalAmount: 0,
                    securityDeposit: 0,
                    cleaningFee: 0,
                    guestsCount: 0,
                },
            ]);
            toast.warning(`Blocked "${selectedSlot.rental.title}" for maintenance on ${sDate}`);
            setSelectedSlot(null);
            queryClient.invalidateQueries({ queryKey: ["vacationCalendarMatrix"] });
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to block date";
            toast.error(typeof msg === "string" ? msg : "Failed to block date");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRemoveBlock = async () => {
        if (!selectedSlot?.booking) return;
        const currentBooking = selectedSlot.booking;
        setIsSubmitting(true);
        try {
            if (currentBooking.status === "blocked") {
                if (!currentBooking.id.startsWith("BLK-")) {
                    await deletePropertyDateBlock(currentBooking.id);
                }
                setBookings((prev) => prev.filter((b) => b.id !== currentBooking.id));
                toast.info("Maintenance block has been cleared.");
                queryClient.invalidateQueries({ queryKey: ["vacationCalendarMatrix"] });
            } else {
                await cancelVacationRentalBooking(currentBooking.id, "Released by host from Live Operations Calendar");
                setBookings((prev) => prev.filter((b) => b.id !== currentBooking.id));
                toast.info(`Released booking for ${currentBooking.guestName}.`);
                queryClient.invalidateQueries({ queryKey: ["vacationCalendarMatrix"] });
                queryClient.invalidateQueries({ queryKey: ["hostedVacationBookingsOperations"] });
            }
            setSelectedSlot(null);
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to release booking / block";
            toast.error(typeof msg === "string" ? msg : "Failed to release booking / block");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                {/* Left: Timeline Navigation */}
                <div className="flex items-center gap-1.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStartDateOffset((prev) => prev - 7)}
                        className="h-8 px-2.5 text-xs font-semibold gap-1"
                    >
                        <ChevronLeft size={14} />
                        <span>Prev 7d</span>
                    </Button>
                    <Button
                        variant={startDateOffset === 0 ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => setStartDateOffset(0)}
                        className="h-8 px-3 text-xs font-semibold"
                    >
                        Today
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStartDateOffset((prev) => prev + 7)}
                        className="h-8 px-2.5 text-xs font-semibold gap-1"
                    >
                        <span>Next 7d</span>
                        <ChevronRight size={14} />
                    </Button>
                    <span className="text-xs font-semibold text-muted-foreground ml-2 hidden md:inline">
                        {days[0]?.toLocaleDateString("en-IN", { month: "short", day: "numeric" })} –{" "}
                        {days[days.length - 1]?.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                </div>

                {/* Right: Search & Category */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-48">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search property..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8 text-xs pl-8"
                        />
                    </div>

                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="h-8 text-xs w-32 bg-background">
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="villa">Villas</SelectItem>
                            <SelectItem value="apartment">Apartments</SelectItem>
                            <SelectItem value="cottage">Cottages</SelectItem>
                            <SelectItem value="farmhouse">Farmhouses</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Calendar Tape Matrix */}
            <Card className="border border-border/80 overflow-hidden shadow-2xs">
                <div className="overflow-x-auto [scrollbar-width:thin]">
                    <div className="min-w-[900px]">
                        {/* Day Headers Row */}
                        <div className="grid grid-cols-[240px_repeat(12,minmax(0,1fr))] border-b bg-muted/40 text-[11px] font-semibold text-muted-foreground">
                            <div className="p-2.5 border-r font-bold text-foreground flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                    <Palmtree size={13} className="text-emerald-600" />
                                    <span>Vacation Property</span>
                                </span>
                                <span className="text-[10px] text-muted-foreground font-normal">
                                    {filteredRentals.length} units
                                </span>
                            </div>

                            {days.map((day, idx) => {
                                const isToday = day.toDateString() === today.toDateString();
                                const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                                return (
                                    <div
                                        key={idx}
                                        className={cn(
                                            "p-2 text-center border-r last:border-r-0 flex flex-col items-center justify-center transition-colors",
                                            isToday && "bg-[#312E81]/10 text-[#312E81] dark:bg-indigo-950/70 font-bold",
                                            isWeekend && !isToday && "bg-muted/60"
                                        )}
                                    >
                                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                                            {day.toLocaleDateString("en-IN", { weekday: "narrow" })}
                                        </span>
                                        <span className={cn("text-xs font-bold leading-none mt-0.5", isToday && "text-[#312E81] dark:text-indigo-400")}>
                                            {day.getDate()}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Property Rows */}
                        <div className="divide-y divide-border/60">
                            {filteredRentals.map((rental) => (
                                <div
                                    key={rental.id}
                                    className="grid grid-cols-[240px_repeat(12,minmax(0,1fr))] hover:bg-muted/15 transition-colors group"
                                >
                                    {/* Left Property Column */}
                                    <div className="p-2.5 border-r flex flex-col justify-center bg-card">
                                        <div className="flex items-center gap-1.5 truncate">
                                            <span className="font-bold text-xs text-foreground truncate group-hover:text-emerald-700 transition-colors">
                                                {rental.title}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                                            <span className="px-1.5 py-0.2 rounded-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60 uppercase">
                                                {rental.category_display || rental.category || "Rental"}
                                            </span>
                                            <span>•</span>
                                            <span>{rental.bedrooms || 1} Bed</span>
                                            <span>•</span>
                                            <span>Max {rental.max_guests || 4} Guests</span>
                                        </div>
                                    </div>

                                    {/* 12 Day Slots */}
                                    {days.map((day, dIdx) => {
                                        const dateStr = formatYMD(day);
                                        const booking = getBookingForSlot(rental.id, dateStr) || getBookingForSlot(rental.title, dateStr);
                                        const isToday = day.toDateString() === today.toDateString();

                                        return (
                                            <div
                                                key={dIdx}
                                                onClick={() => handleSlotClick(rental, dateStr)}
                                                className={cn(
                                                    "border-r last:border-r-0 h-14 p-1 cursor-pointer transition-all relative flex flex-col justify-center",
                                                    isToday && "bg-[#312E81]/5",
                                                    !booking && "hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20"
                                                )}
                                            >
                                                {booking ? (
                                                    <div
                                                        className={cn(
                                                            "h-full w-full rounded-sm px-1.5 py-1 text-[10px] font-semibold flex flex-col justify-center transition-all shadow-2xs overflow-hidden",
                                                            booking.status === "confirmed" &&
                                                                "bg-indigo-600 text-white hover:bg-indigo-700",
                                                            booking.status === "checked_in" &&
                                                                "bg-emerald-600 text-white hover:bg-emerald-700",
                                                            booking.status === "blocked" &&
                                                                "bg-slate-700 text-slate-100 hover:bg-slate-800"
                                                        )}
                                                        title={`${booking.guestName} (${booking.checkIn} to ${booking.checkOut})`}
                                                    >
                                                        <div className="flex items-center gap-1 truncate leading-tight">
                                                            {booking.status === "blocked" ? (
                                                                <Lock size={10} className="shrink-0" />
                                                            ) : (
                                                                <User size={10} className="shrink-0" />
                                                            )}
                                                            <span className="truncate font-bold">{booking.guestName}</span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center opacity-0 group-hover:opacity-40 hover:!opacity-100 transition-opacity">
                                                        <Plus size={12} className="text-muted-foreground" />
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </Card>

            {/* Slot Details & Action Dialog */}
            <Dialog open={!!selectedSlot} onOpenChange={(open) => !open && setSelectedSlot(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <Palmtree size={13} />
                            <span>{selectedSlot?.rental.category_display || "Vacation Rental"}</span>
                        </div>
                        <DialogTitle className="text-base font-bold text-foreground">
                            {selectedSlot?.rental.title}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Booking & availability control for {selectedSlot?.date}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedSlot?.booking ? (
                        <div className="space-y-3 py-2 text-xs">
                            <div className="p-3 rounded-md bg-muted/40 border space-y-1.5">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Guest / Reservation</span>
                                    <span className="font-bold text-foreground">{selectedSlot.booking.guestName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Dates</span>
                                    <span className="font-semibold text-foreground">
                                        {selectedSlot.booking.checkIn} to {selectedSlot.booking.checkOut}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Status</span>
                                    <span className="font-bold capitalize text-emerald-600">
                                        {selectedSlot.booking.status}
                                    </span>
                                </div>
                                {selectedSlot.booking.totalAmount > 0 && (
                                    <>
                                        <div className="flex justify-between pt-1 border-t">
                                            <span className="text-muted-foreground">Total Payout</span>
                                            <span className="font-bold text-foreground">
                                                ₹{selectedSlot.booking.totalAmount.toLocaleString("en-IN")}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-[11px] text-muted-foreground">
                                            <span>Security Deposit (Hold)</span>
                                            <span>₹{selectedSlot.booking.securityDeposit.toLocaleString("en-IN")}</span>
                                        </div>
                                    </>
                                )}
                            </div>

                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={handleRemoveBlock}
                                disabled={isSubmitting}
                                className="w-full text-xs font-semibold h-9"
                            >
                                Release Booking / Block
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-3 py-2 text-xs">
                            <div className="p-3 rounded-md bg-muted/40 border space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Base Nightly Rate</span>
                                    <span className="font-bold text-foreground">
                                        ₹{parseFloat(selectedSlot?.rental.price_per_night || "0").toLocaleString("en-IN")} / night
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Cleaning Fee</span>
                                    <span className="font-semibold text-foreground">
                                        ₹{parseFloat(selectedSlot?.rental.cleaning_fee || "0").toLocaleString("en-IN")}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Security Deposit</span>
                                    <span className="font-semibold text-foreground">
                                        ₹{parseFloat(selectedSlot?.rental.security_deposit || "0").toLocaleString("en-IN")}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Input
                                    placeholder="Guest full name"
                                    value={bookingForm.guestName}
                                    onChange={(e) => setBookingForm((p) => ({ ...p, guestName: e.target.value }))}
                                    className="h-8 text-xs"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                    <Input
                                        type="email"
                                        placeholder="Guest email"
                                        value={bookingForm.guestEmail}
                                        onChange={(e) => setBookingForm((p) => ({ ...p, guestEmail: e.target.value }))}
                                        className="h-8 text-xs"
                                    />
                                    <Input
                                        type="tel"
                                        placeholder="Mobile number"
                                        value={bookingForm.mobileNumber}
                                        onChange={(e) => setBookingForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                        <span className="text-[10px] text-muted-foreground font-medium">Check-in</span>
                                        <Input
                                            type="date"
                                            value={bookingForm.checkIn}
                                            onChange={(e) => setBookingForm((p) => ({ ...p, checkIn: e.target.value }))}
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-[10px] text-muted-foreground font-medium">Check-out</span>
                                        <Input
                                            type="date"
                                            value={bookingForm.checkOut}
                                            onChange={(e) => setBookingForm((p) => ({ ...p, checkOut: e.target.value }))}
                                            className="h-8 text-xs"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <Button
                                    size="sm"
                                    onClick={handleCreateBooking}
                                    disabled={isSubmitting}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold h-9 gap-1.5"
                                >
                                    <Plus size={13} />
                                    <span>Book Guest</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleBlockDates}
                                    disabled={isSubmitting}
                                    className="text-xs font-semibold h-9 gap-1.5 text-amber-700 hover:bg-amber-50 border-amber-300"
                                >
                                    <Lock size={13} />
                                    <span>Block Maintenance</span>
                                </Button>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedSlot(null)} className="text-xs">
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
