"use client";

import type { FinancialStreamParam } from "@/services/financialsservices/financials.service";
import HotelFinancialsOverview from "./hotelfinancials/hotel-financials-overview";
import VacationFinancialsOverview from "./vacarentalsfinanicals/vacation-financials-overview";

export default function FinancialsOverview({ stream = "hotel" }: { stream?: FinancialStreamParam }) {
    return stream === "vacation_rental" ? (
        <VacationFinancialsOverview />
    ) : (
        <HotelFinancialsOverview />
    );
}
