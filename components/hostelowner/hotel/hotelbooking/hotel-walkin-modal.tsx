"use client";

import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    User,
    Phone,
    Mail,
    BedDouble,
    Calendar,
    CreditCard,
    CheckCircle2,
    Plus,
} from "lucide-react";
import { toast } from "sonner";
import type { Hotel } from "@/types/hotel.types";

interface HotelWalkinModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    hotels?: Hotel[];
    onSuccess?: (booking: any) => void;
}

export default function HotelWalkinModal({
    open,
    onOpenChange,
    hotels = [],
    onSuccess,
}: HotelWalkinModalProps) {
    const todayStr = new Date().toISOString().split("T")[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];

    const [guestName, setGuestName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [roomType, setRoomType] = useState("Deluxe King Suite");
    const [roomNumber, setRoomNumber] = useState("101");
    const [checkIn, setCheckIn] = useState(todayStr);
    const [checkOut, setCheckOut] = useState(tomorrowStr);
    const [adults, setAdults] = useState("2");
    const [paymentMethod, setPaymentMethod] = useState("cash");
    const [tariff, setTariff] = useState("3499");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!guestName.trim()) {
            toast.error("Please enter guest name.");
            return;
        }
        if (!phone.trim()) {
            toast.error("Please enter guest phone number.");
            return;
        }

        setIsSubmitting(true);
        setTimeout(() => {
            const randomSuffix = Math.floor(1000 + Math.random() * 9000);
            const walkinBooking = {
                id: `HTL-W${randomSuffix}`,
                booking_reference: `HTL-W${randomSuffix}`,
                guest_details: {
                    guest_name: guestName.trim(),
                    mobile_number: phone.trim(),
                    guest_email: email.trim() || "walkin@guest.com",
                    adults_count: parseInt(adults) || 1,
                    children_count: 0,
                },
                room_type_name: roomType,
                check_in_date: checkIn,
                check_out_date: checkOut,
                total_amount: tariff,
                status: "checked_in",
                payment_details: {
                    payment_method: paymentMethod,
                    payment_status: "paid",
                    total_amount: tariff,
                },
            };

            toast.success("Walk-in Reservation created and Checked In!", {
                description: `Room ${roomNumber} allocated to ${guestName}.`,
            });
            setIsSubmitting(false);
            onOpenChange(false);
            if (onSuccess) onSuccess(walkinBooking);
        }, 300);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg p-5 rounded-2xl">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle className="text-base font-bold flex items-center gap-2">
                            <Plus size={16} className="text-[#312E81]" />
                            Create Offline / Walk-in Booking
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Instantly check in walk-in guests at front desk and assign physical room numbers.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3.5 text-xs">
                        {/* Guest Details */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Primary Guest Name *</Label>
                                <Input
                                    placeholder="e.g. Rahul Verma"
                                    value={guestName}
                                    onChange={(e) => setGuestName(e.target.value)}
                                    className="h-8 text-xs"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Mobile Number *</Label>
                                <Input
                                    placeholder="+91 98765 43210"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="h-8 text-xs"
                                    required
                                />
                            </div>
                        </div>

                        {/* Room & Allocation */}
                        <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-muted/50 border">
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-muted-foreground">Room Category</Label>
                                <Select value={roomType} onValueChange={setRoomType}>
                                    <SelectTrigger className="h-8 text-xs bg-background">
                                        <SelectValue placeholder="Room Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Standard Twin Room">Standard Twin Room</SelectItem>
                                        <SelectItem value="Deluxe King Suite">Deluxe King Suite</SelectItem>
                                        <SelectItem value="Executive Business Suite">Executive Business Suite</SelectItem>
                                        <SelectItem value="Family Suite">Family Suite</SelectItem>
                                        <SelectItem value="Presidential Suite">Presidential Suite</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-muted-foreground">Assigned Room #</Label>
                                <Select value={roomNumber} onValueChange={setRoomNumber}>
                                    <SelectTrigger className="h-8 text-xs bg-background font-bold">
                                        <SelectValue placeholder="Room #" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="101">Room 101 (Clean)</SelectItem>
                                        <SelectItem value="102">Room 102 (Clean)</SelectItem>
                                        <SelectItem value="104">Room 104 (Inspected)</SelectItem>
                                        <SelectItem value="201">Room 201 (Clean)</SelectItem>
                                        <SelectItem value="203">Room 203 (Clean)</SelectItem>
                                        <SelectItem value="301">Room 301 (Inspected)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Dates */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Check-in Date</Label>
                                <Input
                                    type="date"
                                    value={checkIn}
                                    onChange={(e) => setCheckIn(e.target.value)}
                                    className="h-8 text-xs"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">Check-out Date</Label>
                                <Input
                                    type="date"
                                    value={checkOut}
                                    onChange={(e) => setCheckOut(e.target.value)}
                                    className="h-8 text-xs"
                                    required
                                />
                            </div>
                        </div>

                        {/* Payment & Rate */}
                        <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-foreground">Total Tariff (₹)</Label>
                                <Input
                                    type="number"
                                    value={tariff}
                                    onChange={(e) => setTariff(e.target.value)}
                                    className="h-8 text-xs font-bold bg-background text-foreground"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-foreground">Payment Method</Label>
                                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                    <SelectTrigger className="h-8 text-xs bg-background">
                                        <SelectValue placeholder="Payment Mode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Cash on Desk</SelectItem>
                                        <SelectItem value="upi">UPI / QR Code</SelectItem>
                                        <SelectItem value="card">Card POS Swipe</SelectItem>
                                        <SelectItem value="pay_later">Pay on Checkout</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                            className="text-xs"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs font-semibold gap-1.5 shadow-xs"
                        >
                            <CheckCircle2 size={13} />
                            <span>Confirm & Check In</span>
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
