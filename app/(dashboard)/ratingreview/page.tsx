import type { Metadata } from "next";
import { Suspense } from "react";
import DashboardSidebar from "@/components/hostelowner/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/hostelowner/dashboard/dashboard-header";
import OwnerRatingReviewList from "@/components/hostelowner/ratingreview/OwnerRatingReviewList";

export const metadata: Metadata = {
    title: "My Ratings | Owner Panel",
    description: "Monitor and analyze verified guest reviews and ratings for your hotels and vacation rentals.",
};

export default function OwnerRatingReviewPage() {
    return (
        <div className="flex min-h-screen bg-[#EDE8DF]/40">
            <DashboardSidebar />
            <main className="flex-1 p-3 sm:p-4 md:p-5 space-y-3.5 sm:space-y-4 md:space-y-4.5 pb-24 md:pb-6 min-w-0">
                <DashboardHeader />
                <div className="flex-1 max-w-[1360px] w-full mx-auto space-y-3.5 sm:space-y-4 md:space-y-4.5">
                    <Suspense fallback={null}>
                        <OwnerRatingReviewList />
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
