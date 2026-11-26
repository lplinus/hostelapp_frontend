import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DashboardSidebar from "@/components/hostelowner/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/hostelowner/dashboard/dashboard-header";
import OperationsDashboard, { OperationTab } from "@/components/hostelowner/operations/operations-dashboard";

const OP_MAP: Record<string, OperationTab> = {
    calendar: "calendar",
    rates: "rates",
    "dynamic-rates": "rates",
    frontdesk: "guests",
    guests: "guests",
    housekeeping: "housekeeping",
    billing: "billing",
    analytics: "analytics",
    reports: "analytics",
};

const OP_TITLES: Record<OperationTab, string> = {
    calendar: "Calendar",
    rates: "Dynamic Rates",
    guests: "Front Desk CRM",
    housekeeping: "Housekeeping",
    billing: "Billing & Folio",
    analytics: "Reports & Analytics",
};

interface Props {
    readonly params: Promise<{ op: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { op } = await params;
    const resolvedOp = OP_MAP[op.toLowerCase()];
    const title = resolvedOp ? OP_TITLES[resolvedOp] : "Live Operations";
    return {
        title: `${title} | Owner Panel`,
        description: "Real-time hotel & vacation rental operations management.",
    };
}

export default async function OperationDetailPage({ params }: Props) {
    const { op } = await params;
    const resolvedOp = OP_MAP[op.toLowerCase()];

    if (!resolvedOp) {
        notFound();
    }

    return (
        <div className="flex min-h-screen bg-muted/30">
            <DashboardSidebar />
            <main className="flex-1 p-3.5 sm:p-6 space-y-4 sm:space-y-6 pb-24 md:pb-6 min-w-0">
                <DashboardHeader />
                <div className="flex-1 max-w-[1400px] w-full mx-auto">
                    <Suspense fallback={null}>
                        <OperationsDashboard op={resolvedOp} />
                    </Suspense>
                </div>
            </main>
        </div>
    );
}
