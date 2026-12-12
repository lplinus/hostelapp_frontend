"use client";

import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { getUnreadCount, getNotifications, markAsRead, clearAllNotifications } from "@/services/notification.service";
import {
  getVendorUnreadCount,
  getVendorNotifications,
  markVendorAsRead,
  clearAllVendorNotifications
} from "@/services/vendorservices/vendor-notification.service";
import { Bell, CheckCircle, Package, Home, Calendar, Info, X, Trash2, ExternalLink, Clock, CreditCard } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

type NotificationType = 'booking' | 'order' | 'hostel' | 'room' | 'system' | 'payment' | 'product';

const iconMap: Record<string, React.ReactNode> = {
  booking: <Calendar className="w-4 h-4 text-blue-600" />,
  order: <Package className="w-4 h-4 text-purple-600" />,
  hostel: <Home className="w-4 h-4 text-emerald-600" />,
  room: <CheckCircle className="w-4 h-4 text-amber-600" />,
  system: <Info className="w-4 h-4 text-gray-600" />,
  payment: <CreditCard className="w-4 h-4 text-emerald-600" />,
  product: <Package className="w-4 h-4 text-indigo-600" />,
};

const bgMap: Record<string, string> = {
  booking: "bg-blue-50/80 border-blue-200/80",
  order: "bg-purple-50/80 border-purple-200/80",
  hostel: "bg-emerald-50/80 border-emerald-200/80",
  room: "bg-amber-50/80 border-amber-200/80",
  system: "bg-gray-50 border-gray-200",
  payment: "bg-emerald-50/80 border-emerald-200/80",
  product: "bg-indigo-50/80 border-indigo-200/80",
};

interface UnifiedNotification {
  id: number;
  title: string;
  message: string;
  notification_type: NotificationType;
  related_object_id: string | null;
  is_read: boolean;
  created_at: string;
}

interface NotificationBellProps {
  placement?: "top" | "bottom";
  align?: "left" | "right";
  className?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUnreadCountChange?: (count: number) => void;
  customTrigger?: (open: () => void, unreadCount: number) => React.ReactNode;
}

export default function NotificationBell({
  className,
  customTrigger,
  isOpen: propIsOpen,
  onOpenChange,
  onUnreadCountChange,
}: NotificationBellProps = {}) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [internalIsOpen, setInternalIsOpen] = useState(false);

  const isControlled = propIsOpen !== undefined;
  const isOpen = isControlled ? propIsOpen : internalIsOpen;

  const setIsOpen = (nextOpen: boolean) => {
    if (!isControlled) {
      setInternalIsOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const [notifications, setNotifications] = useState<UnifiedNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const queryClient = useQueryClient();

  const [showAll, setShowAll] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const isVendor = user?.role === 'vendor';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // When opened from outside, load notifications
  useEffect(() => {
    if (isOpen && user) {
      setShowAll(false);
      loadNotifications();
    }
  }, [isOpen, user]);

  // Close dropdown when pressing Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Fetch once on mount + instant FCM refresh (no 30s polling, and skip vendor role)
  useEffect(() => {
    if (!user || isVendor) return;
    fetchCount();
    const handleFcmRefresh = () => {
      fetchCount(false);
    };
    window.addEventListener("fcm-notification-received", handleFcmRefresh);
    /* Polling disabled in favor of Firebase Push Notifications:
    const intervalId = setInterval(() => {
      fetchCount(true);
    }, 30000);
    */
    return () => {
      window.removeEventListener("fcm-notification-received", handleFcmRefresh);
    };
  }, [user, isVendor]);

  const fetchCount = async (isPolling = false) => {
    if (!user || isVendor) return;
    try {
      const data = isVendor ? await getVendorUnreadCount() : await getUnreadCount();
      if (data && typeof data.unread_count === "number") {
        if (isPolling && data.unread_count > unreadCount && unreadCount !== 0) {
          toast("🔔 You have new notifications!");
        }
        setUnreadCount(data.unread_count);
        onUnreadCountChange?.(data.unread_count);
      }
    } catch {
      // Gracefully ignore fetch errors (e.g. unauthenticated or offline)
    }
  };

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = isVendor ? await getVendorNotifications() : await getNotifications();
      if (Array.isArray(data)) {
        setNotifications(data as UnifiedNotification[]);
      } else {
        setNotifications([]);
      }
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleDropdown = () => {
    if (!isOpen && user) {
      setShowAll(false);
      loadNotifications();
    }
    setIsOpen(!isOpen);
  };

  const handleMarkAsRead = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      isVendor ? await markVendorAsRead(id) : await markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      toast.error("Failed to mark read");
    }
  };

  const handleClearAll = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      isVendor ? await clearAllVendorNotifications() : await clearAllNotifications();
      setNotifications([]);
      setUnreadCount(0);
      toast.success("All notifications cleared");
    } catch {
      toast.error("Failed to clear notifications");
    }
  };

  const getLinkForNotification = (type: string) => {
    if (type === 'order') {
      if (isVendor) {
        return '/vendordashboard/orders';
      } else {
        return '/usermarketplace/myorders';
      }
    }
    if (type === 'booking') return '/dashboard';
    if (type === 'hostel') return '/dashboard';
    if (isVendor) return '/vendordashboard/notifications';
    return '/notification';
  };

  const handleDetailsClick = (notif: UnifiedNotification) => {
    setIsOpen(false);
    if (!notif.is_read) handleMarkAsRead({ stopPropagation: () => { } } as any, notif.id);

    // Invalidate relevant React Query caches
    if (notif.notification_type === 'hostel') {
      queryClient.invalidateQueries({ queryKey: ["myHostels"] });
    } else if (notif.notification_type === 'order') {
      queryClient.invalidateQueries({ queryKey: ["vendorOrders"] });
      queryClient.invalidateQueries({ queryKey: ["myOrders"] });
    } else if (notif.notification_type === 'booking') {
      queryClient.invalidateQueries({ queryKey: ["recentBookings"] });
      queryClient.invalidateQueries({ queryKey: ["myBookings"] });
    }
  };

  if (!isMounted || !user) return null;

  const visibleNotifications = showAll ? notifications : notifications.slice(0, 4);

  const renderNotificationsContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#1A1916]"></div>
        </div>
      );
    }

    if (visibleNotifications.length === 0) {
      return (
        <div className="text-center py-10 text-[#8C827A] flex flex-col items-center">
          <Bell className="w-9 h-9 mb-2.5 opacity-25" />
          <p className="text-xs font-medium">You're all caught up!</p>
        </div>
      );
    }

    return visibleNotifications.map((notif) => (
      <div
        key={notif.id}
        className={`group relative p-3 rounded-md border transition-all duration-150 hover:shadow-xs ${
          !notif.is_read
            ? `bg-white ${bgMap[notif.notification_type] || "bg-white"} border-[#DCD6CB]`
            : "bg-white/60 border-[#E2DCD1] opacity-75 hover:opacity-100"
        }`}
      >
        <div className="flex items-start gap-2.5">
          <div
            className={`mt-0.5 shrink-0 w-8 h-8 rounded-md flex items-center justify-center border bg-white ${
              bgMap[notif.notification_type] || "border-slate-200"
            }`}
          >
            {iconMap[notif.notification_type] || <Bell className="w-4 h-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-0.5">
              <p
                className={`text-xs truncate pr-2 ${
                  !notif.is_read ? "font-bold text-[#1A1916]" : "font-medium text-[#686259]"
                }`}
              >
                {notif.title}
              </p>
            </div>
            <p className="text-[11px] text-[#686259] line-clamp-2 leading-relaxed mb-2">
              {notif.message}
            </p>
            <div className="flex items-center justify-between mt-auto">
              <span className="text-[9px] text-[#8C827A] flex items-center gap-1 font-medium">
                <Clock className="w-3 h-3" />
                {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href={getLinkForNotification(notif.notification_type)}
                  onClick={() => handleDetailsClick(notif)}
                  className="text-[10px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline"
                >
                  Details <ExternalLink className="w-2.5 h-2.5" />
                </Link>

                {!notif.is_read && (
                  <button
                    onClick={(e) => handleMarkAsRead(e, notif.id)}
                    className="text-[10px] font-semibold text-[#8C827A] hover:text-[#1A1916] underline underline-offset-2 cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    ));
  };

  return (
    <div className={cn("relative", className)}>
      {customTrigger ? (
        customTrigger(toggleDropdown, unreadCount)
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={toggleDropdown}
          className={cn(
            "relative p-2 rounded-md transition-colors flex items-center justify-center group cursor-pointer",
            isOpen ? "bg-black/10 text-slate-900" : "text-slate-700 hover:bg-black/5 hover:text-slate-900"
          )}
          aria-label="View notifications"
          title="Notifications"
          aria-expanded={isOpen}
        >
          <Bell className={cn("w-4 h-4 transition-transform group-hover:scale-110", isOpen ? "fill-slate-900" : "")} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex items-center justify-center min-w-[15px] h-[15px] px-1 text-[8.5px] font-black text-white bg-red-600 rounded-full shadow-2xs">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      )}

      {/* PORTAL TO BODY: Opens in the middle of the page with NO background blur */}
      {isOpen && isMounted && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 animate-in fade-in duration-150"
          onClick={() => setIsOpen(false)}
        >
          {/* Centered Modal Popup */}
          <div
            ref={dropdownRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FAF8F5] border border-[#DCD6CB] shadow-[0_20px_60px_rgba(0,0,0,0.22)] rounded-md overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150 select-text"
            role="dialog"
            aria-label="Notifications"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[#DCD6CB] flex items-center justify-between bg-[#EDE8DF]/60">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-[#1A1916] text-[#EDE8DF] flex items-center justify-center shadow-xs shrink-0">
                  <Bell size={14} />
                </div>
                <div>
                  <h3 className="font-bold text-[#1A1916] flex items-center gap-2 text-xs sm:text-sm">
                    {isVendor ? "Vendor Alerts" : "Notifications"}
                    {unreadCount > 0 && (
                      <span className="bg-red-500/10 text-red-700 border border-red-500/20 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                        {unreadCount} New
                      </span>
                    )}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-[#686259] hover:text-red-600 p-1.5 rounded-md hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Clear All Notifications"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-[#686259] hover:text-[#1A1916] p-1.5 rounded-md hover:bg-[#E2DCD1] transition-colors cursor-pointer"
                  title="Close popup"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {renderNotificationsContent()}
            </div>

            {/* Footer */}
            <div className="p-2.5 border-t border-[#DCD6CB] bg-[#EDE8DF]/40 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-2.5 py-1 rounded-md font-semibold text-[#686259] hover:text-[#1A1916] hover:bg-[#E2DCD1] transition-colors cursor-pointer text-xs"
              >
                Close
              </button>

              {!loading && !showAll && notifications.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="px-3 py-1 font-bold text-[#1A1916] bg-[#E2DCD1] hover:bg-[#1A1916] hover:text-[#EDE8DF] rounded-md transition-colors cursor-pointer text-xs"
                >
                  View All ({notifications.length})
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
