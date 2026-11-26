import { authApiClient } from "@/lib/api/auth-client";

export interface UploadProgressState {
    completed: number;
    total: number;
    stage: "compressing" | "uploading" | "saving";
}

interface UploadSignatureResponse {
    provider: "imagekit" | "cloudinary";
    folder: string;
    max_image_size_mb: number;
    // ImageKit fields
    public_key?: string;
    url_endpoint?: string;
    token?: string;
    expire?: number;
    signature: string;
    // Cloudinary fields
    cloud_name?: string;
    api_key?: string;
    timestamp?: number;
    allowed_formats?: string;
}

interface PreparedFile {
    file: File;
    needsServerFallback: boolean;
}

function canvasToBlob(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    mimeType: string,
    quality: number
): Promise<Blob | null> {
    if (typeof OffscreenCanvas !== "undefined" && canvas instanceof OffscreenCanvas) {
        return canvas.convertToBlob({ type: mimeType, quality });
    }
    return new Promise((resolve) =>
        (canvas as HTMLCanvasElement).toBlob((b) => resolve(b), mimeType, quality)
    );
}

function detectAlpha(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number
): boolean {
    try {
        const data = ctx.getImageData(0, 0, Math.min(width, 256), Math.min(height, 256)).data;
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] < 255) return true;
        }
    } catch {
        // Ignore security/context errors
    }
    return false;
}

/**
 * Resize longest side to maxDimension (1920px), preserve EXIF orientation,
 * export to WebP (with Safari PNG->JPEG fallback and alpha-PNG preservation),
 * and step quality (0.8 -> 0.7 -> 0.6) until under maxSizeMB.
 */
export async function compressImageInBrowser(
    file: File,
    maxSizeMB: number = 3,
    maxDimension: number = 1920
): Promise<PreparedFile> {
    const maxBytes = maxSizeMB * 1024 * 1024;

    // Preserve animated GIFs as-is
    if (file.type === "image/gif") {
        if (file.size > maxBytes) {
            throw new Error(`"${file.name}" exceeds the ${maxSizeMB} MB limit.`);
        }
        return { file, needsServerFallback: false };
    }

    try {
        const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        let targetWidth = bitmap.width;
        let targetHeight = bitmap.height;

        const longest = Math.max(targetWidth, targetHeight);
        if (longest > maxDimension) {
            const ratio = maxDimension / longest;
            targetWidth = Math.max(1, Math.round(targetWidth * ratio));
            targetHeight = Math.max(1, Math.round(targetHeight * ratio));
        }

        const canvas: HTMLCanvasElement | OffscreenCanvas =
            typeof OffscreenCanvas !== "undefined"
                ? new OffscreenCanvas(targetWidth, targetHeight)
                : Object.assign(document.createElement("canvas"), {
                      width: targetWidth,
                      height: targetHeight,
                  });

        const ctx = canvas.getContext("2d") as
            | CanvasRenderingContext2D
            | OffscreenCanvasRenderingContext2D
            | null;
        if (!ctx) {
            bitmap.close();
            return { file, needsServerFallback: true };
        }

        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        bitmap.close();

        const hasAlpha = file.type === "image/png" && detectAlpha(ctx, targetWidth, targetHeight);
        const qualities = [0.8, 0.7, 0.6];
        let finalBlob: Blob | null = null;

        for (const q of qualities) {
            let exported = await canvasToBlob(canvas, "image/webp", q);
            if (!exported) continue;

            // Safari/WebKit silently returns image/png when WebP encoding isn't supported
            if (exported.type !== "image/webp") {
                if (hasAlpha) {
                    exported = await canvasToBlob(canvas, "image/png", q);
                } else {
                    exported = await canvasToBlob(canvas, "image/jpeg", q);
                }
            }

            if (exported) {
                finalBlob = exported;
                if (exported.size <= maxBytes) break;
            }
        }

        if (!finalBlob) {
            return { file, needsServerFallback: true };
        }

        if (finalBlob.size > maxBytes) {
            throw new Error(`"${file.name}" is still larger than ${maxSizeMB} MB after compression.`);
        }

        const ext =
            finalBlob.type === "image/webp"
                ? "webp"
                : finalBlob.type === "image/png"
                ? "png"
                : "jpg";
        const baseName = file.name.replace(/\.[^/.]+$/, "") || "photo";
        return {
            file: new File([finalBlob], `${baseName}.${ext}`, { type: finalBlob.type }),
            needsServerFallback: false,
        };
    } catch (err) {
        if (err instanceof Error && err.message.includes("MB")) {
            throw err;
        }
        // HEIC on Chrome/Firefox or un-decodable formats fall back to server Pillow conversion
        if (file.size > maxBytes) {
            throw new Error(`"${file.name}" exceeds the ${maxSizeMB} MB limit.`);
        }
        return { file, needsServerFallback: true };
    }
}

/**
 * Compress images on the user's device, upload directly to ImageKit/Cloudinary
 * using a short-lived signed token from Django, and return cloud URLs + any
 * fallback files that require server-side decoding (e.g. HEIC on desktop Chrome).
 */
export async function uploadImagesDirectlyToCloud({
    files,
    folder,
    onProgress,
}: {
    files: File[];
    folder: string;
    onProgress?: (state: UploadProgressState) => void;
}): Promise<{
    urls: string[];
    provider: "imagekit" | "cloudinary";
    fallbackFiles: File[];
}> {
    const sig = await authApiClient.get<UploadSignatureResponse>(
        `/api/cms/upload-signature/?folder=${encodeURIComponent(folder)}`
    );

    const maxMB = sig.max_image_size_mb || 3;
    const total = files.length;
    let completed = 0;

    onProgress?.({ completed: 0, total, stage: "compressing" });

    const prepared = await Promise.all(files.map((f) => compressImageInBrowser(f, maxMB)));
    const directFiles = prepared.filter((p) => !p.needsServerFallback).map((p) => p.file);
    const fallbackFiles = prepared.filter((p) => p.needsServerFallback).map((p) => p.file);

    onProgress?.({ completed: 0, total, stage: "uploading" });

    const uploadOne = async (webpFile: File): Promise<string> => {
        const fd = new FormData();
        if (sig.provider === "cloudinary" && sig.cloud_name && sig.api_key && sig.timestamp) {
            fd.append("file", webpFile);
            fd.append("api_key", sig.api_key);
            fd.append("timestamp", String(sig.timestamp));
            fd.append("signature", sig.signature);
            fd.append("folder", sig.folder);
            if (sig.allowed_formats) {
                fd.append("allowed_formats", sig.allowed_formats);
            }

            const res = await fetch(
                `https://api.cloudinary.com/v1_1/${sig.cloud_name}/image/upload`,
                { method: "POST", body: fd }
            );
            if (!res.ok) throw new Error("Cloudinary upload failed.");
            const json = await res.json();
            completed += 1;
            onProgress?.({ completed, total, stage: "uploading" });
            return json.secure_url as string;
        }

        const ikSig = await authApiClient.get<UploadSignatureResponse>(
            `/api/cms/upload-signature/?folder=${encodeURIComponent(folder)}`
        );
        fd.append("file", webpFile);
        fd.append("fileName", webpFile.name);
        fd.append("publicKey", ikSig.public_key || "");
        fd.append("signature", ikSig.signature);
        fd.append("expire", String(ikSig.expire || ""));
        fd.append("token", ikSig.token || "");
        fd.append("folder", ikSig.folder);
        fd.append("useUniqueFileName", "true");

        const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
            method: "POST",
            body: fd,
        });
        if (!res.ok) throw new Error("ImageKit upload failed.");
        const json = await res.json();
        completed += 1;
        onProgress?.({ completed, total, stage: "uploading" });
        return json.url as string;
    };

    const urls = await Promise.all(directFiles.map(uploadOne));
    onProgress?.({ completed: total, total, stage: "saving" });
    return { urls, provider: sig.provider, fallbackFiles };
}

