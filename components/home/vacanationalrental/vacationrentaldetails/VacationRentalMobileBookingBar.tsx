"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, Calendar, Users, X, ShieldCheck, Zap, Loader2, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { VacationRental } from "@/types/vacationrental.types";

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

interface VacationRentalMobileBookingBarProps {
    rental: VacationRental;
    checkInDate: string;
    setCheckInDate: (date: string) => void;
    checkOutDate: string;
    setCheckOutDate: (date: string) => void;
    guestsCount: number;
    setGuestsCount: (count: number) => void;
    numberOfNights: number;
    pricingCalculation: {
        baseRate?: number;
        staySubtotal: number;
        cleaningFee: number;
        serviceFee: number;
        discount: number;
        grandTotal: number;
    };
    onOpenBookingModal: () => void;
    isCheckingAvailability?: boolean;
}

export function VacationRentalMobileBookingBar({
    rental,
    checkInDate,
    setCheckInDate,
    checkOutDate,
    setCheckOutDate,
    guestsCount,
    setGuestsCount,
    numberOfNights,
    pricingCalculation,
    onOpenBookingModal,
    isCheckingAvailability = false,
}: VacationRentalMobileBookingBarProps) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const formatShortDate = (isoStr: string) => {
        try {
            return new Date(isoStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        } catch {
            return isoStr;
        }
    };

    return (
        <div className="lg:hidden">
            {/* Slide-Up Selection & Dates Drawer */}
            <AnimatePresence>
                {isDrawerOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsDrawerOpen(false)}
                            className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[90]"
                        />
                        <motion.div
                            initial={{ y: "100%" }}
                            animate={{ y: 0 }}
                            exit={{ y: "100%" }}
                            transition={{ type: "spring", damping: 28, stiffness: 260 }}
                            className="fixed bottom-0 left-0 right-0 bg-[#E5DFD4] rounded-t-3xl shadow-2xl z-[100] max-h-[85vh] flex flex-col overflow-hidden border-t border-[#D2CABC]"
                        >
                            {/* Drawer Header */}
                            <div className="px-5 py-4 border-b border-[#D2CABC] flex items-center justify-between bg-[#DBD5C8] shrink-0">
                                <div>
                                    <h3 className="text-sm font-bold text-[#1A1916]">Select Dates &amp; Guests</h3>
                                    <p className="text-xs text-[#686259] font-medium">{rental.title}</p>
                                </div>
                                <button
                                    onClick={() => setIsDrawerOpen(false)}
                                    className="w-8 h-8 rounded-full bg-[#E5DFD4] border border-[#D2CABC] hover:bg-[#DBD5C8] flex items-center justify-center text-[#1A1916] transition-colors"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Drawer Body */}
                            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                                {/* Date Inputs */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-[#DBD5C8]/40 rounded-xl p-3 border border-[#D2CABC]">
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <Calendar size={13} className="text-[#1F1E1B]" />
                                            <span className="text-[10px] font-semibold text-[#686259] uppercase tracking-wider">Check-in</span>
                                        </div>
                                        <input
                                            type="date"
                                            value={checkInDate}
                                            onChange={(e) => {
                                                const newIn = e.target.value;
                                                if (!newIn) return;
                                                setCheckInDate(newIn);
                                                if (newIn && checkOutDate && newIn >= checkOutDate) {
                                                    const next = new Date(newIn);
                                                    next.setDate(next.getDate() + 1);
                                                    setCheckOutDate(next.toISOString().split("T")[0]);
                                                }
                                            }}
                                            min={new Date().toISOString().split("T")[0]}
                                            className="text-xs font-semibold text-[#1A1916] bg-transparent w-full focus:outline-none cursor-pointer"
                                        />
                                    </div>
                                    <div className="bg-[#DBD5C8]/40 rounded-xl p-3 border border-[#D2CABC]">
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <Calendar size={13} className="text-[#1F1E1B]" />
                                            <span className="text-[10px] font-semibold text-[#686259] uppercase tracking-wider">Check-out</span>
                                        </div>
                                        <input
                                            type="date"
                                            value={checkOutDate}
                                            onChange={(e) => setCheckOutDate(e.target.value)}
                                            min={checkInDate}
                                            className="text-xs font-semibold text-[#1A1916] bg-transparent w-full focus:outline-none"
                                        />
                                    </div>
                                </div>

                                {/* Guests Selection */}
                                <div className="bg-[#DBD5C8]/40 rounded-xl p-3.5 border border-[#D2CABC] flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-lg bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center">
                                            <Users size={16} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-semibold text-[#686259] uppercase tracking-wider">Guests</p>
                                            <p className="text-xs font-bold text-[#1A1916]">{guestsCount} Guest{guestsCount > 1 ? "s" : ""}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setGuestsCount(Math.max(1, guestsCount - 1))}
                                            className="w-8 h-8 rounded-md border border-[#D2CABC] bg-[#DBD5C8] hover:bg-[#D2CABC] flex items-center justify-center text-sm font-bold text-[#1A1916] active:scale-95 transition-all"
                                        >
                                            −
                                        </button>
                                        <span className="text-sm font-bold text-[#1A1916] min-w-[16px] text-center">{guestsCount}</span>
                                        <button
                                            type="button"
                                            onClick={() => setGuestsCount(Math.min(rental.max_guests || 20, guestsCount + 1))}
                                            className="w-8 h-8 rounded-md border border-[#D2CABC] bg-[#DBD5C8] hover:bg-[#D2CABC] flex items-center justify-center text-sm font-bold text-[#1A1916] active:scale-95 transition-all"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>

                                {/* Price Breakdown in Drawer */}
                                <div className="p-3.5 bg-[#DBD5C8]/40 rounded-xl border border-[#D2CABC] space-y-2 text-xs">
                                    <div className="flex justify-between text-[#686259]">
                                        <span>₹{parseFloat(rental.dynamic_price_per_night || rental.price_per_night || "0").toLocaleString("en-IN")} × {numberOfNights} night{numberOfNights > 1 ? "s" : ""}</span>
                                        <span className="font-semibold text-[#1A1916]">₹{pricingCalculation.staySubtotal.toLocaleString("en-IN")}</span>
                                    </div>
                                    {pricingCalculation.discount > 0 && (
                                        <div className="flex justify-between text-[#1F1E1B] font-semibold">
                                            <span>Extended Stay Discount</span>
                                            <span>-₹{pricingCalculation.discount.toLocaleString("en-IN")}</span>
                                        </div>
                                    )}
                                    {pricingCalculation.cleaningFee > 0 && (
                                        <div className="flex justify-between text-[#686259]">
                                            <span>Cleaning Fee</span>
                                            <span className="font-semibold text-[#1A1916]">₹{pricingCalculation.cleaningFee.toLocaleString("en-IN")}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-[#686259]">
                                        <span>Platform Service Fee (5%)</span>
                                        <span className="font-semibold text-[#1A1916]">₹{pricingCalculation.serviceFee.toLocaleString("en-IN")}</span>
                                    </div>
                                    <div className="pt-2 border-t border-[#D2CABC] flex justify-between items-baseline font-bold text-[#1A1916] text-sm">
                                        <span>Total Payable</span>
                                        <span className="text-base font-extrabold text-[#1A1916]">₹{pricingCalculation.grandTotal.toLocaleString("en-IN")}</span>
                                    </div>
                                </div>

                                <div className="p-2.5 bg-[#DBD5C8] rounded-xl border border-[#D2CABC] text-[11px] text-[#1A1916] font-medium flex items-center gap-2">
                                    <ShieldCheck size={16} className="shrink-0" />
                                    <span>Instant reservation with verified stay protection.</span>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Static Bottom Bar */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#EDE8DF]/98 backdrop-blur-md border-t border-[#D2CABC] shadow-[0_-4px_25px_rgba(0,0,0,0.08)] px-5 py-3.5 flex items-center justify-between gap-3">
                {/* Left: Total Price and Selection Toggle */}
                <button
                    type="button"
                    onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                    className="flex flex-col text-left group min-w-0"
                >
                    <div className="flex items-baseline gap-1">
                        <span className="text-lg font-extrabold text-[#1A1916] tracking-tight">
                            ₹{pricingCalculation.grandTotal.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-[#686259] tracking-wider">
                            total
                        </span>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#1F1E1B]">
                        <span>
                            {formatShortDate(checkInDate)} – {formatShortDate(checkOutDate)} • {guestsCount} Guest{guestsCount > 1 ? "s" : ""}
                        </span>
                        {isDrawerOpen ? (
                            <ChevronDown size={13} className="shrink-0" />
                        ) : (
                            <ChevronUp size={13} className="shrink-0" />
                        )}
                    </div>
                </button>

                {/* Right: Reserve Button */}
                <Button
                    type="button"
                    onClick={onOpenBookingModal}
                    disabled={isCheckingAvailability || rental.is_active === false}
                    className="bg-[#1F1E1B] hover:bg-[#34322D] text-[#EDE8DF] font-medium text-sm h-12 px-5 rounded-sm shadow-md active:scale-95 transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed tracking-normal"
                >
                    {rental.is_active === false ? (
                        <span>Unavailable</span>
                    ) : isCheckingAvailability ? (
                        <>
                            <Loader2 size={15} className="animate-spin text-white" />
                            <span>Checking...</span>
                        </>
                    ) : (
                        <span>Check Availability</span>
                    )}
                </Button>
            </div>
        </div>
    );
}
