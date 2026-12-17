"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CustomStarIcon, CustomLightningBoltIcon, CustomPetIcon } from "@/components/ui/custom-icons";
import {
    MapPin,
    Sparkles,
    CheckCircle2,
    Clock,
    Users,
    Bed,
    Bath,
    Palmtree,
    Wifi,
    ShieldCheck,
    Coffee,
    ArrowLeft,
    Share2,
    Heart,
    ChevronRight,
    Zap,
    Calendar,
    PawPrint,
    Check,
    AlertCircle,
    XCircle,
    Home,
    Building,
    FileText,
    Receipt,
    Loader2,
    Grid
} from "lucide-react";
import type { VacationRental, VacationRentalBooking } from "@/types/vacationrental.types";
import { createVacationRentalBooking, checkVacationRentalAvailability, getVacationRentalBySlug } from "@/services/vacanatinalrentalservices/vacationrental.service";
import { isExternalImage } from "@/lib/utils";
import { toast } from "sonner";
import { VacationRentalBookingModal } from "./VacationRentalBookingModal";
import { VacationRentalMobileBookingBar } from "./VacationRentalMobileBookingBar";
import dynamic from "next/dynamic";

const PropertyMap = dynamic(
    () => import("@/components/localmaps/PropertyMap"),
    {
        ssr: false,
        loading: () => (
            <div className="w-full h-[320px] rounded-2xl bg-slate-100 animate-pulse flex flex-col items-center justify-center gap-2 border border-slate-200">
                <MapPin className="w-6 h-6 text-slate-400 animate-bounce" />
                <span className="text-xs font-semibold text-slate-500">Loading Map...</span>
            </div>
        ),
    }
);

function formatTime(timeStr?: string): string {
    if (!timeStr) return "";
    try {
        const [hPart, mPart] = timeStr.split(":");
        const h = parseInt(hPart, 10);
        if (isNaN(h)) return timeStr;
        const m = mPart ? mPart.slice(0, 2) : "00";
        const ampm = h >= 12 ? "PM" : "AM";
        const formattedHour = h % 12 === 0 ? 12 : h % 12;
        return `${formattedHour}:${m} ${ampm}`;
    } catch {
        return timeStr;
    }
}
import { loadRazorpayScript } from "@/lib/razorpay";
import { validateIndianMobile } from "@/lib/validation";
import { EmailOtpModal } from "@/components/home/booking/steps/EmailOtpModal";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { getUserProfile } from "@/services/user.service";
import VacationRentalRatings from "../vacanationalreviews/VacationRentalRatings";
import VacationRentalReviews from "../vacanationalreviews/VacationRentalReviews";
import SimilarVacationRentals from "./SimilarVacationRentals";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface VacationRentalDetailClientProps {
    readonly rental: VacationRental;
}

export default function VacationRentalDetailClient({ rental: initialRental }: VacationRentalDetailClientProps) {
    const router = useRouter();
    const { data: rental = initialRental } = useQuery({
        queryKey: ["publicVacationRentalDetail", initialRental.slug],
        queryFn: () => getVacationRentalBySlug(initialRental.slug),
        initialData: initialRental,
        refetchOnWindowFocus: true,
        refetchOnMount: "always",
        refetchInterval: 5000,
        staleTime: 0,
    });

    // Booking Widget States
    const [checkInDate, setCheckInDate] = useState<string>(() => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toISOString().split("T")[0];
    });
    const [checkOutDate, setCheckOutDate] = useState<string>(() => {
        const next = new Date();
        next.setDate(next.getDate() + 3);
        return next.toISOString().split("T")[0];
    });
    const [checkInTime, setCheckInTime] = useState<string>("");
    const [checkOutTime, setCheckOutTime] = useState<string>("");

    const [adults, setAdults] = useState<number>(2);
    const [children, setChildren] = useState<number>(0);
    const [infants, setInfants] = useState<number>(0);
    const [pets, setPets] = useState<number>(0);

    const [isSaved, setIsSaved] = useState(false);
    const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
    const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);

    // Reservation Checkout Modal States
    const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    const [guestName, setGuestName] = useState("");
    const [guestEmail, setGuestEmail] = useState("");
    const [guestMobile, setGuestMobile] = useState("");
    const [specialRequests, setSpecialRequests] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<"online" | "on_arrival">("online");
    const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
    const [confirmedBooking, setConfirmedBooking] = useState<VacationRentalBooking | null>(null);

    const { user } = useAuth();
    const { data: profile } = useQuery({
        queryKey: ["userProfile"],
        queryFn: getUserProfile,
        enabled: !!user,
    });
    const [showEmailOtpModal, setShowEmailOtpModal] = useState(false);
    const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

    const isEmailVerified = Boolean(
        (profile?.is_email_verified && profile?.email?.toLowerCase() === guestEmail.trim().toLowerCase()) ||
        (verifiedEmail && verifiedEmail.toLowerCase() === guestEmail.trim().toLowerCase())
    );

    // Images
    const images = rental.images && rental.images.length > 0 ? rental.images : [];
    const primaryImg = images.find((img) => img.is_primary) || images[0];

    // Ratings
    const rating = parseFloat(rental.rating_avg || "4.95");
    const reviewCount = rental.rating_count || 18;

    // Nights Calculation
    const numberOfNights = useMemo(() => {
        if (!checkInDate || !checkOutDate) return 1;
        const d1 = new Date(checkInDate);
        const d2 = new Date(checkOutDate);
        const diffTime = d2.getTime() - d1.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(1, diffDays);
    }, [checkInDate, checkOutDate]);

    // Live Dynamic Pricing Engine
    const pricingCalculation = useMemo(() => {
        const baseRate = parseFloat(rental.dynamic_price_per_night || rental.price_per_night || "0");
        const activeWeekend = rental.dynamic_weekend_price_per_night || rental.weekend_price_per_night;
        const weekendRate = activeWeekend
            ? parseFloat(activeWeekend)
            : baseRate;
        const cleaningFee = parseFloat(rental.cleaning_fee || "0");

        // Calculate nights with Friday/Saturday weekend surge
        let staySubtotal = 0;
        const curr = new Date(checkInDate);
        for (let i = 0; i < numberOfNights; i++) {
            const dayOfWeek = curr.getDay(); // 0 is Sunday, 5 is Friday, 6 is Saturday
            if (dayOfWeek === 5 || dayOfWeek === 6) {
                staySubtotal += weekendRate;
            } else {
                staySubtotal += baseRate;
            }
            curr.setDate(curr.getDate() + 1);
        }

        // Stay discounts
        let discount = 0;
        if (numberOfNights >= 28 && rental.monthly_discount_percentage > 0) {
            discount = (staySubtotal * rental.monthly_discount_percentage) / 100;
        } else if (numberOfNights >= 7 && rental.weekly_discount_percentage > 0) {
            discount = (staySubtotal * rental.weekly_discount_percentage) / 100;
        }

        const discountedSubtotal = Math.max(0, staySubtotal - discount);
        const serviceFee = Math.round(discountedSubtotal * 0.05); // 5% platform fee
        const grandTotal = discountedSubtotal + cleaningFee + serviceFee;

        return {
            baseRate,
            staySubtotal,
            discount,
            cleaningFee,
            serviceFee,
            grandTotal,
        };
    }, [rental, checkInDate, numberOfNights]);

    const handleShare = () => {
        if (typeof window !== "undefined") {
            navigator.clipboard.writeText(window.location.href);
            toast.success("Link copied to clipboard!");
        }
    };

    const handleOpenBookingModal = async () => {
        if (!checkInDate || !checkOutDate) {
            toast.error("Please select valid check-in and check-out dates.");
            return;
        }

        if (numberOfNights < 1 || checkInDate >= checkOutDate) {
            toast.error("Check-out date must be strictly after check-in date. Minimum stay is 1 night.");
            return;
        }

        const totalGuests = adults + children;
        if (totalGuests > rental.max_guests) {
            toast.error(`Headcount exceeds property limit of ${rental.max_guests} guests.`);
            return;
        }
        if (pets > 0 && !rental.allows_pets) {
            toast.error("Pets are not permitted at this property.");
            return;
        }

        setIsCheckingAvailability(true);
        const startTime = Date.now();
        const MIN_WAIT_MS = 2000;

        try {
            const res = await checkVacationRentalAvailability({
                rental_id: rental.id,
                check_in_date: checkInDate,
                check_out_date: checkOutDate,
                guest_email: guestEmail.trim() || user?.email || undefined,
                mobile_number: guestMobile.trim() || user?.phone || undefined,
            });

            const elapsed = Date.now() - startTime;
            if (elapsed < MIN_WAIT_MS) {
                await new Promise((resolve) => setTimeout(resolve, MIN_WAIT_MS - elapsed));
            }

            if (!res.available) {
                toast.error(res.message || "These dates are unavailable or booked. Please select different dates.");
                return;
            }

            toast.success(res.message || "Property available! Proceeding to booking...");
            setConfirmedBooking(null);
            setIsBookingModalOpen(true);
        } catch (error: any) {
            const elapsed = Date.now() - startTime;
            if (elapsed < MIN_WAIT_MS) {
                await new Promise((resolve) => setTimeout(resolve, MIN_WAIT_MS - elapsed));
            }
            const errMsg =
                error?.message ||
                error?.error ||
                error?.response?.data?.error ||
                error?.response?.data?.detail ||
                "Failed to verify availability. Please try again.";
            toast.error(errMsg);
            return;
        } finally {
            setIsCheckingAvailability(false);
        }
    };

    const executeConfirmedBooking = async (cleanedGuestEmail: string, cleanedMobile: string) => {
        const proceedBookingSubmission = async (razorpayPaymentId?: string) => {
            setIsSubmittingBooking(true);
            try {
                const timePreferences = [
                    checkInTime ? `Est. Arrival: ${checkInTime}` : "",
                    checkOutTime ? `Est. Departure: ${checkOutTime}` : "",
                ].filter(Boolean).join(", ");

                const combinedRequests = [
                    timePreferences ? `[Timing: ${timePreferences}]` : "",
                    specialRequests.trim(),
                    razorpayPaymentId ? `[Razorpay ID: ${razorpayPaymentId}]` : "",
                ].filter(Boolean).join(" ");

                const booking = await createVacationRentalBooking({
                    rental_id: rental.id,
                    check_in_date: checkInDate,
                    check_out_date: checkOutDate,
                    guest_name: guestName.trim(),
                    guest_email: cleanedGuestEmail,
                    mobile_number: cleanedMobile,
                    adults,
                    children,
                    infants,
                    pets,
                    special_requests: combinedRequests,
                    payment_method: paymentMethod,
                });

                setConfirmedBooking(booking);
                toast.success("Reservation confirmed successfully!", {
                    description: `Confirmation #${booking.booking_reference}`,
                });
            } catch (err: any) {
                const errorData = err?.response?.data || err?.errors;
                let errorMsg =
                    err?.message ||
                    errorData?.detail ||
                    errorData?.non_field_errors?.[0] ||
                    errorData?.check_in_date ||
                    errorData?.adults ||
                    errorData?.error;

                if (!errorMsg && errorData && typeof errorData === "object") {
                    const firstVal = Object.values(errorData)[0];
                    if (Array.isArray(firstVal)) {
                        errorMsg = firstVal[0];
                    } else if (typeof firstVal === "string") {
                        errorMsg = firstVal;
                    }
                }

                toast.error(errorMsg || "Failed to complete reservation. Please review dates and details.");
            } finally {
                setIsSubmittingBooking(false);
            }
        };

        if (paymentMethod === "online") {
            setIsSubmittingBooking(true);
            try {
                const isLoaded = await loadRazorpayScript();
                if (!isLoaded || typeof (window as any).Razorpay === "undefined") {
                    toast.error("Unable to load Razorpay payment gateway. Please check your internet connection.");
                    setIsSubmittingBooking(false);
                    return;
                }

                const options = {
                    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_SRVXPRrskTPpW6",
                    amount: Math.round(pricingCalculation.grandTotal * 100), // paise
                    currency: "INR",
                    name: "Hostel In Rentals",
                    description: `Reservation for ${rental.title}`,
                    handler: async function (response: any) {
                        toast.success("Online payment successful!");
                        await proceedBookingSubmission(response.razorpay_payment_id);
                    },
                    modal: {
                        ondismiss: function () {
                            setIsSubmittingBooking(false);
                            toast.info("Payment window closed.");
                        }
                    },
                    prefill: {
                        name: guestName.trim(),
                        email: cleanedGuestEmail,
                        contact: cleanedMobile
                    },
                    theme: {
                        color: "#312E81"
                    }
                };

                const rzp = new (window as any).Razorpay(options);
                rzp.on("payment.failed", function (response: any) {
                    toast.error(response.error?.description || "Payment failed.");
                    setIsSubmittingBooking(false);
                });
                rzp.open();
            } catch (e: any) {
                toast.error(e.message || "Failed to initiate Razorpay checkout.");
                setIsSubmittingBooking(false);
            }
        } else {
            // Pay on arrival
            await proceedBookingSubmission();
        }
    };

    const handleConfirmBooking = async () => {
        if (!guestName.trim() || guestName.trim().length < 3) {
            toast.error("Please enter a valid guest full name (at least 3 characters).");
            return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!guestEmail.trim() || !emailRegex.test(guestEmail.trim())) {
            toast.error("Please enter a valid email address.");
            return;
        }
        const phoneValidation = validateIndianMobile(guestMobile);
        if (!phoneValidation.isValid) {
            toast.error(phoneValidation.error || "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.");
            return;
        }

        const cleanEmail = guestEmail.trim().toLowerCase();
        const cleanMobile = phoneValidation.cleanNumber || guestMobile.trim();

        if (!isEmailVerified) {
            setShowEmailOtpModal(true);
            return;
        }

        await executeConfirmedBooking(cleanEmail, cleanMobile);
    };

    return (
        <div className="min-h-screen bg-slate-50/70 pb-24 font-sans text-slate-800">
            {/* 1. TOP BREADCRUMB & ACTION ROW */}
            <div className="sticky top-16 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between text-xs font-medium text-slate-500">
                    <div className="flex items-center gap-1.5 overflow-hidden">
                        <Link href="/home" className="hover:text-slate-900 shrink-0">Home</Link>
                        <ChevronRight size={13} className="text-slate-400 shrink-0" />
                        <Link href="/vacanationalrental" className="hover:text-slate-900 shrink-0">Vacation Rentals</Link>
                        {rental.city_name && (
                            <>
                                <ChevronRight size={13} className="text-slate-400 shrink-0" />
                                <span className="hover:text-slate-900 shrink-0">{rental.city_name}</span>
                            </>
                        )}
                        <ChevronRight size={13} className="text-slate-400 shrink-0" />
                        <span className="text-slate-900 font-semibold truncate">{rental.title}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-4">
                        <button
                            onClick={handleShare}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold shadow-2xs"
                        >
                            <Share2 size={13} />
                            Share
                        </button>
                        <button
                            onClick={() => {
                                setIsSaved(!isSaved);
                                toast.success(isSaved ? "Removed from Wishlist" : "Saved to Wishlist!");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold shadow-2xs"
                        >
                            <Heart size={13} className={isSaved ? "fill-rose-500 text-rose-500" : ""} />
                            {isSaved ? "Saved" : "Save"}
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. TITLE & LOCATION HEADER (Name & Location Only Above Image) */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-4">
                <div className="space-y-1.5">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight leading-snug">
                        {rental.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-700 font-semibold flex items-center gap-1.5">
                        <MapPin size={15} className="text-[#312E81] shrink-0" />
                        <span>
                            {rental.address ? `${rental.address}, ` : ""}
                            {rental.city_name || "India"}
                        </span>
                    </p>
                </div>
            </div>

            {/* 3. PHOTO GALLERY GRID - UNIFIED 420PX LUXURY SCALE MATCHING HOTELS & HOSTELS */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
                <div className="relative grid grid-cols-1 md:grid-cols-12 gap-3 h-auto md:h-[420px] rounded-2xl overflow-hidden bg-slate-100">
                    {/* Main Hero Photo (Left) */}
                    <div
                        onClick={() => {
                            setActiveGalleryIndex(0);
                            setIsGalleryModalOpen(true);
                        }}
                        className={`${images.length === 1
                            ? "md:col-span-12"
                            : images.length === 2
                                ? "md:col-span-6"
                                : "md:col-span-8"
                            } relative h-72 md:h-full bg-slate-200 overflow-hidden cursor-pointer group`}
                    >
                        {primaryImg?.image ? (
                            <Image
                                src={primaryImg.image}
                                alt={primaryImg.caption || rental.title}
                                fill
                                priority
                                sizes="(max-width: 768px) 100vw, 66vw"
                                className="object-cover object-center"
                                unoptimized={isExternalImage(primaryImg.image)}
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                                <Palmtree size={32} />
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                    </div>

                    {/* Supporting Photos (Right) */}
                    {images.length === 2 ? (
                        <div
                            onClick={() => {
                                setActiveGalleryIndex(1);
                                setIsGalleryModalOpen(true);
                            }}
                            className="hidden md:block md:col-span-6 relative h-full bg-slate-200 overflow-hidden cursor-pointer group"
                        >
                            <Image
                                src={images[1].image}
                                alt={images[1].caption || `${rental.title} Photo 2`}
                                fill
                                sizes="50vw"
                                className="object-cover object-center"
                                unoptimized={isExternalImage(images[1].image)}
                            />
                            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                        </div>
                    ) : images.length > 2 ? (
                        <div className="hidden md:grid md:col-span-4 grid-cols-2 gap-3 h-full">
                            {Array.from({ length: 4 }).map((_, idx) => {
                                const currentImg = images[idx + 1] || images[idx % (images.length - 1) + 1] || images[0];
                                return (
                                    <div
                                        key={idx}
                                        onClick={() => {
                                            setActiveGalleryIndex(images[idx + 1] ? idx + 1 : 0);
                                            setIsGalleryModalOpen(true);
                                        }}
                                        className="relative h-[202px] bg-slate-200 overflow-hidden cursor-pointer group"
                                    >
                                        {currentImg?.image ? (
                                            <Image
                                                src={currentImg.image}
                                                alt={currentImg.caption || `${rental.title} Photo ${idx + 2}`}
                                                fill
                                                sizes="25vw"
                                                className="object-cover object-center"
                                                unoptimized={isExternalImage(currentImg.image)}
                                            />
                                        ) : (
                                            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 text-[11px] p-2 text-center">
                                                <span>Property View</span>
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                                    </div>
                                );
                            })}
                        </div>
                    ) : null}

                    {/* "Show All Photos" Button */}
                    {images.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setIsGalleryModalOpen(true)}
                            className="absolute bottom-4 right-4 px-3.5 py-2 rounded-md bg-white/95 hover:bg-white text-slate-900 text-xs font-bold shadow-lg border border-slate-200/90 backdrop-blur-md flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer z-10"
                        >
                            <Grid size={13} className="text-slate-800 shrink-0" />
                            <span>Show all {images.length} photos</span>
                        </button>
                    )}
                </div>
            </div>

            {/* 4. PROPERTY OVERVIEW & RATING BAR (Moved Below Photo Gallery) */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-md border border-slate-200/90 shadow-2xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-sm text-[10px] font-bold tracking-wider uppercase bg-slate-100 text-slate-800 border border-slate-200/90 shadow-2xs">
                            {rental.category_display || rental.category || "Entire Place"}
                        </span>
                        {rental.is_superhost && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-sm text-[10px] font-bold tracking-wider uppercase bg-amber-50 text-amber-900 border border-amber-300/80 shadow-2xs">
                                Superhost
                            </span>
                        )}
                        {rental.instant_book && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-bold tracking-wider uppercase bg-amber-50 text-amber-900 border border-amber-300/80 shadow-2xs">
                                <CustomLightningBoltIcon className="w-3.5 h-3.5 shrink-0" fill="#070707" />
                                Instant Book
                            </span>
                        )}
                        {rental.allows_pets && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-bold tracking-wider uppercase bg-emerald-50 text-emerald-800 border border-emerald-200/70 shadow-2xs">
                                <CustomPetIcon className="w-3.5 h-3.5 shrink-0" stroke="#070707" />
                                Pet-Friendly
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1 rounded-md shadow-2xs">
                            <CustomStarIcon className="w-4 h-4 shrink-0" fill="#070707" />
                            <span className="font-bold text-slate-950 text-sm">
                                {rating.toFixed(2)}
                            </span>
                            <span className="text-slate-600 text-xs font-medium">({reviewCount} reviews)</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 5. MAIN TWO-COLUMN BODY */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 xl:gap-10 items-start">
                    {/* LEFT COLUMN: Property Highlights, Host, Description, Specs & Rules */}
                    <div className="min-w-0 space-y-10">
                        {/* Host Overview */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h2 className="text-xl font-bold text-slate-950 tracking-tight">
                                            Entire {rental.category_display || "Home"} hosted by {rental.host_name || "Superhost"}
                                        </h2>
                                        {rental.is_active === false ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                                <XCircle size={12} className="text-rose-600" />
                                                Currently Unavailable
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                                <CheckCircle2 size={12} className="text-emerald-600" />
                                                Available
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-700 mt-0.5 font-medium">
                                        {rental.max_guests} guests • {rental.bedrooms} bedrooms • {rental.beds} beds • {rental.bathrooms} baths
                                    </p>
                                </div>
                                <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#312E81] flex items-center justify-center font-bold text-sm shrink-0">
                                    {(rental.host_name || "H").charAt(0).toUpperCase()}
                                </div>
                            </div>

                            {/* Property Highlights */}
                            <div className="space-y-3 pt-1 text-xs">
                                <div className="flex items-start gap-3">
                                    <Zap className="w-5 h-5 text-[#312E81] shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold text-slate-950">
                                            {rental.instant_book ? "Instant Bookable Stay" : "Host Approved Stay"}
                                        </p>
                                        <p className="text-slate-700 font-normal">
                                            {rental.instant_book
                                                ? "Reserve immediately without waiting for host confirmation."
                                                : "Host typically confirms reservations within 2 hours."}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <ShieldCheck className="w-5 h-5 text-[#312E81] shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold text-slate-950">100% Verified Property</p>
                                        <p className="text-slate-700 font-normal">
                                            This property has been physically inspected for cleanliness and safety specs.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <FileText className="w-5 h-5 text-[#312E81] shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold text-slate-950">
                                            Cancellation: {rental.cancellation_policy_display || "Flexible"}
                                        </p>
                                        <p className="text-slate-700 font-normal">
                                            Full refund available up to standard policy timeframe before check-in.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="border-t border-slate-200/80 pt-8 space-y-3">
                            <h3 className="text-xl font-bold text-slate-950 tracking-tight">About this place</h3>
                            <p className="text-sm text-slate-800 leading-relaxed font-normal whitespace-pre-line">
                                {rental.description}
                            </p>
                        </div>

                        {/* Sleeping Arrangements / Rooms Section */}
                        <div className="border-t border-slate-200/80 pt-8 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-bold text-slate-950 tracking-tight">Where you'll sleep</h3>
                                {rental.is_active === false ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                                        <XCircle size={12} className="text-rose-600" />
                                        Units Currently Unavailable
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                        <CheckCircle2 size={12} className="text-emerald-600" />
                                        Available for Stays
                                    </span>
                                )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {Array.from({ length: rental.bedrooms }).map((_, i) => (
                                    <div
                                        key={i}
                                        className={`p-4 rounded-xl border transition-all space-y-2 ${rental.is_active === false
                                            ? "border-slate-200 bg-slate-100/70 opacity-60"
                                            : "border-slate-200 bg-slate-50/70"
                                            }`}
                                    >
                                        <Bed size={20} className={rental.is_active === false ? "text-slate-400" : "text-[#312E81]"} />
                                        <div>
                                            <p className="text-xs font-bold text-slate-950">Bedroom {i + 1}</p>
                                            <p className="text-[11px] text-slate-700 font-medium">1 King/Queen Bed</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Amenities Grid */}
                        <div className="border-t border-slate-200/80 pt-8 space-y-4">
                            <h3 className="text-xl font-bold text-slate-950 tracking-tight">What this place offers</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-800">
                                {rental.amenities_list && rental.amenities_list.length > 0 ? (
                                    rental.amenities_list.map((am) => (
                                        <div
                                            key={am.id}
                                            className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70"
                                        >
                                            <CheckCircle2 size={15} className="text-[#312E81] shrink-0" />
                                            <span className="font-semibold text-slate-900 truncate">{am.name}</span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-700 font-medium">Amenities catalog available on check-in.</p>
                                )}
                            </div>
                        </div>

                        {/* House Rules & Policies */}
                        <div className="border-t border-slate-200/80 pt-8 space-y-3">
                            <h3 className="text-xl font-bold text-slate-950 tracking-tight">House Rules &amp; Check-In</h3>
                            <div className="grid grid-cols-2 gap-3 text-xs text-slate-700">
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-700 block">Check-in</span>
                                    <span className="font-semibold text-slate-950">{rental.check_in_time || "15:00"}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-700 block">Check-out</span>
                                    <span className="font-semibold text-slate-950">{rental.check_out_time || "11:00"}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-700 block">Pets</span>
                                    <span className="font-semibold text-slate-950">
                                        {rental.allows_pets ? "Pets allowed 🐾" : "No pets allowed"}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-700 block">Smoking</span>
                                    <span className="font-semibold text-slate-950">
                                        {rental.allows_smoking ? "Smoking allowed" : "No smoking"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Location & Property Address (Directly below House Rules) */}
                        <div className="border-t border-slate-200/80 pt-8 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-bold text-slate-950 tracking-tight flex items-center gap-2">
                                    <MapPin size={18} className="text-[#312E81]" />
                                    Where you'll be
                                </h3>
                                {rental.city_name && (
                                    <span className="text-xs font-bold text-[#312E81] bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-lg">
                                        {rental.city_name}
                                    </span>
                                )}
                            </div>

                            {/* Interactive Local Map Component */}
                            <div className="rounded-2xl overflow-hidden shadow-sm border border-slate-200">
                                <PropertyMap
                                    initialCenter={
                                        rental.longitude && rental.latitude
                                            ? [Number(rental.longitude), Number(rental.latitude)]
                                            : undefined
                                    }
                                    propertyType="vacation_rental"
                                    propertyId={rental.id}
                                    title={rental.title}
                                    address={rental.address}
                                    height="340px"
                                />
                            </div>

                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-indigo-100/70 text-[#312E81] flex items-center justify-center shrink-0 mt-0.5">
                                        <MapPin size={16} />
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-xs font-bold text-slate-950 block">Property Address</span>
                                        <p className="text-xs text-slate-800 leading-relaxed font-medium">
                                            {rental.address}
                                            {rental.postal_code && <span className="font-bold text-slate-950"> - {rental.postal_code}</span>}
                                        </p>
                                        {rental.area_name && (
                                            <p className="text-[11px] text-slate-700 font-medium">
                                                Area: <span className="font-semibold text-slate-900">{rental.area_name}</span>
                                                {rental.city_name && <span> • City: <span className="font-semibold text-slate-900">{rental.city_name}</span></span>}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-2 flex flex-wrap gap-2">
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rental.title}, ${rental.address}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#312E81] hover:bg-[#1E1B4B] text-white text-xs font-bold shadow-xs transition-colors"
                                    >
                                        <MapPin size={13} />
                                        Get Directions on Google Maps
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* 1. Guest Ratings & Scores Overview */}
                        <VacationRentalRatings
                            ratingAvg={Number(rental.rating_avg) || 0}
                            ratingCount={rental.rating_count || 0}
                            rentalTitle={rental.title}
                        />

                        {/* 2. What Guests Say (Verified User Reviews) */}
                        <VacationRentalReviews
                            rentalId={rental.id}
                            rentalTitle={rental.title}
                            reviews={rental.reviews}
                            ratingAvg={Number(rental.rating_avg) || 0}
                            ratingCount={rental.rating_count || 0}
                        />
                    </div>

                    {/* RIGHT COLUMN: Sticky Reservation Folio Card (Compact 380px like Hostel) */}
                    <div className="lg:self-start lg:sticky lg:top-[120px] hidden lg:block z-20 w-full max-w-[380px] ml-auto">
                        <div className="bg-[#E5DFD4] rounded-2xl border border-[#D2CABC] shadow-xs p-6 space-y-4">
                            {/* Nightly Tariff Header */}
                            <div className="flex items-baseline justify-between border-b border-[#D2CABC] pb-4">
                                <div className="flex items-baseline gap-1">
                                    <span className="text-2xl font-bold text-[#1A1916] tracking-tight">
                                        ₹{parseFloat(rental.dynamic_price_per_night || rental.price_per_night || "0").toLocaleString("en-IN")}
                                    </span>
                                    <span className="text-xs text-[#686259] font-semibold">/ night</span>
                                </div>

                                <div className="flex items-center gap-1 text-xs font-bold text-[#1A1916]">
                                    <CustomStarIcon className="w-3.5 h-3.5 shrink-0" fill="#070707" />
                                    <span>{rating.toFixed(2)}</span>
                                    <span className="text-[#686259] font-medium">({reviewCount})</span>
                                </div>
                            </div>

                            {/* Booking Schedule Inputs */}
                            <div className="border border-[#D2CABC] rounded-xl overflow-hidden divide-y divide-[#D2CABC] text-xs bg-[#DBD5C8]/40">
                                <div className="grid grid-cols-2 divide-x divide-[#D2CABC]">
                                    <div className="p-3 bg-[#DBD5C8]/30">
                                        <label className="text-[10px] uppercase font-bold text-[#686259] block">
                                            Check-In
                                        </label>
                                        <input
                                            type="date"
                                            value={checkInDate}
                                            min={new Date().toISOString().split("T")[0]}
                                            onChange={(e) => {
                                                const newIn = e.target.value;
                                                if (!newIn) return;
                                                setCheckInDate(newIn);
                                                if (newIn && checkOutDate && newIn >= checkOutDate) {
                                                    const next = new Date(newIn);
                                                    next.setDate(next.getDate() + 1);
                                                    setCheckOutDate(next.toISOString().split("T")[0]);
                                                }
                                            }}
                                            className="w-full font-bold text-[#1A1916] bg-transparent focus:outline-none pt-0.5 cursor-pointer"
                                        />
                                    </div>
                                    <div className="p-3 bg-[#DBD5C8]/30">
                                        <label className="text-[10px] uppercase font-bold text-[#686259] block">
                                            Check-Out
                                        </label>
                                        <input
                                            type="date"
                                            value={checkOutDate}
                                            min={checkInDate}
                                            onChange={(e) => setCheckOutDate(e.target.value)}
                                            className="w-full font-bold text-[#1A1916] bg-transparent focus:outline-none pt-0.5 cursor-pointer"
                                        />
                                    </div>
                                </div>

                                {/* Headcount Selector */}
                                <div className="p-3 bg-[#DBD5C8]/30 space-y-2">
                                    <label className="text-[10px] uppercase font-bold text-[#686259] block">
                                        Guests Headcount
                                    </label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="flex items-center justify-between bg-[#E5DFD4] px-3 py-1.5 rounded-lg border border-[#D2CABC]">
                                            <span className="text-xs text-[#686259] font-medium">Adults:</span>
                                            <div className="flex items-center gap-2 font-bold text-[#1A1916]">
                                                <button
                                                    onClick={() => setAdults(Math.max(1, adults - 1))}
                                                    className="w-5 h-5 rounded-md bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center hover:bg-[#1F1E1B] hover:text-[#EDE8DF] font-bold transition-colors cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <span>{adults}</span>
                                                <button
                                                    onClick={() => setAdults(adults + 1)}
                                                    className="w-5 h-5 rounded-md bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center hover:bg-[#1F1E1B] hover:text-[#EDE8DF] font-bold transition-colors cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between bg-[#E5DFD4] px-3 py-1.5 rounded-lg border border-[#D2CABC]">
                                            <span className="text-xs text-[#686259] font-medium">Children:</span>
                                            <div className="flex items-center gap-2 font-bold text-[#1A1916]">
                                                <button
                                                    onClick={() => setChildren(Math.max(0, children - 1))}
                                                    className="w-5 h-5 rounded-md bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center hover:bg-[#1F1E1B] hover:text-[#EDE8DF] font-bold transition-colors cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <span>{children}</span>
                                                <button
                                                    onClick={() => setChildren(children + 1)}
                                                    className="w-5 h-5 rounded-md bg-[#DBD5C8] text-[#1F1E1B] flex items-center justify-center hover:bg-[#1F1E1B] hover:text-[#EDE8DF] font-bold transition-colors cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Itemized Airbnb Pricing Breakdown */}
                            <div className="space-y-2.5 text-xs text-[#686259] pt-2 border-t border-[#D2CABC]">
                                <div className="flex justify-between font-medium">
                                    <span className="text-[#686259]">
                                        ₹{pricingCalculation.baseRate.toLocaleString("en-IN")} × {numberOfNights} night{numberOfNights > 1 ? "s" : ""}
                                    </span>
                                    <span className="font-bold text-[#1A1916]">
                                        ₹{pricingCalculation.staySubtotal.toLocaleString("en-IN")}
                                    </span>
                                </div>

                                {pricingCalculation.discount > 0 && (
                                    <div className="flex justify-between text-[#1F1E1B] font-semibold">
                                        <span>Extended Stay Discount</span>
                                        <span>-₹{pricingCalculation.discount.toLocaleString("en-IN")}</span>
                                    </div>
                                )}

                                {pricingCalculation.cleaningFee > 0 && (
                                    <div className="flex justify-between font-medium">
                                        <span className="text-[#686259]">Cleaning fee</span>
                                        <span className="font-bold text-[#1A1916]">
                                            ₹{pricingCalculation.cleaningFee.toLocaleString("en-IN")}
                                        </span>
                                    </div>
                                )}

                                <div className="flex justify-between font-medium">
                                    <span className="text-[#686259]">Platform Service Fee (5%)</span>
                                    <span className="font-bold text-[#1A1916]">
                                        ₹{pricingCalculation.serviceFee.toLocaleString("en-IN")}
                                    </span>
                                </div>

                                <div className="pt-3 border-t border-[#D2CABC] flex justify-between items-baseline text-sm font-bold text-[#1A1916]">
                                    <span>Total Payable</span>
                                    <span className="text-xl tracking-tight font-extrabold text-[#1A1916]">
                                        ₹{pricingCalculation.grandTotal.toLocaleString("en-IN")}
                                    </span>
                                </div>
                            </div>

                            {/* CTA Action */}
                            <button
                                onClick={handleOpenBookingModal}
                                disabled={isCheckingAvailability || rental.is_active === false}
                                className="w-full h-12 rounded-sm bg-[#1F1E1B] hover:bg-[#34322D] text-[#EDE8DF] font-medium text-base shadow-xs active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-80 disabled:cursor-not-allowed tracking-normal"
                            >
                                {rental.is_active === false ? (
                                    <span>Property Currently Unavailable</span>
                                ) : isCheckingAvailability ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin text-[#EDE8DF]" />
                                        <span>Checking Availability...</span>
                                    </>
                                ) : (
                                    <span>Check Availability</span>
                                )}
                            </button>

                            <p className="text-[11px] text-center text-[#686259] font-medium leading-relaxed">
                                You won't be charged yet. Instant confirmation upon reservation.
                            </p>
                        </div>
                    </div>
                </div>

                {/* 4B. SIMILAR STAYS IN THIS CITY */}
                <SimilarVacationRentals rental={rental} />
            </div>

            {/* 5. RESERVATION CONFIRMATION & GUEST FOLIO MODAL (SEPARATE MODULAR COMPONENT) */}
            <VacationRentalBookingModal
                isOpen={isBookingModalOpen}
                onClose={() => {
                    setIsBookingModalOpen(false);
                    setConfirmedBooking(null);
                }}
                rental={rental}
                confirmedBooking={confirmedBooking}
                setConfirmedBooking={setConfirmedBooking}
                checkInDate={checkInDate}
                setCheckInDate={setCheckInDate}
                checkInTime={checkInTime}
                setCheckInTime={setCheckInTime}
                checkOutDate={checkOutDate}
                setCheckOutDate={setCheckOutDate}
                checkOutTime={checkOutTime}
                setCheckOutTime={setCheckOutTime}
                numberOfNights={numberOfNights}
                pricingCalculation={pricingCalculation}
                guestName={guestName}
                setGuestName={setGuestName}
                guestEmail={guestEmail}
                setGuestEmail={setGuestEmail}
                guestMobile={guestMobile}
                setGuestMobile={setGuestMobile}
                specialRequests={specialRequests}
                setSpecialRequests={setSpecialRequests}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                isSubmittingBooking={isSubmittingBooking}
                handleConfirmBooking={handleConfirmBooking}
                isEmailVerified={isEmailVerified}
            />

            <EmailOtpModal
                isOpen={showEmailOtpModal}
                onClose={() => setShowEmailOtpModal(false)}
                email={guestEmail.trim()}
                guestName={guestName.trim()}
                onVerified={() => {
                    const cleanEmail = guestEmail.trim().toLowerCase();
                    setVerifiedEmail(cleanEmail);
                    const phoneValidation = validateIndianMobile(guestMobile);
                    const cleanMobile = phoneValidation.cleanNumber || guestMobile.trim();
                    executeConfirmedBooking(cleanEmail, cleanMobile);
                }}
            />

            {/* 6. MOBILE STICKY BOTTOM BAR (RESERVE BUTTON & DATES DRAWER) */}
            <VacationRentalMobileBookingBar
                rental={rental}
                checkInDate={checkInDate}
                setCheckInDate={setCheckInDate}
                checkOutDate={checkOutDate}
                setCheckOutDate={setCheckOutDate}
                guestsCount={adults + children}
                setGuestsCount={(count) => {
                    setAdults(count);
                    setChildren(0);
                }}
                numberOfNights={numberOfNights}
                pricingCalculation={pricingCalculation}
                onOpenBookingModal={handleOpenBookingModal}
                isCheckingAvailability={isCheckingAvailability}
            />

            {/* 7. FULL-PAGE SEPARATED PHOTO GALLERY WITH BACK BUTTON */}
            {isGalleryModalOpen && (() => {
                const SPACE_ORDER = [
                    { value: "living_hall", label: "Living Hall" },
                    { value: "bedroom", label: "Bedroom" },
                    { value: "kitchen", label: "Kitchen" },
                    { value: "bathroom", label: "Bathroom" },
                    { value: "balcony_patio", label: "Balcony / Patio" },
                    { value: "pool_garden", label: "Pool / Garden" },
                    { value: "exterior", label: "Exterior" },
                    { value: "other", label: "Other Photos" },
                ];
                const sections = SPACE_ORDER
                    .map((sp) => ({
                        id: sp.value,
                        title: sp.label,
                        items: images.filter((img) => (img.space || "other") === sp.value),
                    }))
                    .filter((sec) => sec.items.length > 0);

                return (
                    <div className="fixed inset-0 z-50 bg-white overflow-y-auto animate-in fade-in duration-200">
                        {/* Sticky Full-Page Header with Back Button */}
                        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-slate-200">
                            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => setIsGalleryModalOpen(false)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-900 cursor-pointer shrink-0 transition-colors"
                                    >
                                        <ArrowLeft size={15} />
                                        <span>Back</span>
                                    </button>
                                    <h2 className="text-sm sm:text-base font-bold text-slate-950 truncate">
                                        {rental.title}
                                    </h2>
                                </div>
                                <span className="text-[11px] font-bold text-[#312E81] bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-md shrink-0">
                                    {images.length} {images.length === 1 ? "Photo" : "Photos"}
                                </span>
                            </div>

                            {sections.length > 1 && (
                                <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
                                    {sections.map((sec) => (
                                        <button
                                            key={sec.id}
                                            type="button"
                                            onClick={() => {
                                                document.getElementById(`rental-gallery-${sec.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                                            }}
                                            className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-[#312E81] hover:text-white text-slate-700 transition-colors shrink-0 cursor-pointer"
                                        >
                                            {sec.title} ({sec.items.length})
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Separated Non-Empty Space Sections */}
                        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
                            {sections.map((sec) => (
                                <section key={sec.id} id={`rental-gallery-${sec.id}`} className="space-y-4 scroll-mt-28">
                                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                        <h3 className="text-base sm:text-lg font-bold text-slate-950">
                                            {sec.title}
                                        </h3>
                                        <span className="text-xs font-semibold text-slate-500">
                                            {sec.items.length} {sec.items.length === 1 ? "photo" : "photos"}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                                        {sec.items.map((img, i) => (
                                            <div
                                                key={img.id || i}
                                                className="relative aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80 shadow-xs"
                                            >
                                                <Image
                                                    src={img.image}
                                                    alt={img.caption || `${sec.title} Photo ${i + 1}`}
                                                    fill
                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                    className="object-cover"
                                                    unoptimized={isExternalImage(img.image)}
                                                />
                                                {img.caption && (
                                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 text-white text-xs font-medium">
                                                        {img.caption}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
