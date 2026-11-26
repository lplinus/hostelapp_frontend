"use client";

import { useState, useMemo, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import VacationRentalPhotoModal from "../vacation-rental-photo-modal";
import { deleteVacationRentalImage } from "@/services/vacanatinalrentalservices/vacationrental.service";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import VacationRoomListView, { VacationRoomListItem } from "./vacation-room-list-view";
import VacationRoomEditModal, { VacationRoomFormData, VacationPropertyOption } from "./vacation-room-edit-modal";
import {
    updateVacationRental,
    createVacationRental,
    deleteVacationRental,
    uploadVacationRentalImages,
} from "@/services/vacanatinalrentalservices/vacationrental.service";
import type { VacationRental } from "@/types/vacationrental.types";

interface VacationRoomsUnitsTabProps {
    vacationRentals?: VacationRental[];
    initialSelectedPropertyId?: string;
    onRefresh?: () => void;
    isRefetching?: boolean;
}

export default function VacationRoomsUnitsTab({
    vacationRentals = [],
    initialSelectedPropertyId,
    onRefresh,
    isRefetching = false,
}: VacationRoomsUnitsTabProps) {
    const queryClient = useQueryClient();

    const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
        initialSelectedPropertyId || "all"
    );

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<VacationRoomListItem | null>(null);
    const [editingRoomData, setEditingRoomData] = useState<VacationRoomFormData | null>(null);
    const [photoModalRentalId, setPhotoModalRentalId] = useState<string | null>(null);
    const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
    const photoInputRef = useRef<HTMLInputElement | null>(null);

    const photoModalRental = useMemo(
        () => vacationRentals.find((r) => r.id === photoModalRentalId) ?? null,
        [vacationRentals, photoModalRentalId]
    );

    const handleUploadPhotosToExisting = async (e: React.ChangeEvent<HTMLInputElement>, space: string = "other") => {
        if (!photoModalRental || !e.target.files?.length) return;
        const files = Array.from(e.target.files);
        setIsUploadingPhotos(true);
        const imgFormData = new FormData();
        imgFormData.append("rental", photoModalRental.id);
        imgFormData.append("space", space);
        files.forEach((file) => imgFormData.append("images", file));
        try {
            await uploadVacationRentalImages(imgFormData);
            toast.success("Photos uploaded successfully!");
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || "Failed to upload photos.");
        } finally {
            setIsUploadingPhotos(false);
            e.target.value = "";
        }
    };

    const handleDeletePhoto = async (photoId: number) => {
        try {
            await deleteVacationRentalImage(photoId);
            toast.success("Photo removed.");
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
        } catch {
            toast.error("Failed to delete photo.");
        }
    };

    const propertyOptions: VacationPropertyOption[] = useMemo(() => {
        return vacationRentals.map((r) => ({
            id: r.id,
            name: r.title,
            slug: r.slug,
        }));
    }, [vacationRentals]);

    const roomsList: VacationRoomListItem[] = useMemo(() => {
        const list: VacationRoomListItem[] = [];
        vacationRentals.forEach((rental) => {
            const cover = rental.images?.[0]?.image || rental.og_image;
            const featuresArr = rental.amenities_list
                ? rental.amenities_list.map((a) => a.name)
                : [];

            const hasBreakfast = Boolean(
                rental.amenities_list?.some((a: any) =>
                    a.name?.toLowerCase().includes("breakfast")
                )
            );

            list.push({
                id: rental.id,
                propertyId: rental.id,
                propertyName: rental.title,
                propertyLocation: rental.city_name || rental.address,
                propertySlug: rental.slug,
                name: rental.title,
                category: rental.category || "villa",
                categoryDisplay: rental.category_display || rental.category,
                bedType: rental.beds === 1 ? "king" : rental.beds === 2 ? "twin" : "double",
                bedTypeDisplay: `${rental.bedrooms} Bedroom(s) • ${rental.beds} Bed(s)`,
                maxAdults: rental.max_guests || 4,
                maxChildren: 0,
                maxOccupancy: rental.max_guests || 4,
                basePricePerNight: parseFloat(rental.price_per_night || "0"),
                weekendPricePerNight: rental.weekend_price_per_night ? parseFloat(rental.weekend_price_per_night) : null,
                taxPercentage: 12,
                totalRooms: 1,
                roomsAvailable: rental.is_active ? 1 : 0,
                roomSizeSqft: null,
                hasBalcony: true,
                hasView: true,
                includesBreakfast: hasBreakfast,
                isRefundable: rental.cancellation_policy !== "non_refundable",
                isAvailable: rental.is_active ?? true,
                description: rental.description || rental.short_description,
                features: featuresArr,
                images: (rental.images || []).map((img) => ({
                    id: img.id,
                    image: img.image,
                    altText: img.caption,
                    isPrimary: img.is_primary,
                })),
                coverImage: cover,
                raw: rental,
            });
        });
        return list;
    }, [vacationRentals]);

    const vacationRentalUnitMutation = useMutation({
        mutationFn: async ({ form, photoFiles }: { form: VacationRoomFormData; photoFiles: File[] }) => {
            const rental = vacationRentals.find((r) => r.id === form.propertyId);
            if (!rental) throw new Error("Property not found");

            const VALID_VACATION_CATEGORIES = [
                "villa",
                "apartment",
                "house",
                "cottage",
                "farmhouse",
                "beach_house",
                "cabin",
                "penthouse",
                "studio",
            ];
            const resolvedCategory = VALID_VACATION_CATEGORIES.includes(form.category)
                ? form.category
                : (rental.category || "villa");

            const payload: Partial<VacationRental> = {
                title: form.name.trim(),
                category: resolvedCategory,
                beds: form.bed_type === "king" || form.bed_type === "queen" ? 1 : form.bed_type === "twin" || form.bed_type === "double" ? 2 : rental.beds,
                price_per_night: form.base_price_per_night,
                weekend_price_per_night: form.weekend_price_per_night || undefined,
                max_guests: (parseInt(form.max_adults) || 2) + (parseInt(form.max_children) || 0),
                description: form.description || rental.description,
            };

            const updated = await updateVacationRental(rental.slug, payload);

            if (photoFiles.length > 0) {
                const imgFormData = new FormData();
                imgFormData.append("rental", rental.id);
                photoFiles.forEach((file) => {
                    imgFormData.append("images", file);
                });
                try {
                    await uploadVacationRentalImages(imgFormData);
                } catch (e) {
                    console.error("Failed to upload photos:", e);
                }
            }

            return updated;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
            toast.success("Vacation rental unit specifications updated!");
            setIsEditModalOpen(false);
            setEditingRoomData(null);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to update vacation rental unit.");
        },
    });

    const [togglingRoomId, setTogglingRoomId] = useState<string | number | null>(null);
    const [togglingBreakfastId, setTogglingBreakfastId] = useState<string | number | null>(null);

    const toggleAvailabilityMutation = useMutation({
        mutationFn: async (room: VacationRoomListItem) => {
            if (!room.propertySlug) throw new Error("Property identifier missing");
            const nextActive = !room.isAvailable;
            setTogglingRoomId(room.id);
            return await updateVacationRental(room.propertySlug, {
                is_active: nextActive,
            });
        },
        onSuccess: (_, room) => {
            const nextActive = !room.isAvailable;
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
            queryClient.invalidateQueries({ queryKey: ["vacationRentals"] });
            toast.success(`"${room.name}" is now marked as ${nextActive ? "Available" : "Inactive"}`);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to update availability status.");
        },
        onSettled: () => {
            setTogglingRoomId(null);
        },
    });

    const handleToggleAvailability = (room: VacationRoomListItem) => {
        toggleAvailabilityMutation.mutate(room);
    };

    const toggleBreakfastMutation = useMutation({
        mutationFn: async (room: VacationRoomListItem) => {
            if (!room.propertySlug) throw new Error("Property identifier missing");
            setTogglingBreakfastId(room.id);
            const nextBreakfast = !room.includesBreakfast;
            const currentRental = vacationRentals.find(
                (r) => r.slug === room.propertySlug || r.id === room.propertyId
            );
            const currentAmenityIds: number[] = currentRental?.amenities_list
                ? currentRental.amenities_list.map((a: any) => a.id)
                : [];

            let newAmenityIds = [...currentAmenityIds];
            if (nextBreakfast) {
                const bfId = 6; // 'Complimentary Breakfast'
                if (!newAmenityIds.includes(bfId)) {
                    newAmenityIds.push(bfId);
                }
            } else {
                newAmenityIds = newAmenityIds.filter((id) => {
                    const match = currentRental?.amenities_list?.find((a: any) => a.id === id);
                    return !match || !match.name.toLowerCase().includes("breakfast");
                });
            }

            return await updateVacationRental(room.propertySlug, {
                amenities: newAmenityIds,
            });
        },
        onSuccess: (_, room) => {
            const nextBreakfast = !room.includesBreakfast;
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
            queryClient.invalidateQueries({ queryKey: ["vacationRentals"] });
            toast.success(
                nextBreakfast
                    ? `Breakfast is now included for "${room.name}"`
                    : `Breakfast removed for "${room.name}"`
            );
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to update breakfast setting.");
        },
        onSettled: () => {
            setTogglingBreakfastId(null);
        },
    });

    const handleToggleBreakfast = (room: VacationRoomListItem) => {
        toggleBreakfastMutation.mutate(room);
    };

    const deleteRoomMutation = useMutation({
        mutationFn: async (room: VacationRoomListItem) => {
            if (room.propertySlug) {
                await deleteVacationRental(room.propertySlug);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
            toast.success("Vacation rental unit removed.");
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to delete unit.");
        },
    });

    const handleAddRoom = () => {
        setEditingRoomData(null);
        setIsEditModalOpen(true);
    };

    const handleEditRoom = (room: VacationRoomListItem) => {
        setEditingRoomData({
            id: room.id,
            propertyId: room.propertyId,
            propertyName: room.propertyName,
            name: room.name,
            category: room.category,
            bed_type: room.bedType,
            base_price_per_night: String(room.basePricePerNight),
            weekend_price_per_night: room.weekendPricePerNight ? String(room.weekendPricePerNight) : "",
            tax_percentage: String(room.taxPercentage || "12"),
            max_adults: String(room.maxAdults),
            max_children: String(room.maxChildren),
            max_occupancy: String(room.maxOccupancy),
            total_rooms: String(room.totalRooms),
            rooms_available: String(room.roomsAvailable),
            room_size_sqft: room.roomSizeSqft ? String(room.roomSizeSqft) : "",
            has_balcony: room.hasBalcony ?? false,
            has_view: room.hasView ?? true,
            includes_breakfast: room.includesBreakfast ?? false,
            is_refundable: room.isRefundable ?? true,
            is_available: room.isAvailable ?? true,
            description: room.description || "",
            features: room.features || [],
            existingImages: room.images,
        });
        setIsEditModalOpen(true);
    };

    const handleDeleteRoom = (room: VacationRoomListItem) => {
        setRoomToDelete(room);
    };

    const handleModalSubmit = async (formData: VacationRoomFormData, photoFiles: File[]) => {
        await vacationRentalUnitMutation.mutateAsync({ form: formData, photoFiles });
    };

    return (
        <div className="space-y-6">
            <VacationRoomListView
                rooms={roomsList}
                properties={propertyOptions}
                selectedPropertyId={selectedPropertyId}
                onSelectProperty={setSelectedPropertyId}
                onAddRoom={handleAddRoom}
                onEditRoom={handleEditRoom}
                onDeleteRoom={handleDeleteRoom}
                onManagePhotos={(room) => setPhotoModalRentalId(room.propertyId)}
                onToggleAvailability={handleToggleAvailability}
                togglingRoomId={togglingRoomId}
                onToggleBreakfast={handleToggleBreakfast}
                togglingBreakfastId={togglingBreakfastId}
                onRefresh={onRefresh}
                isRefetching={isRefetching}
            />

            <VacationRoomEditModal
                open={isEditModalOpen}
                onOpenChange={setIsEditModalOpen}
                initialData={editingRoomData}
                properties={propertyOptions}
                selectedPropertyId={selectedPropertyId !== "all" ? selectedPropertyId : undefined}
                onSubmit={handleModalSubmit}
                isSubmitting={vacationRentalUnitMutation.isPending}
            />

            <Dialog open={!!roomToDelete} onOpenChange={(open) => { if (!open) setRoomToDelete(null); }}>
                <DialogContent className="max-w-md p-5 rounded-xl border border-border bg-card shadow-lg">
                    <DialogHeader className="space-y-1.5">
                        <DialogTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                            <span className="w-7 h-7 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0">
                                <Trash2 size={14} className="text-rose-600" />
                            </span>
                            <span>Remove Vacation Unit</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground pl-9">
                            Are you sure you want to remove &ldquo;{roomToDelete?.name}&rdquo; from your portfolio?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="pt-3 border-t border-border/60 gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setRoomToDelete(null)} className="h-8 px-3.5 text-xs font-semibold rounded-sm cursor-pointer">
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={deleteRoomMutation.isPending}
                            onClick={() => {
                                if (roomToDelete) {
                                    deleteRoomMutation.mutate(roomToDelete);
                                    setRoomToDelete(null);
                                }
                            }}
                            className="h-8 px-3.5 text-xs font-semibold rounded-sm bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                        >
                            Remove
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <VacationRentalPhotoModal
                photoModalRental={photoModalRental}
                setPhotoModalRental={(val) => {
                    if (typeof val === "function") {
                        const next = val(photoModalRental);
                        setPhotoModalRentalId(next ? next.id : null);
                    } else {
                        setPhotoModalRentalId(val ? val.id : null);
                    }
                }}
                isUploadingPhotos={isUploadingPhotos}
                photoInputRef={photoInputRef}
                handleUploadPhotosToExisting={handleUploadPhotosToExisting}
                handleDeletePhoto={handleDeletePhoto}
            />
        </div>
    );
}
