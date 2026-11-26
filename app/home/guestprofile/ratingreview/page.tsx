import type { Metadata } from "next";
import { Suspense } from "react";
import GuestSidebar from "@/components/home/guestprofile/guest-sidebar";
import GuestRatingReviews from "@/components/home/guestprofile/ratingreviews/GuestRatingReviews";

export const metadata: Metadata = {
    title: "My Ratings | Guest Profile",
    description: "View and manage your verified ratings and reviews for hotels and vacation rentals.",
};

export default function GuestRatingReviewPage() {
    return (
        <div className="flex min-h-screen bg-muted/30">
            <Suspense fallback={null}>
                <GuestSidebar />
            </Suspense>
            <main className="flex-1 p-3 sm:p-5 lg:p-7 space-y-4 sm:space-y-6 pb-24 md:pb-8 min-w-0 overflow-x-hidden">
                <div className="w-full space-y-4 sm:space-y-6">
                    <Suspense fallback={null}>
                        <GuestRatingReviews />
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
