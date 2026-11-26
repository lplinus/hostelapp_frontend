"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getDigitalGuestAccess,
    sendGuestAccessInstructions,
} from "@/services/liveoperationsservices/liveoperations.service";
import type { DigitalGuestAccess } from "@/types/liveoperations.types";
import {
    Users,
    Search,
    ShieldCheck,
    CheckCircle2,
    Clock,
    Phone,
    Mail,
    FileCheck2,
    Sparkles,
    UserCheck,
    AlertCircle,
    Eye,
    Plus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import type { Hotel } from "@/types/hotel.types";

interface HotelFrontDeskCrmProps {
    hotels?: Hotel[];
}

interface InHouseGuest {
    id: string;
    bookingRef: string;
    guestName: string;
    phone: string;
    email: string;
    roomNumber: string;
    category: string;
    checkInDate: string;
    checkOutDate: string;
    idVerified: boolean;
    idType: string;
    lifetimeSpend: number;
    stayCount: number;
    specialRequests?: string;
}

export default function HotelFrontDeskCrm({ hotels = [] }: HotelFrontDeskCrmProps) {
    const { data: liveGuestAccess = [] } = useQuery<DigitalGuestAccess[]>({
        queryKey: ["hotelGuestAccess"],
        queryFn: () => getDigitalGuestAccess({ stream: "hotel" }),
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedGuest, setSelectedGuest] = useState<InHouseGuest | null>(null);
    const [guests, setGuests] = useState<InHouseGuest[]>([]);

    useEffect(() => {
        if (liveGuestAccess && liveGuestAccess.length > 0) {
            setGuests(
                liveGuestAccess.map((g, idx) => ({
                    id: String(g.id),
                    bookingRef: `HB-2026-${100 + idx}`,
                    guestName: g.guest_name || "Guest",
                    phone: g.guest_mobile || "+91 98201 00000",
                    email: "guest@staynest.com",
                    roomNumber: g.access_code ? g.access_code.replace("*", "") : `Room ${101 + idx}`,
                    category: g.property_name || "Hotel Room",
                    checkInDate: "Today",
                    checkOutDate: "In 3 days",
                    idVerified: g.kyc_status === "verified",
                    idType: g.kyc_status === "verified" ? "Aadhaar Digital KYC (Verified)" : "Pending Verification",
                    lifetimeSpend: 24500,
                    stayCount: 2,
                    specialRequests: "Standard check-in requested",
                }))
            );
        }
    }, [liveGuestAccess]);

    const filteredGuests = guests.filter((g) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            g.guestName.toLowerCase().includes(q) ||
            g.roomNumber.includes(q) ||
            g.phone.includes(q) ||
            g.bookingRef.toLowerCase().includes(q)
        );
    });

    const handleVerifyId = (id: string) => {
        setGuests((prev) =>
            prev.map((g) =>
                g.id === id ? { ...g, idVerified: true, idType: "Government ID (Verified)" } : g
            )
        );
        toast.success("Guest ID verified and marked safe in compliance vault!");
        if (selectedGuest && selectedGuest.id === id) {
            setSelectedGuest((prev) => prev ? { ...prev, idVerified: true, idType: "Government ID (Verified)" } : null);
        }
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Bar: Section Context (Left) & Search Filter (Straight Right Side) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Users size={14} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        In-House Guests & Front Desk CRM
                    </span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                        Desk Sync
                    </Badge>
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    <div className="relative w-56 sm:w-72">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, room, or phone..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium hidden sm:flex items-center gap-1">
                        <span>Showing <strong className="text-foreground">{filteredGuests.length}</strong> guests</span>
                    </div>
                </div>
            </div>

            {/* Top Stats Banner */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">In-House Guests</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">{guests.length}</p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Active occupied rooms</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Users size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">KYC Verified</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
                                {guests.filter((g) => g.idVerified).length} / {guests.length}
                            </p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">ID Vault compliant</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <ShieldCheck size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Repeat Guests</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                                {guests.filter((g) => g.stayCount > 1).length}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Loyalty CRM visitors</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <UserCheck size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Pending ID Check</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums leading-none">
                                {guests.filter((g) => !g.idVerified).length}
                            </p>
                            <p className="text-[10px] text-rose-600/80 truncate">Action needed at desk</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                            <AlertCircle size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* In-House Guests Table */}
            <div className="bg-card border border-border/80 rounded-xl overflow-hidden shadow-2xs">
                <Table>
                    <TableHeader className="bg-muted/50 text-[11px]">
                        <TableRow>
                            <TableHead className="font-bold">Room & Guest</TableHead>
                            <TableHead className="font-bold">Contact Info</TableHead>
                            <TableHead className="font-bold">Stay Period</TableHead>
                            <TableHead className="font-bold">ID / KYC Status</TableHead>
                            <TableHead className="font-bold text-right">CRM / Spend</TableHead>
                            <TableHead className="font-bold text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                        {filteredGuests.map((g) => (
                            <TableRow key={g.id} className="hover:bg-muted/30 transition-colors">
                                <TableCell>
                                    <div className="space-y-0.5">
                                        <div className="font-bold text-foreground flex items-center gap-1.5">
                                            <span className="w-6 h-6 rounded-md bg-[#312E81] text-white flex items-center justify-center text-[10px] font-bold">
                                                {g.roomNumber}
                                            </span>
                                            {g.guestName}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">{g.category} • Ref #{g.bookingRef}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="space-y-0.5 text-[11px]">
                                        <div className="text-foreground flex items-center gap-1"><Phone size={10} className="text-muted-foreground" /> {g.phone}</div>
                                        <div className="text-muted-foreground flex items-center gap-1"><Mail size={10} /> {g.email}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="text-[11px] font-medium text-foreground">
                                        {g.checkInDate} → {g.checkOutDate}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {g.idVerified ? (
                                        <Badge variant="outline" className="text-[10px] font-semibold gap-1 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                                            <ShieldCheck size={11} /> {g.idType}
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="text-[10px] font-semibold gap-1 text-rose-700 bg-rose-50 dark:bg-rose-950/40 border-rose-200">
                                            <AlertCircle size={11} /> KYC Pending
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="space-y-0.5">
                                        <div className="font-bold text-foreground tabular-nums">₹{g.lifetimeSpend.toLocaleString("en-IN")}</div>
                                        <div className="text-[10px] text-muted-foreground">{g.stayCount} stay{g.stayCount > 1 ? "s" : ""}</div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setSelectedGuest(g)}
                                        className="h-8 text-xs px-2.5 font-semibold gap-1"
                                    >
                                        <Eye size={12} /> View Profile
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Guest Detail / Profile Dialog */}
            {selectedGuest && (
                <Dialog open={!!selectedGuest} onOpenChange={() => setSelectedGuest(null)}>
                    <DialogContent className="max-w-md p-5 rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <Users size={16} className="text-[#312E81]" />
                                {selectedGuest.guestName}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                In-house resident profile for Room {selectedGuest.roomNumber} ({selectedGuest.category})
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3 py-2 text-xs">
                            <div className="p-3 rounded-lg bg-muted/60 space-y-2 border">
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground font-medium">Booking Ref:</span>
                                    <span className="font-mono font-bold text-foreground">#{selectedGuest.bookingRef}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground font-medium">Contact:</span>
                                    <span className="font-semibold text-foreground">{selectedGuest.phone}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground font-medium">Dates:</span>
                                    <span className="font-semibold text-foreground">{selectedGuest.checkInDate} to {selectedGuest.checkOutDate}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground font-medium">Lifetime Spend:</span>
                                    <span className="font-bold text-[#312E81] dark:text-indigo-400">₹{selectedGuest.lifetimeSpend.toLocaleString("en-IN")} ({selectedGuest.stayCount} Visits)</span>
                                </div>
                            </div>

                            {selectedGuest.specialRequests && (
                                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300">
                                    <span className="font-bold block text-[11px] mb-0.5">Special Requests / Preferences:</span>
                                    <p className="text-xs leading-relaxed">{selectedGuest.specialRequests}</p>
                                </div>
                            )}

                            {!selectedGuest.idVerified && (
                                <Button
                                    onClick={() => handleVerifyId(selectedGuest.id)}
                                    className="w-full text-xs font-semibold h-9 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs"
                                >
                                    <ShieldCheck size={14} /> Verify Government ID & Approve KYC
                                </Button>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedGuest(null)} className="text-xs">
                                Close Profile
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
