"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, CheckCircle2, Loader2, Palmtree, Calendar, Clock, ChevronDown, X } from "lucide-react";
import type { VacationRental, VacationRentalBooking } from "@/types/vacationrental.types";

function formatTime(timeStr?: string): string {
    if (!timeStr) return "";
    try {
        const [hPart, mPart] = timeStr.split(":");
        const h = parseInt(hPart, 10);
        if (isNaN(h)) return timeStr;
        const m = mPart ? mPart.slice(0, 2) : "00";
        const ampm = h >= 12 ? "PM" : "AM";
        const formattedHour = h % 12 === 0 ? 12 : h % 12;
        return `${formattedHour}:${m} ${ampm}`;
    } catch {
        return timeStr;
    }
}

const TIME_SLOTS = [
    "07:00 AM", "07:30 AM", "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM",
    "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
    "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM",
    "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM",
    "07:00 PM", "07:30 PM", "08:00 PM", "08:30 PM", "09:00 PM", "09:30 PM",
    "10:00 PM", "10:30 PM", "11:00 PM",
];

interface AppTimeSelectorProps {
    value?: string;
    onChange?: (time: string) => void;
    label: string;
    placeholder?: string;
    defaultPropertyTime?: string;
    defaultPropertyLabel?: string;
}

function AppTimeSelector({
    value = "",
    onChange,
    label,
    placeholder = "Select preferred time",
    defaultPropertyTime,
    defaultPropertyLabel,
}: AppTimeSelectorProps) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        if (open) {
            document.addEventListener("mousedown", handleClickOutside);
            return () => document.removeEventListener("mousedown", handleClickOutside);
        }
    }, [open]);

    const formattedDefault = defaultPropertyTime ? formatTime(defaultPropertyTime) : "";

    return (
        <div className="space-y-1.5 relative" ref={containerRef}>
            <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1A1916] flex items-center gap-1.5">
                    <Clock size={12} className="text-[#686259]" />
                    {label}
                </label>
                <span className="text-[10px] text-[#686259] font-normal">Optional</span>
            </div>

            <div className="relative">
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    className={`w-full h-10 px-3 bg-[#EDE8DF] border rounded-md text-xs font-medium flex items-center justify-between transition-all focus:outline-none ${
                        open
                            ? "border-[#1F1E1B] ring-1 ring-[#1F1E1B]/20"
                            : "border-[#D2CABC] hover:border-[#1F1E1B]/50"
                    }`}
                >
                    <span className="flex items-center gap-2 truncate">
                        {value ? (
                            <span className="font-bold text-[#1A1916] flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#1F1E1B]" />
                                {value}
                            </span>
                        ) : (
                            <span className="text-[#7A746B]">{placeholder}</span>
                        )}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 ml-1">
                        {value && (
                            <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onChange?.("");
                                }}
                                className="p-1 rounded-full hover:bg-[#DBD5C8] text-[#686259] hover:text-[#1A1916] transition-colors"
                                title="Clear selection"
                            >
                                <X size={12} />
                            </span>
                        )}
                        <ChevronDown
                            size={14}
                            className={`text-[#686259] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                        />
                    </div>
                </button>

                {open && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#EDE8DF] border border-[#D2CABC] rounded-md shadow-2xl overflow-hidden animate-in fade-in duration-100">
                        <div className="p-2 border-b border-[#D2CABC] bg-[#DBD5C8]/50 flex items-center justify-between text-[11px] font-semibold text-[#686259] px-3">
                            <span>Select Preferred Time</span>
                            {value && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange?.("");
                                        setOpen(false);
                                    }}
                                    className="text-[10px] text-[#1F1E1B] hover:underline font-bold"
                                >
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="max-h-48 overflow-y-auto p-1.5 space-y-0.5 divide-y divide-[#D2CABC]/30">
                            {formattedDefault && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange?.(formattedDefault);
                                        setOpen(false);
                                    }}
                                    className={`w-full px-2.5 py-2 rounded text-left text-xs flex items-center justify-between transition-colors ${
                                        value === formattedDefault
                                            ? "bg-[#1F1E1B] text-[#EDE8DF] font-semibold"
                                            : "hover:bg-[#DBD5C8] text-[#1A1916]"
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <Clock size={12} className={value === formattedDefault ? "text-[#EDE8DF]" : "text-[#686259]"} />
                                        <span>
                                            {formattedDefault}{" "}
                                            <span className={value === formattedDefault ? "text-[#D2CABC] text-[10px]" : "text-[#686259] text-[10px]"}>
                                                ({defaultPropertyLabel || "Default"})
                                            </span>
                                        </span>
                                    </div>
                                    {value === formattedDefault && <Check size={13} className="text-[#EDE8DF]" />}
                                </button>
                            )}

                            <div className="py-0.5 space-y-0.5">
                                {TIME_SLOTS.map((time) => {
                                    const isSelected = value === time;
                                    return (
                                        <button
                                            key={time}
                                            type="button"
                                            onClick={() => {
                                                onChange?.(time);
                                                setOpen(false);
                                            }}
                                            className={`w-full px-2.5 py-1.5 rounded text-left text-xs flex items-center justify-between transition-colors ${
                                                isSelected
                                                    ? "bg-[#1F1E1B] text-[#EDE8DF] font-semibold"
                                                    : "hover:bg-[#DBD5C8] text-[#1A1916]"
                                            }`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                        isSelected ? "bg-[#EDE8DF]" : "bg-[#D2CABC]"
                                                    }`}
                                                />
                                                {time}
                                            </span>
                                            {isSelected && <Check size={13} className="text-[#EDE8DF]" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

interface VacationRentalBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    rental: VacationRental;
    confirmedBooking: VacationRentalBooking | null;
    setConfirmedBooking: (booking: VacationRentalBooking | null) => void;
    checkInDate: string;
    setCheckInDate?: (date: string) => void;
    checkInTime?: string;
    setCheckInTime?: (time: string) => void;
    checkOutDate: string;
    setCheckOutDate?: (date: string) => void;
    checkOutTime?: string;
    setCheckOutTime?: (time: string) => void;
    numberOfNights: number;
    pricingCalculation: {
        baseRate?: number;
        staySubtotal?: number;
        cleaningFee: number;
        serviceFee: number;
        discount: number;
        grandTotal: number;
    };
    guestName: string;
    setGuestName: (name: string) => void;
    guestEmail: string;
    setGuestEmail: (email: string) => void;
    guestMobile: string;
    setGuestMobile: (phone: string) => void;
    specialRequests: string;
    setSpecialRequests: (req: string) => void;
    paymentMethod: "online" | "on_arrival";
    setPaymentMethod: (method: "online" | "on_arrival") => void;
    isSubmittingBooking: boolean;
    handleConfirmBooking: () => void;
    isEmailVerified?: boolean;
}

export function VacationRentalBookingModal({
    isOpen,
    onClose,
    rental,
    confirmedBooking,
    setConfirmedBooking,
    checkInDate,
    setCheckInDate,
    checkInTime,
    setCheckInTime,
    checkOutDate,
    setCheckOutDate,
    checkOutTime,
    setCheckOutTime,
    numberOfNights,
    pricingCalculation,
    guestName,
    setGuestName,
    guestEmail,
    setGuestEmail,
    guestMobile,
    setGuestMobile,
    specialRequests,
    setSpecialRequests,
    paymentMethod,
    setPaymentMethod,
    isSubmittingBooking,
    handleConfirmBooking,
    isEmailVerified,
}: VacationRentalBookingModalProps) {
    const [holdRemainingSeconds, setHoldRemainingSeconds] = useState(480);

    useEffect(() => {
        if (!isOpen || confirmedBooking) {
            setHoldRemainingSeconds(480);
            return;
        }
        const timer = setInterval(() => {
            setHoldRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [isOpen, confirmedBooking]);

    useEffect(() => {
        if (isOpen) {
            const prevOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            return () => {
                document.body.style.overflow = prevOverflow;
            };
        }
    }, [isOpen]);

    return (
        <>
            {isOpen && (
                <div
                    className="fixed inset-0 z-[9998] bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in"
                    onClick={() => {
                        if (!isSubmittingBooking) {
                            onClose();
                        }
                    }}
                    aria-hidden="true"
                />
            )}
            <Dialog
                open={isOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        if (isSubmittingBooking) return;
                        onClose();
                    }
                }}
                modal={false}
            >
                <DialogContent
                    className="sm:max-w-xl max-w-[95vw] w-full max-h-[92vh] sm:max-h-[90vh] flex flex-col bg-[#E5DFD4] border border-[#D2CABC] shadow-2xl rounded-2xl p-0 overflow-hidden gap-0"
                    style={{ backgroundColor: "#E5DFD4" }}
                    onPointerDownOutside={(e) => {
                        e.preventDefault();
                    }}
                    onInteractOutside={(e) => {
                        e.preventDefault();
                    }}
                >
                    {confirmedBooking ? (
                        <div className="text-center p-5 sm:p-6 overflow-y-auto max-h-[90vh] space-y-4">
                            <div className="w-16 h-16 rounded-full bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center mx-auto shadow-xs border border-[#D2CABC]">
                                <CheckCircle2 size={32} />
                            </div>

                            <div className="space-y-1">
                                <DialogTitle className="text-xl font-bold text-[#1A1916]">
                                    Reservation Confirmed!
                                </DialogTitle>
                                <DialogDescription className="text-xs text-[#686259] font-medium">
                                    Your vacation stay at {rental.title} is officially reserved.
                                </DialogDescription>
                            </div>

                            <div className="bg-[#DBD5C8]/40 rounded-lg p-4 border border-[#D2CABC] text-xs text-left space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-[#686259] font-medium">Booking Reference:</span>
                                    <span className="font-mono font-bold text-[#1A1916]">
                                        #{confirmedBooking.booking_reference}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#686259] font-medium">Check-In:</span>
                                    <span className="font-bold text-[#1A1916] flex items-center gap-1.5">
                                        {confirmedBooking.check_in_date}
                                        {checkInTime ? (
                                            <span className="text-[10px] text-[#1F1E1B] font-semibold bg-[#DBD5C8] px-2 py-0.5 rounded border border-[#D2CABC]">
                                                {checkInTime}
                                            </span>
                                        ) : rental.check_in_time ? (
                                            <span className="text-[10px] text-[#686259] font-semibold bg-[#DBD5C8] px-1.5 py-0.5 rounded border border-[#D2CABC]">
                                                {formatTime(rental.check_in_time)}
                                            </span>
                                        ) : null}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#686259] font-medium">Check-Out:</span>
                                    <span className="font-bold text-[#1A1916] flex items-center gap-1.5">
                                        {confirmedBooking.check_out_date}
                                        {checkOutTime ? (
                                            <span className="text-[10px] text-[#1F1E1B] font-semibold bg-[#DBD5C8] px-2 py-0.5 rounded border border-[#D2CABC]">
                                                {checkOutTime}
                                            </span>
                                        ) : rental.check_out_time ? (
                                            <span className="text-[10px] text-[#686259] font-semibold bg-[#DBD5C8] px-1.5 py-0.5 rounded border border-[#D2CABC]">
                                                {formatTime(rental.check_out_time)}
                                            </span>
                                        ) : null}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-[#686259] font-medium">Total Price:</span>
                                    <span className="font-bold text-[#1A1916]">₹{confirmedBooking.total_price}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-[#686259] font-medium">Status:</span>
                                    <span className="font-bold text-[#1F1E1B]">
                                        {confirmedBooking.status_display}
                                    </span>
                                </div>
                            </div>

                            <DialogFooter className="gap-2 sm:justify-center pt-2">
                                <Button
                                    asChild
                                    className="bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] text-xs font-semibold rounded-sm h-10 px-4"
                                >
                                    <Link href="/home/guestprofile?tab=bookings">
                                        View in Guest Profile
                                    </Link>
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        onClose();
                                        setConfirmedBooking(null);
                                    }}
                                    className="text-xs font-semibold text-[#1A1916] border border-[#D2CABC] bg-[#EDE8DF] hover:bg-[#DBD5C8] rounded-sm h-10 px-4"
                                >
                                    Done
                                </Button>
                            </DialogFooter>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full max-h-[92vh] sm:max-h-[90vh] overflow-hidden">
                            {/* Sticky Top Section: Property Details & 8-Minute Hold Timer */}
                            <div className="shrink-0 bg-[#E5DFD4] border-b border-[#D2CABC] px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 pr-12 sm:pr-14 z-20">
                                <DialogHeader className="text-left space-y-0">
                                    <div className="flex items-center gap-2.5 sm:gap-3">
                                        {rental.images?.find((img) => img.is_primary)?.image || rental.images?.[0]?.image || rental.og_image ? (
                                            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden shrink-0 border border-[#D2CABC] bg-[#DBD5C8]">
                                                <img
                                                    src={rental.images?.find((img) => img.is_primary)?.image || rental.images?.[0]?.image || rental.og_image}
                                                    alt={rental.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        ) : (
                                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#DBD5C8] border border-[#D2CABC] flex items-center justify-center shrink-0">
                                                <Palmtree size={20} className="text-[#1F1E1B]" />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <DialogTitle className="text-sm sm:text-base font-bold text-[#1A1916] leading-snug truncate">
                                                Reserve {rental.title}
                                            </DialogTitle>
                                            <DialogDescription className="text-[11px] sm:text-xs text-[#686259] font-medium mt-0.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
                                                <span>{numberOfNights} night{numberOfNights === 1 ? "" : "s"}</span>
                                                <span>•</span>
                                                <span className="font-semibold text-[#1A1916]">₹{pricingCalculation.grandTotal.toLocaleString("en-IN")} Total</span>
                                                {rental.city_name ? (
                                                    <>
                                                        <span>•</span>
                                                        <span className="truncate">{rental.city_name}</span>
                                                    </>
                                                ) : rental.category_display ? (
                                                    <>
                                                        <span>•</span>
                                                        <span className="truncate">{rental.category_display}</span>
                                                    </>
                                                ) : null}
                                            </DialogDescription>
                                        </div>
                                    </div>
                                </DialogHeader>

                                {/* 8-minute Hold Window Alert */}
                                <div className="mt-2.5 sm:mt-3 flex items-center justify-between px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-sm bg-emerald-50/95 border border-emerald-300/80 text-xs">
                                    <div className="flex items-center gap-1.5 text-emerald-950 font-medium text-[11px] sm:text-xs">
                                        <Clock size={13} className={holdRemainingSeconds === 0 ? "text-amber-700 shrink-0" : "text-emerald-700 shrink-0"} />
                                        <span>{holdRemainingSeconds === 0 ? "Reservation hold expired:" : "Holding property for:"}</span>
                                    </div>
                                    <span className={`font-mono font-bold text-[11px] sm:text-xs px-2.5 py-0.5 rounded-sm ${holdRemainingSeconds === 0 ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-emerald-700 text-white shadow-xs"}`}>
                                        {Math.floor(holdRemainingSeconds / 60).toString().padStart(2, "0")}:
                                        {(holdRemainingSeconds % 60).toString().padStart(2, "0")} mins
                                    </span>
                                </div>
                            </div>

                            {/* Scrollable Form Content */}
                            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 space-y-4 text-xs no-scrollbar">
                                {/* Dates (Selected from details page) */}
                                <div className="p-3 sm:p-3.5 bg-[#DBD5C8]/45 rounded-lg border border-[#D2CABC] space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-[#686259] uppercase tracking-wider flex items-center gap-1.5">
                                            <Calendar size={13} className="text-[#1F1E1B]" />
                                            Selected Stay Dates
                                        </span>
                                        <span className="text-[10px] font-bold text-[#1A1916] bg-[#DBD5C8] border border-[#D2CABC] px-2.5 py-0.5 rounded-md">
                                            {numberOfNights} {numberOfNights === 1 ? "Night" : "Nights"} Stay
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-0.5">
                                        <div className="bg-[#EDE8DF] border border-[#D2CABC] rounded-md px-3 py-2 sm:px-3.5 sm:py-2.5">
                                            <span className="text-[10px] font-semibold text-[#686259] block uppercase tracking-wider">Check-In</span>
                                            <span className="text-xs font-bold text-[#1A1916] block mt-0.5 truncate">
                                                {checkInDate ? new Date(checkInDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : checkInDate}
                                            </span>
                                        </div>
                                        <div className="bg-[#EDE8DF] border border-[#D2CABC] rounded-md px-3 py-2 sm:px-3.5 sm:py-2.5">
                                            <span className="text-[10px] font-semibold text-[#686259] block uppercase tracking-wider">Check-Out</span>
                                            <span className="text-xs font-bold text-[#1A1916] block mt-0.5 truncate">
                                                {checkOutDate ? new Date(checkOutDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : checkOutDate}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-[#1A1916]">Primary Guest Name</label>
                                    <Input
                                        placeholder="Full Name (e.g. Aarav Sharma)"
                                        value={guestName}
                                        onChange={(e) => setGuestName(e.target.value)}
                                        className="h-10 text-xs font-medium text-[#1A1916] bg-[#EDE8DF] border border-[#D2CABC] rounded-md placeholder:text-[#7A746B] focus:border-[#1F1E1B] focus:ring-1 focus:ring-[#1F1E1B]/20 transition-all"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-semibold text-[#1A1916]">Email Address</label>
                                            {isEmailVerified && (
                                                <span className="text-[10px] text-[#1A1916] font-bold flex items-center gap-1 bg-[#DBD5C8] px-2 py-0.5 rounded-md border border-[#D2CABC]">
                                                    <CheckCircle2 size={11} /> Verified
                                                </span>
                                            )}
                                        </div>
                                        <Input
                                            type="email"
                                            placeholder="guest@example.com"
                                            value={guestEmail}
                                            onChange={(e) => setGuestEmail(e.target.value)}
                                            className="h-10 text-xs font-medium text-[#1A1916] bg-[#EDE8DF] border border-[#D2CABC] rounded-md placeholder:text-[#7A746B] focus:border-[#1F1E1B] focus:ring-1 focus:ring-[#1F1E1B]/20 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-[#1A1916]">
                                            Mobile Number <span className="text-[10px] text-[#686259] font-normal">(10 digits)</span>
                                        </label>
                                        <Input
                                            type="tel"
                                            maxLength={10}
                                            placeholder="9876543210"
                                            value={guestMobile}
                                            onChange={(e) => {
                                                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                                                setGuestMobile(digitsOnly);
                                            }}
                                            className="h-10 text-xs font-medium text-[#1A1916] font-mono tracking-wider bg-[#EDE8DF] border border-[#D2CABC] rounded-md placeholder:text-[#7A746B] focus:border-[#1F1E1B] focus:ring-1 focus:ring-[#1F1E1B]/20 transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Application-styled Timing Selectors */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                                    <AppTimeSelector
                                        label="Arrival Time"
                                        placeholder="Select arrival time"
                                        value={checkInTime}
                                        onChange={setCheckInTime}
                                        defaultPropertyTime={rental.check_in_time}
                                        defaultPropertyLabel="Check-in Default"
                                    />
                                    <AppTimeSelector
                                        label="Departure Time"
                                        placeholder="Select departure time"
                                        value={checkOutTime}
                                        onChange={setCheckOutTime}
                                        defaultPropertyTime={rental.check_out_time}
                                        defaultPropertyLabel="Check-out Default"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-[#1A1916]">Special Notes for Host (Optional)</label>
                                    <Input
                                        placeholder="Late check-in, anniversary setup, airport transfer inquiry..."
                                        value={specialRequests}
                                        onChange={(e) => setSpecialRequests(e.target.value)}
                                        className="h-10 text-xs font-medium text-[#1A1916] bg-[#EDE8DF] border border-[#D2CABC] rounded-md placeholder:text-[#7A746B] focus:border-[#1F1E1B] focus:ring-1 focus:ring-[#1F1E1B]/20 transition-all"
                                    />
                                </div>

                                <div className="space-y-2 pt-2 border-t border-[#D2CABC]/70">
                                    <label className="text-xs font-semibold text-[#1A1916] block">Payment Method</label>
                                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("online")}
                                            className={`p-2.5 rounded-md border text-xs font-semibold flex items-center justify-between transition-all ${
                                                paymentMethod === "online"
                                                    ? "border-[#1F1E1B] bg-[#DBD5C8] text-[#1A1916] shadow-xs"
                                                    : "border-[#D2CABC] bg-[#EDE8DF] text-[#686259] hover:bg-[#DBD5C8]/50 hover:text-[#1A1916]"
                                            }`}
                                        >
                                            <span>UPI / Online Pay</span>
                                            {paymentMethod === "online" && <Check size={14} />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("on_arrival")}
                                            className={`p-2.5 rounded-md border text-xs font-semibold flex items-center justify-between transition-all ${
                                                paymentMethod === "on_arrival"
                                                    ? "border-[#1F1E1B] bg-[#DBD5C8] text-[#1A1916] shadow-xs"
                                                    : "border-[#D2CABC] bg-[#EDE8DF] text-[#686259] hover:bg-[#DBD5C8]/50 hover:text-[#1A1916]"
                                            }`}
                                        >
                                            <span>Pay on Arrival</span>
                                            {paymentMethod === "on_arrival" && <Check size={14} />}
                                        </button>
                                    </div>
                                </div>

                                <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-2.5 pt-3 sm:pt-4 border-t border-[#D2CABC]/70">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={onClose}
                                        disabled={isSubmittingBooking}
                                        className="w-full sm:w-auto h-10 px-4 text-xs font-semibold text-[#686259] hover:text-[#1A1916] border border-[#D2CABC] bg-[#EDE8DF] hover:bg-[#DBD5C8] rounded-md"
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={handleConfirmBooking}
                                        disabled={isSubmittingBooking}
                                        className="w-full sm:w-auto h-10 px-5 bg-[#1F1E1B] hover:bg-[#2C2A26] text-[#EDE8DF] text-xs font-semibold tracking-wide gap-1.5 shadow-sm rounded-md"
                                    >
                                        {isSubmittingBooking ? (
                                            <>
                                                <Loader2 size={13} className="animate-spin text-[#EDE8DF]" />
                                                Processing...
                                            </>
                                        ) : (
                                            paymentMethod === "online"
                                                ? `Pay ₹${pricingCalculation.grandTotal.toLocaleString("en-IN")}`
                                                : "Confirm & Reserve"
                                        )}
                                    </Button>
                                </DialogFooter>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
