"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Building2, BedDouble, ChevronDownIcon, Pencil, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import HostelRoomCategoryTable from "./hostel-room-category-table";
import type { GroupedHostelRooms, GroupedRoom } from "@/services/hostelservices/room.service";

interface HostelRoomGroupCardProps {
    hostel: GroupedHostelRooms;
    isCollapsed: boolean;
    priceView: "monthly" | "daily";
    viewMode?: "grid" | "table";
    onToggleCollapse: (hostelId: number) => void;
    onEdit: (room: GroupedRoom, hostelId: number) => void;
    onDelete: (room: GroupedRoom) => void;
    onToggleAvailability?: (room: GroupedRoom) => void;
    togglingRoomId?: number | null;
}

export default function HostelRoomGroupCard({
    hostel,
    isCollapsed,
    priceView,
    viewMode = "table",
    onToggleCollapse,
    onEdit,
    onDelete,
    onToggleAvailability,
    togglingRoomId,
}: HostelRoomGroupCardProps) {
    const totalVariants = hostel.categories.reduce((acc, cat) => acc + (cat.rooms?.length || 0), 0);

    return (
        <Card className="rounded-xl shadow-xs border border-border/80 overflow-hidden transition-all hover:shadow-md bg-card mb-5">
            <CardHeader
                onClick={() => onToggleCollapse(hostel.hostel_id)}
                className={cn(
                    "bg-card px-5 sm:px-6 py-4 text-foreground flex flex-row justify-between items-center space-y-0 cursor-pointer select-none transition-colors hover:bg-muted/30 group",
                    !isCollapsed && "border-b border-border/70"
                )}
            >
                <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center text-lg shadow-2xs border border-primary/20 shrink-0">
                        <Building2 size={20} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-base sm:text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
                                {hostel.hostel_name}
                            </CardTitle>
                            <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-md bg-primary/10 text-primary border border-primary/20 shrink-0">
                                {hostel.categories.length} {hostel.categories.length === 1 ? "CATEGORY" : "CATEGORIES"}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                            <span>{totalVariants} room variant{totalVariants === 1 ? "" : "s"} configured</span>
                            <span>•</span>
                            <span className="font-medium text-foreground/70">
                                {isCollapsed ? "Click to expand rooms" : "Click to collapse"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 ml-4">
                    <span className="hidden sm:inline-flex items-center px-2.5 py-1 text-xs font-semibold text-muted-foreground bg-muted/40 rounded-lg border border-border/50">
                        <BedDouble size={13} className="mr-1.5 text-primary" />
                        {totalVariants} {totalVariants === 1 ? "Variant" : "Variants"}
                    </span>
                    <button
                        type="button"
                        aria-expanded={!isCollapsed}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 transition-all cursor-pointer"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleCollapse(hostel.hostel_id);
                        }}
                    >
                        <span className="hidden sm:inline">{isCollapsed ? "Expand" : "Collapse"}</span>
                        <ChevronDownIcon
                            size={14}
                            className={cn(
                                "transition-transform duration-200",
                                !isCollapsed && "rotate-180"
                            )}
                        />
                    </button>
                </div>
            </CardHeader>

            {!isCollapsed && (
                <CardContent className="p-0 animate-in fade-in-50 duration-200">
                    <Accordion type="multiple" defaultValue={[hostel.categories[0]?.category_name]} className="w-full">
                        {hostel.categories.map((category) => (
                            <AccordionItem key={category.category_name} value={category.category_name} className="border-border/60 px-5 sm:px-6">
                                <AccordionTrigger className="hover:no-underline py-3.5">
                                    <div className="flex items-center gap-2.5">
                                        <Badge variant="outline" className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider bg-primary/5 text-primary border-primary/20">
                                            {category.category_name} Rooms
                                        </Badge>
                                        <span className="text-xs text-muted-foreground font-medium">({category.rooms.length} variants)</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pb-5">
                                    {viewMode === "table" ? (
                                        <HostelRoomCategoryTable
                                            rooms={category.rooms}
                                            priceView={priceView}
                                            hostelId={hostel.hostel_id}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                            onToggleAvailability={onToggleAvailability}
                                            togglingRoomId={togglingRoomId}
                                        />
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                            {category.rooms.map((room) => {
                                                const price = Number(priceView === "monthly" ? room.price : (room.price_per_day || 0));
                                                const pctAvailable = room.total_beds ? Math.round(((room.available_beds || 0) / room.total_beds) * 100) : 0;

                                                return (
                                                    <div
                                                        key={room.id}
                                                        className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs hover:shadow-md hover:border-primary/30 transition-all flex flex-col justify-between space-y-3"
                                                    >
                                                        <div className="space-y-2.5">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div className="flex items-center gap-2 min-w-0">
                                                                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                                                        <BedDouble size={15} />
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <p className="text-xs font-bold text-foreground uppercase tracking-tight truncate">
                                                                            {room.sharing}
                                                                        </p>
                                                                        <p className="text-[10px] text-muted-foreground">
                                                                            {room.room_category} Room
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    disabled={togglingRoomId === room.id}
                                                                    onClick={() => onToggleAvailability?.(room)}
                                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border cursor-pointer shrink-0 ${
                                                                        room.is_available
                                                                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200"
                                                                            : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200"
                                                                    }`}
                                                                >
                                                                    {togglingRoomId === room.id ? (
                                                                        <Loader2 size={10} className="animate-spin" />
                                                                    ) : (
                                                                        <span className={`w-1.5 h-1.5 rounded-full ${room.is_available ? "bg-emerald-500" : "bg-red-400"}`} />
                                                                    )}
                                                                    <span>{room.is_available ? "Live" : "Inactive"}</span>
                                                                </button>
                                                            </div>

                                                            <div className="space-y-1">
                                                                <div className="flex items-center justify-between text-[11px]">
                                                                    <span className="text-muted-foreground">Bed Availability</span>
                                                                    <span className="font-semibold text-foreground">
                                                                        {room.available_beds || 0} / {room.total_beds || "—"}
                                                                    </span>
                                                                </div>
                                                                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                                                    <div
                                                                        className={`h-full ${room.available_beds === 0 && room.total_beds ? "bg-red-500" : "bg-primary"}`}
                                                                        style={{ width: `${pctAvailable}%` }}
                                                                    />
                                                                </div>
                                                            </div>

                                                            {room.features_list && room.features_list.length > 0 && (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {room.features_list.slice(0, 3).map((f: string, i: number) => (
                                                                        <span key={i} className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-muted text-foreground border border-border/60 truncate max-w-[110px]">
                                                                            {f}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
                                                            <div>
                                                                <span className="text-sm font-extrabold text-primary">
                                                                    ₹{price.toLocaleString()}
                                                                </span>
                                                                <span className="text-[10px] text-muted-foreground ml-1">
                                                                    / {priceView === "monthly" ? "mo" : "day"}
                                                                </span>
                                                                {room.show_this_price && (
                                                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                                                                        <CheckCircle2 size={10} /> Featured
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => onEdit(room, hostel.hostel_id)}
                                                                    className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg cursor-pointer"
                                                                    title="Edit Variant"
                                                                >
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                </Button>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    onClick={() => onDelete(room)}
                                                                    className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
                                                                    title="Delete Variant"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            )}
        </Card>
    );
}

