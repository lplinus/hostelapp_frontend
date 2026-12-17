"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { logVisitorActivity } from "@/services/leads.service";

function inferRouteContext(pathname: string): {
    property_type: "hotel" | "vacation_rental" | "hostel" | "general";
    property_slug: string;
    isDetailPage: boolean;
} {
    const clean = pathname.split("?")[0];
    const parts = clean.split("/").filter(Boolean);

    if (parts[0] === "hotels" || (parts[0] === "home" && parts[1] === "hotels")) {
        const slug = parts[0] === "hotels" ? parts[1] || "" : parts[2] || "";
        return { property_type: "hotel", property_slug: slug, isDetailPage: Boolean(slug) };
    }
    if (
        parts[0] === "vacanationalrental" ||
        (parts[0] === "home" && parts[1] === "vacanationalrental")
    ) {
        const slug = parts[0] === "vacanationalrental" ? parts[1] || "" : parts[2] || "";
        return { property_type: "vacation_rental", property_slug: slug, isDetailPage: Boolean(slug) };
    }
    if (parts[0] === "home" && parts[1] === "hostels") {
        const slug = parts[2] || "";
        return { property_type: "hostel", property_slug: slug, isDetailPage: Boolean(slug) };
    }
    return { property_type: "general", property_slug: "", isDetailPage: false };
}

export default function VisitorActivityTracker() {
    const pathname = usePathname() || "/";
    const scrollMilestonesRef = useRef<Set<number>>(new Set());

    // 1. Disable browser right-click context menu ("Inspect" popup) & DevTools shortcuts
    useEffect(() => {
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!e || typeof e.key !== "string") return;
            if (
                e.key === "F12" ||
                ((e.ctrlKey || e.metaKey) && e.shiftKey && ["I", "i", "J", "j", "C", "c"].includes(e.key)) ||
                ((e.ctrlKey || e.metaKey) && (e.key === "u" || e.key === "U"))
            ) {
                e.preventDefault();
            }
        };

        document.addEventListener("contextmenu", handleContextMenu);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("contextmenu", handleContextMenu);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    // 2. Log page_view / property_view on navigation
    useEffect(() => {
        scrollMilestonesRef.current = new Set();
        const ctx = inferRouteContext(pathname);
        logVisitorActivity({
            event_type: ctx.isDetailPage ? "property_view" : "page_view",
            property_type: ctx.property_type,
            property_slug: ctx.property_slug,
        });
    }, [pathname]);

    // 3. Log every meaningful click (Reserve, Check Availability, cards, buttons, links)
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;

            const interactive = target.closest("button, a, [role='button'], [data-track]") as HTMLElement | null;
            const el = interactive || target;
            const rawText = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "")
                .replace(/\s+/g, " ")
                .trim();
            if (!rawText && !interactive) return;

            const ctx = inferRouteContext(window.location.pathname);
            const href = el.tagName === "A" ? (el as HTMLAnchorElement).getAttribute("href") || "" : "";

            logVisitorActivity({
                event_type: "click",
                property_type: ctx.property_type,
                property_slug: ctx.property_slug,
                metadata: {
                    label: rawText.slice(0, 120),
                    tag: el.tagName.toLowerCase(),
                    href,
                },
            });
        };

        document.addEventListener("click", handleClick, true);
        return () => {
            document.removeEventListener("click", handleClick, true);
        };
    }, []);

    // 4. Log scroll depth milestones (25%, 50%, 75%, 100%)
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | null = null;

        const handleScroll = () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => {
                const doc = document.documentElement;
                const scrollable = doc.scrollHeight - window.innerHeight;
                if (scrollable <= 0) return;
                const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100));
                const milestones = [25, 50, 75, 100];
                const reached = milestones.filter(
                    (m) => pct >= m && !scrollMilestonesRef.current.has(m)
                );
                if (reached.length === 0) return;
                const highest = reached[reached.length - 1];
                reached.forEach((m) => scrollMilestonesRef.current.add(m));

                const ctx = inferRouteContext(window.location.pathname);
                logVisitorActivity({
                    event_type: "scroll",
                    property_type: ctx.property_type,
                    property_slug: ctx.property_slug,
                    metadata: { scroll_percent: highest },
                });
            }, 350);
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            if (timer) clearTimeout(timer);
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    return null;
}
