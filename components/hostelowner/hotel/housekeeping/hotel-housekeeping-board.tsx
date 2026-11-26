"use client";

import { useState } from "react";
import {
    Sparkles,
    CheckCircle2,
    Clock,
    AlertCircle,
    BedDouble,
    Wrench,
    Users,
    Filter,
    Search,
    ShieldAlert,
    RefreshCw,
    UserCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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

interface HotelHousekeepingBoardProps {
    hotels?: Hotel[];
}

type HousekeepingStatus = "clean" | "dirty" | "in_progress" | "inspected" | "ooo";

interface RoomHousekeeping {
    roomNumber: string;
    category: string;
    floor: string;
    status: HousekeepingStatus;
    assignedStaff: string;
    priority: "urgent" | "normal" | "low";
    lastCleaned: string;
    note?: string;
}

const MOCK_ROOM_BOARD: RoomHousekeeping[] = [
    { roomNumber: "101", category: "Standard Twin", floor: "1st Floor", status: "clean", assignedStaff: "Ramesh K.", priority: "normal", lastCleaned: "Today, 10:30 AM" },
    { roomNumber: "102", category: "Standard Twin", floor: "1st Floor", status: "dirty", assignedStaff: "Sunita D.", priority: "urgent", lastCleaned: "Yesterday, 3:00 PM", note: "Guest checked out at 11 AM. Needs fresh linen." },
    { roomNumber: "103", category: "Deluxe King", floor: "1st Floor", status: "in_progress", assignedStaff: "Sunita D.", priority: "urgent", lastCleaned: "In progress now" },
    { roomNumber: "104", category: "Deluxe King", floor: "1st Floor", status: "inspected", assignedStaff: "Supervisor Anita", priority: "normal", lastCleaned: "Today, 11:15 AM" },
    { roomNumber: "201", category: "Executive Suite", floor: "2nd Floor", status: "clean", assignedStaff: "Mohan P.", priority: "normal", lastCleaned: "Today, 09:45 AM" },
    { roomNumber: "202", category: "Executive Suite", floor: "2nd Floor", status: "dirty", assignedStaff: "Mohan P.", priority: "normal", lastCleaned: "Yesterday, 6:00 PM" },
    { roomNumber: "203", category: "Family Suite", floor: "2nd Floor", status: "clean", assignedStaff: "Ramesh K.", priority: "normal", lastCleaned: "Today, 10:00 AM" },
    { roomNumber: "301", category: "Presidential Suite", floor: "3rd Floor", status: "inspected", assignedStaff: "Supervisor Anita", priority: "urgent", lastCleaned: "Today, 12:00 PM" },
    { roomNumber: "302", category: "Presidential Suite", floor: "3rd Floor", status: "ooo", assignedStaff: "Maintenance Team", priority: "urgent", lastCleaned: "Under Repair", note: "AC water compressor leakage repair." },
];

export default function HotelHousekeepingBoard({ hotels = [] }: HotelHousekeepingBoardProps) {
    const [rooms, setRooms] = useState<RoomHousekeeping[]>(MOCK_ROOM_BOARD);
    const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedRoom, setSelectedRoom] = useState<RoomHousekeeping | null>(null);

    const filteredRooms = rooms.filter((r) => {
        if (selectedStatusFilter !== "all" && r.status !== selectedStatusFilter) return false;
        if (searchQuery.trim() && !r.roomNumber.includes(searchQuery.trim()) && !r.category.toLowerCase().includes(searchQuery.toLowerCase())) {
            return false;
        }
        return true;
    });

    const counts = {
        clean: rooms.filter((r) => r.status === "clean").length,
        dirty: rooms.filter((r) => r.status === "dirty").length,
        in_progress: rooms.filter((r) => r.status === "in_progress").length,
        inspected: rooms.filter((r) => r.status === "inspected").length,
        ooo: rooms.filter((r) => r.status === "ooo").length,
    };

    const updateRoomStatus = (roomNumber: string, newStatus: HousekeepingStatus) => {
        setRooms((prev) =>
            prev.map((r) =>
                r.roomNumber === roomNumber ? { ...r, status: newStatus, lastCleaned: newStatus === "clean" ? "Just now" : r.lastCleaned } : r
            )
        );
        toast.success(`Room ${roomNumber} updated to "${newStatus.replace("_", " ").toUpperCase()}"`);
        if (selectedRoom && selectedRoom.roomNumber === roomNumber) {
            setSelectedRoom((prev) => prev ? { ...prev, status: newStatus } : null);
        }
    };

    const getStatusBadge = (status: HousekeepingStatus) => {
        switch (status) {
            case "clean":
                return <Badge className="bg-emerald-600 text-white font-bold text-[10px]">Clean</Badge>;
            case "dirty":
                return <Badge className="bg-amber-600 text-white font-bold text-[10px]">Dirty (Needs Clean)</Badge>;
            case "in_progress":
                return <Badge className="bg-blue-600 text-white font-bold text-[10px]">In Progress</Badge>;
            case "inspected":
                return <Badge className="bg-purple-600 text-white font-bold text-[10px]">Inspected & Ready</Badge>;
            case "ooo":
                return <Badge className="bg-rose-600 text-white font-bold text-[10px]">Out of Order</Badge>;
        }
    };

    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            {/* KPI Counter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Clean</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">{counts.clean}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Ready for arrival</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Dirty / Pending</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">{counts.dirty}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Needs turnover</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <AlertCircle size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">In Progress</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400 tabular-nums leading-none">{counts.in_progress}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Staff cleaning</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <Clock size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Inspected</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-purple-600 dark:text-purple-400 tabular-nums leading-none">{counts.inspected}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Audited & verified</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
                            <UserCheck size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Out of Order (OOO)</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums leading-none">{counts.ooo}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Repair block</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
                            <Wrench size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filter and Control Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 bg-card rounded-xl border border-border/80 shadow-2xs">
                <div className="flex items-center gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter by room number or category..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 h-9 text-xs bg-background"
                        />
                    </div>
                    <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
                        <SelectTrigger className="h-9 text-xs w-[130px] bg-background">
                            <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Rooms</SelectItem>
                            <SelectItem value="clean">Clean</SelectItem>
                            <SelectItem value="dirty">Dirty</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="inspected">Inspected</SelectItem>
                            <SelectItem value="ooo">Out of Order</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Room Housekeeping Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredRooms.map((room) => (
                    <Card
                        key={room.roomNumber}
                        onClick={() => setSelectedRoom(room)}
                        className="border border-border/80 bg-card rounded-xl p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3"
                    >
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="w-8 h-8 rounded-lg bg-[#312E81] text-white font-extrabold text-xs flex items-center justify-center">
                                        {room.roomNumber}
                                    </span>
                                    <div>
                                        <h4 className="text-xs font-bold text-foreground">{room.category}</h4>
                                        <p className="text-[10px] text-muted-foreground">{room.floor}</p>
                                    </div>
                                </div>
                                {getStatusBadge(room.status)}
                            </div>

                            {room.note && (
                                <p className="text-[11px] bg-muted/60 p-2 rounded-md border text-muted-foreground italic leading-relaxed">
                                    "{room.note}"
                                </p>
                            )}
                        </div>

                        <div className="pt-2 border-t flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Assignee: <strong className="text-foreground">{room.assignedStaff}</strong></span>
                            <span>{room.lastCleaned}</span>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Room Status Action Dialog */}
            {selectedRoom && (
                <Dialog open={!!selectedRoom} onOpenChange={() => setSelectedRoom(null)}>
                    <DialogContent className="max-w-md p-5 rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <BedDouble size={16} className="text-[#312E81]" />
                                Room {selectedRoom.roomNumber} Housekeeping Status
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                {selectedRoom.category} • Floor: {selectedRoom.floor}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3 py-2 text-xs">
                            <p className="text-muted-foreground font-medium">Quick Status Transition:</p>
                            <div className="grid grid-cols-2 gap-2">
                                <Button
                                    size="sm"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "clean")}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-9"
                                >
                                    ✓ Mark Clean
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "in_progress")}
                                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold h-9"
                                >
                                    ⏳ Mark In-Progress
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "inspected")}
                                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold h-9"
                                >
                                    ⭐ Mark Inspected
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "ooo")}
                                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold h-9"
                                >
                                    🔧 Mark Out of Order
                                </Button>
                            </div>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedRoom(null)} className="text-xs">
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
