"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    getMyVacationRentals,
    getMyVacationRentalBookings,
    getHostedVacationRentalBookings,
    approveVacationRentalBooking,
    declineVacationRentalBooking,
    cancelVacationRentalBooking,
} from "@/services/vacanatinalrentalservices/vacationrental.service";
import type {
    VacationRentalBooking,
    VacationRentalBookingStatus,
} from "@/types/vacationrental.types";
import { useAuth } from "@/hooks/useAuth";
import { authApiClient } from "@/lib/api/auth-client";
import { tokenManager } from "@/lib/token";
import { toast } from "sonner";

export function useVacationDashboard(initialTab?: "properties" | "rooms" | "bookings") {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const isAuthenticated =
        !!user && tokenManager.getAuthFlag() === "authenticated";

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const tabParam = searchParams?.get("tab");

    const validTabs: Array<"properties" | "rooms" | "bookings"> = [
        "properties",
        "rooms",
        "bookings",
    ];

    const resolveTab = (p: string | null | undefined, currentPath?: string): "properties" | "rooms" | "bookings" => {
        if (initialTab && validTabs.includes(initialTab)) return initialTab;
        if (currentPath) {
            if (currentPath.includes("/vacationrental/rooms")) return "rooms";
            if (currentPath.includes("/vacationrental/bookings") || currentPath.includes("/vacationbooking")) return "bookings";
            if (currentPath.includes("/vacationrental/properties")) return "properties";
        }
        if (!p) return "properties";
        if (p === "bookings" || p === "booking") return "bookings";
        if (p === "rooms" || p === "room") return "rooms";
        return "properties";
    };

    /* ── Tab state ─────────────────────────────────────────────── */

    const [localTab, setLocalTab] = useState<
        "properties" | "rooms" | "bookings"
    >(resolveTab(tabParam, pathname));
    const [isSwitchingTab, setIsSwitchingTab] = useState(false);

    useEffect(() => {
        const target = resolveTab(tabParam, pathname);
        if (target !== localTab) {
            setIsSwitchingTab(true);
            setLocalTab(target);
            const timer = setTimeout(() => setIsSwitchingTab(false), 280);
            return () => clearTimeout(timer);
        }
    }, [tabParam, pathname, initialTab]);

    const handleTabChange = (
        newTab: "properties" | "rooms" | "bookings"
    ) => {
        if (newTab === localTab) return;
        setIsSwitchingTab(true);
        setLocalTab(newTab);
        router.replace(`/vacationrental/${newTab}`, {
            scroll: false,
        });
        setTimeout(() => {
            setIsSwitchingTab(false);
        }, 280);
    };

    /* ── Perspective state ─────────────────────────────────────── */

    const [perspective, setPerspective] = useState<"guest" | "host">("host");

    const handlePerspectiveChange = (newPerspective: "guest" | "host") => {
        setPerspective(newPerspective);
    };

    /* ── Filter / selection state ──────────────────────────────── */

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatus, setSelectedStatus] = useState<
        VacationRentalBookingStatus | "all"
    >("all");
    const [selectedBooking, setSelectedBooking] =
        useState<VacationRentalBooking | null>(null);

    /* ── Modal state ───────────────────────────────────────────── */

    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
    const [declineReason, setDeclineReason] = useState("");

    /* ── Queries ───────────────────────────────────────────────── */

    const {
        data: guestBookings = [],
        isLoading: isGuestLoading,
        isRefetching: isGuestRefetching,
        refetch: refetchGuest,
    } = useQuery({
        queryKey: [
            "vacationRentalBookings",
            "guest",
            user?.id,
            selectedStatus,
            searchQuery,
        ],
        queryFn: () =>
            getMyVacationRentalBookings({
                status:
                    selectedStatus === "all" ? undefined : selectedStatus,
                search: searchQuery.trim() || undefined,
            }),
        enabled:
            isAuthenticated && perspective === "guest" && !!user?.id,
        refetchInterval: isAuthenticated ? 6000 : false,
    });

    const {
        data: hostedBookings = [],
        isLoading: isHostLoading,
        isRefetching: isHostRefetching,
        refetch: refetchHost,
    } = useQuery({
        queryKey: [
            "vacationRentalBookings",
            "host",
            user?.id,
            selectedStatus,
            searchQuery,
        ],
        queryFn: () =>
            getHostedVacationRentalBookings({
                status:
                    selectedStatus === "all" ? undefined : selectedStatus,
                search: searchQuery.trim() || undefined,
            }),
        enabled:
            isAuthenticated && perspective === "host" && !!user?.id,
        refetchInterval: isAuthenticated ? 6000 : false,
    });

    const { data: myRentals = [] } = useQuery({
        queryKey: ["myVacationRentalsList", user?.id],
        queryFn: () => getMyVacationRentals(),
        enabled: isAuthenticated && !!user?.id,
    });

    // KPI Metrics directly queried from backend aggregation endpoint
    const { data: dashboardStats } = useQuery({
        queryKey: ["dashboardStats", user?.id],
        queryFn: () => authApiClient.get<any>("/api/dashboard/stats/"),
        enabled: isAuthenticated && !!user?.id,
        refetchInterval: isAuthenticated ? 6000 : false,
    });

    /* ── Derived values ────────────────────────────────────────── */

    const activeList =
        perspective === "guest" ? guestBookings : hostedBookings;
    const isLoading =
        perspective === "guest" ? isGuestLoading : isHostLoading;
    const isRefetching =
        perspective === "guest" ? isGuestRefetching : isHostRefetching;
    const refetch =
        perspective === "guest" ? refetchGuest : refetchHost;

    /* ── Mutations ─────────────────────────────────────────────── */

    const approveMutation = useMutation({
        mutationFn: (id: string) => approveVacationRentalBooking(id),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({
                queryKey: ["vacationRentalBookings"],
            });
            toast.success("Reservation approved!", {
                description: `Booking #${updated.booking_reference} confirmed & dates locked.`,
            });
            if (selectedBooking && selectedBooking.id === updated.id) {
                setSelectedBooking(updated);
            }
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.detail ||
                "Failed to approve reservation."
            );
        },
    });

    const declineMutation = useMutation({
        mutationFn: ({ id, reason }: { id: string; reason: string }) =>
            declineVacationRentalBooking(id, reason),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({
                queryKey: ["vacationRentalBookings"],
            });
            toast.success("Reservation declined", {
                description: `Booking #${updated.booking_reference} has been declined.`,
            });
            setIsDeclineModalOpen(false);
            setDeclineReason("");
            if (selectedBooking && selectedBooking.id === updated.id) {
                setSelectedBooking(updated);
            }
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.detail ||
                "Failed to decline reservation."
            );
        },
    });

    const cancelMutation = useMutation({
        mutationFn: ({ id, reason }: { id: string; reason: string }) =>
            cancelVacationRentalBooking(id, reason),
        onSuccess: (updated) => {
            queryClient.invalidateQueries({
                queryKey: ["vacationRentalBookings"],
            });
            toast.success("Reservation cancelled", {
                description: `Booking #${updated.booking_reference} has been cancelled.`,
            });
            setIsCancelModalOpen(false);
            setCancelReason("");
            if (selectedBooking && selectedBooking.id === updated.id) {
                setSelectedBooking(updated);
            }
        },
        onError: (err: any) => {
            toast.error(
                err?.response?.data?.detail ||
                "Failed to cancel reservation."
            );
        },
    });

    /* ── Backend filtered bookings ────────────────────────────── */

    const filteredBookings = activeList;

    /* ── KPI metrics directly from backend stats aggregation ───────── */
    const vrStream = dashboardStats?.streams?.vacation_rental;

    const totalCount = vrStream?.total ?? activeList.length;
    const upcomingCount = vrStream?.confirmed ?? activeList.filter(
        (b) => b.status === "confirmed"
    ).length;
    const pendingCount = activeList.filter(
        (b) => b.status === "pending_approval"
    ).length;
    const totalRevenueSum = vrStream?.revenue ?? activeList
        .filter((b) => b.status !== "cancelled" && b.status !== "declined")
        .reduce((sum, b) => sum + parseFloat(b.total_price || "0"), 0);

    /* ── Return everything ─────────────────────────────────────── */

    return {
        // Tab
        localTab,
        isSwitchingTab,
        handleTabChange,
        // Perspective
        perspective,
        handlePerspectiveChange,
        // Filter / selection
        searchQuery,
        setSearchQuery,
        selectedStatus,
        setSelectedStatus,
        selectedBooking,
        setSelectedBooking,
        // Modals
        isCancelModalOpen,
        setIsCancelModalOpen,
        cancelReason,
        setCancelReason,
        isDeclineModalOpen,
        setIsDeclineModalOpen,
        declineReason,
        setDeclineReason,
        // Lists
        myRentals,
        hostedBookings,
        activeList,
        filteredBookings,
        // Loading
        isLoading,
        isRefetching,
        refetch,
        // Mutations
        approveMutation,
        declineMutation,
        cancelMutation,
        // KPI
        totalCount,
        upcomingCount,
        pendingCount,
        totalRevenueSum,
    };
}
