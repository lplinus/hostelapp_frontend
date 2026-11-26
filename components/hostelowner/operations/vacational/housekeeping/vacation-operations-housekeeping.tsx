"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getHousekeepingTasks,
    markHousekeepingReady,
    updateHousekeepingTask,
} from "@/services/liveoperationsservices/liveoperations.service";
import type { HousekeepingTask } from "@/types/liveoperations.types";
import {
    Sparkles,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Palmtree,
    Plus,
    Wrench,
    CheckSquare,
    Search,
    UserCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationOperationsHousekeepingProps {
    rentals?: VacationRental[];
}

type VacationHousekeepingStatus = "ready" | "in_progress" | "inspection_needed" | "dirty" | "scheduled";

interface TurnoverTask {
    id: string;
    rentalTitle: string;
    nextGuestArrival: string;
    status: VacationHousekeepingStatus;
    linenChange: boolean;
    poolGardenCleaned: boolean;
    inventoryChecked: boolean;
    assignedStaff: string;
}

export default function VacationOperationsHousekeeping({ rentals = [] }: VacationOperationsHousekeepingProps) {
    const queryClient = useQueryClient();
    const { data: liveTasks = [] } = useQuery<HousekeepingTask[]>({
        queryKey: ["vacationHousekeepingTasks"],
        queryFn: () => getHousekeepingTasks({ stream: "vacation_rental" }),
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");

    const [tasks, setTasks] = useState<TurnoverTask[]>([]);
    const [selectedTask, setSelectedTask] = useState<TurnoverTask | null>(null);

    useEffect(() => {
        if (liveTasks && liveTasks.length > 0) {
            setTasks(
                liveTasks.map((t) => ({
                    id: String(t.id),
                    rentalTitle: t.unit_identifier || t.property_name || "Vacation Rental",
                    nextGuestArrival: t.next_check_in ? new Date(t.next_check_in).toLocaleDateString("en-IN", { month: "short", day: "numeric", hour: "2-digit" }) : "Scheduled",
                    status: (t.status === "ready" || t.status === "clean"
                        ? "ready"
                        : t.status === "in_progress"
                        ? "in_progress"
                        : t.status === "dirty"
                        ? "dirty"
                        : "inspection_needed"),
                    linenChange: t.linen_changed,
                    poolGardenCleaned: t.restocked,
                    inventoryChecked: t.inspected,
                    assignedStaff: t.assigned_staff || "Care Team",
                }))
            );
        }
    }, [liveTasks]);

    const updateTaskStatus = async (
        taskId: string,
        rentalTitle: string,
        newStatus: VacationHousekeepingStatus
    ) => {
        const prevTasks = tasks;
        const prevSelected = selectedTask;

        setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
        );
        if (selectedTask && selectedTask.id === taskId) {
            setSelectedTask((prev) => (prev ? { ...prev, status: newStatus } : null));
        }

        const statusLabels: Record<VacationHousekeepingStatus, string> = {
            ready: "Ready for Guest",
            in_progress: "In Progress",
            inspection_needed: "Audit Required",
            dirty: "Needs Turnover",
            scheduled: "Scheduled",
        };
        toast.success(`"${rentalTitle}" updated to "${statusLabels[newStatus]}"`);

        try {
            if (newStatus === "ready") {
                await markHousekeepingReady(taskId);
            } else {
                await updateHousekeepingTask(taskId, { status: newStatus as any });
            }
            queryClient.invalidateQueries({ queryKey: ["vacationHousekeepingTasks"] });
        } catch {
            setTasks(prevTasks);
            setSelectedTask(prevSelected);
            toast.error(`Failed to update "${rentalTitle}" on server. Please try again.`);
        }
    };

    const toggleChecklistItem = async (
        task: TurnoverTask,
        field: "linenChange" | "poolGardenCleaned" | "inventoryChecked"
    ) => {
        const nextValue = !task[field];
        const apiFieldMap = {
            linenChange: "linen_changed",
            poolGardenCleaned: "restocked",
            inventoryChecked: "inspected",
        } as const;

        setTasks((prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, [field]: nextValue } : t))
        );
        setSelectedTask((prev) =>
            prev && prev.id === task.id ? { ...prev, [field]: nextValue } : prev
        );

        try {
            await updateHousekeepingTask(task.id, {
                [apiFieldMap[field]]: nextValue,
            });
            queryClient.invalidateQueries({ queryKey: ["vacationHousekeepingTasks"] });
        } catch {
            setTasks((prev) =>
                prev.map((t) => (t.id === task.id ? { ...t, [field]: !nextValue } : t))
            );
            setSelectedTask((prev) =>
                prev && prev.id === task.id ? { ...prev, [field]: !nextValue } : prev
            );
            toast.error("Failed to save checklist update.");
        }
    };

    const filteredTasks = tasks.filter((t) => {
        if (selectedStatusFilter !== "all" && t.status !== selectedStatusFilter) return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            return (
                t.rentalTitle.toLowerCase().includes(q) ||
                t.assignedStaff.toLowerCase().includes(q)
            );
        }
        return true;
    });

    const counts = {
        ready: tasks.filter((t) => t.status === "ready").length,
        in_progress: tasks.filter((t) => t.status === "in_progress").length,
        inspection_needed: tasks.filter((t) => t.status === "inspection_needed").length,
        total: tasks.length,
    };

    const getStatusBadge = (status: TurnoverTask["status"]) => {
        switch (status) {
            case "ready":
                return (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <CheckCircle2 size={12} />
                        <span>Ready for Guest</span>
                    </Badge>
                );
            case "in_progress":
                return (
                    <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <Clock size={12} />
                        <span>In Progress</span>
                    </Badge>
                );
            case "inspection_needed":
                return (
                    <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <AlertTriangle size={12} />
                        <span>Audit Required</span>
                    </Badge>
                );
            case "dirty":
                return (
                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <AlertTriangle size={12} />
                        <span>Needs Turnover</span>
                    </Badge>
                );
            case "scheduled":
            default:
                return (
                    <Badge className="bg-muted text-muted-foreground border border-border/80 text-[11px] font-semibold gap-1 py-0.5 px-2.5 rounded-[3px] shadow-none">
                        <Clock size={12} />
                        <span>Scheduled</span>
                    </Badge>
                );
        }
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-200">
            {/* Top Bar: Section Context (Left) & Controls/Filter (Straight Right Side) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Vacation Property Turnovers & Sanitation
                    </span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                        Live Sync
                    </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    <div className="relative w-48 sm:w-60">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Filter villa or caretaker..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>

                    <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-[135px] bg-background">
                            <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Properties</SelectItem>
                            <SelectItem value="ready">Ready for Guest</SelectItem>
                            <SelectItem value="in_progress">Cleaning in Progress</SelectItem>
                            <SelectItem value="inspection_needed">Audit Required</SelectItem>
                            <SelectItem value="dirty">Needs Turnover</SelectItem>
                        </SelectContent>
                    </Select>

                    <div className="text-[11px] text-muted-foreground font-medium hidden md:flex items-center gap-1 pl-1">
                        <span>Showing <strong className="text-foreground">{filteredTasks.length}</strong> of {tasks.length}</span>
                    </div>
                </div>
            </div>

            {/* KPI Counter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Ready for Guests</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
                                {counts.ready}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Turnover approved</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">In Progress</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400 tabular-nums leading-none">
                                {counts.in_progress}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Sanitizing on site</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                            <Clock size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Audit Required</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-rose-600 dark:text-rose-400 tabular-nums leading-none">
                                {counts.inspection_needed}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Needs host inspection</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
                            <AlertTriangle size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Total Turnovers</p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {counts.total} Villas
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Scheduled changeovers</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 flex items-center justify-center shrink-0">
                            <Palmtree size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabular Form: Vacation Housekeeping Table */}
            <div className="rounded-xl border border-border/80 bg-card shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-muted/40">
                            <TableRow className="border-b border-border/80 hover:bg-transparent">
                                <TableHead className="w-[200px] pl-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Villa / Property
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Next Check-In
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Status
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Turnover Sanitation Checklist
                                </TableHead>
                                <TableHead className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Lead Caretaker
                                </TableHead>
                                <TableHead className="pr-4 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
                                    Action
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredTasks.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-36 text-center text-xs text-muted-foreground">
                                        No vacation rentals found matching your filter criteria.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredTasks.map((task) => (
                                    <TableRow
                                        key={task.id}
                                        className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                                    >
                                        <TableCell className="py-3.5 pl-4 whitespace-nowrap">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] font-semibold text-xs bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-800/80">
                                                <Palmtree size={12} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                                                <span>{task.rentalTitle}</span>
                                            </span>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                                                <Clock size={12} className="text-muted-foreground shrink-0" />
                                                <span className="font-medium text-foreground">{task.nextGuestArrival}</span>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            {getStatusBadge(task.status)}
                                        </TableCell>

                                        <TableCell className="py-3.5">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={cn(
                                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[10px] font-medium border",
                                                    task.linenChange
                                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60"
                                                        : "bg-muted/60 text-muted-foreground border-border/60"
                                                )}>
                                                    <CheckCircle2 size={10} className={task.linenChange ? "text-emerald-600" : "text-muted-foreground"} />
                                                    Fresh Linens
                                                </span>
                                                <span className={cn(
                                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[10px] font-medium border",
                                                    task.poolGardenCleaned
                                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60"
                                                        : "bg-muted/60 text-muted-foreground border-border/60"
                                                )}>
                                                    <CheckCircle2 size={10} className={task.poolGardenCleaned ? "text-emerald-600" : "text-muted-foreground"} />
                                                    Pool / Patio
                                                </span>
                                                <span className={cn(
                                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] text-[10px] font-medium border",
                                                    task.inventoryChecked
                                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60"
                                                        : "bg-muted/60 text-muted-foreground border-border/60"
                                                )}>
                                                    <CheckCircle2 size={10} className={task.inventoryChecked ? "text-emerald-600" : "text-muted-foreground"} />
                                                    Inventory Audited
                                                </span>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                                                <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0 border border-border/60">
                                                    {task.assignedStaff.charAt(0)}
                                                </div>
                                                <span>{task.assignedStaff}</span>
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3.5 pr-4 text-right whitespace-nowrap">
                                            <div className="flex items-center justify-end gap-1.5">
                                                {task.status !== "ready" ? (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => updateTaskStatus(task.id, task.rentalTitle, "ready")}
                                                        className="h-7 px-2.5 text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-[4px] gap-1 cursor-pointer transition-colors shadow-none"
                                                    >
                                                        <CheckCircle2 size={12} />
                                                        <span>Approve Ready</span>
                                                    </Button>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-[4px] border border-emerald-200 dark:border-emerald-800/60">
                                                        <CheckCircle2 size={12} />
                                                        <span>Certified Clean</span>
                                                    </span>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => setSelectedTask(task)}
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

            {/* Villa Turnover Status & Checklist Dialog */}
            {selectedTask && (
                <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
                    <DialogContent className="sm:max-w-2xl p-5 rounded-md border border-border/80 bg-card shadow-lg">
                        <DialogHeader className="space-y-1">
                            <DialogTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                                <span className="w-7 h-7 rounded-md bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
                                    <Palmtree size={14} className="text-emerald-700 dark:text-emerald-400" />
                                </span>
                                <span className="truncate">{selectedTask.rentalTitle}</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground pl-9">
                                Next Check-In: {selectedTask.nextGuestArrival} • Caretaker: {selectedTask.assignedStaff}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-2 text-xs">
                            <div className="space-y-2">
                                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                                    Quick Status Transition
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => updateTaskStatus(selectedTask.id, selectedTask.rentalTitle, "ready")}
                                        className={cn(
                                            "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                            selectedTask.status === "ready"
                                                ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/50 ring-1 ring-emerald-500/30"
                                                : "bg-background/70 text-foreground border-border/80 hover:bg-emerald-500/10 hover:border-emerald-500/40"
                                        )}
                                    >
                                        <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span>Ready for Guest</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => updateTaskStatus(selectedTask.id, selectedTask.rentalTitle, "in_progress")}
                                        className={cn(
                                            "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                            selectedTask.status === "in_progress"
                                                ? "bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/50 ring-1 ring-blue-500/30"
                                                : "bg-background/70 text-foreground border-border/80 hover:bg-blue-500/10 hover:border-blue-500/40"
                                        )}
                                    >
                                        <Clock size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                                        <span>In Progress</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => updateTaskStatus(selectedTask.id, selectedTask.rentalTitle, "inspection_needed")}
                                        className={cn(
                                            "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                            selectedTask.status === "inspection_needed"
                                                ? "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/50 ring-1 ring-rose-500/30"
                                                : "bg-background/70 text-foreground border-border/80 hover:bg-rose-500/10 hover:border-rose-500/40"
                                        )}
                                    >
                                        <AlertTriangle size={15} className="text-rose-600 dark:text-rose-400 shrink-0" />
                                        <span>Audit Required</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => updateTaskStatus(selectedTask.id, selectedTask.rentalTitle, "dirty")}
                                        className={cn(
                                            "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-xs font-semibold transition-all cursor-pointer",
                                            selectedTask.status === "dirty"
                                                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/50 ring-1 ring-amber-500/30"
                                                : "bg-background/70 text-foreground border-border/80 hover:bg-amber-500/10 hover:border-amber-500/40"
                                        )}
                                    >
                                        <Sparkles size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
                                        <span>Needs Turnover</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2 pt-3 border-t border-border/60">
                                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                                    Turnover Sanitation Checklist
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => toggleChecklistItem(selectedTask, "linenChange")}
                                        className={cn(
                                            "h-8 px-2.5 text-[11px] font-medium gap-1.5 cursor-pointer",
                                            selectedTask.linenChange
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        <CheckCircle2 size={12} />
                                        Fresh Linens
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => toggleChecklistItem(selectedTask, "poolGardenCleaned")}
                                        className={cn(
                                            "h-8 px-2.5 text-[11px] font-medium gap-1.5 cursor-pointer",
                                            selectedTask.poolGardenCleaned
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        <CheckCircle2 size={12} />
                                        Pool / Patio
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => toggleChecklistItem(selectedTask, "inventoryChecked")}
                                        className={cn(
                                            "h-8 px-2.5 text-[11px] font-medium gap-1.5 cursor-pointer",
                                            selectedTask.inventoryChecked
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                                                : "text-muted-foreground"
                                        )}
                                    >
                                        <CheckCircle2 size={12} />
                                        Inventory Audited
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="pt-2 border-t border-border/60">
                            <Button size="sm" variant="ghost" onClick={() => setSelectedTask(null)} className="text-xs cursor-pointer">
                                Close
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
