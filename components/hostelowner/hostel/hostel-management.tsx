"use client";

import DashboardSidebar from "@/components/hostelowner/dashboard/dashboard-sidebar";
import DashboardHeader from "@/components/hostelowner/dashboard/dashboard-header";
import HostelForm from "./hostel-form";
import HostelMediaGallery from "./hostel-media-gallery";
import HostelTable from "./hostel-table";
import { useHostelManagement } from "./hostel-hooks";
import { useState, useEffect, useRef } from "react";
import { LayoutGrid, Table2, Pencil, Image as ImageIcon, MapPin, Star } from "lucide-react";

export default function HostelManagement() {
    const h = useHostelManagement();
    const [mounted, setMounted] = useState(false);
    const [viewMode, setViewMode] = useState<"grid" | "table">("table");
    const editSectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (h.editingHostel || h.isCreating || h.uploadingFor) {
            window.scrollTo({ top: 0, behavior: "smooth" });
            editSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, [h.editingHostel, h.isCreating, h.uploadingFor]);

    return (
        <div className="flex min-h-screen bg-muted/30">
            <DashboardSidebar />
            <main className="flex-1 p-3.5 sm:p-6 space-y-4 sm:space-y-6 pb-24 md:pb-6 min-w-0">
                <DashboardHeader />
                <div className="flex-1 max-w-[1400px] w-full mx-auto space-y-6">
                    <div className="flex justify-between items-center gap-3 mb-6">
                        <div className="min-w-0">
                            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">My Hostels</h2>
                            <p className="text-sm text-muted-foreground">Manage your hostel listings, details, and media</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <div className="inline-flex items-center p-0.5 rounded-lg border border-border/80 bg-card shadow-2xs">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("grid")}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                        viewMode === "grid"
                                            ? "bg-[#312E81] text-white shadow-2xs"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                    title="Grid View"
                                >
                                    <LayoutGrid size={13} />
                                    <span className="hidden sm:inline">Grid</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode("table")}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                        viewMode === "table"
                                            ? "bg-[#312E81] text-white shadow-2xs"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                    title="Table View"
                                >
                                    <Table2 size={13} />
                                    <span className="hidden sm:inline">Table</span>
                                </button>
                            </div>
                            <button
                                onClick={() => {
                                    h.setIsCreating(!h.isCreating);
                                    h.setEditingHostel(null);
                                    h.setUploadingFor(null);
                                }}
                                className="bg-primary text-primary-foreground py-2 px-3 sm:px-4 text-sm sm:text-base rounded-lg hover:bg-primary/90 shadow-md shadow-primary/20 transition-all font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                            >
                                {h.isCreating ? "Cancel" : "Add Hostel"}
                            </button>
                        </div>
                    </div>

                    {/* Forms */}
                    <div ref={editSectionRef} className="scroll-mt-6">
                        {h.isCreating && (
                            <HostelForm
                                onSubmit={h.handleCreateSubmit}
                                onCancel={() => h.setIsCreating(false)}
                                isPending={h.createMutation.isPending}
                                cities={h.cities}
                                areas={h.areas}
                                states={h.states}
                                amenities={h.amenities}
                            />
                        )}

                        {h.editingHostel && (
                            <HostelForm
                                initialData={h.editingHostel}
                                onSubmit={h.handleEditSubmit}
                                onCancel={() => h.setEditingHostel(null)}
                                isPending={h.updateMutation.isPending}
                                cities={h.cities}
                                areas={h.areas}
                                states={h.states}
                                amenities={h.amenities}
                            />
                        )}

                        {/* Image Upload Form */}
                        {h.uploadingFor && (
                            <HostelMediaGallery
                                uploadingFor={h.uploadingFor}
                                hostels={h.hostels}
                                storageSettings={h.storageSettings}
                                imagePreviews={h.imagePreviews}
                                uploadFormRef={h.uploadFormRef}
                                handleImageChange={h.handleImageChange}
                                handleImageUpload={h.handleImageUpload}
                                imageUploadMutation={h.imageUploadMutation}
                                imageUpdateMutation={h.imageUpdateMutation}
                                imageDeleteMutation={h.imageDeleteMutation}
                                onClose={() => {
                                    h.clearPreviewsAndForm();
                                    h.setUploadingFor(null);
                                }}
                            />
                        )}
                    </div>

                    {/* Hostels View (Table or Grid) */}
                    {viewMode === "table" ? (
                        <HostelTable
                            hostels={h.hostels}
                            currentHostels={h.currentHostels}
                            isLoading={h.isLoading}
                            mounted={mounted}
                            currentPage={h.currentPage}
                            pageSize={h.pageSize}
                            priceView={h.priceView}
                            setPriceView={h.setPriceView}
                            onEdit={(hostel) => {
                                h.setEditingHostel(hostel);
                                h.setIsCreating(false);
                                h.setUploadingFor(null);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                                setTimeout(() => {
                                    editSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }, 50);
                            }}
                            onUploadImages={(hostelId) => {
                                h.setUploadingFor(hostelId);
                                h.setEditingHostel(null);
                                h.setIsCreating(false);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                                setTimeout(() => {
                                    editSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }, 50);
                            }}
                        />
                    ) : (!mounted || h.isLoading) ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[1, 2, 3].map((id) => (
                                <div key={`grid-skel-${id}`} className="bg-card border border-border rounded-xl p-5 space-y-3 animate-pulse">
                                    <div className="h-5 bg-muted rounded w-2/3" />
                                    <div className="h-3.5 bg-muted rounded w-1/2" />
                                    <div className="h-8 bg-muted rounded w-full mt-4" />
                                </div>
                            ))}
                        </div>
                    ) : h.hostels?.length === 0 ? (
                        <div className="bg-card rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                            No hostels found. Click &quot;Add Hostel&quot; to get started.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex justify-end">
                                <select
                                    className="bg-card border border-border text-xs font-semibold text-primary cursor-pointer outline-none px-2.5 py-1.5 rounded-md shadow-2xs"
                                    value={h.priceView}
                                    onChange={(e) => h.setPriceView(e.target.value as "monthly" | "daily")}
                                >
                                    <option value="monthly">Price: / Month</option>
                                    <option value="daily">Price: / Day</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {h.currentHostels.map((hostel) => (
                                    <div
                                        key={hostel.id}
                                        className="rounded-xl border border-border/80 bg-card p-5 shadow-2xs hover:shadow-md hover:border-primary/30 transition-all flex flex-col justify-between space-y-4"
                                    >
                                        <div className="space-y-2">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="text-base font-bold text-foreground line-clamp-1">
                                                    {hostel.name}
                                                </h3>
                                                <span
                                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                                                        hostel.is_approved
                                                            ? "bg-primary/10 text-primary border-primary/20"
                                                            : "bg-amber-50 text-amber-700 border-amber-200"
                                                    }`}
                                                >
                                                    {hostel.is_approved ? "Verified" : "Pending"}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                <MapPin size={12} className="shrink-0" />
                                                <span className="truncate">
                                                    {hostel.city?.name ?? "N/A"}, {hostel.area?.name ?? "N/A"}
                                                </span>
                                            </p>
                                            <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1">
                                                    <Star size={12} className="text-amber-500" />
                                                    <span className="font-semibold text-foreground">
                                                        {hostel.rating_avg > 0 ? hostel.rating_avg.toFixed(1) : "Unrated"}
                                                    </span>
                                                </span>
                                                <span>•</span>
                                                <span>{hostel.images?.length ?? 0} Photos</span>
                                            </div>
                                        </div>

                                        <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                                            <div>
                                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold block">
                                                    {h.priceView === "monthly" ? "Monthly Tariff" : "Daily Tariff"}
                                                </span>
                                                <span className="text-base font-extrabold text-primary">
                                                    ₹{h.priceView === "monthly" ? hostel.price : (hostel.price_per_day || "N/A")}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        h.setEditingHostel(hostel);
                                                        h.setIsCreating(false);
                                                        h.setUploadingFor(null);
                                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                                        setTimeout(() => {
                                                            editSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                        }, 50);
                                                    }}
                                                    className="text-primary hover:text-primary/80 bg-primary/10 p-2 rounded-md transition border border-primary/20 cursor-pointer"
                                                    title="Edit"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        h.setUploadingFor(hostel.id);
                                                        h.setEditingHostel(null);
                                                        h.setIsCreating(false);
                                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                                        setTimeout(() => {
                                                            editSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                                        }, 50);
                                                    }}
                                                    className="text-primary hover:text-primary/80 bg-primary/10 p-2 rounded-md transition border border-primary/20 cursor-pointer"
                                                    title="Images"
                                                >
                                                    <ImageIcon size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Pagination */}
                    {h.totalPages > 1 && (
                        <div className="flex flex-wrap justify-center gap-2 mt-4">
                            <button
                                disabled={h.currentPage === 1}
                                onClick={() => h.setCurrentPage(prev => prev - 1)}
                                className="px-4 py-2 border rounded bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                            >
                                Previous
                            </button>
                            {Array.from({ length: h.totalPages }).map((_, i) => {
                                const pageNum = i + 1;
                                return (
                                    <button
                                        key={`page-${pageNum}`}
                                        onClick={() => h.setCurrentPage(pageNum)}
                                        className={`px-4 py-2 border rounded-lg text-sm transition-colors cursor-pointer ${h.currentPage === pageNum ? "bg-primary text-primary-foreground font-semibold border-primary" : "bg-white text-foreground hover:bg-muted/50 border-border"}`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button
                                disabled={h.currentPage === h.totalPages}
                                onClick={() => h.setCurrentPage(prev => prev + 1)}
                                className="px-4 py-2 border rounded bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
