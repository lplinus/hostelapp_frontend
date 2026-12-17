"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
    Palmtree, Plus, Search, RefreshCw,
    BedDouble, CheckCircle2, Zap, DollarSign,
    Image as ImageIcon, LayoutGrid, Table2, MapPin, Pencil, Trash2, Users,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import type { VacationRental } from "@/types/vacationrental.types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VacationRoomsUnitsTab from "./rooms-units/vacation-rooms-units-tab";
import { CATEGORIES } from "./vacation-rental-types";
import { useVacationRentalManagement } from "./vacation-rental-hooks";
import VacationRentalFormHeader from "./vacation-rental-form-header";
import VacationRentalFormBasic from "./vacation-rental-form-basic";
import VacationRentalFormLocation from "./vacation-rental-form-location";
import VacationRentalFormPricing from "./vacation-rental-form-pricing";
import VacationRentalFormDetails from "./vacation-rental-form-details";
import VacationRentalPropertyCard from "./vacation-rental-property-card";
import VacationRentalPhotoModal from "./vacation-rental-photo-modal";
import dynamic from "next/dynamic";

const HotelMapPicker = dynamic(
    () => import("@/components/hostelowner/hotel/hotel-map-picker"),
    { ssr: false }
);

export interface VacationRentalManagementProps {
    activeTab?: "properties" | "rooms";
    onTabChange?: (tab: "properties" | "rooms") => void;
    hideSubTabs?: boolean;
    topTabs?: React.ReactNode;
    isSwitchingTab?: boolean;
}

export default function VacationRentalManagement({
    activeTab: externalActiveTab, onTabChange, hideSubTabs = false, topTabs, isSwitchingTab = false,
}: VacationRentalManagementProps = {}) {
    const v = useVacationRentalManagement();
    const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
    const [tableDeleteTarget, setTableDeleteTarget] = useState<VacationRental | null>(null);
    const activeTab = externalActiveTab !== undefined ? externalActiveTab : v.internalActiveTab;
    const setActiveTab = (tab: "properties" | "rooms") => {
        v.setInternalActiveTab(tab);
        if (onTabChange) onTabChange(tab);
    };

    // ─── FULL-PAGE FORM VIEW ─────────────────────────────────────────────────
    if (v.isCreating) {
        return (
            <div className="space-y-6 animate-in fade-in duration-200 pb-16">
                <VacationRentalFormHeader
                    editingRental={v.editingRental} setIsCreating={v.setIsCreating}
                    setEditingRental={v.setEditingRental} resetForm={v.resetForm}
                    handleSubmit={v.handleSubmit} rentalMutation={v.rentalMutation}
                />
                <form onSubmit={v.handleSubmit} className="space-y-6">
                    <VacationRentalFormBasic formData={v.formData} setFormData={v.setFormData} />
                    <VacationRentalFormLocation
                        formData={v.formData}
                        setFormData={v.setFormData}
                        cities={v.cities}
                        filteredAreas={v.filteredAreas}
                        handleLocationChange={v.handleLocationChange}
                        setIsMapOpen={v.setIsMapOpen}
                    />
                    <VacationRentalFormPricing formData={v.formData} setFormData={v.setFormData} />
                    <VacationRentalFormDetails
                        formData={v.formData} setFormData={v.setFormData}
                        amenitiesList={v.amenitiesList} editingRental={v.editingRental}
                        formImagePreviews={v.formImagePreviews}
                        handleFormImageSelect={v.handleFormImageSelect}
                        removeFormImage={v.removeFormImage}
                        handleDeletePhoto={v.handleDeletePhoto}
                        setIsCreating={v.setIsCreating} setEditingRental={v.setEditingRental}
                        resetForm={v.resetForm} rentalMutation={v.rentalMutation}
                        formImageFiles={v.formImageFiles}
                    />
                </form>

                {v.isMapOpen && (
                    <HotelMapPicker
                        lat={Number.parseFloat(v.formData.latitude) || 0}
                        lng={Number.parseFloat(v.formData.longitude) || 0}
                        onChange={v.handleLocationChange}
                        onClose={() => v.setIsMapOpen(false)}
                    />
                )}
            </div>
        );
    }

    // ─── INVENTORY LIST VIEW ────────────────────────────────────────────────
    return (
        <div className="space-y-5">
            {/* 1. HEADER */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 bg-card border border-border/80 rounded-lg p-4 sm:p-4.5 shadow-2xs">
                <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <Palmtree size={12} /><span>Vacation Rental Portfolio</span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">Vacation Rentals Inventory</h1>
                    <p className="text-xs text-muted-foreground">Register and manage your private villas, holiday cottages, beach havens, and homestays.</p>
                </div>
                <div className="flex items-center gap-2 self-stretch sm:self-auto">
                    <Button size="sm" onClick={() => v.refetch()} disabled={v.isRefetching} className="gap-1.5 text-xs font-semibold rounded-md bg-[#312E81] text-white hover:bg-[#1E1B4B] border border-[#312E81] shadow-2xs cursor-pointer transition-colors h-8 px-3">
                        <RefreshCw size={12} className={v.isRefetching ? "animate-spin text-white" : "text-white"} /><span>Refresh</span>
                    </Button>
                    {activeTab === "properties" && (
                        <Button size="sm" onClick={() => { v.resetForm(); v.setEditingRental(null); v.setIsCreating(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="bg-[#312E81] hover:bg-[#1E1B4B] text-white gap-1.5 text-xs font-semibold rounded-md shadow-2xs px-3.5 h-8 cursor-pointer border border-[#312E81] transition-colors">
                            <Plus size={14} /><span>Add Vacation Rental</span>
                        </Button>
                    )}
                </div>
            </div>

            {/* Sub-tab Navigation (Directly Below Header) */}
            {topTabs ? topTabs : (!hideSubTabs && (
                <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => setActiveTab("properties")}
                        className={cn(
                            "px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap",
                            activeTab === "properties"
                                ? "bg-primary text-primary-foreground dark:bg-indigo-600 shadow-xs"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                    >
                        <Palmtree size={13} />
                        <span className="sm:hidden">Rentals</span><span className="hidden sm:inline">Vacation Properties</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("rooms")}
                        className={cn(
                            "px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap",
                            activeTab === "rooms"
                                ? "bg-primary text-primary-foreground dark:bg-indigo-600 shadow-xs"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        )}
                    >
                        <BedDouble size={13} />
                        <span className="sm:hidden">Rooms</span><span className="hidden sm:inline">Rooms &amp; Units</span>
                    </button>
                </div>
            ))}

            {isSwitchingTab ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3.5 bg-card/60 backdrop-blur-xs rounded-xl border border-border/60 shadow-2xs animate-in fade-in duration-200">
                    <div className="relative flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full border-3 border-indigo-100 dark:border-indigo-950 border-t-[#312E81] dark:border-t-indigo-400 animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            {activeTab === "properties" ? (
                                <Palmtree size={16} className="text-[#312E81] dark:text-indigo-400 animate-pulse" />
                            ) : (
                                <BedDouble size={16} className="text-[#312E81] dark:text-indigo-400 animate-pulse" />
                            )}
                        </div>
                    </div>
                    <div className="text-center space-y-1">
                        <p className="text-xs font-bold text-foreground">
                            {activeTab === "properties" ? "Loading Vacation Properties..." : "Loading Rooms & Units Inventory..."}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Updating live rental inventory</p>
                    </div>
                </div>
            ) : activeTab === "rooms" ? (
                <VacationRoomsUnitsTab vacationRentals={v.rentals} initialSelectedPropertyId={v.selectedRentalForRooms} onRefresh={() => v.refetch()} isRefetching={v.isRefetching} />
            ) : (
                <>
                    {/* 2. KPI STATS CARDS */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                        <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                            <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Total Properties</p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">{v.isMounted ? v.totalProperties : 0}</p>
                                    <p className="text-[10px] text-muted-foreground/80 truncate">Registered</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-[#312E81] dark:text-indigo-300 flex items-center justify-center shrink-0"><Palmtree size={15} /></div>
                            </CardContent>
                        </Card>
                        <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                            <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Active Listings</p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">{v.isMounted ? v.activeListings : 0}</p>
                                    <p className="text-[10px] text-muted-foreground/80 truncate">Online stays</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0"><CheckCircle2 size={15} /></div>
                            </CardContent>
                        </Card>
                        <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                            <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Instant Bookable</p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400 tabular-nums leading-none">{v.isMounted ? v.instantBookCount : 0}</p>
                                    <p className="text-[10px] text-muted-foreground/80 truncate">Instant checkout</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0"><Zap size={15} /></div>
                            </CardContent>
                        </Card>
                        <Card className="border border-border/70 rounded-md bg-card shadow-2xs">
                            <CardContent className="p-3 sm:p-3.5 flex items-center justify-between">
                                <div className="space-y-0.5 min-w-0">
                                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider truncate">Avg. Nightly Rate</p>
                                    <p className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">{v.isMounted ? `₹${v.avgRate.toLocaleString("en-IN")}` : "₹0"}</p>
                                    <p className="text-[10px] text-muted-foreground/80 truncate">Per night tariff</p>
                                </div>
                                <div className="w-8 h-8 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0"><DollarSign size={15} /></div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* 3. SEARCH & FILTERS BAR */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card border rounded-xl p-3 shadow-2xs">
                        <div className="relative flex-1">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input placeholder="Search rentals by title, address, or location..." value={v.searchQuery} onChange={(e) => v.setSearchQuery(e.target.value)} className="pl-9 h-9 text-xs" />
                        </div>
                        <div className="flex items-center gap-2">
                            <Select value={v.selectedCityId} onValueChange={v.setSelectedCityId}>
                                <SelectTrigger className="h-9 text-xs flex-1 min-w-0 sm:flex-none sm:w-[160px]"><SelectValue placeholder="All Cities" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Cities</SelectItem>
                                    {v.cities.map((c) => (<SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>))}
                                </SelectContent>
                            </Select>
                            <Select value={v.selectedCategory} onValueChange={v.setSelectedCategory}>
                                <SelectTrigger className="h-9 text-xs flex-1 min-w-0 sm:flex-none sm:w-[160px]"><SelectValue placeholder="All Categories" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Categories</SelectItem>
                                    {CATEGORIES.map((cat) => (<SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>))}
                                </SelectContent>
                            </Select>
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
                        </div>
                    </div>

                    {/* 4. PROPERTIES GRID */}
                    {!v.isMounted || v.isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {[1, 2, 3].map((i) => (<Card key={i} className="overflow-hidden border shadow-xs"><Skeleton className="h-48 w-full" /><div className="p-4 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-8 w-full mt-4" /></div></Card>))}
                        </div>
                    ) : v.filteredRentals.length === 0 ? (
                        <Card className="border border-dashed p-12 text-center shadow-none">
                            <div className="max-w-md mx-auto space-y-4">
                                <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-[#312E81] flex items-center justify-center mx-auto shadow-2xs"><Palmtree size={32} /></div>
                                <div className="space-y-1">
                                    <h3 className="text-lg font-bold text-foreground">No vacation rentals found</h3>
                                    <p className="text-xs text-muted-foreground">
                                        {v.searchQuery || v.selectedCityId !== "all" || v.selectedCategory !== "all"
                                            ? "No properties match your current search and filter criteria."
                                            : "You haven't listed any vacation rentals yet. Register your first villa or stay to start receiving guest bookings."}
                                    </p>
                                </div>
                                <Button onClick={() => { v.resetForm(); v.setEditingRental(null); v.setIsCreating(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="bg-[#1E1B4B] hover:bg-[#312E81] text-white gap-2 text-xs font-semibold rounded-xl px-5 cursor-pointer">
                                    <Plus size={15} /><span>Add Vacation Rental</span>
                                </Button>
                            </div>
                        </Card>
                    ) : viewMode === "grid" ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {v.filteredRentals.map((rental) => (
                                <VacationRentalPropertyCard
                                    key={rental.id} rental={rental}
                                    handleEditRental={v.handleEditRental}
                                    setPhotoModalRental={v.setPhotoModalRental}
                                    setSelectedRentalForRooms={v.setSelectedRentalForRooms}
                                    setActiveTab={setActiveTab}
                                    deleteMutation={v.deleteMutation}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-xl border border-border/80 bg-card shadow-2xs">
                            <Table>
                                <TableHeader className="bg-muted/40">
                                    <TableRow className="hover:bg-transparent border-border/70">
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider w-12">S.No</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Property</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Type</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Location</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Nightly Rate</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Capacity</TableHead>
                                        <TableHead className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider">Photos</TableHead>
                                        <TableHead className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody className="divide-y divide-border/60">
                                    {v.filteredRentals.map((rental, idx) => (
                                        <TableRow key={rental.id} className="hover:bg-muted/30 transition-colors">
                                            <TableCell className="px-4 py-3.5 text-xs font-semibold text-muted-foreground tabular-nums">
                                                {idx + 1}
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5">
                                                <div className="space-y-1 min-w-[170px]">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-xs font-bold text-foreground">{rental.title}</span>
                                                        {rental.instant_book && (
                                                            <Badge className="bg-[#312E81]/90 text-white text-[10px] font-semibold">
                                                                <Zap size={9} className="mr-0.5" />Instant
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    {rental.tagline && (
                                                        <p className="text-[11px] text-muted-foreground line-clamp-1">{rental.tagline}</p>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                                <Badge variant="outline" className="text-[10px] font-semibold uppercase">
                                                    {rental.category_display || rental.category}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1 max-w-[200px]">
                                                    <MapPin size={12} className="shrink-0 text-slate-400" />
                                                    <span className="truncate">{rental.area_name ? `${rental.area_name}, ` : ""}{rental.city_name || rental.address}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                                <span className="text-xs font-extrabold text-[#312E81] dark:text-indigo-400">
                                                    ₹{parseFloat(rental.price_per_night || "0").toLocaleString("en-IN")}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground"> / nt</span>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex items-center gap-1"><Users size={12} />{rental.max_guests}</span>
                                                    <span>•</span>
                                                    <span>{rental.bedrooms} BR</span>
                                                    <span>•</span>
                                                    <span>{rental.bathrooms} Bath</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => v.setPhotoModalRental(rental)}
                                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#312E81] dark:text-indigo-400 hover:underline cursor-pointer"
                                                >
                                                    <ImageIcon size={12} />
                                                    <span>{rental.images?.length || 0} Photos</span>
                                                </button>
                                            </TableCell>
                                            <TableCell className="px-4 py-3.5 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        onClick={() => { v.setSelectedRentalForRooms(rental.id); setActiveTab("rooms"); }}
                                                        className="h-7.5 px-2.5 text-[11px] font-semibold gap-1 bg-[#312E81] text-white hover:bg-[#1E1B4B] rounded-md cursor-pointer"
                                                        title="Manage Rooms & Units"
                                                    >
                                                        <BedDouble size={12} /><span>Rooms</span>
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        onClick={() => v.setPhotoModalRental(rental)}
                                                        className="h-7.5 px-2.5 text-[11px] font-semibold gap-1 bg-[#312E81] text-white hover:bg-[#1E1B4B] rounded-md cursor-pointer"
                                                        title="Manage Photos"
                                                    >
                                                        <ImageIcon size={12} /><span>Photos</span>
                                                    </Button>
                                                    <button
                                                        type="button"
                                                        onClick={() => v.handleEditRental(rental)}
                                                        className="inline-flex items-center justify-center w-7.5 h-7.5 bg-indigo-50 text-[#312E81] border border-indigo-200/80 hover:!bg-black hover:!text-white hover:!border-black dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 dark:hover:!bg-black dark:hover:!text-white rounded-md cursor-pointer transition-colors group/btn"
                                                        title="Edit Vacation Rental"
                                                    >
                                                        <Pencil size={12} className="group-hover/btn:text-white" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setTableDeleteTarget(rental)}
                                                        className="inline-flex items-center justify-center w-7.5 h-7.5 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white rounded-md cursor-pointer transition-colors"
                                                        title="Delete Vacation Rental"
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
                    )}
                </>
            )}

            {/* Photo Gallery Modal */}
            <VacationRentalPhotoModal
                photoModalRental={v.photoModalRental} setPhotoModalRental={v.setPhotoModalRental}
                isUploadingPhotos={v.isUploadingPhotos} photoInputRef={v.photoInputRef}
                handleUploadPhotosToExisting={v.handleUploadPhotosToExisting}
                handleDeletePhoto={v.handleDeletePhoto}
            />

            <Dialog open={!!tableDeleteTarget} onOpenChange={(open) => { if (!open) setTableDeleteTarget(null); }}>
                <DialogContent className="max-w-md p-5 rounded-xl border border-border bg-card shadow-lg">
                    <DialogHeader className="space-y-1.5">
                        <DialogTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                            <span className="w-7 h-7 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0">
                                <Trash2 size={14} className="text-rose-600" />
                            </span>
                            <span>Delete Vacation Rental</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground pl-9">
                            Are you sure you want to remove &ldquo;{tableDeleteTarget?.title}&rdquo; from your portfolio?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="pt-3 border-t border-border/60 gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setTableDeleteTarget(null)} className="h-8 px-3.5 text-xs font-semibold rounded-sm cursor-pointer">
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={v.deleteMutation.isPending}
                            onClick={() => {
                                if (tableDeleteTarget) {
                                    v.deleteMutation.mutate(tableDeleteTarget.slug);
                                    setTableDeleteTarget(null);
                                }
                            }}
                            className="h-8 px-3.5 text-xs font-semibold rounded-sm bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                        >
                            Remove
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
