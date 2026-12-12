import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DashboardSidebar from "@/components/hostelowner/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/hostelowner/dashboard/dashboard-header";
import HotelFinancialsOverview from "@/components/hostelowner/financials/hotelfinancials/hotel-financials-overview";
import VacationFinancialsOverview from "@/components/hostelowner/financials/vacarentalsfinanicals/vacation-financials-overview";
import type { FinancialStreamParam } from "@/services/financialsservices/financials.service";

const STREAM_MAP: Record<string, FinancialStreamParam> = {
    hotels: "hotel",
    hotel: "hotel",
    vacation: "vacation_rental",
    "vacation-rentals": "vacation_rental",
    vacationrental: "vacation_rental",
};

const STREAM_TITLES: Record<FinancialStreamParam, string> = {
    hotel: "Hotel Financials",
    vacation_rental: "Vacation Financials",
};

interface Props {
    readonly params: Promise<{ stream: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { stream } = await params;
    const resolved = STREAM_MAP[stream.toLowerCase()];
    const title = resolved ? STREAM_TITLES[resolved] : "Financials";
    return {
        title: `${title} | Owner Panel`,
        description: "Manage property revenue, payouts, GST invoices, and expense ledgers.",
    };
}

export default async function FinancialsStreamPage({ params }: Props) {
    const { stream } = await params;
    const resolved = STREAM_MAP[stream.toLowerCase()];

    if (!resolved) {
        notFound();
    }

    return (
        <div className="flex min-h-screen bg-muted/30">
            <DashboardSidebar />
            <main className="flex-1 p-3.5 sm:p-6 space-y-4 sm:space-y-6 pb-24 md:pb-6 min-w-0">
                <DashboardHeader />
                <div className="flex-1 max-w-[1400px] w-full mx-auto">
                    <Suspense fallback={null}>
                        {resolved === "hotel" ? (
                            <HotelFinancialsOverview />
                        ) : (
                            <VacationFinancialsOverview />
                        )}
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
