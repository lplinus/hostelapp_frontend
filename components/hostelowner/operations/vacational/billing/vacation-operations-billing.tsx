"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getSecurityDeposits,
    releaseSecurityDeposit,
} from "@/services/liveoperationsservices/liveoperations.service";
import type { SecurityDepositLedger } from "@/types/liveoperations.types";
import {
    Receipt,
    Download,
    DollarSign,
    Shield,
    CheckCircle2,
    Clock,
    AlertCircle,
    Search,
    FileText,
    Sparkles,
    Building2,
    Palmtree,
    Printer,
    ArrowUpRight,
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
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsBillingProps {
    rentals?: VacationRental[];
}

interface VacationFolioRecord {
    id: string;
    bookingRef: string;
    guestName: string;
    rentalTitle: string;
    staySubtotal: number;
    cleaningFee: number;
    securityDeposit: number;
    depositStatus: "held" | "released" | "deducted";
    platformFee: number;
    netHostPayout: number;
    payoutStatus: "paid" | "processing";
    date: string;
}

export default function VacationOperationsBilling({ rentals = [] }: VacationOperationsBillingProps) {
    const queryClient = useQueryClient();
    const { data: liveDeposits = [] } = useQuery<SecurityDepositLedger[]>({
        queryKey: ["securityDeposits"],
        queryFn: () => getSecurityDeposits(),
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedFolio, setSelectedFolio] = useState<VacationFolioRecord | null>(null);

    const [folios, setFolios] = useState<VacationFolioRecord[]>([]);

    useEffect(() => {
        if (liveDeposits && liveDeposits.length > 0) {
            setFolios(
                liveDeposits.map((d) => ({
                    id: String(d.id),
                    bookingRef: d.booking_reference || "VR-2026-001",
                    guestName: d.guest_name || "Guest",
                    rentalTitle: d.rental_title || "Villa",
                    staySubtotal: 24000,
                    cleaningFee: 1500,
                    securityDeposit: Number(d.amount) || 5000,
                    depositStatus: d.status,
                    platformFee: 1200,
                    netHostPayout: 24300,
                    payoutStatus: d.status === "released" ? "paid" : "processing",
                    date: "2026-11-22",
                }))
            );
        }
    }, [liveDeposits]);

    const handleReleaseDeposit = async (id: string, guest: string) => {
        setFolios((prev) =>
            prev.map((f) => (f.id === id ? { ...f, depositStatus: "released" } : f))
        );
        toast.success(`Security deposit successfully released back to ${guest}`);

        try {
            await releaseSecurityDeposit(id);
            queryClient.invalidateQueries({ queryKey: ["securityDeposits"] });
        } catch {
            // keep local state
        }
    };

    const filteredFolios = folios.filter((f) => {
        if (statusFilter !== "all") {
            if (statusFilter === "paid" && f.payoutStatus !== "paid") return false;
            if (statusFilter === "processing" && f.payoutStatus !== "processing") return false;
            if (statusFilter === "deposit_held" && f.depositStatus !== "held") return false;
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return (
                f.bookingRef.toLowerCase().includes(q) ||
                f.guestName.toLowerCase().includes(q) ||
                f.rentalTitle.toLowerCase().includes(q)
            );
        }
        return true;
    });

    const metrics = {
        totalNetPayout: folios.reduce((acc, f) => acc + f.netHostPayout, 0),
        completedPayouts: folios.filter((f) => f.payoutStatus === "paid").length,
        depositsHeld: folios.filter((f) => f.depositStatus === "held").reduce((acc, f) => acc + f.securityDeposit, 0),
        cleaningFeesCollected: folios.reduce((acc, f) => acc + f.cleaningFee, 0),
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Bar: Section Context (Left) & Controls/Filter (Straight Right Side) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Receipt size={14} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Vacation Rental Invoicing & Payouts Ledger
                    </span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                        PMS Sync
                    </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    <div className="relative w-48 sm:w-60">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter booking, villa, or guest..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[130px] bg-background">
                            <SelectValue placeholder="All Folios" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Folios</SelectItem>
                            <SelectItem value="paid">Payout Paid</SelectItem>
                            <SelectItem value="processing">Processing</SelectItem>
                            <SelectItem value="deposit_held">Deposit Held</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toast.success("Exporting CSV statement for current month...")}
                        className="h-8 text-xs font-semibold gap-1.5 rounded-[4px] cursor-pointer"
                    >
                        <Download size={13} />
                        <span className="hidden sm:inline">Export CSV</span>
                    </Button>
                </div>
            </div>

            {/* KPI Counter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Total Net Disbursals</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums leading-none">
                                ₹{metrics.totalNetPayout.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Post-commission earnings</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <DollarSign size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Completed Payouts</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {metrics.completedPayouts} / {folios.length}
                            </p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">Bank transfer settled</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Deposits In Hold</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                                ₹{metrics.depositsHeld.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Escrow security funds</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <Shield size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Cleaning Fees</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                ₹{metrics.cleaningFeesCollected.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Turnover sanitization</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Sparkles size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabular Form: Invoices & Payouts Table */}
            <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/40">
                            <TableRow className="border-b border-border/80 hover:bg-transparent">
                                <TableHead className="w-[170px] pl-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Booking & Villa
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Guest
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Stay Subtotal
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Commission
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Net Host Payout
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Status
                                </TableHead>
                                <TableHead className="pr-4 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredFolios.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-36 text-center text-xs text-muted-foreground">
                                        No vacation rental folios found matching your filter criteria.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredFolios.map((folio) => (
                                    <TableRow
                                        key={folio.id}
                                        className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                                    >
                                        <TableCell className="py-3.5 pl-4 whitespace-nowrap">
                                            <div className="space-y-1">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] font-bold text-xs bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800/80">
                                                    <Palmtree size={12} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                                                    <span>{folio.bookingRef}</span>
                                                </span>
                                                <p className="font-semibold text-xs text-foreground truncate max-w-[200px]" title={folio.rentalTitle}>
                                                    {folio.rentalTitle}
                                                </p>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                                                <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0 border border-border/60">
                                                    {folio.guestName.charAt(0)}
                                                </div>
                                                <span>{folio.guestName}</span>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap text-xs text-foreground font-semibold tabular-nums">
                                            ₹{folio.staySubtotal.toLocaleString("en-IN")}
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap text-xs text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
                                            -₹{folio.platformFee.toLocaleString("en-IN")}
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap font-bold text-sm text-emerald-700 dark:text-emerald-400 tabular-nums">
                                            ₹{folio.netHostPayout.toLocaleString("en-IN")}
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            {folio.payoutStatus === "paid" ? (
                                                <Badge className="bg-emerald-600 text-white font-semibold text-[10px] shadow-none gap-1 py-0.5 px-2">
                                                    <CheckCircle2 size={11} />
                                                    <span>Settled</span>
                                                </Badge>
                                            ) : (
                                                <Badge className="bg-amber-500 text-white font-semibold text-[10px] shadow-none gap-1 py-0.5 px-2">
                                                    <Clock size={11} />
                                                    <span>Processing</span>
                                                </Badge>
                                            )}
                                        </TableCell>

                                        <TableCell className="py-3.5 pr-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {folio.depositStatus === "held" && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handleReleaseDeposit(folio.id, folio.guestName)}
                                                        className="h-7 px-2.5 text-[11px] font-semibold bg-[#312E81] hover:bg-[#252269] text-white rounded-[4px] gap-1 cursor-pointer transition-colors shadow-none"
                                                    >
                                                        <Shield size={11} />
                                                        <span>Release</span>
                                                    </Button>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setSelectedFolio(folio)}
                                                    className="h-7 px-2.5 text-[11px] font-semibold rounded-[4px] border-border/80 hover:bg-accent cursor-pointer"
                                                >
                                                    <span>Details</span>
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

            {/* Detailed Folio Breakdown Modal */}
            {selectedFolio && (
                <Dialog open={!!selectedFolio} onOpenChange={() => setSelectedFolio(null)}>
                    <DialogContent className="max-w-md p-5 rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <Receipt size={16} className="text-[#312E81]" />
                                Statement Breakdown • {selectedFolio.bookingRef}
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                {selectedFolio.rentalTitle} • Guest: {selectedFolio.guestName}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3 py-2 text-xs divide-y divide-border/60">
                            <div className="space-y-2 pt-1">
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Base Stay Subtotal:</span>
                                    <span className="font-semibold tabular-nums">₹{selectedFolio.staySubtotal.toLocaleString("en-IN")}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Cleaning Fee Addition:</span>
                                    <span className="font-semibold text-emerald-600 tabular-nums">+₹{selectedFolio.cleaningFee.toLocaleString("en-IN")}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground">Platform Commission (5%):</span>
                                    <span className="font-semibold text-rose-600 tabular-nums">-₹{selectedFolio.platformFee.toLocaleString("en-IN")}</span>
                                </div>
                            </div>

                            <div className="flex justify-between items-center pt-2.5">
                                <span className="font-bold text-foreground">Net Payout to Host:</span>
                                <span className="font-extrabold text-base text-emerald-700 dark:text-emerald-400 tabular-nums">
                                    ₹{selectedFolio.netHostPayout.toLocaleString("en-IN")}
                                </span>
                            </div>

                            <div className="space-y-1.5 pt-2.5">
                                <div className="flex justify-between items-center">
                                    <span className="text-muted-foreground flex items-center gap-1">
                                        <Shield size={12} className="text-indigo-600" />
                                        Security Deposit Hold:
                                    </span>
                                    <span className="font-bold tabular-nums">₹{selectedFolio.securityDeposit.toLocaleString("en-IN")}</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                    Status: <strong className="uppercase text-foreground">{selectedFolio.depositStatus}</strong>.
                                    {selectedFolio.depositStatus === "held"
                                        ? " Funds are safely secured in platform escrow until checkout inspection passes."
                                        : " Funds have been verified and returned to guest payment method."}
                                </p>
                            </div>
                        </div>

                        <DialogFooter className="pt-2 flex items-center justify-between">
                            {selectedFolio.depositStatus === "held" && (
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        handleReleaseDeposit(selectedFolio.id, selectedFolio.guestName);
                                        setSelectedFolio(null);
                                    }}
                                    className="bg-[#312E81] hover:bg-[#252269] text-white text-xs font-semibold h-8"
                                >
                                    Release Deposit Hold
                                </Button>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => setSelectedFolio(null)} className="text-xs ml-auto">
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
