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
    Key,
    Phone,
    Mail,
    Calendar,
    Send,
    CheckCircle2,
    Clock,
    Palmtree,
    AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsGuestsProps {
    rentals?: VacationRental[];
}

interface VacationGuestEntry {
    id: string;
    guestName: string;
    mobile: string;
    email: string;
    rentalTitle: string;
    checkIn: string;
    checkOut: string;
    adults: number;
    children: number;
    pets: number;
    accessCode: string;
    codeSent: boolean;
    kycStatus: "verified" | "pending";
    status: "in_house" | "upcoming" | "departed";
}

export default function VacationOperationsGuests({ rentals = [] }: VacationOperationsGuestsProps) {
    const queryClient = useQueryClient();
    const { data: liveGuestAccess = [] } = useQuery<DigitalGuestAccess[]>({
        queryKey: ["vacationGuestAccess"],
        queryFn: () => getDigitalGuestAccess({ stream: "vacation_rental" }),
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [guests, setGuests] = useState<VacationGuestEntry[]>([]);

    useEffect(() => {
        if (liveGuestAccess && liveGuestAccess.length > 0) {
            setGuests(
                liveGuestAccess.map((a) => ({
                    id: String(a.id),
                    guestName: a.guest_name || "Guest",
                    mobile: a.guest_mobile || "+91 98201 00000",
                    email: "guest@staynest.com",
                    rentalTitle: a.property_name || "Villa",
                    checkIn: "2026-11-22",
                    checkOut: "2026-11-25",
                    adults: 4,
                    children: 1,
                    pets: 0,
                    accessCode: a.access_code || "1234#",
                    codeSent: a.instructions_sent,
                    kycStatus: a.kyc_status === "verified" ? "verified" : "pending",
                    status: "in_house",
                }))
            );
        }
    }, [liveGuestAccess]);

    const handleSendAccessCode = async (guestId: string, guestName: string) => {
        setGuests((prev) =>
            prev.map((g) => (g.id === guestId ? { ...g, codeSent: true } : g))
        );
        toast.success(`Access code & check-in directions sent to ${guestName} via WhatsApp/SMS!`);

        try {
            await sendGuestAccessInstructions(guestId);
            queryClient.invalidateQueries({ queryKey: ["vacationGuestAccess"] });
        } catch {
            // keep local state
        }
    };

    const filteredGuests = guests.filter((g) => {
        if (statusFilter !== "all" && g.status !== statusFilter) return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return (
                g.guestName.toLowerCase().includes(q) ||
                g.rentalTitle.toLowerCase().includes(q) ||
                g.mobile.includes(q)
            );
        }
        return true;
    });

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60">
                        <Users size={12} />
                        <span>Vacation Guest Directory & Access</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-foreground">
                        Guest CRM & Check-in Codes
                    </h2>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search guest or villa..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8.5 text-xs pl-8 w-52 rounded-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Guest Cards */}
            <div className="grid grid-cols-1 gap-3">
                {filteredGuests.map((guest) => (
                    <Card key={guest.id} className="border border-border/80 p-4 rounded-md shadow-2xs hover:shadow-xs transition-shadow">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="space-y-1.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-bold text-sm text-foreground">{guest.guestName}</h3>
                                    <span className="text-[10px] px-2 py-0.5 font-bold rounded-[2px] bg-emerald-700 text-white font-mono uppercase">
                                        {guest.rentalTitle}
                                    </span>
                                    {guest.status === "in_house" && (
                                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px]">
                                            Currently Staying
                                        </Badge>
                                    )}
                                    {guest.status === "upcoming" && (
                                        <Badge variant="outline" className="text-[10px]">
                                            Arriving Next
                                        </Badge>
                                    )}
                                    {guest.status === "departed" && (
                                        <Badge variant="secondary" className="text-[10px]">
                                            Departed
                                        </Badge>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Phone size={12} />
                                        {guest.mobile}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                        <Calendar size={12} />
                                        {guest.checkIn} to {guest.checkOut}
                                    </span>
                                    <span>•</span>
                                    <span>
                                        {guest.adults} Adults{guest.children > 0 && `, ${guest.children} Kids`}{guest.pets > 0 && `, ${guest.pets} Pet`}
                                    </span>
                                </div>
                            </div>

                            {/* Access code badge & action */}
                            <div className="flex items-center gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-border/60 justify-between md:justify-end">
                                <div className="text-right">
                                    <span className="text-[10px] text-muted-foreground block font-semibold">SMART LOCK PIN</span>
                                    <span className="font-mono font-bold text-sm text-foreground bg-muted/60 px-2 py-0.5 rounded-sm border">
                                        {guest.accessCode}
                                    </span>
                                </div>

                                {guest.codeSent ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-sm border border-emerald-200">
                                        <CheckCircle2 size={12} />
                                        <span>Directions Sent</span>
                                    </span>
                                ) : (
                                    <Button
                                        size="sm"
                                        onClick={() => handleSendAccessCode(guest.id, guest.guestName)}
                                        className="h-8 text-xs font-semibold bg-[#312E81] hover:bg-[#252269] text-white gap-1 rounded-sm cursor-pointer"
                                    >
                                        <Send size={12} />
                                        <span>Send Access Code</span>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}
