"use client";

import {
    Palmtree,
    BedDouble,
    Calendar,
    Home,
    Compass,
    RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import VacationRentalManagement from "@/components/hostelowner/vacationrental/vacation-rental-management";
import { useVacationDashboard } from "./dashboard-hooks";
import { DashboardTopTabs } from "./dashboard-top-tabs";
import { DashboardKpiCards } from "./dashboard-kpi-cards";
import { DashboardBookingTable } from "./dashboard-booking-table";
import { DashboardBookingDetailDialog } from "./dashboard-booking-detail-dialog";
import { DashboardCancelModal } from "./dashboard-cancel-modal";
import { DashboardDeclineModal } from "./dashboard-decline-modal";

interface VacationRentalDashboardProps {
    initialTab?: "properties" | "rooms" | "bookings";
}

export default function VacationRentalDashboard({ initialTab }: VacationRentalDashboardProps = {}) {
    const d = useVacationDashboard(initialTab);

    const topTabsNode = (
        <DashboardTopTabs
            localTab={d.localTab}
            handleTabChange={d.handleTabChange}
            myRentalsCount={d.myRentals.length}
            hostedBookingsCount={d.hostedBookings.length}
        />
    );

    return (
        <div className="space-y-5">
            {d.localTab === "properties" || d.localTab === "rooms" ? (
                <VacationRentalManagement
                    activeTab={d.localTab}
                    onTabChange={d.handleTabChange}
                    hideSubTabs={true}
                    topTabs={topTabsNode}
                    isSwitchingTab={d.isSwitchingTab}
                />
            ) : (
                <>
                    {/* Page Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 bg-card border border-border/80 rounded-lg p-4 sm:p-4.5 shadow-2xs">
                        <div className="space-y-0.5">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <Palmtree size={12} /><span>Vacation Rental Portfolio</span>
                            </div>
                            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                                Vacation Rental Bookings
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                Manage private villas, holiday homes, guest trips, and host approvals.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap">
                            <div className="flex items-center p-0.5 bg-muted rounded-md border">
                                <button
                                    onClick={() => d.handlePerspectiveChange("guest")}
                                    className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-all flex items-center gap-1.5 cursor-pointer ${d.perspective === "guest"
                                        ? "bg-card text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    <Compass size={12} />
                                    My Trips
                                </button>
                                <button
                                    onClick={() => d.handlePerspectiveChange("host")}
                                    className={`px-2.5 py-1 text-xs font-semibold rounded-sm transition-all flex items-center gap-1.5 cursor-pointer ${d.perspective === "host"
                                        ? "bg-card text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    <Home size={12} />
                                    Host Inquiries
                                </button>
                            </div>

                            <Button
                                size="sm"
                                onClick={() => d.refetch()}
                                disabled={d.isRefetching}
                                className="gap-1.5 text-xs font-semibold rounded-md bg-[#312E81] text-white hover:bg-[#1E1B4B] border border-[#312E81] shadow-2xs cursor-pointer transition-colors h-8 px-3"
                            >
                                <RefreshCw size={12} className={d.isRefetching ? "animate-spin text-white" : "text-white"} />
                                <span>Refresh</span>
                            </Button>
                        </div>
                    </div>

                    {topTabsNode}

                    {d.isSwitchingTab ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-3.5 bg-card/60 backdrop-blur-xs rounded-xl border border-border/60 shadow-2xs animate-in fade-in duration-200">
                            <div className="relative flex items-center justify-center">
                                <div className="w-12 h-12 rounded-full border-3 border-indigo-100 dark:border-indigo-950 border-t-[#312E81] dark:border-t-indigo-400 animate-spin" />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Calendar size={16} className="text-[#312E81] dark:text-indigo-400 animate-pulse" />
                                </div>
                            </div>
                            <div className="text-center space-y-1">
                                <p className="text-xs font-bold text-foreground">Loading Vacation Stays...</p>
                                <p className="text-[11px] text-muted-foreground">Updating live rental inventory</p>
                            </div>
                        </div>
                    ) : (
                        <>

                    <DashboardKpiCards
                        perspective={d.perspective}
                        totalCount={d.totalCount}
                        upcomingCount={d.upcomingCount}
                        pendingCount={d.pendingCount}
                        totalRevenueSum={d.totalRevenueSum}
                    />

                    <DashboardBookingTable
                        perspective={d.perspective}
                        isLoading={d.isLoading}
                        searchQuery={d.searchQuery}
                        setSearchQuery={d.setSearchQuery}
                        selectedStatus={d.selectedStatus}
                        setSelectedStatus={d.setSelectedStatus}
                        activeList={d.activeList}
                        filteredBookings={d.filteredBookings}
                        setSelectedBooking={d.setSelectedBooking}
                        setIsDeclineModalOpen={d.setIsDeclineModalOpen}
                        approveMutation={d.approveMutation}
                    />

                    <DashboardBookingDetailDialog
                        selectedBooking={d.selectedBooking}
                        setSelectedBooking={d.setSelectedBooking}
                        perspective={d.perspective}
                        setIsCancelModalOpen={d.setIsCancelModalOpen}
                        setIsDeclineModalOpen={d.setIsDeclineModalOpen}
                        approveMutation={d.approveMutation}
                    />

                    <DashboardCancelModal
                        isOpen={d.isCancelModalOpen}
                        onOpenChange={d.setIsCancelModalOpen}
                        selectedBooking={d.selectedBooking}
                        cancelReason={d.cancelReason}
                        setCancelReason={d.setCancelReason}
                        cancelMutation={d.cancelMutation}
                    />

                    <DashboardDeclineModal
                        isOpen={d.isDeclineModalOpen}
                        onOpenChange={d.setIsDeclineModalOpen}
                        selectedBooking={d.selectedBooking}
                        declineReason={d.declineReason}
                        setDeclineReason={d.setDeclineReason}
                        declineMutation={d.declineMutation}
                    />
                        </>
                    )}
                </>
            )}
        </div>
    );
}
