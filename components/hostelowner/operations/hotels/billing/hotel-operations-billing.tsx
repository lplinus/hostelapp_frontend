"use client";

import { useState } from "react";
import {
    Receipt,
    Printer,
    Download,
    CreditCard,
    DollarSign,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    FileText,
    ArrowUpRight,
    TrendingUp,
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
import { Search } from "lucide-react";
import { toast } from "sonner";
import type { Hotel } from "@/types/hotel.types";

interface HotelBillingFolioProps {
    hotels?: Hotel[];
}

interface FolioInvoice {
    id: string;
    invoiceNumber: string;
    bookingRef: string;
    guestName: string;
    roomType: string;
    roomNumber: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    baseTariff: number;
    gstAmount: number;
    cgst: number;
    sgst: number;
    grandTotal: number;
    paymentMethod: string;
    paymentStatus: "paid" | "partial" | "pending";
}

export default function HotelBillingFolio({ hotels = [] }: HotelBillingFolioProps) {
    const [invoices, setInvoices] = useState<FolioInvoice[]>([]);
    const [selectedInvoice, setSelectedInvoice] = useState<FolioInvoice | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalGstCollected = invoices.reduce((sum, inv) => sum + inv.gstAmount, 0);

    const filteredInvoices = invoices.filter((inv) => {
        if (statusFilter !== "all" && inv.paymentStatus !== statusFilter) return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return (
                inv.guestName.toLowerCase().includes(q) ||
                inv.invoiceNumber.toLowerCase().includes(q) ||
                inv.bookingRef.toLowerCase().includes(q) ||
                inv.roomNumber.toLowerCase().includes(q) ||
                inv.roomType.toLowerCase().includes(q)
            );
        }
        return true;
    });

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            {/* Top Bar: Context (Left) & Controls/Filter (Straight Right Side) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Receipt size={14} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Hotel Invoicing & Folio Ledgers
                    </span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-[#312E81] bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200">
                        GST Compliant
                    </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    <div className="relative w-48 sm:w-60">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter guest, invoice #, room..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[130px] bg-background">
                            <SelectValue placeholder="All Invoices" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Invoices</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            {/* Top Stats Banner */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Gross Billed</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                ₹{Math.round(totalRevenue).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Active cycle</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <Receipt size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">GST Collected</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
                                ₹{Math.round(totalGstCollected).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">12% GST Tax</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <DollarSign size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Settlements Paid</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400 tabular-nums leading-none">
                                ₹{Math.round(totalRevenue * 0.95).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Direct to bank</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <CreditCard size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Invoices Generated</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                                {invoices.length}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Tax compliant</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <FileText size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Invoices List Table */}
            <div className="bg-card border border-border/80 rounded-xl overflow-hidden shadow-2xs">
                <div className="p-3.5 border-b flex items-center justify-between bg-muted/30">
                    <div>
                        <h3 className="text-xs font-bold text-foreground">Guest Tax Invoices & Folio Ledgers</h3>
                        <p className="text-[10px] text-muted-foreground">Download or print official GST tax invoices for arriving guests</p>
                    </div>
                </div>

                <Table>
                    <TableHeader className="bg-muted/50 text-[11px]">
                        <TableRow>
                            <TableHead className="font-bold">Invoice & Ref</TableHead>
                            <TableHead className="font-bold">Guest & Room</TableHead>
                            <TableHead className="font-bold">Nights & Dates</TableHead>
                            <TableHead className="font-bold">Base Tariff</TableHead>
                            <TableHead className="font-bold">GST (12%)</TableHead>
                            <TableHead className="font-bold text-right">Grand Total</TableHead>
                            <TableHead className="font-bold text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs">
                        {filteredInvoices.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-28 text-center text-muted-foreground">
                                    No invoices found matching &ldquo;{searchQuery}&rdquo;.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredInvoices.map((inv) => (
                            <TableRow key={inv.id} className="hover:bg-muted/30 transition-colors">
                                <TableCell>
                                    <div className="space-y-0.5">
                                        <div className="font-bold text-[#312E81] dark:text-indigo-400 tabular-nums">{inv.invoiceNumber}</div>
                                        <div className="text-[10px] text-muted-foreground font-medium">#{inv.bookingRef}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="space-y-0.5">
                                        <div className="font-bold text-foreground">{inv.guestName}</div>
                                        <div className="text-[10px] text-muted-foreground">Room {inv.roomNumber} • {inv.roomType}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="space-y-0.5 text-[11px]">
                                        <div className="font-medium text-foreground">{inv.checkIn} → {inv.checkOut}</div>
                                        <div className="text-[10px] text-muted-foreground">{inv.nights} Night(s)</div>
                                    </div>
                                </TableCell>
                                <TableCell className="font-semibold tabular-nums text-foreground">
                                    ₹{inv.baseTariff.toLocaleString("en-IN")}
                                </TableCell>
                                <TableCell className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    ₹{Math.round(inv.gstAmount).toLocaleString("en-IN")}
                                </TableCell>
                                <TableCell className="text-right font-bold text-foreground tabular-nums">
                                    ₹{Math.round(inv.grandTotal).toLocaleString("en-IN")}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setSelectedInvoice(inv)}
                                        className="h-8 text-xs px-2.5 font-semibold gap-1"
                                    >
                                        <Printer size={12} /> Print Folio
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                    </TableBody>
                </Table>
            </div>

            {/* Printable GST Folio Invoice Dialog */}
            {selectedInvoice && (
                <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
                    <DialogContent className="max-w-xl p-6 rounded-2xl">
                        <DialogHeader>
                            <DialogTitle className="text-base font-bold flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                    <Receipt size={16} className="text-[#312E81]" />
                                    Tax Invoice #{selectedInvoice.invoiceNumber}
                                </span>
                                <Badge className="text-[10px] bg-emerald-600 text-white uppercase font-bold">
                                    {selectedInvoice.paymentStatus}
                                </Badge>
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Hotel GST Folio Receipt for Booking Ref #{selectedInvoice.bookingRef}
                            </DialogDescription>
                        </DialogHeader>

                        {/* Invoice Paper Body */}
                        <div className="p-4 rounded-xl border bg-card space-y-4 text-xs font-sans">
                            <div className="flex justify-between items-start border-b pb-3">
                                <div>
                                    <h4 className="font-bold text-sm text-foreground">Boutique Hotel & Suites</h4>
                                    <p className="text-[11px] text-muted-foreground">GSTIN: 29AABCU9603R1ZM</p>
                                    <p className="text-[11px] text-muted-foreground">14/2 MG Road, Bangalore, KA - 560001</p>
                                </div>
                                <div className="text-right text-[11px]">
                                    <div className="text-muted-foreground">Date of Issue:</div>
                                    <div className="font-bold text-foreground">{selectedInvoice.checkIn}</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs border-b pb-3">
                                <div>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Billed To (Guest):</span>
                                    <div className="font-bold text-foreground">{selectedInvoice.guestName}</div>
                                    <div className="text-[11px] text-muted-foreground">Room {selectedInvoice.roomNumber} ({selectedInvoice.roomType})</div>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Stay Period:</span>
                                    <div className="font-semibold text-foreground">{selectedInvoice.checkIn} to {selectedInvoice.checkOut}</div>
                                    <div className="text-[11px] text-muted-foreground">{selectedInvoice.nights} Nights</div>
                                </div>
                            </div>

                            {/* Itemized Line Items */}
                            <div className="space-y-1.5 pt-1">
                                <div className="flex justify-between py-1 border-b text-[11px] font-bold text-muted-foreground">
                                    <span>Description</span>
                                    <span>Amount (INR)</span>
                                </div>
                                <div className="flex justify-between py-1 text-xs">
                                    <span>Room Accommodation ({selectedInvoice.nights} nights @ ₹{Math.round(selectedInvoice.baseTariff / selectedInvoice.nights)}/night)</span>
                                    <span className="font-bold tabular-nums">₹{selectedInvoice.baseTariff.toLocaleString("en-IN")}</span>
                                </div>
                                <div className="flex justify-between py-1 text-xs text-muted-foreground">
                                    <span>CGST @ 6.00%</span>
                                    <span className="tabular-nums">₹{selectedInvoice.cgst.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between py-1 text-xs text-muted-foreground">
                                    <span>SGST @ 6.00%</span>
                                    <span className="tabular-nums">₹{selectedInvoice.sgst.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between py-2 border-t text-sm font-extrabold text-foreground">
                                    <span>Total Amount Payable</span>
                                    <span className="text-[#312E81] dark:text-indigo-400">₹{selectedInvoice.grandTotal.toFixed(2)}</span>
                                </div>
                            </div>

                            <div className="p-2.5 rounded-lg bg-muted/60 text-[10px] text-muted-foreground flex justify-between">
                                <span>Payment Mode: <strong>{selectedInvoice.paymentMethod}</strong></span>
                                <span>Electronic Folio Generated via System</span>
                            </div>
                        </div>

                        <DialogFooter className="pt-2 flex justify-between sm:justify-between">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedInvoice(null)} className="text-xs">
                                Close
                            </Button>
                            <Button
                                size="sm"
                                onClick={handlePrint}
                                className="bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs gap-1.5 font-semibold"
                            >
                                <Printer size={13} /> Print Tax Invoice
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
