"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getHousekeepingTasks,
    updateHousekeepingTask,
    markHousekeepingReady,
} from "@/services/liveoperationsservices/liveoperations.service";
import type { HousekeepingTask } from "@/types/liveoperations.types";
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
    Table,
    TableHeader,
    TableBody,
    TableHead,
    TableRow,
    TableCell,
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

export default function HotelHousekeepingBoard({ hotels = [] }: HotelHousekeepingBoardProps) {
    const queryClient = useQueryClient();
    const { data: liveTasks = [], refetch, isRefetching } = useQuery<HousekeepingTask[]>({
        queryKey: ["hotelHousekeepingTasks"],
        queryFn: () => getHousekeepingTasks({ stream: "hotel" }),
    });

    const [rooms, setRooms] = useState<RoomHousekeeping[]>([]);
    const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedRoom, setSelectedRoom] = useState<RoomHousekeeping | null>(null);

    useEffect(() => {
        if (liveTasks && liveTasks.length > 0) {
            setRooms(
                liveTasks.map((t) => ({
                    roomNumber: t.unit_identifier,
                    category: t.property_name || "Hotel Room",
                    floor: t.floor || "Floor 1",
                    status: (t.status === "ready" ? "clean" : t.status === "inspection_needed" ? "inspected" : t.status) as HousekeepingStatus,
                    assignedStaff: t.assigned_staff || "Staff Member",
                    priority: (t.priority === "high" ? "urgent" : t.priority) as "urgent" | "normal" | "low",
                    lastCleaned: t.linen_changed ? "Linen Replaced" : "Needs Service",
                    note: t.notes,
                }))
            );
        }
    }, [liveTasks]);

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

    const updateRoomStatus = async (roomNumber: string, newStatus: HousekeepingStatus) => {
        setRooms((prev) =>
            prev.map((r) =>
                r.roomNumber === roomNumber ? { ...r, status: newStatus, lastCleaned: newStatus === "clean" ? "Just now" : r.lastCleaned } : r
            )
        );
        toast.success(`Room ${roomNumber} updated to "${newStatus.replace("_", " ").toUpperCase()}"`);
        if (selectedRoom && selectedRoom.roomNumber === roomNumber) {
            setSelectedRoom((prev) => prev ? { ...prev, status: newStatus } : null);
        }

        const match = liveTasks.find((t) => t.unit_identifier === roomNumber);
        if (match) {
            try {
                if (newStatus === "clean" || newStatus === "inspected") {
                    await markHousekeepingReady(match.id);
                } else {
                    await updateHousekeepingTask(match.id, { status: newStatus as any });
                }
                queryClient.invalidateQueries({ queryKey: ["hotelHousekeepingTasks"] });
            } catch (err) {
                // silently keep local state
            }
        }
    };

    const getStatusBadge = (status: HousekeepingStatus) => {
        switch (status) {
            case "clean":
                return (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <CheckCircle2 size={12} />
                        <span>Clean & Ready</span>
                    </Badge>
                );
            case "dirty":
                return (
                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <AlertCircle size={12} />
                        <span>Needs Turnover</span>
                    </Badge>
                );
            case "in_progress":
                return (
                    <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <Clock size={12} />
                        <span>In Progress</span>
                    </Badge>
                );
            case "inspected":
                return (
                    <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <UserCheck size={12} />
                        <span>Inspected</span>
                    </Badge>
                );
            case "ooo":
                return (
                    <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <Wrench size={12} />
                        <span>Out of Order</span>
                    </Badge>
                );
        }
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Bar: Section Context (Left) & Search/Filter Controls (Straight Right Side) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-amber-500 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Live Room Cleanliness & Turnovers
                    </span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                        Live Sync
                    </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    <div className="relative w-48 sm:w-60">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter room or category..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>

                    <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[125px] bg-background">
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

                    <div className="text-[11px] text-muted-foreground font-medium hidden md:flex items-center gap-1 pl-1">
                        <span>Showing <strong className="text-foreground">{filteredRooms.length}</strong> of {rooms.length}</span>
                    </div>
                </div>
            </div>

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

            {/* Housekeeping Tabular Form */}
            <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/40">
                            <TableRow className="border-b border-border/80 hover:bg-transparent">
                                <TableHead className="w-[140px] pl-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Room No.
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Room Type & Floor
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Status
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Priority
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Linen & Turnover
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Assignee
                                </TableHead>
                                <TableHead className="pr-4 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRooms.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-36 text-center text-xs text-muted-foreground">
                                        No rooms found matching your filter criteria.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRooms.map((room) => (
                                    <TableRow
                                        key={room.roomNumber}
                                        className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                                    >
                                        <TableCell className="py-3.5 pl-4 whitespace-nowrap">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] font-bold text-xs bg-indigo-50 text-indigo-900 border border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800/80">
                                                <BedDouble size={12} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                                                <span>Room {room.roomNumber.replace(/^Room\s*/i, "")}</span>
                                            </span>
                                        </TableCell>

                                        <TableCell className="py-3.5">
                                            <div className="space-y-0.5">
                                                <p className="font-semibold text-xs text-foreground leading-snug">
                                                    {room.category}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {room.floor}
                                                </p>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            {getStatusBadge(room.status)}
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            {room.priority === "urgent" ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-[3px] border border-rose-200 dark:border-rose-800/60">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                                                    Urgent
                                                </span>
                                            ) : room.priority === "normal" ? (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-[3px]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                                    Normal
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground px-2 py-0.5">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                                    Low
                                                </span>
                                            )}
                                        </TableCell>

                                        <TableCell className="py-3.5">
                                            <div className="space-y-0.5 max-w-[240px]">
                                                <span className="text-xs text-foreground font-medium flex items-center gap-1">
                                                    <Sparkles size={11} className="text-amber-500 shrink-0" />
                                                    {room.lastCleaned}
                                                </span>
                                                {room.note && (
                                                    <p className="text-[11px] text-muted-foreground italic truncate" title={room.note}>
                                                        "{room.note}"
                                                    </p>
                                                )}
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                                                <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0 border border-border/60">
                                                    {room.assignedStaff.charAt(0)}
                                                </div>
                                                <span>{room.assignedStaff}</span>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 pr-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {room.status !== "clean" && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => updateRoomStatus(room.roomNumber, "clean")}
                                                        className="h-7 px-2.5 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-[4px] gap-1 cursor-pointer transition-colors shadow-none"
                                                        title="Mark Clean & Ready"
                                                    >
                                                        <CheckCircle2 size={12} />
                                                        <span>Ready</span>
                                                    </Button>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setSelectedRoom(room)}
                                                    className="h-7 px-2.5 text-[11px] font-semibold rounded-[4px] border-border/80 hover:bg-accent cursor-pointer"
                                                >
                                                    <span>Change</span>
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Room Status Action Dialog */}
            {selectedRoom && (
                <Dialog open={!!selectedRoom} onOpenChange={() => setSelectedRoom(null)}>
                    <DialogContent className="sm:max-w-2xl p-5 rounded-md border border-border/80 bg-card shadow-lg">
                        <DialogHeader className="space-y-1">
                            <DialogTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                                <span className="w-7 h-7 rounded-md bg-muted/80 border border-border/70 flex items-center justify-center shrink-0">
                                    <BedDouble size={14} className="text-foreground" />
                                </span>
                                <span>Room {selectedRoom.roomNumber.replace(/^Room\s*/i, "")} Housekeeping Status</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground pl-9">
                                {selectedRoom.category} • {selectedRoom.floor}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-2.5 py-2 text-xs">
                            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                                Quick Status Transition
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "clean")}
                                    className={cn(
                                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                        selectedRoom.status === "clean"
                                            ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500/30"
                                            : "bg-background/70 text-foreground border-border/80 hover:bg-emerald-500/10 hover:border-emerald-500/40"
                                    )}
                                >
                                    <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                    <span>Mark Clean</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "in_progress")}
                                    className={cn(
                                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                        selectedRoom.status === "in_progress"
                                            ? "bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/50 ring-1 ring-blue-500/30"
                                            : "bg-background/70 text-foreground border-border/80 hover:bg-blue-500/10 hover:border-blue-500/40"
                                    )}
                                >
                                    <Clock size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                                    <span>Mark In-Progress</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "inspected")}
                                    className={cn(
                                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                        selectedRoom.status === "inspected"
                                            ? "bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/50 ring-1 ring-purple-500/30"
                                            : "bg-background/70 text-foreground border-border/80 hover:bg-purple-500/10 hover:border-purple-500/40"
                                    )}
                                >
                                    <UserCheck size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
                                    <span>Mark Inspected</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => updateRoomStatus(selectedRoom.roomNumber, "ooo")}
                                    className={cn(
                                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                        selectedRoom.status === "ooo"
                                            ? "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/50 ring-1 ring-rose-500/30"
                                            : "bg-background/70 text-foreground border-border/80 hover:bg-rose-500/10 hover:border-rose-500/40"
                                    )}
                                >
                                    <Wrench size={15} className="text-rose-600 dark:text-rose-400 shrink-0" />
                                    <span>Mark Out of Order</span>
                                </button>
                            </div>
                        </div>

                        <DialogFooter className="pt-2 border-t border-border/60">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedRoom(null)} className="text-xs cursor-pointer">
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
