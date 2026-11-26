import { redirect } from "next/navigation";

interface Props {
    readonly searchParams: Promise<{ tab?: string }>;
}

export default async function LegacyVacationRentalBookingPage({ searchParams }: Props) {
    const { tab } = await searchParams;
    if (tab === "bookings" || tab === "booking") {
        redirect("/vacationrental/bookings");
    }
    if (tab === "rooms" || tab === "room") {
        redirect("/vacationrental/rooms");
    }
    redirect("/vacationrental/properties");
}
