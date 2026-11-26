"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Hotel, HotelImage } from "@/types/hotel.types";
import type { PhotoPreviews } from "./hotel-management-types";
import type { UseMutationResult } from "@tanstack/react-query";
import { toLocalMediaPath } from "@/lib/utils";
import { authApiClient } from "@/lib/api/auth-client";
import { uploadImagesDirectlyToCloud, type UploadProgressState } from "@/lib/direct-image-upload";
import {
    Trash2,
    Image as ImageIcon,
    Upload,
    BedDouble,
    Building2,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface HotelPhotoModalProps {
    photoModalHotel: Hotel | null;
    setPhotoModalHotel: React.Dispatch<React.SetStateAction<Hotel | null>>;
    photoFormRef: React.RefObject<HTMLFormElement | null>;
    photoPreviews: PhotoPreviews;
    handleGalleryImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleGalleryUploadSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
    photoUploadMutation: UseMutationResult<unknown, unknown, FormData>;
    photoDeleteMutation: UseMutationResult<unknown, unknown, number>;
}

export default function HotelPhotoModal({
    photoModalHotel,
    setPhotoModalHotel,
    photoUploadMutation,
    photoDeleteMutation,
}: HotelPhotoModalProps) {
    const queryClient = useQueryClient();
    const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
    const isBusy = !!uploadProgress || photoUploadMutation.isPending;

    const hotelImages = photoModalHotel?.images || [];
    const hotelMax = photoModalHotel?.max_images ?? 25;
    const roomTypes = photoModalHotel?.room_types || [];
    const generalImages = hotelImages.filter((img) => !img.room_type);
    const isHotelFull = hotelImages.length >= hotelMax;

    const handleSectionUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
        roomTypeId?: number
    ) => {
        if (!photoModalHotel || !e.target.files?.length) return;
        const files = Array.from(e.target.files);
        e.target.value = "";

        try {
            const { urls, provider, fallbackFiles } = await uploadImagesDirectlyToCloud({
                files,
                folder: `hotels/${photoModalHotel.slug || `hotel-${photoModalHotel.id}`}`,
                onProgress: setUploadProgress,
            });

            if (urls.length > 0) {
                await authApiClient.post("/api/hotels/images/", {
                    hotel: photoModalHotel.id,
                    ...(roomTypeId !== undefined ? { room_type: roomTypeId } : {}),
                    image_urls: urls,
                    provider,
                });
            }

            if (fallbackFiles.length > 0) {
                const fd = new FormData();
                fd.append("hotel", photoModalHotel.id);
                if (roomTypeId !== undefined) fd.append("room_type", String(roomTypeId));
                fallbackFiles.forEach((f) => fd.append("images", f));
                await photoUploadMutation.mutateAsync(fd);
            } else {
                queryClient.invalidateQueries({ queryKey: ["myHotelsList"] });
                queryClient.invalidateQueries({ queryKey: ["hotelRoomTypes"] });
                toast.success(`${urls.length} photo${urls.length === 1 ? "" : "s"} uploaded!`);
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.message || "Failed to upload photos.");
        } finally {
            setUploadProgress(null);
        }
    };

    const renderPhotoGrid = (images: HotelImage[], emptyText: string) => {
        if (images.length === 0) {
            return (
                <div className="p-3.5 rounded-lg border border-dashed border-border/80 bg-muted/20 text-center text-[11px] text-muted-foreground">
                    {emptyText}
                </div>
            );
        }

        return (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {images.map((img) => (
                    <div
                        key={img.id}
                        className="relative rounded-lg overflow-hidden border border-border group bg-muted aspect-4/3"
                    >
                        <img
                            src={toLocalMediaPath(img.image) || img.image}
                            alt={img.caption || photoModalHotel?.name || "Hotel photo"}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                                const target = e.currentTarget;
                                if (target.src.includes("ik.imagekit.io") && !target.src.includes("tr=")) {
                                    target.src = `${target.src}${target.src.includes("?") ? "&" : "?"}tr=w-800,f-auto`;
                                }
                            }}
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Button
                                type="button"
                                size="icon"
                                variant="destructive"
                                className="w-7 h-7 rounded-full cursor-pointer"
                                disabled={photoDeleteMutation.isPending}
                                onClick={() => photoDeleteMutation.mutate(img.id)}
                                title="Delete photo"
                            >
                                <Trash2 size={12} />
                            </Button>
                        </div>
                        {img.is_primary && (
                            <Badge className="absolute top-1.5 left-1.5 text-[9px] bg-[#312E81] text-white shadow-xs font-semibold">
                                Primary
                            </Badge>
                        )}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <Dialog open={!!photoModalHotel} onOpenChange={(open) => !open && setPhotoModalHotel(null)}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {photoModalHotel && (
                    <div className="space-y-4">
                        <DialogHeader className="border-b pb-3">
                            <DialogTitle className="text-base font-bold flex items-center gap-2">
                                <ImageIcon size={18} className="text-[#312E81]" />
                                <span>Manage Photos — {photoModalHotel.name}</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                                Auto-compressed on your device &amp; uploaded directly to cloud (max 3 MB/image, {hotelMax} total).
                            </DialogDescription>
                        </DialogHeader>

                        {uploadProgress && (
                            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#312E81]/10 border border-[#312E81]/25 text-xs font-semibold text-[#312E81] dark:text-indigo-300">
                                <span className="inline-flex items-center gap-2">
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>
                                        {uploadProgress.stage === "compressing"
                                            ? `Compressing ${uploadProgress.total} image(s)...`
                                            : uploadProgress.stage === "uploading"
                                            ? `Uploading ${uploadProgress.completed} / ${uploadProgress.total} to cloud...`
                                            : "Saving photos..."}
                                    </span>
                                </span>
                                <span className="tabular-nums">
                                    {uploadProgress.completed}/{uploadProgress.total}
                                </span>
                            </div>
                        )}

                        {/* Top Total Summary Bar */}
                        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-muted/40 border border-border/80">
                            <span className="text-xs font-semibold text-foreground">
                                Total Property Photos: {hotelImages.length} / {hotelMax}
                            </span>
                            <span className="text-[11px] font-medium text-muted-foreground">
                                {Math.max(0, hotelMax - hotelImages.length)} slots remaining
                            </span>
                        </div>

                        {/* General / Exterior Hotel Photos Section */}
                        <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <Building2 size={14} className="text-[#312E81]" />
                                    <h4 className="text-xs font-bold text-foreground">
                                        General &amp; Exterior Photos ({generalImages.length})
                                    </h4>
                                </div>
                                <label className={isHotelFull || isBusy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-[11px] font-semibold transition-colors">
                                        {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                                        <span>{isBusy ? "Uploading..." : isHotelFull ? "Limit Reached" : "Upload"}</span>
                                    </span>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        className="hidden"
                                        disabled={isHotelFull || isBusy}
                                        onChange={(e) => handleSectionUpload(e)}
                                    />
                                </label>
                            </div>
                            {renderPhotoGrid(generalImages, "No general hotel photos uploaded yet.")}
                        </div>

                        {/* Room-Wise Sections */}
                        {roomTypes.length > 0 && (
                            <div className="space-y-3">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-0.5">
                                    Room-Wise Photos
                                </h4>
                                {roomTypes.map((room) => {
                                    const roomImages = hotelImages.filter((img) => img.room_type === room.id);
                                    const roomMax = room.max_images ?? 5;
                                    const isRoomFull = isHotelFull || roomImages.length >= roomMax;

                                    return (
                                        <div key={room.id} className="rounded-xl border border-border/80 bg-card p-3.5 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <BedDouble size={14} className="text-[#312E81] shrink-0" />
                                                    <h5 className="text-xs font-bold text-foreground truncate">
                                                        {room.name}
                                                    </h5>
                                                    <Badge variant="outline" className="text-[10px] font-semibold shrink-0">
                                                        {roomImages.length} / {roomMax}
                                                    </Badge>
                                                </div>
                                                <label className={isRoomFull || isBusy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}>
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-[11px] font-semibold transition-colors">
                                                        {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                                                        <span>{isBusy ? "Uploading..." : isRoomFull ? "Full" : "Upload"}</span>
                                                    </span>
                                                    <input
                                                        type="file"
                                                        multiple
                                                        accept="image/*"
                                                        className="hidden"
                                                        disabled={isRoomFull || isBusy}
                                                        onChange={(e) => handleSectionUpload(e, room.id)}
                                                    />
                                                </label>
                                            </div>
                                            {renderPhotoGrid(roomImages, `No photos uploaded for ${room.name} yet (max ${roomMax}).`)}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <DialogFooter className="pt-2 border-t">
                            <Button type="button" variant="outline" size="sm" onClick={() => setPhotoModalHotel(null)} className="text-xs cursor-pointer">
                                Done
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
