"use client";

import { useState, useEffect, useRef } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
    BedDouble,
    Users,
    Sparkles,
    Upload,
    X,
    CheckCircle2,
    ImageIcon,
    Trash2,
    Building2,
    Sliders,
    IndianRupee,
} from "lucide-react";
import { toast } from "sonner";
import { toLocalMediaPath } from "@/lib/utils";

export interface HotelRoomFormData {
    id?: string | number;
    propertyId: string;
    propertyName?: string;
    name: string;
    room_number?: string;
    category: string;
    bed_type: string;
    base_price_per_night: string;
    weekend_price_per_night?: string;
    tax_percentage?: string;
    max_adults: string;
    max_children: string;
    max_occupancy?: string;
    total_rooms: string;
    rooms_available: string;
    room_size_sqft?: string;
    has_balcony: boolean;
    has_view: boolean;
    includes_breakfast: boolean;
    is_refundable: boolean;
    is_available: boolean;
    description: string;
    features: string[];
    existingImages?: Array<{
        id: number;
        image: string;
        altText?: string;
        isPrimary?: boolean;
    }>;
}

export interface HotelPropertyOption {
    id: string;
    name: string;
    slug?: string;
}

interface HotelRoomEditModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: HotelRoomFormData | null;
    properties: HotelPropertyOption[];
    selectedPropertyId?: string;
    onSubmit: (formData: HotelRoomFormData, photoFiles: File[]) => Promise<void>;
    isSubmitting?: boolean;
}

const HOTEL_TEMPLATES = [
    {
        label: "Deluxe King Suite",
        category: "deluxe",
        bed_type: "king",
        max_adults: "2",
        max_children: "1",
        room_size_sqft: "380",
        base_price_per_night: "3499",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Air Conditioning", "Free WiFi", "Bathtub", "Mini-bar", "City View"],
    },
    {
        label: "Executive Business Suite",
        category: "executive_suite",
        bed_type: "king",
        max_adults: "2",
        max_children: "0",
        room_size_sqft: "450",
        base_price_per_night: "4999",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Air Conditioning", "Work Desk", "High-speed WiFi", "Smart TV", "Safe"],
    },
    {
        label: "Standard Twin Room",
        category: "standard",
        bed_type: "twin",
        max_adults: "2",
        max_children: "0",
        room_size_sqft: "280",
        base_price_per_night: "2199",
        has_balcony: false,
        has_view: false,
        includes_breakfast: false,
        features: ["Air Conditioning", "Free WiFi", "Smart TV"],
    },
    {
        label: "Family Suite",
        category: "family_suite",
        bed_type: "double",
        max_adults: "4",
        max_children: "2",
        room_size_sqft: "580",
        base_price_per_night: "5999",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Air Conditioning", "Free WiFi", "2 Queen Beds", "Bathtub", "Living Area"],
    },
    {
        label: "Studio Penthouse",
        category: "studio",
        bed_type: "king",
        max_adults: "2",
        max_children: "1",
        room_size_sqft: "520",
        base_price_per_night: "6499",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Air Conditioning", "Kitchenette", "Private Balcony", "Panoramic View"],
    },
];

const HOTEL_CATEGORIES = [
    { value: "standard", label: "Standard Room" },
    { value: "deluxe", label: "Deluxe Suite" },
    { value: "executive_suite", label: "Executive Suite" },
    { value: "family_suite", label: "Family Suite" },
    { value: "presidential_suite", label: "Presidential Suite" },
    { value: "studio", label: "Studio Suite" },
];

const BED_TYPES = [
    { value: "king", label: "1 King Bed" },
    { value: "queen", label: "1 Queen Bed" },
    { value: "twin", label: "Twin Beds (2 Single Beds)" },
    { value: "double", label: "2 Double Beds" },
];

const POPULAR_FEATURES = [
    "Air Conditioning",
    "Free High-speed WiFi",
    "Smart Android TV",
    "Private Balcony",
    "Bathtub & Shower",
    "Work Desk & Chair",
    "Electric Kettle / Coffee Maker",
    "Mini Refrigerator",
    "In-room Electronic Safe",
    "Daily Housekeeping",
    "Iron & Ironing Board",
    "Soundproof Glass",
];

const INITIAL_FORM: HotelRoomFormData = {
    propertyId: "",
    name: "",
    room_number: "",
    category: "deluxe",
    bed_type: "king",
    base_price_per_night: "2999",
    weekend_price_per_night: "",
    tax_percentage: "12",
    max_adults: "2",
    max_children: "1",
    max_occupancy: "3",
    total_rooms: "5",
    rooms_available: "5",
    room_size_sqft: "350",
    has_balcony: true,
    has_view: true,
    includes_breakfast: true,
    is_refundable: true,
    is_available: true,
    description: "",
    features: ["Air Conditioning", "Free High-speed WiFi", "Smart Android TV"],
    existingImages: [],
};

export default function HotelRoomEditModal({
    open,
    onOpenChange,
    initialData,
    properties,
    selectedPropertyId,
    onSubmit,
    isSubmitting = false,
}: HotelRoomEditModalProps) {
    const isEditMode = Boolean(initialData?.id);
    const [form, setForm] = useState<HotelRoomFormData>(INITIAL_FORM);
    const [newFeatureInput, setNewFeatureInput] = useState("");
    const [photoFiles, setPhotoFiles] = useState<File[]>([]);
    const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            if (initialData) {
                setForm({
                    ...initialData,
                    propertyId: initialData.propertyId || properties[0]?.id || "",
                });
            } else {
                const defaultPropId =
                    selectedPropertyId && selectedPropertyId !== "all"
                        ? selectedPropertyId
                        : properties[0]?.id || "";

                setForm({
                    ...INITIAL_FORM,
                    propertyId: defaultPropId,
                });
            }
            setPhotoFiles([]);
            setPhotoPreviews([]);
            setNewFeatureInput("");
        }
    }, [open, initialData, selectedPropertyId, properties]);

    const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const files = Array.from(e.target.files);
        setPhotoFiles((prev) => [...prev, ...files]);

        const newPreviews = files.map((f) => URL.createObjectURL(f));
        setPhotoPreviews((prev) => [...prev, ...newPreviews]);
    };

    const handleRemoveNewPhoto = (index: number) => {
        setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
        setPhotoPreviews((prev) => {
            const urlToRevoke = prev[index];
            if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
            return prev.filter((_, i) => i !== index);
        });
    };

    const toggleFeature = (feature: string) => {
        setForm((prev) => {
            const exists = prev.features.includes(feature);
            return {
                ...prev,
                features: exists
                    ? prev.features.filter((f) => f !== feature)
                    : [...prev.features, feature],
            };
        });
    };

    const handleAddCustomFeature = () => {
        const trimmed = newFeatureInput.trim();
        if (!trimmed) return;
        if (!form.features.includes(trimmed)) {
            setForm((prev) => ({ ...prev, features: [...prev.features, trimmed] }));
        }
        setNewFeatureInput("");
    };

    const applyPreset = (tmpl: (typeof HOTEL_TEMPLATES)[0]) => {
        setForm((prev) => ({
            ...prev,
            name: tmpl.label,
            category: tmpl.category,
            bed_type: tmpl.bed_type,
            max_adults: tmpl.max_adults,
            max_children: tmpl.max_children,
            room_size_sqft: tmpl.room_size_sqft,
            base_price_per_night: tmpl.base_price_per_night,
            has_balcony: tmpl.has_balcony,
            has_view: tmpl.has_view,
            includes_breakfast: tmpl.includes_breakfast,
            features: [...tmpl.features],
        }));
        toast.info(`Applied template: "${tmpl.label}"`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.name.trim()) {
            toast.error("Please enter a room or unit title.");
            return;
        }

        if (!form.propertyId) {
            toast.error("Please select a valid property.");
            return;
        }

        const price = parseFloat(form.base_price_per_night);
        if (isNaN(price) || price <= 0) {
            toast.error("Please enter a valid positive nightly rate.");
            return;
        }

        await onSubmit(form, photoFiles);
    };

    const selectedProp = properties.find((p) => p.id === form.propertyId);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 gap-0 rounded-2xl scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                <form onSubmit={handleSubmit} className="flex flex-col">
                    {/* Header */}
                    <DialogHeader className="p-5 sm:p-6 pb-4 border-b bg-card sticky top-0 z-20">
                        <div className="flex items-center justify-between gap-2">
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#312E81]/10 text-[#312E81]">
                                        <BedDouble size={12} />
                                        {isEditMode ? "Edit Room Unit" : "Add Room Unit"}
                                    </span>
                                    {selectedProp && (
                                        <span className="text-xs text-muted-foreground font-medium">
                                            for {selectedProp.name}
                                        </span>
                                    )}
                                </div>
                                <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                                    {isEditMode ? `Edit ${form.name || "Room"}` : "Create New Room or Suite Type"}
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground">
                                    Define inventory, bed setup, per-night tariffs, perks, and photos for guest reservations.
                                </DialogDescription>
                            </div>
                        </div>

                        {/* Quick Preset Templates (Only when creating) */}
                        {!isEditMode && (
                            <div className="pt-3 border-t mt-3 space-y-1.5">
                                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                                    <Sparkles size={11} className="text-amber-500" />
                                    Quick Autofill Templates:
                                </span>
                                <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                                    {HOTEL_TEMPLATES.map((tmpl) => (
                                        <button
                                            key={tmpl.label}
                                            type="button"
                                            onClick={() => applyPreset(tmpl)}
                                            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-[#312E81] text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 transition-all shrink-0 cursor-pointer"
                                        >
                                            + {tmpl.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </DialogHeader>

                    {/* Form Fields Body */}
                    <div className="p-5 sm:p-6 space-y-4 text-xs">
                        {/* 1. Basic Identification & Categorization */}
                        <div className="rounded-md border border-border/70 bg-card dark:bg-slate-900/40 p-4 space-y-3.5 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                                <Building2 size={13} className="text-[#312E81] dark:text-indigo-400" />
                                <span>Room Identity & Classification</span>
                            </div>

                            {/* Property selector if multiple properties exist */}
                            {properties.length > 1 && !selectedPropertyId && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Associated Hotel Property *</Label>
                                    <Select
                                        value={form.propertyId}
                                        onValueChange={(val) => setForm((prev) => ({ ...prev, propertyId: val }))}
                                    >
                                        <SelectTrigger className="h-9 text-xs bg-background rounded-sm">
                                            <SelectValue placeholder="Select Hotel" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {properties.map((p) => (
                                                <SelectItem key={p.id} value={p.id}>
                                                    {p.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {/* Row 1: 2 fields (Name + Room Number) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Room / Unit Name *</Label>
                                    <Input
                                        placeholder="e.g. Deluxe Sea View King Suite"
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold flex items-center justify-between">
                                        <span>Room Number(s)</span>
                                        <span className="text-[10px] text-muted-foreground font-normal">e.g. 101, 102 or 201-205</span>
                                    </Label>
                                    <Input
                                        placeholder="e.g. 101, 102"
                                        value={form.room_number || ""}
                                        onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                                        className="h-9 text-xs font-mono font-medium rounded-sm"
                                    />
                                </div>
                            </div>

                            {/* Row 2: 2 fields (Category + Bed Type) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Category Classification</Label>
                                    <Select
                                        value={form.category}
                                        onValueChange={(val) => setForm({ ...form, category: val })}
                                    >
                                        <SelectTrigger className="h-9 text-xs bg-background rounded-sm">
                                            <SelectValue placeholder="Category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {HOTEL_CATEGORIES.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Primary Bed Type</Label>
                                    <Select
                                        value={form.bed_type}
                                        onValueChange={(val) => setForm({ ...form, bed_type: val })}
                                    >
                                        <SelectTrigger className="h-9 text-xs bg-background rounded-sm">
                                            <SelectValue placeholder="Bed Type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {BED_TYPES.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* 2. Capacity & Dimensions */}
                        <div className="rounded-md border border-border/70 bg-card dark:bg-slate-900/40 p-4 space-y-3.5 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                                <Users size={13} className="text-[#312E81] dark:text-indigo-400" />
                                <span>Guest Capacity & Floor Space</span>
                            </div>

                            {/* Row 1: 3 fields (Max Adults + Max Children + Total Capacity) */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Max Adults *</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        max="20"
                                        value={form.max_adults}
                                        onChange={(e) => setForm({ ...form, max_adults: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Max Children</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max="10"
                                        value={form.max_children}
                                        onChange={(e) => setForm({ ...form, max_children: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Total Capacity</Label>
                                    <div className="h-9 rounded-sm bg-muted/50 border border-border/60 flex items-center justify-center font-bold text-xs text-foreground px-3">
                                        {(parseInt(form.max_adults) || 0) + (parseInt(form.max_children) || 0)} Guests
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: 2 fields (Room Floor Area + Capacity Note) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Room Floor Area (Sq Ft)</Label>
                                    <Input
                                        type="number"
                                        placeholder="e.g. 380"
                                        value={form.room_size_sqft || ""}
                                        onChange={(e) => setForm({ ...form, room_size_sqft: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                        min="0"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Occupancy Guide</Label>
                                    <div className="h-9 rounded-sm bg-muted/30 border border-border/50 flex items-center text-xs text-muted-foreground px-3">
                                        {parseInt(form.max_adults) > 2 ? "Suitable for families & groups" : "Standard single / couple layout"}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Inventory & Pricing */}
                        <div className="rounded-md border border-border/70 bg-card dark:bg-slate-900/40 p-4 space-y-3.5 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                                <IndianRupee size={13} className="text-[#312E81] dark:text-indigo-400" />
                                <span>Inventory & Nightly Rates</span>
                            </div>

                            {/* Row 1: 2 fields (Total Units + Available Units) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Total Configured Units *</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        max="500"
                                        value={form.total_rooms}
                                        onChange={(e) => setForm({ ...form, total_rooms: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                        required
                                    />
                                    <span className="text-[10.5px] text-muted-foreground">
                                        Total units of this exact room layout in hotel.
                                    </span>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">Currently Available for Booking *</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max={form.total_rooms}
                                        value={form.rooms_available}
                                        onChange={(e) => setForm({ ...form, rooms_available: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                        required
                                    />
                                    <span className="text-[10.5px] text-muted-foreground">
                                        Active units available for online reservations.
                                    </span>
                                </div>
                            </div>

                            {/* Row 2: 3 fields (Base Tariff + Weekend Tariff + GST Rate) */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold">
                                        Base Tariff / Night (₹) *
                                    </Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="10"
                                        placeholder="2999"
                                        value={form.base_price_per_night}
                                        onChange={(e) => setForm({ ...form, base_price_per_night: e.target.value })}
                                        className="h-9 text-xs font-bold text-foreground rounded-sm"
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-muted-foreground">
                                        Weekend Tariff (₹)
                                    </Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="10"
                                        placeholder="Optional (Fri-Sun)"
                                        value={form.weekend_price_per_night || ""}
                                        onChange={(e) => setForm({ ...form, weekend_price_per_night: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-muted-foreground">
                                        GST Tax Rate (%)
                                    </Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max="28"
                                        value={form.tax_percentage || "12"}
                                        onChange={(e) => setForm({ ...form, tax_percentage: e.target.value })}
                                        className="h-9 text-xs rounded-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 4. Highlights & Feature Tags */}
                        <div className="rounded-md border border-border/70 bg-card dark:bg-slate-900/40 p-4 space-y-3.5 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                                <Sparkles size={13} className="text-[#312E81] dark:text-indigo-400" />
                                <span>Highlights & Room Amenities</span>
                            </div>

                            {/* Inclusions Checkboxes */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                <label className="flex items-center gap-2 p-2.5 rounded-sm border bg-muted/20 hover:bg-muted/50 cursor-pointer text-[11px] font-medium transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={form.includes_breakfast}
                                        onChange={(e) => setForm({ ...form, includes_breakfast: e.target.checked })}
                                        className="rounded border-slate-300 text-[#312E81] focus:ring-[#312E81]"
                                    />
                                    <span>Breakfast Included</span>
                                </label>

                                <label className="flex items-center gap-2 p-2.5 rounded-sm border bg-muted/20 hover:bg-muted/50 cursor-pointer text-[11px] font-medium transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={form.has_balcony}
                                        onChange={(e) => setForm({ ...form, has_balcony: e.target.checked })}
                                        className="rounded border-slate-300 text-[#312E81] focus:ring-[#312E81]"
                                    />
                                    <span>Private Balcony</span>
                                </label>

                                <label className="flex items-center gap-2 p-2.5 rounded-sm border bg-muted/20 hover:bg-muted/50 cursor-pointer text-[11px] font-medium transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={form.has_view}
                                        onChange={(e) => setForm({ ...form, has_view: e.target.checked })}
                                        className="rounded border-slate-300 text-[#312E81] focus:ring-[#312E81]"
                                    />
                                    <span>Scenic View</span>
                                </label>

                                <label className="flex items-center gap-2 p-2.5 rounded-sm border bg-muted/20 hover:bg-muted/50 cursor-pointer text-[11px] font-medium transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={form.is_refundable}
                                        onChange={(e) => setForm({ ...form, is_refundable: e.target.checked })}
                                        className="rounded border-slate-300 text-[#312E81] focus:ring-[#312E81]"
                                    />
                                    <span>Free Cancellation</span>
                                </label>
                            </div>

                            {/* Popular Feature Tags */}
                            <div className="space-y-2 pt-1">
                                <Label className="text-xs font-semibold">Popular Feature Tags</Label>
                                <div className="flex flex-wrap gap-1.5">
                                    {POPULAR_FEATURES.map((feat) => {
                                        const selected = form.features.includes(feat);
                                        return (
                                            <button
                                                key={feat}
                                                type="button"
                                                onClick={() => toggleFeature(feat)}
                                                className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border transition-all cursor-pointer ${
                                                    selected
                                                        ? "bg-[#312E81] text-white border-[#312E81]"
                                                        : "bg-background text-muted-foreground border-border hover:bg-muted"
                                                }`}
                                            >
                                                {selected ? "✓ " : "+ "}
                                                {feat}
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Add Custom Feature */}
                                <div className="flex items-center gap-2 pt-1">
                                    <Input
                                        placeholder="Add custom feature (e.g. Jacuzzi, Sofa bed)..."
                                        value={newFeatureInput}
                                        onChange={(e) => setNewFeatureInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleAddCustomFeature();
                                            }
                                        }}
                                        className="h-8 text-xs flex-1 rounded-sm"
                                    />
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={handleAddCustomFeature}
                                        className="h-8 text-xs px-3 rounded-sm"
                                    >
                                        Add
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* 5. Description & Photos */}
                        <div className="rounded-md border border-border/70 bg-card dark:bg-slate-900/40 p-4 space-y-3.5 shadow-2xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pb-1 border-b border-border/50">
                                <Upload size={13} className="text-[#312E81] dark:text-indigo-400" />
                                <span>Description & Gallery Photos</span>
                            </div>

                            {/* Description */}
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Room Summary / Description</Label>
                                <textarea
                                    rows={3}
                                    placeholder="Highlight layout, furnishings, views, and unique comfort elements..."
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    className="w-full text-xs rounded-sm border border-input bg-background p-2.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                />
                            </div>

                            {/* Photo Uploads (Create mode only; Edit is data-only) */}
                            {!initialData && (
                            <div className="space-y-2.5 pt-1">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs font-semibold">Room Showcase Photos</Label>
                                    <span className="text-[10.5px] text-muted-foreground">
                                        High-res photos increase guest booking conversion
                                    </span>
                                </div>

                                {/* Existing Images (if edit mode) */}
                                {form.existingImages && form.existingImages.length > 0 && (
                                    <div className="space-y-1.5">
                                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                                            Current Photos:
                                        </span>
                                        <div className="grid grid-cols-4 gap-2">
                                            {form.existingImages.map((img) => (
                                                <div
                                                    key={img.id}
                                                    className="relative h-20 rounded-sm overflow-hidden border bg-slate-900 group"
                                                >
                                                    <img
                                                        src={toLocalMediaPath(img.image) || img.image}
                                                        alt="Room"
                                                        className="w-full h-full object-cover"
                                                    />
                                                    {img.isPrimary && (
                                                        <span className="absolute top-1 left-1 bg-amber-500 text-white text-[9px] px-1 rounded-xs font-bold">
                                                            Cover
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* New Photos Previews */}
                                {photoPreviews.length > 0 && (
                                    <div className="grid grid-cols-4 gap-2">
                                        {photoPreviews.map((url, idx) => (
                                            <div
                                                key={idx}
                                                className="relative h-20 rounded-sm overflow-hidden border bg-slate-900 group"
                                            >
                                                <img src={url} alt="New upload" className="w-full h-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveNewPhoto(idx)}
                                                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 cursor-pointer shadow-xs"
                                                >
                                                    <X size={11} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Upload Trigger Dropzone */}
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handlePhotoSelect}
                                    className="hidden"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full h-16 border-dashed border-2 rounded-sm flex flex-col items-center justify-center gap-1 text-xs hover:border-[#312E81] hover:text-[#312E81] transition-colors cursor-pointer"
                                >
                                    <Upload size={15} className="text-muted-foreground" />
                                    <span className="font-semibold">Upload Room Images</span>
                                    <span className="text-[10px] text-muted-foreground">
                                        JPG, PNG, or WebP up to 10MB each
                                    </span>
                                </Button>
                            </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <DialogFooter className="p-4 sm:p-5 border-t bg-muted/30 flex items-center justify-between sticky bottom-0 z-20">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                            className="text-xs h-9 cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-[#312E81] hover:bg-[#252269] text-white text-xs font-semibold h-9 px-5 gap-1.5 shadow-xs cursor-pointer"
                        >
                            {isSubmitting ? (
                                <span>Saving...</span>
                            ) : (
                                <>
                                    <CheckCircle2 size={13} />
                                    <span>{isEditMode ? "Update Room Type" : "Publish Room Type"}</span>
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
