"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";

export default function LocalMapsCloseButton() {
    const router = useRouter();

    const handleClose = () => {
        if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
        } else {
            router.push("/");
        }
    };

    return (
        <button
            type="button"
            onClick={handleClose}
            aria-label="Close map"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1F1E1B] hover:bg-[#312E81] text-[#EDE8DF] text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
        >
            <X size={14} />
            <span>Close</span>
        </button>
    );
}
