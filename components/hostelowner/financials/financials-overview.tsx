"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    Wallet,
    LayoutDashboard,
    ArrowDownToLine,
    FileSpreadsheet,
    Receipt,
    TrendingUp,
    Download,
    Plus,
    Search,
    CheckCircle2,
    Clock,
    Landmark,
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
import { toast } from "sonner";
import {
    getFinancialsOverview,
    createPropertyExpense,
    type FinancialStreamParam,
    type PropertyExpenseApi,
} from "@/services/financialsservices/financials.service";

type FinancialsSubTab = "overview" | "payouts" | "invoices" | "expenses";

interface FinancialsOverviewProps {
    stream?: FinancialStreamParam;
}

export default function FinancialsOverview({ stream = "hotel" }: FinancialsOverviewProps) {
    const queryClient = useQueryClient();
    const activeStream = stream === "hotel" ? "Hotel" : "Vacation Rental";
    const [activeTab, setActiveTab] = useState<FinancialsSubTab>("overview");
    const [searchQuery, setSearchQuery] = useState("");

    const streamParam: FinancialStreamParam = stream;

    const { data: overviewData, isLoading } = useQuery({
        queryKey: ["financialsOverview", streamParam],
        queryFn: () => getFinancialsOverview(streamParam),
    });

    // Quick Add Expense state
    const [expProperty, setExpProperty] = useState("");
    const [expDesc, setExpDesc] = useState("");
    const [expAmount, setExpAmount] = useState("");
    const [expCategory, setExpCategory] = useState<PropertyExpenseApi["category"]>("housekeeping");

    const addExpenseMutation = useMutation({
        mutationFn: createPropertyExpense,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["financialsOverview", streamParam] });
            setExpProperty("");
            setExpDesc("");
            setExpAmount("");
            toast.success(`${activeStream} expense recorded in ledger.`);
        },
        onError: () => toast.error("Failed to save expense."),
    });

    const streamTransactions = overviewData?.transactions ?? [];
    const streamPayouts = overviewData?.payouts ?? [];
    const streamInvoices = overviewData?.invoices ?? [];
    const streamExpenses = overviewData?.expenses ?? [];

    const totalRevenue = overviewData?.gross_revenue ?? 0;
    const totalPayouts = overviewData?.net_payouts ?? 0;
    const pendingSettlement = overviewData?.pending_settlement ?? 0;
    const totalGstCollected = overviewData?.gst_collected ?? 0;
    const totalExpenses = overviewData?.total_expenses ?? 0;

    const filteredTransactions = useMemo(
        () =>
            streamTransactions.filter((tx) => {
                if (!searchQuery.trim()) return true;
                const q = searchQuery.toLowerCase();
                return (
                    tx.reference.toLowerCase().includes(q) ||
                    tx.property_name.toLowerCase().includes(q) ||
                    (tx.transaction_type_display || tx.transaction_type).toLowerCase().includes(q)
                );
            }),
        [streamTransactions, searchQuery]
    );

    const handleAddExpense = () => {
        const amt = Number(expAmount);
        if (!expProperty.trim() || !expDesc.trim() || !amt || amt <= 0) {
            toast.error("Please enter property, description, and a valid amount.");
            return;
        }
        addExpenseMutation.mutate({
            stream: streamParam,
            property_name: expProperty.trim(),
            category: expCategory,
            description: expDesc.trim(),
            amount: amt,
            payment_mode: "upi",
        });
    };

    return (
        <div className="space-y-5">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 bg-card border border-border/80 rounded-lg p-4 sm:p-4.5 shadow-2xs">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-[#312E81]/10 text-[#312E81] dark:bg-indigo-950/60 dark:text-indigo-300 border border-[#312E81]/20">
                        <Wallet size={12} />
                        <span>Financials &amp; Accounting</span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        {activeStream} Financials
                    </h1>
                    <p className="text-xs text-muted-foreground">
                        Track {activeStream.toLowerCase()} revenue, bank payouts, GST tax invoices, and operational expense ledgers.
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toast.success(`${activeStream} financial statement exported.`)}
                        className="gap-1.5 text-xs font-semibold rounded-md h-8 px-3 cursor-pointer"
                    >
                        <Download size={13} />
                        <span>Export Statement</span>
                    </Button>
                </div>
            </div>

            {/* Sub-tabs (Directly Below Header) */}
            <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
                <button
                    type="button"
                    onClick={() => setActiveTab("overview")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        activeTab === "overview"
                            ? "bg-[#312E81] text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                >
                    <LayoutDashboard size={13} />
                    <span>Overview</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("payouts")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        activeTab === "payouts"
                            ? "bg-[#312E81] text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                >
                    <ArrowDownToLine size={13} />
                    <span>Payouts &amp; Settlements</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("invoices")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        activeTab === "invoices"
                            ? "bg-[#312E81] text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                >
                    <FileSpreadsheet size={13} />
                    <span>Invoices &amp; GST</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab("expenses")}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                        activeTab === "expenses"
                            ? "bg-[#312E81] text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                >
                    <Receipt size={13} />
                    <span>Expenses &amp; Ledger</span>
                </button>
            </div>

            {/* ── TAB 1: OVERVIEW ── */}
            {activeTab === "overview" && (
                <div className="space-y-5">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                        <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                            <CardContent className="p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                        Gross Revenue
                                    </p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                        {isLoading ? "…" : `₹${Math.round(totalRevenue).toLocaleString("en-IN")}`}
                                    </p>
                                    <p className="text-[10px] text-emerald-600 truncate">{activeStream}</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                                    <TrendingUp size={15} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                            <CardContent className="p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                        Net Payouts
                                    </p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                        {isLoading ? "…" : `₹${Math.round(totalPayouts).toLocaleString("en-IN")}`}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground truncate">Settled to bank</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-[#312E81]/10 text-[#312E81] dark:text-indigo-300 flex items-center justify-center shrink-0">
                                    <Landmark size={15} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                            <CardContent className="p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                        Pending Settlement
                                    </p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 tabular-nums leading-none">
                                        {isLoading ? "…" : `₹${Math.round(pendingSettlement).toLocaleString("en-IN")}`}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground truncate">Next payout cycle</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                                    <Clock size={15} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                            <CardContent className="p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                        Expenses Logged
                                    </p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                        {isLoading ? "…" : `₹${Math.round(totalExpenses).toLocaleString("en-IN")}`}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground truncate">
                                        GST: ₹{Math.round(totalGstCollected).toLocaleString("en-IN")}
                                    </p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                                    <Receipt size={15} />
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Recent Transactions */}
                    <div className="bg-card border border-border/80 rounded-lg overflow-hidden shadow-2xs">
                        <div className="p-4 border-b border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/25">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                    {activeStream} Financial Transactions
                                </h3>
                                <p className="text-[11px] text-muted-foreground">
                                    Ledger entries for {activeStream.toLowerCase()} bookings and payouts
                                </p>
                            </div>
                            <div className="relative w-full sm:w-64">
                                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search reference or property..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-8 h-8 text-xs rounded-md border-border/80 bg-background shadow-none"
                                />
                            </div>
                        </div>

                        <Table>
                            <TableHeader className="bg-muted/40 text-[11px]">
                                <TableRow>
                                    <TableHead className="font-bold w-14">S.No</TableHead>
                                    <TableHead className="font-bold">Reference</TableHead>
                                    <TableHead className="font-bold">Property</TableHead>
                                    <TableHead className="font-bold">Type</TableHead>
                                    <TableHead className="font-bold">Amount</TableHead>
                                    <TableHead className="font-bold text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-xs">
                                {filteredTransactions.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No {activeStream.toLowerCase()} transactions found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredTransactions.map((tx, idx) => {
                                        const amt = Number(tx.amount || 0);
                                        return (
                                            <TableRow key={tx.id} className="hover:bg-muted/30">
                                                <TableCell className="font-semibold text-muted-foreground tabular-nums">
                                                    {idx + 1}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="font-mono font-semibold text-foreground">{tx.reference}</div>
                                                    <div className="text-[10px] text-muted-foreground">{tx.transaction_date}</div>
                                                </TableCell>
                                                <TableCell className="font-semibold text-foreground">{tx.property_name}</TableCell>
                                                <TableCell>{tx.transaction_type_display || tx.transaction_type}</TableCell>
                                                <TableCell className={amt < 0 ? "font-bold text-rose-600 tabular-nums" : "font-bold text-foreground tabular-nums"}>
                                                    {amt < 0 ? `-₹${Math.abs(amt).toLocaleString("en-IN")}` : `₹${amt.toLocaleString("en-IN")}`}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant="outline" className="text-[10px] font-semibold">
                                                        {tx.status_display || tx.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            )}

            {/* ── TAB 2: PAYOUTS & SETTLEMENTS ── */}
            {activeTab === "payouts" && (
                <div className="space-y-4">
                    <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-md bg-[#312E81]/10 text-[#312E81] dark:text-indigo-300 flex items-center justify-center shrink-0">
                                    <Landmark size={17} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-foreground">Settlement Account</p>
                                    <p className="text-[11px] text-muted-foreground">Automated bank settlements for {activeStream}s</p>
                                </div>
                            </div>
                            <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border-emerald-200 self-start sm:self-auto">
                                <CheckCircle2 size={11} className="mr-1" /> Verified Account
                            </Badge>
                        </CardContent>
                    </Card>

                    <div className="bg-card border border-border/80 rounded-lg overflow-hidden shadow-2xs">
                        <Table>
                            <TableHeader className="bg-muted/40 text-[11px]">
                                <TableRow>
                                    <TableHead className="font-bold w-14">S.No</TableHead>
                                    <TableHead className="font-bold">Batch ID</TableHead>
                                    <TableHead className="font-bold">Period</TableHead>
                                    <TableHead className="font-bold">Gross</TableHead>
                                    <TableHead className="font-bold">Platform Fee</TableHead>
                                    <TableHead className="font-bold">Net Payout</TableHead>
                                    <TableHead className="font-bold text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-xs">
                                {streamPayouts.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                            No {activeStream.toLowerCase()} payouts recorded yet.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    streamPayouts.map((po, idx) => (
                                        <TableRow key={po.id} className="hover:bg-muted/30">
                                            <TableCell className="font-semibold text-muted-foreground tabular-nums">{idx + 1}</TableCell>
                                            <TableCell>
                                                <div className="font-mono font-semibold text-foreground">{po.batch_id}</div>
                                                <div className="text-[10px] text-muted-foreground">{po.payout_date}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium text-foreground">{po.period}</div>
                                                <div className="text-[10px] text-muted-foreground">{po.property_summary}</div>
                                            </TableCell>
                                            <TableCell className="tabular-nums">₹{Number(po.gross_amount).toLocaleString("en-IN")}</TableCell>
                                            <TableCell className="text-muted-foreground tabular-nums">-₹{Number(po.platform_fee).toLocaleString("en-IN")}</TableCell>
                                            <TableCell className="font-bold text-foreground tabular-nums">₹{Number(po.net_payout).toLocaleString("en-IN")}</TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant="outline" className="text-[10px] font-semibold">
                                                    {po.status_display || po.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            )}

            {/* ── TAB 3: INVOICES & GST ── */}
            {activeTab === "invoices" && (
                <div className="bg-card border border-border/80 rounded-lg overflow-hidden shadow-2xs">
                    <div className="p-4 border-b border-border/80 bg-muted/25 flex items-center justify-between">
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                {activeStream} Tax Invoices &amp; GST Ledger
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                Itemized GST breakdown across confirmed stays
                            </p>
                        </div>
                        <Badge variant="outline" className="text-[11px] font-semibold">
                            Total GST: ₹{Math.round(totalGstCollected).toLocaleString("en-IN")}
                        </Badge>
                    </div>

                    <Table>
                        <TableHeader className="bg-muted/40 text-[11px]">
                            <TableRow>
                                <TableHead className="font-bold w-14">S.No</TableHead>
                                <TableHead className="font-bold">Invoice #</TableHead>
                                <TableHead className="font-bold">Guest &amp; Property</TableHead>
                                <TableHead className="font-bold">Taxable Value</TableHead>
                                <TableHead className="font-bold">GST (12%)</TableHead>
                                <TableHead className="font-bold">Total</TableHead>
                                <TableHead className="font-bold text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="text-xs">
                            {streamInvoices.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No {activeStream.toLowerCase()} GST invoices found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                streamInvoices.map((inv, idx) => (
                                    <TableRow key={inv.id} className="hover:bg-muted/30">
                                        <TableCell className="font-semibold text-muted-foreground tabular-nums">{idx + 1}</TableCell>
                                        <TableCell>
                                            <div className="font-mono font-semibold text-foreground">{inv.invoice_no}</div>
                                            <div className="text-[10px] text-muted-foreground">{inv.invoice_date}</div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-semibold text-foreground">{inv.guest_name}</div>
                                            <div className="text-[10px] text-muted-foreground">{inv.property_name}</div>
                                        </TableCell>
                                        <TableCell className="tabular-nums">₹{Number(inv.taxable_amount).toLocaleString("en-IN")}</TableCell>
                                        <TableCell className="tabular-nums">₹{Number(inv.gst_amount).toLocaleString("en-IN")}</TableCell>
                                        <TableCell className="font-bold text-foreground tabular-nums">₹{Number(inv.total_amount).toLocaleString("en-IN")}</TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="outline" className="text-[10px] font-semibold">
                                                {inv.status_display || inv.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            )}

            {/* ── TAB 4: EXPENSES & LEDGER ── */}
            {activeTab === "expenses" && (
                <div className="space-y-4">
                    <Card className="border border-border/80 rounded-lg bg-card shadow-2xs">
                        <CardContent className="p-4 space-y-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                                Log {activeStream} Operational Expense
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <select
                                    value={expCategory}
                                    onChange={(e) => setExpCategory(e.target.value as PropertyExpenseApi["category"])}
                                    className="h-8 px-2.5 text-xs rounded-md border border-border/80 bg-background text-foreground"
                                >
                                    <option value="housekeeping">Housekeeping</option>
                                    <option value="maintenance">Maintenance</option>
                                    <option value="utilities">Utilities</option>
                                    <option value="staff">Staff</option>
                                </select>
                                <Input
                                    placeholder="Property name..."
                                    value={expProperty}
                                    onChange={(e) => setExpProperty(e.target.value)}
                                    className="h-8 text-xs rounded-md border-border/80 bg-background shadow-none"
                                />
                                <Input
                                    placeholder="Description..."
                                    value={expDesc}
                                    onChange={(e) => setExpDesc(e.target.value)}
                                    className="h-8 text-xs rounded-md border-border/80 bg-background shadow-none"
                                />
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min={0}
                                        placeholder="Amount (₹)"
                                        value={expAmount}
                                        onChange={(e) => setExpAmount(e.target.value)}
                                        className="h-8 text-xs rounded-md border-border/80 bg-background shadow-none"
                                    />
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={addExpenseMutation.isPending}
                                        onClick={handleAddExpense}
                                        className="h-8 px-3 text-xs font-semibold rounded-md border-border/80 cursor-pointer shrink-0 gap-1"
                                    >
                                        <Plus size={13} /> Add
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="bg-card border border-border/80 rounded-lg overflow-hidden shadow-2xs">
                        <Table>
                            <TableHeader className="bg-muted/40 text-[11px]">
                                <TableRow>
                                    <TableHead className="font-bold w-14">S.No</TableHead>
                                    <TableHead className="font-bold">Date</TableHead>
                                    <TableHead className="font-bold">Category</TableHead>
                                    <TableHead className="font-bold">Property &amp; Notes</TableHead>
                                    <TableHead className="font-bold">Mode</TableHead>
                                    <TableHead className="font-bold text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="text-xs">
                                {streamExpenses.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No {activeStream.toLowerCase()} expenses logged yet.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    streamExpenses.map((exp, idx) => (
                                        <TableRow key={exp.id} className="hover:bg-muted/30">
                                            <TableCell className="font-semibold text-muted-foreground tabular-nums">{idx + 1}</TableCell>
                                            <TableCell className="text-muted-foreground">{exp.expense_date}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-[10px] font-semibold">
                                                    {exp.category_display || exp.category}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-semibold text-foreground">{exp.property_name}</div>
                                                <div className="text-[10px] text-muted-foreground">{exp.description}</div>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">{exp.payment_mode_display || exp.payment_mode}</TableCell>
                                            <TableCell className="text-right font-bold text-foreground tabular-nums">
                                                ₹{Number(exp.amount).toLocaleString("en-IN")}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            )}
        </div>
    );
}
