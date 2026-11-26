"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    BedDouble,
    Users,
    Pencil,
    Trash2,
    Plus,
    Search,
    X,
    Building2,
    Coffee,
    Wind,
    ShieldCheck,
    Maximize2,
    ImageIcon,
    CheckCircle2,
    RefreshCw,
    TrendingUp,
    Loader2,
    LayoutGrid,
    Table2,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface HotelRoomListItem {
    id: string | number;
    propertyId: string;
    propertyName: string;
    propertyLocation?: string;
    propertySlug?: string;
    name: string;
    roomNumber?: string;
    category: string;
    categoryDisplay?: string;
    bedType: string;
    bedTypeDisplay?: string;
    maxAdults: number;
    maxChildren: number;
    maxOccupancy: number;
    basePricePerNight: number;
    weekendPricePerNight?: number | null;
    taxPercentage?: number;
    totalRooms: number;
    roomsAvailable: number;
    roomSizeSqft?: number | null;
    hasBalcony?: boolean;
    hasView?: boolean;
    includesBreakfast?: boolean;
    isRefundable?: boolean;
    isAvailable: boolean;
    description?: string;
    features?: string[];
    images?: Array<{
        id: number;
        image: string;
        altText?: string;
        isPrimary?: boolean;
    }>;
    coverImage?: string;
    raw?: any;
}

interface HotelRoomListViewProps {
    rooms: HotelRoomListItem[];
    properties: Array<{ id: string; name: string }>;
    selectedPropertyId: string;
    onSelectProperty: (propertyId: string) => void;
    onAddRoom: () => void;
    onEditRoom: (room: HotelRoomListItem) => void;
    onDeleteRoom: (room: HotelRoomListItem) => void;
    onManagePhotos?: (room: HotelRoomListItem) => void;
    onToggleAvailability?: (room: HotelRoomListItem) => void;
    togglingRoomId?: string | number | null;
    onToggleBreakfast?: (room: HotelRoomListItem) => void;
    togglingBreakfastId?: string | number | null;
    isLoading?: boolean;
    onRefresh?: () => void;
    isRefetching?: boolean;
}

export default function HotelRoomListView({
    rooms,
    properties,
    selectedPropertyId,
    onSelectProperty,
    onAddRoom,
    onEditRoom,
    onDeleteRoom,
    onManagePhotos,
    onToggleAvailability,
    togglingRoomId,
    onToggleBreakfast,
    togglingBreakfastId,
    isLoading = false,
    onRefresh,
    isRefetching = false,
}: HotelRoomListViewProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [selectedBedType, setSelectedBedType] = useState<string>("all");
    const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "available" | "unavailable">("all");
    const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

    // Filter rooms based on controls
    const filteredRooms = rooms.filter((r) => {
        if (selectedPropertyId !== "all" && r.propertyId !== selectedPropertyId) {
            return false;
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            const nameMatch = r.name.toLowerCase().includes(query);
            const propMatch = r.propertyName.toLowerCase().includes(query);
            const catMatch = (r.categoryDisplay || r.category || "").toLowerCase().includes(query);
            const bedMatch = (r.bedTypeDisplay || r.bedType || "").toLowerCase().includes(query);
            const roomNoMatch = (r.roomNumber || "").toLowerCase().includes(query);
            if (!nameMatch && !propMatch && !catMatch && !bedMatch && !roomNoMatch) return false;
        }

        if (selectedCategory !== "all" && r.category !== selectedCategory) {
            return false;
        }

        if (selectedBedType !== "all" && r.bedType !== selectedBedType) {
            return false;
        }

        if (availabilityFilter === "available" && !r.isAvailable) return false;
        if (availabilityFilter === "unavailable" && r.isAvailable) return false;

        return true;
    });

    // KPI Metrics calculation
    const totalCategoriesCount = filteredRooms.length;
    const totalInventoryUnits = filteredRooms.reduce((acc, r) => acc + (r.totalRooms || 1), 0);
    const totalAvailableUnits = filteredRooms.reduce(
        (acc, r) => acc + (r.isAvailable ? (r.roomsAvailable ?? r.totalRooms ?? 1) : 0),
        0
    );
    const avgDailyRate =
        filteredRooms.length > 0
            ? Math.round(filteredRooms.reduce((sum, r) => sum + r.basePricePerNight, 0) / filteredRooms.length)
            : 0;
    const totalGuestCapacity = filteredRooms.reduce(
        (sum, r) => sum + (r.maxOccupancy || r.maxAdults) * (r.totalRooms || 1),
        0
    );

    return (
        <div className="space-y-6">
            {/* Compact KPI Stats Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Room Variants
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-[#312E81] dark:text-indigo-400 tabular-nums leading-none">
                                {totalCategoriesCount}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Configured categories</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center shrink-0">
                            <BedDouble size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Inventory Units
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                                {totalInventoryUnits}
                            </p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
                                {totalAvailableUnits} available
                            </p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Avg Nightly Rate
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums leading-none">
                                ₹{avgDailyRate.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Portfolio ADR</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <TrendingUp size={15} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                    <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                        <div className="space-y-0.5 min-w-0">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                                Total Capacity
                            </p>
                            <p className="text-lg sm:text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400 tabular-nums leading-none">
                                {totalGuestCapacity}
                            </p>
                            <p className="text-[10px] text-muted-foreground/80 truncate">Max guests</p>
                        </div>
                        <div className="w-8 h-8 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                            <Users size={15} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filter and Control Bar */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-xl bg-card border border-border/70 shadow-2xs">
                {/* Left: Property Selector & Search */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                    <div className="w-full sm:w-[240px]">
                        <Select value={selectedPropertyId} onValueChange={onSelectProperty}>
                            <SelectTrigger className="h-9 text-xs bg-background font-medium">
                                <SelectValue placeholder="All Hotels" />
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                                <SelectItem value="all">
                                    All Hotels ({properties.length})
                                </SelectItem>
                                {properties.map((p) => (
                                    <SelectItem key={p.id} value={p.id}>
                                        {p.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="relative flex-1 sm:min-w-[200px]">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search room name, bed type, category..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 text-xs h-9 bg-background"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Right: Filters & Add Room Button */}
                <div className="flex flex-wrap items-center gap-2">
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                        <SelectTrigger className="h-9 flex-1 min-w-0 sm:flex-none sm:w-[130px] text-xs bg-background">
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            <SelectItem value="standard">Standard</SelectItem>
                            <SelectItem value="deluxe">Deluxe</SelectItem>
                            <SelectItem value="executive_suite">Executive Suite</SelectItem>
                            <SelectItem value="family_suite">Family Suite</SelectItem>
                            <SelectItem value="presidential_suite">Presidential</SelectItem>
                            <SelectItem value="studio">Studio</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={selectedBedType} onValueChange={setSelectedBedType}>
                        <SelectTrigger className="h-9 flex-1 min-w-0 sm:flex-none sm:w-[120px] text-xs bg-background">
                            <SelectValue placeholder="Bed Type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Beds</SelectItem>
                            <SelectItem value="king">King Bed</SelectItem>
                            <SelectItem value="queen">Queen Bed</SelectItem>
                            <SelectItem value="twin">Twin Beds</SelectItem>
                            <SelectItem value="double">Double Beds</SelectItem>
                        </SelectContent>
                    </Select>

                    {onRefresh && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onRefresh}
                            disabled={isRefetching}
                            className="h-9 px-2.5 text-xs"
                            title="Refresh rooms"
                        >
                            <RefreshCw size={13} className={isRefetching ? "animate-spin" : ""} />
                        </Button>
                    )}

                    <div className="inline-flex items-center p-0.5 rounded-lg border border-border/80 bg-background shadow-2xs shrink-0">
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
                                viewMode === "grid"
                                    ? "bg-[#312E81] text-white shadow-2xs"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                            title="Grid View"
                        >
                            <LayoutGrid size={13} />
                            <span className="hidden sm:inline">Grid</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("table")}
                            className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
                                viewMode === "table"
                                    ? "bg-[#312E81] text-white shadow-2xs"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                            title="Table View"
                        >
                            <Table2 size={13} />
                            <span className="hidden sm:inline">Table</span>
                        </button>
                    </div>

                    <Button
                        size="sm"
                        onClick={onAddRoom}
                        className="h-9 bg-[#312E81] hover:bg-[#252269] text-white text-xs font-semibold gap-1.5 shadow-xs cursor-pointer"
                    >
                        <Plus size={14} />
                        <span>Add Room Type</span>
                    </Button>
                </div>
            </div>

            {/* Room Cards Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {[1, 2, 3].map((i) => (
                        <Card key={i} className="border border-border/75 p-4 sm:p-4.5 space-y-3.5 animate-pulse bg-card rounded-xl">
                            <div className="flex justify-between items-center">
                                <div className="h-5 bg-muted rounded w-24" />
                                <div className="h-5 bg-muted rounded w-16" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="h-3 bg-muted rounded w-1/3" />
                                <div className="h-4.5 bg-muted rounded w-2/3" />
                            </div>
                            <div className="h-9 bg-muted/60 rounded-lg" />
                            <div className="h-4 bg-muted/40 rounded w-1/2" />
                            <div className="pt-3 border-t border-border/60 space-y-2.5">
                                <div className="flex justify-between">
                                    <div className="h-4.5 bg-muted rounded w-20" />
                                    <div className="h-4.5 bg-muted rounded w-16" />
                                </div>
                                <div className="h-8 bg-muted rounded" />
                            </div>
                        </Card>
                    ))}
                </div>
            ) : filteredRooms.length === 0 ? (
                <Card className="border border-dashed p-10 sm:p-14 text-center bg-card">
                    <div className="max-w-md mx-auto space-y-4">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 flex items-center justify-center mx-auto">
                            <BedDouble size={28} />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base sm:text-lg font-bold text-foreground">
                                {searchQuery || selectedCategory !== "all" || selectedBedType !== "all"
                                    ? "No rooms match your filter criteria"
                                    : "No room types added yet"}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {searchQuery || selectedCategory !== "all" || selectedBedType !== "all"
                                    ? "Try clearing your search query or selecting a different filter."
                                    : "Create your first room type to begin accepting guest reservations for this property."}
                            </p>
                        </div>
                        <Button
                            size="sm"
                            onClick={onAddRoom}
                            className="bg-[#312E81] hover:bg-[#252269] text-white text-xs font-semibold gap-1.5 shadow-xs cursor-pointer"
                        >
                            <Plus size={14} />
                            <span>Add First Room Type</span>
                        </Button>
                    </div>
                </Card>
            ) : viewMode === "table" ? (
                <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-2xs">
                    <Table>
                        <TableHeader className="bg-muted/40">
                            <TableRow className="hover:bg-transparent border-border/70">
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider w-12">S.No</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Room No</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Room &amp; Hotel</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Category</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Specs</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Nightly Tariff</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Availability</TableHead>
                                <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Breakfast</TableHead>
                                <TableHead className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-border/60">
                            {filteredRooms.map((room, idx) => (
                                <TableRow key={room.id} className="hover:bg-muted/30 transition-colors">
                                    <TableCell className="px-4 py-3.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                        {idx + 1}
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                        {room.roomNumber ? (
                                            <span className="inline-flex items-center px-2.5 py-1 text-xs font-extrabold font-mono tracking-wider rounded-sm bg-slate-950 text-white border border-slate-900 dark:bg-white dark:text-slate-950 dark:border-slate-200 shadow-2xs">
                                                #{room.roomNumber}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5">
                                        <div className="space-y-0.5 min-w-[160px]">
                                            <span className="text-xs font-bold text-foreground block">{room.name}</span>
                                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <Building2 size={11} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                                                <span className="truncate max-w-[190px]">{room.propertyName}</span>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                        {room.categoryDisplay ? (
                                            <span className="text-[10px] px-2 py-0.5 font-semibold rounded-sm bg-indigo-50 text-[#312E81] dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50 capitalize">
                                                {room.categoryDisplay}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="font-medium text-foreground">{room.bedTypeDisplay || room.bedType}</span>
                                            <span className="text-[11px]">Max {room.maxOccupancy || room.maxAdults} Guests</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                        <div className="flex flex-col">
                                            <span className="text-xs font-extrabold text-[#312E81] dark:text-indigo-400 tabular-nums">
                                                ₹{room.basePricePerNight.toLocaleString("en-IN")}
                                                <span className="text-[10px] font-normal text-muted-foreground"> / night</span>
                                            </span>
                                            <span className="text-[10px] text-muted-foreground">
                                                {room.totalRooms} {room.totalRooms === 1 ? "room" : "rooms"} • {room.roomsAvailable} avail
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                        <button
                                            type="button"
                                            disabled={togglingRoomId === room.id}
                                            onClick={() => onToggleAvailability?.(room)}
                                            className={cn(
                                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors",
                                                room.isAvailable
                                                    ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-300"
                                                    : "bg-slate-50/80 border-slate-200/80 text-slate-600 dark:bg-slate-800/60 dark:border-slate-700/80 dark:text-slate-300"
                                            )}
                                        >
                                            {togglingRoomId === room.id ? (
                                                <Loader2 size={11} className="animate-spin" />
                                            ) : (
                                                <span className={cn("w-1.5 h-1.5 rounded-full", room.isAvailable ? "bg-emerald-500" : "bg-slate-400")} />
                                            )}
                                            <span>{room.isAvailable ? "Available" : "Inactive"}</span>
                                        </button>
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                        <button
                                            type="button"
                                            disabled={togglingBreakfastId === room.id}
                                            onClick={() => onToggleBreakfast?.(room)}
                                            className={cn(
                                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors",
                                                room.includesBreakfast
                                                    ? "bg-amber-50/70 border-amber-200/80 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-300"
                                                    : "bg-slate-50/80 border-slate-200/80 text-slate-600 dark:bg-slate-800/60 dark:border-slate-700/80 dark:text-slate-300"
                                            )}
                                        >
                                            <Coffee size={12} />
                                            <span>{room.includesBreakfast ? "Breakfast" : "No Breakfast"}</span>
                                        </button>
                                    </TableCell>
                                    <TableCell className="px-4 py-3.5 whitespace-nowrap text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            {onManagePhotos && (
                                                <button
                                                    type="button"
                                                    onClick={() => onManagePhotos(room)}
                                                    className="inline-flex items-center gap-1 h-7.5 px-2.5 rounded-md bg-[#312E81] text-white hover:bg-[#1E1B4B] text-[11px] font-semibold cursor-pointer transition-colors"
                                                    title="Manage Room & Hotel Photos"
                                                >
                                                    <ImageIcon size={12} />
                                                    <span>Photos</span>
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => onEditRoom(room)}
                                                className="inline-flex items-center justify-center w-7.5 h-7.5 rounded-md bg-indigo-50 text-[#312E81] border border-indigo-200/80 hover:!bg-black hover:!text-white hover:!border-black dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 dark:hover:!bg-black dark:hover:!text-white cursor-pointer transition-colors group/btn"
                                                title="Edit Room Details"
                                            >
                                                <Pencil size={12} className="group-hover/btn:text-white" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDeleteRoom(room)}
                                                className="inline-flex items-center justify-center w-7.5 h-7.5 rounded-md text-rose-600 dark:text-rose-400 bg-rose-50 border border-rose-200/80 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:bg-rose-950/40 dark:border-rose-900/60 dark:hover:bg-rose-600 dark:hover:text-white cursor-pointer transition-colors"
                                                title="Delete Room"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {filteredRooms.map((room) => {
                        const photosCount = room.images?.length || 0;

                        return (
                            <Card
                                key={room.id}
                                className="p-4 sm:p-4.5 border border-border/75 bg-card rounded-xl shadow-2xs hover:shadow-md hover:border-[#312E81]/35 transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                            >
                                <div className="space-y-3">
                                    {/* Top Meta: Category (Left) & Room Number + Photos (Right) */}
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            {room.categoryDisplay && (
                                                <span className="text-[10px] px-2 py-0.5 font-semibold rounded-sm bg-indigo-50 text-[#312E81] dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 capitalize">
                                                    {room.categoryDisplay}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {photosCount > 0 && (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[10px] font-medium bg-muted/60 text-muted-foreground border border-border/50 shrink-0">
                                                    <ImageIcon size={10.5} className="text-muted-foreground/80" />
                                                    <span>{photosCount}</span>
                                                </span>
                                            )}
                                            {room.roomNumber && (
                                                <span className="text-[10.5px] px-2.5 py-0.5 font-bold rounded-[2px] bg-[#312E81] text-white dark:bg-indigo-600 dark:text-white border border-[#312E81] dark:border-indigo-500 font-mono tracking-wide shadow-xs uppercase">
                                                    Room {room.roomNumber}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Property Context & Room Name */}
                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate font-medium">
                                            <Building2 size={12} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                                            <span className="truncate">{room.propertyName}</span>
                                        </div>

                                        <h3
                                            className="text-[15px] sm:text-base font-bold text-foreground tracking-tight line-clamp-1 group-hover:text-[#312E81] dark:group-hover:text-indigo-400 transition-colors"
                                            title={room.name}
                                        >
                                            {room.name}
                                        </h3>
                                    </div>

                                    {/* Medium Specs Strip */}
                                    <div className="grid grid-cols-2 gap-2 p-2 rounded-md bg-muted/30 dark:bg-slate-900/40 border border-border/60 text-[11px]">
                                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0">
                                            <BedDouble size={13} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                                            <span className="font-semibold truncate">
                                                {room.bedTypeDisplay || "1 King Bed"}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 min-w-0">
                                            <Users size={13} className="text-[#312E81] dark:text-indigo-400 shrink-0" />
                                            <span className="font-semibold truncate">
                                                Max {room.maxOccupancy || room.maxAdults} Guests
                                            </span>
                                        </div>
                                    </div>

                                    {/* Features Chips */}
                                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] min-h-[20px]">
                                        {room.hasBalcony && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-sky-500/10 text-sky-700 dark:text-sky-400 font-semibold border border-sky-500/20">
                                                <Wind size={9.5} /> Balcony
                                            </span>
                                        )}
                                        {room.roomSizeSqft && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium border border-slate-200/80 dark:border-slate-700">
                                                <Maximize2 size={9.5} /> {room.roomSizeSqft} sq ft
                                            </span>
                                        )}
                                        {room.isRefundable && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                                                <ShieldCheck size={9.5} /> Refundable
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Bottom Controls & Tariff Area */}
                                <div className="mt-2.5 space-y-2.5">
                                    {/* Quick Toggles: Availability & Breakfast */}
                                    <div className="grid grid-cols-2 gap-2">
                                        {/* Room Availability Toggle */}
                                        <div
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (togglingRoomId === room.id) return;
                                                onToggleAvailability?.(room);
                                            }}
                                            className={cn(
                                                "flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[11px] transition-all duration-200 cursor-pointer select-none",
                                                room.isAvailable
                                                    ? "bg-emerald-50/70 border-emerald-200/80 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-300"
                                                    : "bg-slate-50/80 border-slate-200/80 text-slate-600 dark:bg-slate-800/60 dark:border-slate-700/80 dark:text-slate-300"
                                            )}
                                            title={room.isAvailable ? "Click to mark as Inactive" : "Click to mark as Available"}
                                        >
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <span
                                                    className={cn(
                                                        "w-1.5 h-1.5 rounded-full shrink-0 transition-colors",
                                                        room.isAvailable
                                                            ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                                                            : "bg-slate-400 dark:bg-slate-400"
                                                    )}
                                                />
                                                <span className="font-semibold truncate">
                                                    {room.isAvailable ? "Available" : "Inactive"}
                                                </span>
                                            </div>

                                            <div
                                                className={cn(
                                                    "relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out",
                                                    room.isAvailable
                                                        ? "bg-emerald-400 border-emerald-500/40 dark:bg-emerald-500 dark:border-emerald-400/50"
                                                        : "bg-slate-900 border-slate-900 dark:bg-slate-700 dark:border-slate-600"
                                                )}
                                                aria-label={`Toggle availability for ${room.name}`}
                                            >
                                                <span
                                                    style={{ backgroundColor: "#ffffff" }}
                                                    className={cn(
                                                        "pointer-events-none inline-block h-3 w-3 transform rounded-full shadow-xs ring-0 transition-transform duration-200 ease-in-out",
                                                        room.isAvailable ? "translate-x-3" : "translate-x-0"
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        {/* Breakfast Toggle */}
                                        <div
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (togglingBreakfastId === room.id) return;
                                                onToggleBreakfast?.(room);
                                            }}
                                            className={cn(
                                                "flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[11px] transition-all duration-200 cursor-pointer select-none",
                                                room.includesBreakfast
                                                    ? "bg-amber-50/70 border-amber-200/80 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-300"
                                                    : "bg-slate-50/80 border-slate-200/80 text-slate-600 dark:bg-slate-800/60 dark:border-slate-700/80 dark:text-slate-300"
                                            )}
                                            title={room.includesBreakfast ? "Breakfast is included (Click to toggle)" : "Breakfast is excluded (Click to toggle)"}
                                        >
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <Coffee
                                                    size={12.5}
                                                    className={cn(
                                                        "shrink-0",
                                                        room.includesBreakfast
                                                            ? "text-amber-500 dark:text-amber-400"
                                                            : "text-slate-400 dark:text-slate-400"
                                                    )}
                                                />
                                                <span className="font-semibold truncate">
                                                    {room.includesBreakfast ? "Breakfast" : "No Breakfast"}
                                                </span>
                                            </div>

                                            <div
                                                className={cn(
                                                    "relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ease-in-out",
                                                    room.includesBreakfast
                                                        ? "bg-amber-400 border-amber-500/40 dark:bg-amber-500 dark:border-amber-400/50"
                                                        : "bg-slate-900 border-slate-900 dark:bg-slate-700 dark:border-slate-600"
                                                )}
                                                aria-label={`Toggle breakfast for ${room.name}`}
                                            >
                                                <span
                                                    style={{ backgroundColor: "#ffffff" }}
                                                    className={cn(
                                                        "pointer-events-none inline-block h-3 w-3 transform rounded-full shadow-xs ring-0 transition-transform duration-200 ease-in-out",
                                                        room.includesBreakfast ? "translate-x-3" : "translate-x-0"
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Line BELOW the breakfast and availability toggles */}
                                    <div className="border-t border-border/60 pt-2.5">
                                        <div className="flex items-end justify-between">
                                            <div>
                                                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                                                    Nightly Tariff
                                                </span>
                                                <div className="flex items-baseline gap-1 mt-0.5">
                                                    <span className="text-base sm:text-lg font-extrabold text-[#312E81] dark:text-indigo-400 tabular-nums">
                                                        ₹{room.basePricePerNight.toLocaleString("en-IN")}
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground font-normal">
                                                        / night
                                                    </span>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                                                    {room.totalRooms} {room.totalRooms === 1 ? "unit" : "units"} • <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{room.roomsAvailable} avail</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 pb-0.5">
                                                {onManagePhotos && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onManagePhotos(room)}
                                                        className="h-8 px-2.5 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 transition-colors shadow-2xs"
                                                        title="Manage Room & Hotel Photos"
                                                    >
                                                        <ImageIcon size={12} />
                                                        <span>Photos</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => onEditRoom(room)}
                                                    className="w-8 h-8 rounded-md bg-indigo-50 hover:!bg-black text-[#312E81] hover:!text-white hover:!border-black dark:bg-indigo-950/50 dark:hover:!bg-black dark:text-indigo-300 dark:hover:!text-white border border-indigo-200/80 dark:border-indigo-800/60 cursor-pointer flex items-center justify-center transition-all duration-200 shadow-2xs group/btn"
                                                    title="Edit Room Details"
                                                    aria-label={`Edit ${room.name}`}
                                                >
                                                    <Pencil size={13} className="transition-transform group-hover/btn:scale-110 group-hover/btn:text-white" />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteRoom(room)}
                                                    className="w-8 h-8 rounded-md text-rose-600 dark:text-rose-400 bg-rose-50 hover:!bg-rose-600 hover:!text-white hover:!border-rose-600 dark:bg-rose-950/40 dark:hover:!bg-rose-600 dark:hover:!text-white border border-rose-200/80 dark:border-rose-900/60 cursor-pointer flex items-center justify-center transition-all duration-200 shadow-2xs group/btn"
                                                    title="Delete Room Type"
                                                    aria-label={`Delete ${room.name}`}
                                                >
                                                    <Trash2 size={13} className="transition-transform group-hover/btn:scale-110 group-hover/btn:text-white" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
