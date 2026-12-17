"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { CityItem } from "@/services/location.service";
import { cn } from "@/lib/utils";

interface SearchableCitySelectProps {
    cities: CityItem[];
    value?: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    allOptionLabel?: string;
    triggerClassName?: string;
}

/**
 * Compact searchable City dropdown that stays constrained to ~176px list height
 * and supports instant filtering as you type.
 */
export function SearchableCitySelect({
    cities,
    value = "",
    onValueChange,
    placeholder = "Select City...",
    allOptionLabel,
    triggerClassName,
}: SearchableCitySelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const sortedCities = useMemo(
        () => [...cities].sort((a, b) => a.name.localeCompare(b.name)),
        [cities]
    );

    const filteredCities = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return sortedCities;
        return sortedCities.filter((c) => c.name.toLowerCase().includes(q));
    }, [sortedCities, query]);

    const selectedLabel = useMemo(() => {
        if (allOptionLabel && value === "all") return allOptionLabel;
        const found = cities.find((c) => String(c.id) === String(value));
        return found ? found.name : "";
    }, [cities, value, allOptionLabel]);

    useEffect(() => {
        if (!open) return;
        const timer = setTimeout(() => inputRef.current?.focus(), 10);
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setQuery("");
            }
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                setQuery("");
            }
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    const handleSelect = (val: string) => {
        onValueChange(val);
        setOpen(false);
        setQuery("");
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className={cn(
                    "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-xs shadow-2xs transition-colors focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer",
                    triggerClassName
                )}
            >
                <span className={cn("truncate", !selectedLabel && "text-muted-foreground")}>
                    {selectedLabel || placeholder}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
            </button>

            {open && (
                <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-[200px] rounded-md border border-border bg-popover text-popover-foreground shadow-md">
                    <div className="flex items-center gap-1.5 border-b border-border px-2 py-1.5">
                        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search city..."
                            className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                className="text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        )}
                    </div>

                    <div className="max-h-44 overflow-y-auto p-1">
                        {allOptionLabel && (!query.trim() || allOptionLabel.toLowerCase().includes(query.trim().toLowerCase())) && (
                            <button
                                type="button"
                                onClick={() => handleSelect("all")}
                                className={cn(
                                    "flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground cursor-pointer",
                                    value === "all" && "bg-accent/70 font-semibold"
                                )}
                            >
                                <span className="truncate">{allOptionLabel}</span>
                                {value === "all" && <Check className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                        )}

                        {filteredCities.length === 0 ? (
                            <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                                No city found
                            </div>
                        ) : (
                            filteredCities.map((c) => {
                                const cid = String(c.id);
                                const isSelected = String(value) === cid;
                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => handleSelect(cid)}
                                        className={cn(
                                            "flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground cursor-pointer",
                                            isSelected && "bg-accent/70 font-semibold"
                                        )}
                                    >
                                        <span className="truncate">{c.name}</span>
                                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
