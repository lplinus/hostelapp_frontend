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
import {
    Palmtree,
    Sparkles,
    Upload,
    X,
    CheckCircle2,
    ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { toLocalMediaPath } from "@/lib/utils";

export interface VacationRoomFormData {
    id?: string | number;
    propertyId: string;
    propertyName?: string;
    name: string;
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

export interface VacationPropertyOption {
    id: string;
    name: string;
    slug?: string;
}

interface VacationRoomEditModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: VacationRoomFormData | null;
    properties: VacationPropertyOption[];
    selectedPropertyId?: string;
    onSubmit: (formData: VacationRoomFormData, photoFiles: File[]) => Promise<void>;
    isSubmitting?: boolean;
}

const VACATION_RENTAL_TEMPLATES = [
    {
        label: "Luxury Villa",
        category: "villa",
        bed_type: "king",
        max_adults: "6",
        max_children: "2",
        room_size_sqft: "1800",
        base_price_per_night: "12999",
        has_balcony: true,
        has_view: true,
        includes_breakfast: false,
        features: ["Private Pool", "High-Speed Wi-Fi", "Air Conditioning", "Kitchenette", "Garden View"],
    },
    {
        label: "Modern Penthouse",
        category: "penthouse",
        bed_type: "king",
        max_adults: "4",
        max_children: "1",
        room_size_sqft: "1200",
        base_price_per_night: "16999",
        has_balcony: true,
        has_view: true,
        includes_breakfast: false,
        features: ["Panoramic View", "Air Conditioning", "High-Speed Wi-Fi", "Smart TV", "Bathtub"],
    },
    {
        label: "Countryside Cottage",
        category: "cottage",
        bed_type: "double",
        max_adults: "4",
        max_children: "2",
        room_size_sqft: "850",
        base_price_per_night: "6499",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Fireplace", "Garden View", "Air Conditioning", "Free Parking"],
    },
    {
        label: "Urban Studio",
        category: "studio",
        bed_type: "queen",
        max_adults: "2",
        max_children: "0",
        room_size_sqft: "450",
        base_price_per_night: "3999",
        has_balcony: false,
        has_view: true,
        includes_breakfast: false,
        features: ["Work Desk", "High-Speed Wi-Fi", "Smart TV", "Kitchenette"],
    },
    {
        label: "Beach House",
        category: "beach_house",
        bed_type: "king",
        max_adults: "8",
        max_children: "3",
        room_size_sqft: "2200",
        base_price_per_night: "21999",
        has_balcony: true,
        has_view: true,
        includes_breakfast: true,
        features: ["Sea View", "Private Pool", "Air Conditioning", "Direct Beach Access", "BBQ Grill"],
    },
];

const VACATION_CATEGORIES = [
    { value: "villa", label: "Private Villa" },
    { value: "apartment", label: "Apartment / Flat" },
    { value: "house", label: "Entire House" },
    { value: "cottage", label: "Cottage" },
    { value: "farmhouse", label: "Farmhouse" },
    { value: "beach_house", label: "Beach House" },
    { value: "cabin", label: "Cabin" },
    { value: "penthouse", label: "Penthouse" },
    { value: "studio", label: "Studio" },
];

const BED_TYPES = [
    { value: "king", label: "King Bed" },
    { value: "queen", label: "Queen Bed" },
    { value: "twin", label: "Twin Beds" },
    { value: "double", label: "Double Beds" },
];

const POPULAR_FEATURES = [
    "Private Pool",
    "Air Conditioning",
    "High-Speed Wi-Fi",
    "Equipped Kitchen",
    "Private Garden",
    "Beach Access",
    "BBQ Grill",
    "Smart TV",
    "Free Parking",
    "Power Backup",
    "Caretaker Available",
    "Pet Friendly",
];

const INITIAL_FORM: VacationRoomFormData = {
    propertyId: "",
    name: "",
    category: "villa",
    bed_type: "king",
    base_price_per_night: "8999",
    weekend_price_per_night: "",
    tax_percentage: "12",
    max_adults: "4",
    max_children: "2",
    max_occupancy: "6",
    total_rooms: "1",
    rooms_available: "1",
    room_size_sqft: "1200",
    has_balcony: true,
    has_view: true,
    includes_breakfast: false,
    is_refundable: true,
    is_available: true,
    description: "",
    features: ["High-Speed Wi-Fi", "Air Conditioning", "Equipped Kitchen"],
    existingImages: [],
};

export default function VacationRoomEditModal({
    open,
    onOpenChange,
    initialData,
    properties,
    selectedPropertyId,
    onSubmit,
    isSubmitting = false,
}: VacationRoomEditModalProps) {
    const isEditMode = Boolean(initialData?.id);
    const [form, setForm] = useState<VacationRoomFormData>(INITIAL_FORM);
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

    const applyPreset = (tmpl: (typeof VACATION_RENTAL_TEMPLATES)[0]) => {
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
            toast.error("Please enter a unit name.");
            return;
        }

        if (!form.propertyId) {
            toast.error("Please select a valid vacation rental.");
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
                    <DialogHeader className="p-5 sm:p-6 pb-4 border-b bg-card sticky top-0 z-20">
                        <div className="flex items-center justify-between gap-2">
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#312E81]/10 text-[#312E81]">
                                        <Palmtree size={12} />
                                        {isEditMode ? "Edit Rental Unit" : "Add Rental Unit"}
                                    </span>
                                    {selectedProp && (
                                        <span className="text-xs text-muted-foreground font-medium">
                                            for {selectedProp.name}
                                        </span>
                                    )}
                                </div>
                                <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                                    {isEditMode ? `Edit ${form.name || "Unit"}` : "Create Vacation Rental Unit"}
                                </DialogTitle>
                                <DialogDescription className="text-xs text-muted-foreground">
                                    Define unit specifications, nightly rates, amenities, and photos for guest reservations.
                                </DialogDescription>
                            </div>
                        </div>

                        {!isEditMode && (
                            <div className="pt-3 border-t mt-3 space-y-1.5">
                                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                                    <Sparkles size={11} className="text-amber-500" />
                                    Quick Autofill Templates:
                                </span>
                                <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                                    {VACATION_RENTAL_TEMPLATES.map((tmpl) => (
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

                    <div className="p-5 sm:p-6 space-y-5 text-xs">
                        {properties.length > 1 && !selectedPropertyId && (
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Associated Vacation Rental *</Label>
                                <Select
                                    value={form.propertyId}
                                    onValueChange={(val) => setForm((prev) => ({ ...prev, propertyId: val }))}
                                >
                                    <SelectTrigger className="h-9 text-xs bg-background">
                                        <SelectValue placeholder="Select Vacation Rental" />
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

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Unit Title *</Label>
                                <Input
                                    placeholder="e.g. Luxury 3BHK Oceanfront Villa"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    className="h-9 text-xs"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Category Classification</Label>
                                <Select
                                    value={form.category}
                                    onValueChange={(val) => setForm({ ...form, category: val })}
                                >
                                    <SelectTrigger className="h-9 text-xs bg-background">
                                        <SelectValue placeholder="Category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {VACATION_CATEGORIES.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Bed Configuration</Label>
                                <Select
                                    value={form.bed_type}
                                    onValueChange={(val) => setForm({ ...form, bed_type: val })}
                                >
                                    <SelectTrigger className="h-9 text-xs bg-background">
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

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Property Area (Sq Ft)</Label>
                                <Input
                                    type="number"
                                    placeholder="e.g. 1500"
                                    value={form.room_size_sqft || ""}
                                    onChange={(e) => setForm({ ...form, room_size_sqft: e.target.value })}
                                    className="h-9 text-xs"
                                    min="0"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                    Max Adults *
                                </Label>
                                <Input
                                    type="number"
                                    min="1"
                                    max="50"
                                    value={form.max_adults}
                                    onChange={(e) => setForm({ ...form, max_adults: e.target.value })}
                                    className="h-8 text-xs bg-background"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                    Max Children
                                </Label>
                                <Input
                                    type="number"
                                    min="0"
                                    max="20"
                                    value={form.max_children}
                                    onChange={(e) => setForm({ ...form, max_children: e.target.value })}
                                    className="h-8 text-xs bg-background"
                                />
                            </div>

                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                    Total Capacity
                                </Label>
                                <div className="h-8 rounded-md bg-muted/60 flex items-center justify-center font-bold text-xs text-foreground">
                                    {(parseInt(form.max_adults) || 0) + (parseInt(form.max_children) || 0)} Guests
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Nightly Tariff (₹) *</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    step="50"
                                    placeholder="8999"
                                    value={form.base_price_per_night}
                                    onChange={(e) => setForm({ ...form, base_price_per_night: e.target.value })}
                                    className="h-9 text-xs bg-background font-bold text-foreground"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold">Weekend Tariff (₹)</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    step="50"
                                    placeholder="Optional (Fri-Sun)"
                                    value={form.weekend_price_per_night || ""}
                                    onChange={(e) => setForm({ ...form, weekend_price_per_night: e.target.value })}
                                    className="h-9 text-xs bg-background"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold">Amenities & Features</Label>
                            <div className="flex flex-wrap gap-1.5">
                                {POPULAR_FEATURES.map((feat) => {
                                    const selected = form.features.includes(feat);
                                    return (
                                        <button
                                            key={feat}
                                            type="button"
                                            onClick={() => toggleFeature(feat)}
                                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all cursor-pointer ${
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

                            <div className="flex items-center gap-2 pt-1.5">
                                <Input
                                    placeholder="Add custom feature (e.g. Heated Pool, Snooker table)..."
                                    value={newFeatureInput}
                                    onChange={(e) => setNewFeatureInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddCustomFeature();
                                        }
                                    }}
                                    className="h-8 text-xs flex-1"
                                />
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={handleAddCustomFeature}
                                    className="h-8 text-xs px-3"
                                >
                                    Add
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">Unit Description</Label>
                            <textarea
                                rows={3}
                                placeholder="Describe living spaces, outdoor patio, bedrooms, kitchen equipment..."
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="w-full text-xs rounded-md border border-input bg-background p-2.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            />
                        </div>

                        {!initialData && (
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">Showcase Photos</Label>
                                <span className="text-[10px] text-muted-foreground">
                                    High-res photos increase booking conversion
                                </span>
                            </div>

                            {form.existingImages && form.existingImages.length > 0 && (
                                <div className="space-y-1.5">
                                    <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                                        Current Photos:
                                    </span>
                                    <div className="grid grid-cols-4 gap-2">
                                        {form.existingImages.map((img) => (
                                            <div
                                                key={img.id}
                                                className="relative h-20 rounded-lg overflow-hidden border bg-slate-900 group"
                                            >
                                                <img
                                                    src={toLocalMediaPath(img.image) || img.image}
                                                    alt="Rental"
                                                    className="w-full h-full object-cover"
                                                />
                                                {img.isPrimary && (
                                                    <span className="absolute top-1 left-1 bg-amber-500 text-white text-[9px] px-1 rounded font-bold">
                                                        Cover
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {photoPreviews.length > 0 && (
                                <div className="grid grid-cols-4 gap-2">
                                    {photoPreviews.map((url, idx) => (
                                        <div
                                            key={idx}
                                            className="relative h-20 rounded-lg overflow-hidden border bg-slate-900 group"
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
                                className="w-full h-18 border-dashed border-2 flex flex-col items-center justify-center gap-1 text-xs hover:border-[#312E81] hover:text-[#312E81] transition-colors"
                            >
                                <Upload size={16} className="text-muted-foreground" />
                                <span className="font-semibold">Upload Unit Images</span>
                                <span className="text-[10px] text-muted-foreground">
                                    JPG, PNG, or WebP up to 10MB each
                                </span>
                            </Button>
                        </div>
                        )}
                    </div>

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
                                    <span>{isEditMode ? "Update Unit" : "Publish Unit"}</span>
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
