import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DashboardSidebar from "@/components/hostelowner/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/hostelowner/dashboard/dashboard-header";
import HotelOwnerManagement from "@/components/hostelowner/hotel/hotel-management";
import type { TabType } from "@/components/hostelowner/hotel/hotel-management-types";

const TAB_MAP: Record<string, TabType> = {
    properties: "properties",
    property: "properties",
    rooms: "rooms",
    room: "rooms",
    bookings: "bookings",
    booking: "bookings",
};

const TAB_TITLES: Record<TabType, string> = {
    properties: "Hotel Properties",
    rooms: "Rooms & Units",
    bookings: "Hotel Bookings",
};

interface Props {
    readonly params: Promise<{ tab: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { tab } = await params;
    const resolvedTab = TAB_MAP[tab?.toLowerCase() ?? ""];
    const title = resolvedTab ? TAB_TITLES[resolvedTab] : "Hotels & Suites";
    return {
        title: `${title} | Owner Panel`,
        description: "Register and manage your hotels, room categories, tariffs, and inventory.",
    };
}

export default async function HotelTabDetailPage({ params }: Props) {
    const { tab } = await params;
    const resolvedTab = TAB_MAP[tab?.toLowerCase() ?? ""];

    if (!resolvedTab) {
        notFound();
    }

    return (
        <div className="flex min-h-screen bg-muted/30">
            <DashboardSidebar />
            <main className="flex-1 p-3.5 sm:p-6 space-y-4 sm:space-y-6 pb-24 md:pb-6 min-w-0">
                <DashboardHeader />
                <div className="flex-1 max-w-[1400px] w-full mx-auto">
                    <Suspense fallback={null}>
                        <HotelOwnerManagement initialTab={resolvedTab} />
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
