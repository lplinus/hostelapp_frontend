"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { toast } from "sonner";
import type { VacationRental } from "@/types/vacationrental.types";
import { toLocalMediaPath } from "@/lib/utils";
import { authApiClient } from "@/lib/api/auth-client";
import { uploadImagesDirectlyToCloud, type UploadProgressState } from "@/lib/direct-image-upload";
import { Trash2, Image as ImageIcon, Upload, Loader2 } from "lucide-react";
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

const SPACE_SECTIONS = [
    { value: "living_hall", label: "Living Hall" },
    { value: "bedroom", label: "Bedroom" },
    { value: "kitchen", label: "Kitchen" },
    { value: "bathroom", label: "Bathroom" },
    { value: "balcony_patio", label: "Balcony / Patio" },
    { value: "pool_garden", label: "Pool / Garden" },
    { value: "exterior", label: "Exterior" },
    { value: "other", label: "Other" },
];

interface VacationRentalPhotoModalProps {
    photoModalRental: VacationRental | null;
    setPhotoModalRental: React.Dispatch<React.SetStateAction<VacationRental | null>>;
    isUploadingPhotos: boolean;
    photoInputRef: React.RefObject<HTMLInputElement | null>;
    handleUploadPhotosToExisting: (e: React.ChangeEvent<HTMLInputElement>, space?: string) => Promise<void>;
    handleDeletePhoto: (photoId: number) => Promise<void>;
}

export default function VacationRentalPhotoModal({
    photoModalRental,
    setPhotoModalRental,
    isUploadingPhotos,
    handleUploadPhotosToExisting,
    handleDeletePhoto,
}: VacationRentalPhotoModalProps) {
    const queryClient = useQueryClient();
    const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
    const isBusy = !!uploadProgress || isUploadingPhotos;

    const allImages = photoModalRental?.images || [];
    const totalImages = allImages.length;
    const maxImages = photoModalRental?.max_images ?? 25;
    const maxPerSpace = photoModalRental?.max_images_per_space ?? 5;
    const isPropertyFull = totalImages >= maxImages;

    const handleSpaceUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
        spaceValue: string
    ) => {
        if (!photoModalRental || !e.target.files?.length) return;
        const files = Array.from(e.target.files);
        e.target.value = "";

        try {
            const { urls, provider, fallbackFiles } = await uploadImagesDirectlyToCloud({
                files,
                folder: `vacation_rentals/${photoModalRental.slug || `rental-${photoModalRental.id}`}`,
                onProgress: setUploadProgress,
            });

            if (urls.length > 0) {
                await authApiClient.post("/api/vacanationrentals/images/", {
                    rental: photoModalRental.id,
                    space: spaceValue,
                    image_urls: urls,
                    provider,
                });
            }

            if (fallbackFiles.length > 0) {
                const dt = new DataTransfer();
                fallbackFiles.forEach((f) => dt.items.add(f));
                const syntheticEvent = {
                    target: { files: dt.files, value: "" },
                } as unknown as React.ChangeEvent<HTMLInputElement>;
                await handleUploadPhotosToExisting(syntheticEvent, spaceValue);
            } else {
                queryClient.invalidateQueries({ queryKey: ["myVacationRentalsList"] });
                toast.success(`${urls.length} photo${urls.length === 1 ? "" : "s"} uploaded!`);
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.message || "Failed to upload photos.");
        } finally {
            setUploadProgress(null);
        }
    };

    return (
        <Dialog open={!!photoModalRental} onOpenChange={(open) => !open && setPhotoModalRental(null)}>
            <DialogContent className="max-w-3xl w-[95vw] sm:w-full p-5 sm:p-6 rounded-2xl bg-card shadow-2xl border border-border max-h-[88vh] overflow-y-auto no-scrollbar">
                <DialogHeader className="border-b pb-3">
                    <DialogTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                        <ImageIcon className="text-[#312E81]" size={19} />
                        <span>Photo Gallery — {photoModalRental?.title}</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                        Auto-compressed on your device &amp; uploaded directly to cloud (max 3 MB/image, {maxPerSpace} per space, {maxImages} total).
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-1">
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
                            Total Property Photos: {totalImages} / {maxImages}
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                            {Math.max(0, maxImages - totalImages)} slots remaining
                        </span>
                    </div>

                    {/* Space-Wise Sections */}
                    <div className="space-y-3">
                        {SPACE_SECTIONS.map((spaceItem) => {
                            const spaceImages = allImages.filter(
                                (img) => (img.space || "other") === spaceItem.value
                            );
                            const isSpaceFull = isPropertyFull || spaceImages.length >= maxPerSpace;

                            return (
                                <div
                                    key={spaceItem.value}
                                    className="rounded-xl border border-border/80 bg-card p-3.5 space-y-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <h4 className="text-xs font-bold text-foreground">
                                                {spaceItem.label}
                                            </h4>
                                            <Badge variant="outline" className="text-[10px] font-semibold">
                                                {spaceImages.length} / {maxPerSpace}
                                            </Badge>
                                        </div>

                                        <label
                                            className={
                                                isSpaceFull || isBusy
                                                    ? "cursor-not-allowed opacity-60"
                                                    : "cursor-pointer"
                                            }
                                        >
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#312E81] hover:bg-[#1E1B4B] text-white text-[11px] font-semibold transition-colors">
                                                {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                                                <span>
                                                    {isBusy
                                                        ? "Uploading..."
                                                        : isSpaceFull
                                                        ? "Full"
                                                        : "Upload"}
                                                </span>
                                            </span>
                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*"
                                                className="hidden"
                                                disabled={isSpaceFull || isBusy}
                                                onChange={(e) => handleSpaceUpload(e, spaceItem.value)}
                                            />
                                        </label>
                                    </div>

                                    {spaceImages.length > 0 ? (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                            {spaceImages.map((img) => {
                                                const imgUrl = toLocalMediaPath(img.image);
                                                return (
                                                    <div
                                                        key={img.id}
                                                        className="relative h-28 rounded-lg overflow-hidden border shadow-2xs group bg-muted"
                                                    >
                                                        {imgUrl && (
                                                            <Image
                                                                src={imgUrl}
                                                                alt={img.caption || spaceItem.label}
                                                                fill
                                                                sizes="(max-width: 640px) 50vw, 25vw"
                                                                className="object-cover"
                                                            />
                                                        )}
                                                        {img.is_primary && (
                                                            <Badge className="absolute top-1.5 left-1.5 bg-[#312E81] text-white text-[9px] font-bold">
                                                                Cover
                                                            </Badge>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeletePhoto(img.id)}
                                                            className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-rose-600 text-white rounded-full p-1 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                                                            title="Delete photo"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-3 rounded-lg border border-dashed border-border/80 bg-muted/20 text-center text-[11px] text-muted-foreground">
                                            No {spaceItem.label.toLowerCase()} photos uploaded yet (max {maxPerSpace}).
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <DialogFooter className="pt-2 border-t">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPhotoModalRental(null)}
                        className="text-xs font-semibold cursor-pointer"
                    >
                        Done
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
