"use client";

import { useState, useMemo, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import HotelPhotoModal from "../hotel-photo-modal";
import { deleteHotelImage } from "@/services/hotelservices/hotel.service";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import HotelRoomListView, { HotelRoomListItem } from "./hotel-room-list-view";
import HotelRoomEditModal, { HotelRoomFormData, HotelPropertyOption } from "./hotel-room-edit-modal";
import {
    createHotelRoomType,
    updateHotelRoomType,
    deleteHotelRoomType,
    uploadHotelImages,
} from "@/services/hotelservices/hotel.service";
import type { Hotel } from "@/types/hotel.types";

interface HotelRoomsUnitsTabProps {
    hotels?: Hotel[];
    initialSelectedPropertyId?: string;
    onRefresh?: () => void;
    isRefetching?: boolean;
}

export default function HotelRoomsUnitsTab({
    hotels = [],
    initialSelectedPropertyId,
    onRefresh,
    isRefetching = false,
}: HotelRoomsUnitsTabProps) {
    const queryClient = useQueryClient();

    const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
        initialSelectedPropertyId || "all"
    );

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [roomToDelete, setRoomToDelete] = useState<HotelRoomListItem | null>(null);
    const [editingRoomData, setEditingRoomData] = useState<HotelRoomFormData | null>(null);
    const [photoModalHotelId, setPhotoModalHotelId] = useState<string | null>(null);
    const photoFormRef = useRef<HTMLFormElement | null>(null);

    const photoModalHotel = useMemo(
        () => hotels.find((h) => h.id === photoModalHotelId) ?? null,
        [hotels, photoModalHotelId]
    );

    const photoUploadMutation = useMutation({
        mutationFn: uploadHotelImages,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            toast.success("Photos uploaded successfully!");
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to upload photos.");
        },
    });

    const photoDeleteMutation = useMutation({
        mutationFn: deleteHotelImage,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            toast.success("Photo deleted.");
        },
        onError: () => toast.error("Failed to delete photo."),
    });

    const propertyOptions: HotelPropertyOption[] = useMemo(() => {
        return hotels.map((h) => ({
            id: h.id,
            name: h.name,
            slug: h.slug,
        }));
    }, [hotels]);

    const roomsList: HotelRoomListItem[] = useMemo(() => {
        const list: HotelRoomListItem[] = [];
        hotels.forEach((hotel) => {
            const roomTypes = hotel.room_types || [];
            roomTypes.forEach((rt) => {
                const roomImages =
                    rt.images && rt.images.length > 0 ? rt.images : hotel.images || [];

                const cover = roomImages[0]?.image || hotel.og_image;

                const featuresArr = rt.features
                    ? rt.features.split(",").map((f) => f.trim()).filter(Boolean)
                    : [];

                list.push({
                    id: rt.id,
                    propertyId: hotel.id,
                    propertyName: hotel.name,
                    propertyLocation: hotel.city_name || hotel.address,
                    propertySlug: hotel.slug,
                    name: rt.name,
                    roomNumber: rt.room_number || "",
                    category: rt.room_category || rt.category || "deluxe",
                    categoryDisplay: rt.category_display || rt.room_category || "Deluxe Suite",
                    bedType: rt.bed_type,
                    bedTypeDisplay: rt.bed_display || rt.bed_type || "1 King Bed",
                    maxAdults: rt.max_adults || 2,
                    maxChildren: rt.max_children || 0,
                    maxOccupancy: rt.max_occupancy || rt.max_adults + (rt.max_children || 0),
                    basePricePerNight: parseFloat(rt.base_price_per_night || rt.price_per_night || "0"),
                    weekendPricePerNight: rt.weekend_price_per_night ? parseFloat(rt.weekend_price_per_night) : null,
                    taxPercentage:
                        typeof rt.tax_percentage === "number"
                            ? rt.tax_percentage
                            : parseFloat(String(rt.tax_percentage || "12")),
                    totalRooms: rt.total_rooms || 1,
                    roomsAvailable: rt.rooms_available ?? rt.total_rooms ?? 1,
                    roomSizeSqft: rt.room_size_sqft,
                    hasBalcony: rt.has_balcony,
                    hasView: rt.has_view,
                    includesBreakfast: rt.includes_breakfast,
                    isRefundable: rt.is_refundable,
                    isAvailable: rt.is_available ?? true,
                    description: rt.description,
                    features: featuresArr,
                    images: roomImages.map((img: any) => ({
                        id: img.id,
                        image: img.image,
                        altText: img.alt_text || img.caption,
                        isPrimary: img.is_primary,
                    })),
                    coverImage: cover,
                    raw: rt,
                });
            });
        });
        return list;
    }, [hotels]);

    const hotelRoomMutation = useMutation({
        mutationFn: async ({ form, photoFiles }: { form: HotelRoomFormData; photoFiles: File[] }) => {
            const payload: any = {
                hotel: form.propertyId,
                name: form.name.trim(),
                room_number: (form.room_number || "").trim(),
                room_category: form.category,
                bed_type: form.bed_type,
                base_price_per_night: form.base_price_per_night,
                total_rooms: parseInt(form.total_rooms) || 1,
                rooms_available: parseInt(form.rooms_available) || 1,
                max_adults: parseInt(form.max_adults) || 2,
                max_children: parseInt(form.max_children) || 0,
                max_occupancy: (parseInt(form.max_adults) || 2) + (parseInt(form.max_children) || 0),
                room_size_sqft: form.room_size_sqft ? parseInt(form.room_size_sqft) : null,
                has_balcony: form.has_balcony,
                has_view: form.has_view,
                includes_breakfast: form.includes_breakfast,
                is_refundable: form.is_refundable,
                is_available: form.is_available,
                description: form.description.trim(),
                features: form.features.join(", "),
            };

            if (form.weekend_price_per_night) {
                payload.weekend_price_per_night = form.weekend_price_per_night;
            }
            if (form.tax_percentage) {
                payload.tax_percentage = parseFloat(form.tax_percentage);
            }

            let savedRoom: any;
            if (form.id) {
                savedRoom = await updateHotelRoomType(form.id, payload);
            } else {
                savedRoom = await createHotelRoomType(payload);
            }

            const targetRoomId = savedRoom?.id || form.id;
            if (photoFiles.length > 0 && targetRoomId) {
                const imgFormData = new FormData();
                imgFormData.append("room_type", String(targetRoomId));
                photoFiles.forEach((file) => {
                    imgFormData.append("images", file);
                });
                try {
                    await uploadHotelImages(imgFormData);
                } catch (e) {
                    console.error("Failed to upload room photos:", e);
                }
            }

            return savedRoom;
        },
        onSuccess: (saved) => {
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            toast.success(
                editingRoomData?.id
                    ? "Room specifications updated successfully!"
                    : "New room type created and inventory published!",
                { description: `${saved?.name || "Room"} is ready for guest reservations.` }
            );
            setIsEditModalOpen(false);
            setEditingRoomData(null);
        },
        onError: (err: any) => {
            const errorMsg =
                err?.response?.data?.name?.[0] ||
                err?.response?.data?.detail ||
                err?.message ||
                "Failed to save room details. Please check the inputs.";
            toast.error(errorMsg);
        },
    });

    const [togglingRoomId, setTogglingRoomId] = useState<string | number | null>(null);
    const [togglingBreakfastId, setTogglingBreakfastId] = useState<string | number | null>(null);

    const toggleAvailabilityMutation = useMutation({
        mutationFn: async (room: HotelRoomListItem) => {
            const nextActive = !room.isAvailable;
            setTogglingRoomId(room.id);
            return await updateHotelRoomType(room.id, {
                is_available: nextActive,
            });
        },
        onSuccess: (_, room) => {
            const nextActive = !room.isAvailable;
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            queryClient.invalidateQueries({ queryKey: ["hotels"] });
            toast.success(`"${room.name}" is now marked as ${nextActive ? "Available" : "Inactive"}`);
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to update room availability.");
        },
        onSettled: () => {
            setTogglingRoomId(null);
        },
    });

    const handleToggleAvailability = (room: HotelRoomListItem) => {
        toggleAvailabilityMutation.mutate(room);
    };

    const toggleBreakfastMutation = useMutation({
        mutationFn: async (room: HotelRoomListItem) => {
            const nextBreakfast = !room.includesBreakfast;
            setTogglingBreakfastId(room.id);
            return await updateHotelRoomType(room.id, {
                includes_breakfast: nextBreakfast,
            });
        },
        onSuccess: (_, room) => {
            const nextBreakfast = !room.includesBreakfast;
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            queryClient.invalidateQueries({ queryKey: ["hotels"] });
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

    const handleToggleBreakfast = (room: HotelRoomListItem) => {
        toggleBreakfastMutation.mutate(room);
    };

    const deleteRoomMutation = useMutation({
        mutationFn: async (room: HotelRoomListItem) => {
            await deleteHotelRoomType(room.id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
            queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
            toast.success("Room type removed from hotel inventory.");
        },
        onError: (err: any) => {
            toast.error(err?.response?.data?.detail || "Failed to delete room.");
        },
    });

    const handleAddRoom = () => {
        setEditingRoomData(null);
        setIsEditModalOpen(true);
    };

    const handleEditRoom = (room: HotelRoomListItem) => {
        setEditingRoomData({
            id: room.id,
            propertyId: room.propertyId,
            propertyName: room.propertyName,
            name: room.name,
            room_number: room.roomNumber || "",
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

    const handleDeleteRoom = (room: HotelRoomListItem) => {
        setRoomToDelete(room);
    };

    const handleModalSubmit = async (formData: HotelRoomFormData, photoFiles: File[]) => {
        await hotelRoomMutation.mutateAsync({ form: formData, photoFiles });
    };

    return (
        <div className="space-y-6">
            <HotelRoomListView
                rooms={roomsList}
                properties={propertyOptions}
                selectedPropertyId={selectedPropertyId}
                onSelectProperty={setSelectedPropertyId}
                onAddRoom={handleAddRoom}
                onEditRoom={handleEditRoom}
                onDeleteRoom={handleDeleteRoom}
                onManagePhotos={(room) => setPhotoModalHotelId(room.propertyId)}
                onToggleAvailability={handleToggleAvailability}
                togglingRoomId={togglingRoomId}
                onToggleBreakfast={handleToggleBreakfast}
                togglingBreakfastId={togglingBreakfastId}
                onRefresh={onRefresh}
                isRefetching={isRefetching}
            />

            <HotelRoomEditModal
                open={isEditModalOpen}
                onOpenChange={setIsEditModalOpen}
                initialData={editingRoomData}
                properties={propertyOptions}
                selectedPropertyId={selectedPropertyId !== "all" ? selectedPropertyId : undefined}
                onSubmit={handleModalSubmit}
                isSubmitting={hotelRoomMutation.isPending}
            />

            <Dialog open={!!roomToDelete} onOpenChange={(open) => { if (!open) setRoomToDelete(null); }}>
                <DialogContent className="max-w-md p-5 rounded-xl border border-border bg-card shadow-lg">
                    <DialogHeader className="space-y-1.5">
                        <DialogTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
                            <span className="w-7 h-7 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center shrink-0">
                                <Trash2 size={14} className="text-rose-600" />
                            </span>
                            <span>Remove Room Category</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground pl-9">
                            Are you sure you want to remove &ldquo;{roomToDelete?.name}&rdquo; from your hotel inventory?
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
            <HotelPhotoModal
                photoModalHotel={photoModalHotel}
                setPhotoModalHotel={(val) => {
                    if (typeof val === "function") {
                        const next = val(photoModalHotel);
                        setPhotoModalHotelId(next ? next.id : null);
                    } else {
                        setPhotoModalHotelId(val ? val.id : null);
                    }
                }}
                photoFormRef={photoFormRef}
                photoPreviews={{ image: null, image2: null, image3: null, image4: null, image5: null }}
                handleGalleryImageChange={() => {}}
                handleGalleryUploadSubmit={() => {}}
                photoUploadMutation={photoUploadMutation}
                photoDeleteMutation={photoDeleteMutation}
            />
        </div>
    );
}
