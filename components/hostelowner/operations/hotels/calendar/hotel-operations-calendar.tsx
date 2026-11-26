"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    getLiveCalendarMatrix,
    createPropertyDateBlock,
    deletePropertyDateBlock,
} from "@/services/liveoperationsservices/liveoperations.service";
import {
    createHotelBooking,
    cancelHotelBooking,
} from "@/services/hotelservices/hotel.service";
import type { LiveCalendarMatrix } from "@/types/liveoperations.types";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    Search,
    Filter,
    Plus,
    Lock,
    Unlock,
    User,
    CheckCircle2,
    Clock,
    AlertCircle,
    BedDouble,
    SlidersHorizontal,
    Sparkles,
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
import type { Hotel } from "@/types/hotel.types";

interface HotelTapeChartProps {
    hotels?: Hotel[];
}

interface RoomUnit {
    hotelId: string;
    roomTypeId: number;
    roomNumber: string;
    category: string;
    floor: string;
    status: "clean" | "dirty" | "in_progress" | "maintenance";
}

interface TapeBooking {
    id: string;
    roomNumber: string;
    guestName: string;
    checkIn: string; // YYYY-MM-DD
    checkOut: string; // YYYY-MM-DD
    status: "confirmed" | "checked_in" | "maintenance";
    amount: number;
}

export default function HotelTapeChart({ hotels = [] }: HotelTapeChartProps) {
    const queryClient = useQueryClient();
    const [startDateOffset, setStartDateOffset] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedFloor, setSelectedFloor] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    // Selected Booking / Slot Dialog
    const [selectedSlot, setSelectedSlot] = useState<{
        room: RoomUnit;
        date: string;
        booking?: TapeBooking;
    } | null>(null);
    const [bookingForm, setBookingForm] = useState({
        guestName: "",
        guestEmail: "",
        mobileNumber: "",
        checkIn: "",
        checkOut: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const today = new Date();
    const formatYMD = (d: Date) => d.toISOString().split("T")[0];

    const currentStart = useMemo(() => {
        const d = new Date(today);
        d.setDate(d.getDate() + startDateOffset);
        return formatYMD(d);
    }, [startDateOffset]);

    const { data: matrix } = useQuery<LiveCalendarMatrix>({
        queryKey: ["hotelCalendarMatrix", currentStart],
        queryFn: () => getLiveCalendarMatrix({ stream: "hotel", start_date: currentStart, days: 12 }),
    });

    const [bookings, setBookings] = useState<TapeBooking[]>([]);

    useEffect(() => {
        if (matrix) {
            const liveSlots: TapeBooking[] = [];
            if (matrix.hotel_bookings && matrix.hotel_bookings.length > 0) {
                matrix.hotel_bookings.forEach((b) => {
                    liveSlots.push({
                        id: String(b.id),
                        roomNumber: b.unit_identifier || "101",
                        guestName: b.guest_name,
                        checkIn: b.check_in,
                        checkOut: b.check_out,
                        status: b.status === "checked_in" ? "checked_in" : "confirmed",
                        amount: b.amount,
                    });
                });
            }
            if (matrix.blocks && matrix.blocks.length > 0) {
                matrix.blocks.forEach((blk) => {
                    liveSlots.push({
                        id: String(blk.id),
                        roomNumber: blk.unit_identifier || "101",
                        guestName: blk.notes || blk.reason_display || "Maintenance",
                        checkIn: blk.start_date,
                        checkOut: blk.end_date,
                        status: "maintenance",
                        amount: 0,
                    });
                });
            }
            setBookings(liveSlots);
        }
    }, [matrix]);

    // Available rooms derived from user's hotels
    const availableRooms: RoomUnit[] = useMemo(() => {
        const rooms: RoomUnit[] = [];
        if (hotels && hotels.length > 0) {
            hotels.forEach((h) => {
                if (h.room_types && h.room_types.length > 0) {
                    h.room_types.forEach((rt, idx) => {
                        const rn = rt.room_number || `${(idx + 1) * 101}`;
                        rooms.push({
                            hotelId: h.id,
                            roomTypeId: rt.id,
                            roomNumber: rn,
                            category: rt.name,
                            floor: `Floor ${Math.floor(parseInt(rn) / 100) || 1}`,
                            status: "clean",
                        });
                    });
                }
            });
        }
        return rooms;
    }, [hotels]);

    // Generate 12 consecutive days starting from offset
    const days = useMemo(() => {
        const arr: Date[] = [];
        for (let i = 0; i < 12; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + startDateOffset + i);
            arr.push(d);
        }
        return arr;
    }, [startDateOffset]);

    // Filter rooms
    const filteredRooms = availableRooms.filter((r) => {
        if (selectedCategory !== "all" && r.category !== selectedCategory) return false;
        if (selectedFloor !== "all" && r.floor !== selectedFloor) return false;
        if (searchQuery.trim() && !r.roomNumber.includes(searchQuery.trim()) && !r.category.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false;
        }
        return true;
    });

    // Helper to get booking spanning a specific date for a room
    const getBookingForSlot = (roomNumber: string, dateStr: string) => {
        return bookings.find((b) => b.roomNumber === roomNumber && dateStr >= b.checkIn && dateStr < b.checkOut);
    };

    const addDaysYMD = (ymd: string, daysToAdd: number) => {
        const d = new Date(`${ymd}T00:00:00`);
        d.setDate(d.getDate() + daysToAdd);
        return d.toISOString().split("T")[0];
    };

    const handleSlotClick = (room: RoomUnit, dateStr: string) => {
        const existing = getBookingForSlot(room.roomNumber, dateStr);
        setSelectedSlot({ room, date: dateStr, booking: existing });
        setBookingForm({
            guestName: "",
            guestEmail: "",
            mobileNumber: "",
            checkIn: dateStr,
            checkOut: addDaysYMD(dateStr, 1),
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
            const created = await createHotelBooking({
                hotel_id: selectedSlot.room.hotelId,
                room_type_id: selectedSlot.room.roomTypeId,
                check_in_date: bookingForm.checkIn,
                check_out_date: bookingForm.checkOut,
                number_of_rooms: 1,
                guest_name: guestName,
                guest_email: guestEmail,
                mobile_number: mobileNumber,
                adults_count: 1,
                children_count: 0,
                payment_method: "pay_at_hotel",
            });
            setBookings((prev) => [
                ...prev,
                {
                    id: String(created.id),
                    roomNumber: selectedSlot.room.roomNumber,
                    guestName,
                    checkIn: bookingForm.checkIn,
                    checkOut: bookingForm.checkOut,
                    status: created.status === "checked_in" ? "checked_in" : "confirmed",
                    amount: Number(created.total_amount || 0),
                },
            ]);
            toast.success(`Booked Room ${selectedSlot.room.roomNumber} for ${guestName}`);
            setSelectedSlot(null);
            queryClient.invalidateQueries({ queryKey: ["hotelCalendarMatrix"] });
            queryClient.invalidateQueries({ queryKey: ["hostedHotelBookingsOperations"] });
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to create booking";
            toast.error(typeof msg === "string" ? msg : "Failed to create booking");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReleaseSlot = async () => {
        if (!selectedSlot?.booking) return;
        const currentBooking = selectedSlot.booking;
        setIsSubmitting(true);
        try {
            if (currentBooking.status === "maintenance") {
                if (!currentBooking.id.startsWith("MB-")) {
                    await deletePropertyDateBlock(Number(currentBooking.id));
                }
                setBookings((prev) => prev.filter((b) => b.id !== currentBooking.id));
                toast.success(`Removed maintenance block on Room ${selectedSlot.room.roomNumber}`);
                queryClient.invalidateQueries({ queryKey: ["hotelCalendarMatrix"] });
            } else {
                await cancelHotelBooking(currentBooking.id, "Released by owner from Live Operations Calendar");
                setBookings((prev) => prev.filter((b) => b.id !== currentBooking.id));
                toast.success(`Released booking for ${currentBooking.guestName} on Room ${selectedSlot.room.roomNumber}`);
                queryClient.invalidateQueries({ queryKey: ["hotelCalendarMatrix"] });
                queryClient.invalidateQueries({ queryKey: ["hostedHotelBookingsOperations"] });
            }
            setSelectedSlot(null);
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to release slot";
            toast.error(typeof msg === "string" ? msg : "Failed to release slot");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleBlockMaintenance = async () => {
        if (!selectedSlot) return;
        const sDate = selectedSlot.date;
        const eDate = addDaysYMD(sDate, 1);
        setIsSubmitting(true);
        try {
            const created = await createPropertyDateBlock({
                stream: "hotel",
                hotel: selectedSlot.room.hotelId,
                unit_identifier: selectedSlot.room.roomNumber,
                start_date: sDate,
                end_date: eDate,
                reason: "maintenance",
                notes: `Room ${selectedSlot.room.roomNumber} scheduled maintenance`,
            });
            setBookings((prev) => [
                ...prev,
                {
                    id: String(created.id),
                    roomNumber: selectedSlot.room.roomNumber,
                    guestName: created.notes || "Maintenance",
                    checkIn: sDate,
                    checkOut: eDate,
                    status: "maintenance",
                    amount: 0,
                },
            ]);
            toast.warning(`Room ${selectedSlot.room.roomNumber} blocked for maintenance on ${sDate}`);
            setSelectedSlot(null);
            queryClient.invalidateQueries({ queryKey: ["hotelCalendarMatrix"] });
        } catch (err: any) {
            const msg = err?.data?.detail || err?.message || "Failed to block room for maintenance";
            toast.error(typeof msg === "string" ? msg : "Failed to block room for maintenance");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            {/* Top Bar: Controls & Date Navigator */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Left: Search & Filter */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-44 sm:w-56">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter room or type..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8 pl-8 text-xs bg-background"
                        />
                    </div>

                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="h-8 text-xs w-[140px] bg-background">
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            <SelectItem value="Standard Twin">Standard Twin</SelectItem>
                            <SelectItem value="Deluxe King">Deluxe King</SelectItem>
                            <SelectItem value="Executive Suite">Executive Suite</SelectItem>
                            <SelectItem value="Family Suite">Family Suite</SelectItem>
                            <SelectItem value="Presidential Suite">Presidential Suite</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={selectedFloor} onValueChange={setSelectedFloor}>
                        <SelectTrigger className="h-8 text-xs w-[110px] bg-background">
                            <SelectValue placeholder="Floor" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Floors</SelectItem>
                            <SelectItem value="1st Floor">1st Floor</SelectItem>
                            <SelectItem value="2nd Floor">2nd Floor</SelectItem>
                            <SelectItem value="3rd Floor">3rd Floor</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Right: Date Navigation */}
                <div className="flex items-center gap-2 self-end lg:self-auto">
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStartDateOffset(0)}
                        className="h-8 text-xs px-2.5 font-semibold"
                    >
                        Today
                    </Button>
                    <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border">
                        <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setStartDateOffset((prev) => prev - 7)}
                            className="h-7 w-7 rounded-md cursor-pointer"
                            title="Previous 7 Days"
                        >
                            <ChevronLeft size={14} />
                        </Button>
                        <span className="text-[11px] font-bold px-2 text-foreground tabular-nums">
                            {days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} –{" "}
                            {days[days.length - 1].toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                        <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setStartDateOffset((prev) => prev + 7)}
                            className="h-7 w-7 rounded-md cursor-pointer"
                            title="Next 7 Days"
                        >
                            <ChevronRight size={14} />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Tape Chart Grid */}
            <div className="bg-card border border-border/80 rounded-xl overflow-hidden shadow-2xs">
                {/* Legend Header */}
                <div className="p-3 border-b border-border/70 bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-3">
                        <span className="font-bold text-foreground">Tape Chart Status Legend:</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Checked In
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#312E81] inline-block" /> Confirmed / Reserved
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" /> Maintenance Block (OOO)
                        </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">Click any cell to reserve or block maintenance</span>
                </div>

                {/* Timeline Grid Table */}
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse select-none min-w-[850px]">
                        <thead>
                            <tr className="border-b bg-muted/50 text-[11px]">
                                <th className="p-2.5 text-left font-bold text-foreground w-44 sticky left-0 bg-muted/90 backdrop-blur-xs z-10 border-r">
                                    Physical Room
                                </th>
                                {days.map((d, i) => {
                                    const isToday = d.toDateString() === today.toDateString();
                                    return (
                                        <th
                                            key={i}
                                            className={cn(
                                                "p-2 text-center font-semibold border-r min-w-[70px]",
                                                isToday ? "bg-indigo-50 dark:bg-indigo-950/40 text-[#312E81] dark:text-indigo-300 font-bold" : "text-muted-foreground"
                                            )}
                                        >
                                            <div className="text-[10px] uppercase">{d.toLocaleDateString("en-US", { weekday: "short" })}</div>
                                            <div className="text-xs font-bold tabular-nums">{d.getDate()}</div>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 text-xs">
                            {filteredRooms.map((room) => (
                                <tr key={room.roomNumber} className="hover:bg-muted/20 transition-colors group">
                                    {/* Room Label */}
                                    <td className="p-2.5 sticky left-0 bg-card group-hover:bg-muted/40 z-10 border-r">
                                        <div className="flex items-center justify-between">
                                            <div className="space-y-0.5">
                                                <div className="font-bold text-foreground flex items-center gap-1.5">
                                                    <BedDouble size={13} className="text-[#312E81] dark:text-indigo-400" />
                                                    Room {room.roomNumber}
                                                </div>
                                                <div className="text-[10px] text-muted-foreground truncate">{room.category}</div>
                                            </div>
                                            <span
                                                className={cn(
                                                    "w-2 h-2 rounded-full",
                                                    room.status === "clean" ? "bg-emerald-500" :
                                                    room.status === "dirty" ? "bg-amber-500" :
                                                    room.status === "in_progress" ? "bg-blue-500" : "bg-rose-500"
                                                )}
                                                title={`Room is ${room.status}`}
                                            />
                                        </div>
                                    </td>

                                    {/* Days slots */}
                                    {days.map((d) => {
                                        const dateStr = formatYMD(d);
                                        const booking = getBookingForSlot(room.roomNumber, dateStr);
                                        const isToday = d.toDateString() === today.toDateString();

                                        return (
                                            <td
                                                key={dateStr}
                                                onClick={() => handleSlotClick(room, dateStr)}
                                                className={cn(
                                                    "p-1 border-r text-center cursor-pointer transition-colors relative h-12",
                                                    isToday && !booking ? "bg-indigo-50/40 dark:bg-indigo-950/20" : "",
                                                    !booking && "hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
                                                )}
                                            >
                                                {booking ? (
                                                    <div
                                                        className={cn(
                                                            "h-9 px-2 rounded-md flex items-center justify-start text-[10px] font-bold text-white shadow-2xs overflow-hidden transition-all",
                                                            booking.status === "checked_in" ? "bg-emerald-600 hover:bg-emerald-700" :
                                                            booking.status === "confirmed" ? "bg-[#312E81] hover:bg-[#1E1B4B]" :
                                                            "bg-rose-600 hover:bg-rose-700"
                                                        )}
                                                        title={`${booking.guestName} (${booking.checkIn} to ${booking.checkOut})`}
                                                    >
                                                        <span className="truncate">
                                                            {booking.status === "maintenance" ? "🔧 Maintenance" : `👤 ${booking.guestName}`}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center opacity-0 hover:opacity-100 text-[10px] text-muted-foreground font-semibold">
                                                        + Book
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Slot Interaction Modal */}
            {selectedSlot && (
                <Dialog open={!!selectedSlot} onOpenChange={() => setSelectedSlot(null)}>
                    <DialogContent className="max-w-md p-5 rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <BedDouble size={16} className="text-[#312E81]" />
                                Room {selectedSlot.room.roomNumber} — {selectedSlot.date}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                {selectedSlot.booking ? "Active reservation or maintenance block details." : "Empty slot available for guest reservation or maintenance."}
                            </DialogDescription>
                        </DialogHeader>

                        {selectedSlot.booking ? (
                            <div className="space-y-3 py-2 text-xs">
                                <div className="p-3 rounded-lg bg-muted/60 space-y-1.5 border">
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground font-medium">Guest / Purpose:</span>
                                        <span className="font-bold text-foreground">{selectedSlot.booking.guestName}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground font-medium">Dates:</span>
                                        <span className="font-semibold text-foreground">{selectedSlot.booking.checkIn} to {selectedSlot.booking.checkOut}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-muted-foreground font-medium">Status:</span>
                                        <Badge variant={selectedSlot.booking.status === "checked_in" ? "default" : "secondary"} className="text-[10px] uppercase">
                                            {selectedSlot.booking.status}
                                        </Badge>
                                    </div>
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={handleReleaseSlot}
                                    disabled={isSubmitting}
                                    className="w-full text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200"
                                >
                                    <Unlock size={13} /> Release Slot / Clear Block
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-3 py-2 text-xs">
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
                                        onClick={handleCreateBooking}
                                        disabled={isSubmitting}
                                        className="bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs gap-1.5 font-semibold h-9 shadow-xs"
                                    >
                                        <Plus size={13} /> Book Guest
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleBlockMaintenance}
                                        disabled={isSubmitting}
                                        className="text-xs gap-1.5 h-9 font-semibold text-amber-700 hover:bg-amber-50 border-amber-300"
                                    >
                                        <Lock size={13} /> Block for OOO
                                    </Button>
                                </div>
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedSlot(null)} className="text-xs">
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
