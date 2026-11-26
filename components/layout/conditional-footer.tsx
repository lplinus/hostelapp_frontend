"use client";

import { usePathname } from "next/navigation";
import Footer from "./footer";

export default function ConditionalFooter() {
    const pathname = usePathname();

    // If we are on these dashboard-related routes, don't show the footer
    const isDashboardRoute =
        // pathname === "/" ||
        pathname === "/dashboard" ||
        pathname.startsWith("/dashboard/") ||
        pathname === "/profile" ||
        pathname.startsWith("/profile/") ||
        pathname === "/hostel" ||
        pathname.startsWith("/hostel/") ||
        pathname === "/hotel" ||
        pathname.startsWith("/hotel/") ||
        pathname === "/rooms" ||
        pathname.startsWith("/rooms/") ||
        pathname === "/bookings" ||
        pathname.startsWith("/bookings/") ||
        pathname === "/hotelbooking" ||
        pathname.startsWith("/hotelbooking/") ||
        pathname === "/vacanrentalbooking" ||
        pathname.startsWith("/vacanrentalbooking/") ||
        pathname === "/vacationrental" ||
        pathname.startsWith("/vacationrental/") ||
        pathname === "/vacationbooking" ||
        pathname.startsWith("/vacationbooking/") ||
        pathname === "/subscription" ||
        pathname.startsWith("/subscription/") ||
        pathname === "/settings" ||
        pathname.startsWith("/settings/") ||
        pathname === "/ratingreview" ||
        pathname.startsWith("/ratingreview/") ||
        pathname === "/adsense" ||
        pathname.startsWith("/adsense/") ||
        pathname === "/financials" ||
        pathname.startsWith("/financials/") ||
        pathname === "/Aiassitance" ||
        pathname.startsWith("/Aiassitance/") ||
        pathname === "/mydocuements" ||
        pathname.startsWith("/mydocuements/") ||
        pathname === "/notification" ||
        pathname.startsWith("/notification/") ||
        pathname === "/help&support" ||
        pathname.startsWith("/help&support/") ||
        pathname === "/operations" ||
        pathname.startsWith("/operations/") ||
        pathname.startsWith("/vendordashboard") ||
        pathname.startsWith("/usermarketplace") ||
        pathname === "/login" ||
        pathname === "/register" ||
        pathname === "/verify-email" ||
        pathname === "/home/guestprofile" ||
        pathname.startsWith("/home/guestprofile");

    if (isDashboardRoute) {
        return null;
    }

    return <Footer />;
}
