"use client";

import { useState, useMemo } from "react";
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

const DEFAULT_ROOMS: RoomUnit[] = [
    { roomNumber: "101", category: "Standard Twin", floor: "1st Floor", status: "clean" },
    { roomNumber: "102", category: "Standard Twin", floor: "1st Floor", status: "clean" },
    { roomNumber: "103", category: "Deluxe King", floor: "1st Floor", status: "dirty" },
    { roomNumber: "104", category: "Deluxe King", floor: "1st Floor", status: "clean" },
    { roomNumber: "201", category: "Executive Suite", floor: "2nd Floor", status: "clean" },
    { roomNumber: "202", category: "Executive Suite", floor: "2nd Floor", status: "in_progress" },
    { roomNumber: "203", category: "Family Suite", floor: "2nd Floor", status: "clean" },
    { roomNumber: "301", category: "Presidential Suite", floor: "3rd Floor", status: "clean" },
    { roomNumber: "302", category: "Presidential Suite", floor: "3rd Floor", status: "maintenance" },
];

export default function HotelTapeChart({ hotels = [] }: HotelTapeChartProps) {
    const [startDateOffset, setStartDateOffset] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedFloor, setSelectedFloor] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    // Selected Booking / Slot Dialog
    const [selectedSlot, setSelectedSlot] = useState<{
        roomNumber: string;
        date: string;
        booking?: TapeBooking;
    } | null>(null);

    // Initial Mock Tape Bookings
    const today = new Date();
    const formatYMD = (d: Date) => d.toISOString().split("T")[0];

    const [bookings, setBookings] = useState<TapeBooking[]>(() => {
        const d0 = new Date(today);
        const d1 = new Date(today); d1.setDate(d1.getDate() + 2);
        const d2 = new Date(today); d2.setDate(d2.getDate() - 1);
        const d3 = new Date(today); d3.setDate(d3.getDate() + 3);
        const d4 = new Date(today); d4.setDate(d4.getDate() + 1);
        const d5 = new Date(today); d5.setDate(d5.getDate() + 4);

        return [
            {
                id: "TB-101",
                roomNumber: "101",
                guestName: "Vikram Malhotra",
                checkIn: formatYMD(d0),
                checkOut: formatYMD(d1),
                status: "checked_in",
                amount: 6998,
            },
            {
                id: "TB-103",
                roomNumber: "103",
                guestName: "Sneha Reddy",
                checkIn: formatYMD(d2),
                checkOut: formatYMD(d3),
                status: "checked_in",
                amount: 10497,
            },
            {
                id: "TB-201",
                roomNumber: "201",
                guestName: "Arun Sharma",
                checkIn: formatYMD(d4),
                checkOut: formatYMD(d5),
                status: "confirmed",
                amount: 14997,
            },
            {
                id: "TB-302",
                roomNumber: "302",
                guestName: "AC Plumbing Repair",
                checkIn: formatYMD(d0),
                checkOut: formatYMD(d5),
                status: "maintenance",
                amount: 0,
            },
        ];
    });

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
    const filteredRooms = DEFAULT_ROOMS.filter((r) => {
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

    const handleSlotClick = (roomNumber: string, dateStr: string) => {
        const existing = getBookingForSlot(roomNumber, dateStr);
        setSelectedSlot({ roomNumber, date: dateStr, booking: existing });
    };

    const handleCreateBlock = () => {
        if (!selectedSlot) return;
        const newBooking: TapeBooking = {
            id: `TB-${Date.now().toString().slice(-4)}`,
            roomNumber: selectedSlot.roomNumber,
            guestName: "Direct Walk-in Guest",
            checkIn: selectedSlot.date,
            checkOut: new Date(new Date(selectedSlot.date).getTime() + 86400000).toISOString().split("T")[0],
            status: "confirmed",
            amount: 3499,
        };
        setBookings((prev) => [...prev, newBooking]);
        toast.success(`Reserved Room ${selectedSlot.roomNumber} for ${selectedSlot.date}`);
        setSelectedSlot(null);
    };

    const handleMaintenanceToggle = () => {
        if (!selectedSlot) return;
        if (selectedSlot.booking?.status === "maintenance") {
            setBookings((prev) => prev.filter((b) => b.id !== selectedSlot.booking?.id));
            toast.success(`Removed maintenance block on Room ${selectedSlot.roomNumber}`);
        } else {
            const block: TapeBooking = {
                id: `MB-${Date.now().toString().slice(-4)}`,
                roomNumber: selectedSlot.roomNumber,
                guestName: "Maintenance Block",
                checkIn: selectedSlot.date,
                checkOut: new Date(new Date(selectedSlot.date).getTime() + 86400000 * 2).toISOString().split("T")[0],
                status: "maintenance",
                amount: 0,
            };
            setBookings((prev) => [...prev, block]);
            toast.warning(`Room ${selectedSlot.roomNumber} blocked for maintenance`);
        }
        setSelectedSlot(null);
    };

    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            {/* Top Bar: Controls & Date Navigator */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-card p-3.5 sm:p-4 rounded-xl border border-border/80 shadow-2xs">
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
                                        const isStart = booking && booking.checkIn === dateStr;
                                        const isToday = d.toDateString() === today.toDateString();

                                        return (
                                            <td
                                                key={dateStr}
                                                onClick={() => handleSlotClick(room.roomNumber, dateStr)}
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
                                                        {isStart ? (
                                                            <span className="truncate">
                                                                {booking.status === "maintenance" ? "🔧 Maintenance" : `👤 ${booking.guestName}`}
                                                            </span>
                                                        ) : (
                                                            <span className="opacity-40">•••</span>
                                                        )}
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
                                Room {selectedSlot.roomNumber} — {selectedSlot.date}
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
                                    onClick={handleMaintenanceToggle}
                                    className="w-full text-xs gap-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200"
                                >
                                    <Unlock size={13} /> Release Slot / Clear Block
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-3 py-2 text-xs">
                                <p className="text-muted-foreground">
                                    Would you like to register a walk-in reservation or block this room for technical repair/maintenance?
                                </p>
                                <div className="grid grid-cols-2 gap-2 pt-2">
                                    <Button
                                        onClick={handleCreateBlock}
                                        className="bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs gap-1.5 font-semibold h-9 shadow-xs"
                                    >
                                        <Plus size={13} /> Quick Walk-in
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleMaintenanceToggle}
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
