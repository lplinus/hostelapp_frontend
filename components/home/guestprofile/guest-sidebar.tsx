'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
    LayoutDashboard,
    CalendarCheck,
    Star,
    Compass,
    FileText,
    SlidersHorizontal,
    LogOut,
    Loader2,
    Menu,
    User,
    Bell,
    ChevronUp,
    ChevronRight,
    PanelLeftClose,
    PanelLeft,
    Sun,
    Moon,
    Laptop,
    Check,
} from 'lucide-react';

import { useAuth } from '@/hooks/useAuth';
import { useDashboardTheme } from '@/hooks/useDashboardTheme';
import { useFirebasePushNotifications } from '@/hooks/useFirebasePushNotifications';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn, toLocalMediaPath } from '@/lib/utils';
import NotificationBell from '@/components/hostelowner/notification/NotificationBell';

interface NavItem {
    href: string;
    icon: React.ElementType;
    label: string;
    isActive: boolean;
}

export default function GuestSidebar() {
    const { user, logout, isLoggingOut } = useAuth();
    useFirebasePushNotifications(Boolean(user));
    const { theme, setTheme, resolvedTheme } = useDashboardTheme('guest-theme-preference');
    const [isOpenMobile, setIsOpenMobile] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMounted, setIsMounted] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [isThemeSubmenuOpen, setIsThemeSubmenuOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [menuPosition, setMenuPosition] = useState<{ bottom: number; left: number; width: number } | null>(null);
    const [themeMenuPos, setThemeMenuPos] = useState<{ bottom: number; left: number; width: number } | null>(null);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const profileButtonRef = useRef<HTMLButtonElement>(null);
    const themeMenuRef = useRef<HTMLDivElement>(null);
    const themeButtonRef = useRef<HTMLButtonElement>(null);
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const currentTab = searchParams.get('tab') || 'dashboard';

    const showFull = !isCollapsed || isOpenMobile;
    const displayName = isMounted ? (user?.first_name || user?.username || "Guest") : "Guest";

    const updateMenuPosition = useCallback(() => {
        if (!profileButtonRef.current) return;
        const rect = profileButtonRef.current.getBoundingClientRect();
        const menuWidth = 236;
        // Shifted slightly to the right where the menu drop chevron is
        const left = showFull
            ? Math.max(12, rect.left + 16)
            : rect.right + 8;
        const bottom = Math.max(12, window.innerHeight - rect.top + 8);
        setMenuPosition({ bottom, left, width: menuWidth });
    }, [showFull]);

    const updateThemeMenuPosition = useCallback(() => {
        if (!themeButtonRef.current) return;
        const rect = themeButtonRef.current.getBoundingClientRect();
        const width = 150;
        const fitsRight = rect.right + width + 8 <= window.innerWidth;
        const left = fitsRight ? rect.right + 6 : Math.max(8, rect.left - width - 6);
        const bottom = Math.max(12, window.innerHeight - rect.bottom);
        setThemeMenuPos({ bottom, left, width });
    }, []);

    useEffect(() => {
        setIsMounted(true);
        const handleToggle = () => setIsOpenMobile((prev) => !prev);
        window.addEventListener('toggle-sidebar', handleToggle);
        return () => window.removeEventListener('toggle-sidebar', handleToggle);
    }, []);

    // Close profile menu on outside click or Escape key, and update position on resize/scroll
    useEffect(() => {
        if (!isProfileMenuOpen) {
            setIsThemeSubmenuOpen(false);
            return;
        }
        updateMenuPosition();

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(target) &&
                (!themeMenuRef.current || !themeMenuRef.current.contains(target)) &&
                profileButtonRef.current &&
                !profileButtonRef.current.contains(target)
            ) {
                setIsProfileMenuOpen(false);
                setIsThemeSubmenuOpen(false);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (isThemeSubmenuOpen) {
                    setIsThemeSubmenuOpen(false);
                } else {
                    setIsProfileMenuOpen(false);
                }
            }
        };

        window.addEventListener('resize', updateMenuPosition);
        window.addEventListener('scroll', updateMenuPosition, true);
        window.addEventListener('resize', updateThemeMenuPosition);
        window.addEventListener('scroll', updateThemeMenuPosition, true);
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            window.removeEventListener('resize', updateMenuPosition);
            window.removeEventListener('scroll', updateMenuPosition, true);
            window.removeEventListener('resize', updateThemeMenuPosition);
            window.removeEventListener('scroll', updateThemeMenuPosition, true);
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isProfileMenuOpen, updateMenuPosition, updateThemeMenuPosition, isThemeSubmenuOpen]);

    const overviewItems: NavItem[] = [
        {
            href: '/home/guestprofile',
            icon: LayoutDashboard,
            label: 'Dashboard',
            isActive: pathname === '/home/guestprofile' && currentTab === 'dashboard',
        },
    ];

    const myStayItems: NavItem[] = [
        {
            href: '/home/guestprofile?tab=bookings',
            icon: CalendarCheck,
            label: 'My Bookings',
            isActive: pathname === '/home/guestprofile' && currentTab === 'bookings',
        },
        {
            href: '/home/guestprofile/ratingreview',
            icon: Star,
            label: 'My Ratings',
            isActive: pathname === '/home/guestprofile/ratingreview',
        },
        {
            href: '/hotels',
            icon: Compass,
            label: 'Explore Hotels',
            isActive: pathname === '/hotels' || pathname.startsWith('/hotels/'),
        },
    ];

    const accountItems: NavItem[] = [
        {
            href: '/home/guestprofile?tab=documents',
            icon: FileText,
            label: 'My Documents',
            isActive: pathname === '/home/guestprofile' && currentTab === 'documents',
        },
    ];

    const renderNavLink = (item: NavItem) => {
        const Icon = item.icon;
        const linkContent = (
            <Link
                href={item.href}
                onClick={() => setIsOpenMobile(false)}
                className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all duration-150',
                    item.isActive
                        ? 'bg-white text-slate-950 font-bold shadow-xs border border-white/60 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700/60'
                        : 'text-slate-700 hover:text-slate-950 hover:bg-[#E2DCD1] dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/80 font-medium',
                    !showFull && 'justify-center px-0'
                )}
            >
                <Icon size={18} className={cn('shrink-0', item.isActive ? 'text-slate-950 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400')} />
                {showFull && <span className="truncate">{item.label}</span>}
            </Link>
        );

        if (!showFull) {
            return (
                <Tooltip key={item.href}>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side="right" className="font-semibold text-xs">
                        {item.label}
                    </TooltipContent>
                </Tooltip>
            );
        }

        return <div key={item.href}>{linkContent}</div>;
    };

    return (
        <TooltipProvider delayDuration={0}>
            <>
                {/* Mobile Overlay */}
                {isOpenMobile && (
                    <div
                        className="fixed inset-0 z-40 bg-black/50 md:hidden"
                        onClick={() => setIsOpenMobile(false)}
                    />
                )}

                <aside
                    className={cn(
                        'fixed md:sticky top-0 inset-y-0 left-0 z-50 h-full md:h-screen bg-[#EDE8DF] border-r border-[#DCD6CB] flex flex-col transition-all duration-300 ease-in-out w-56 overflow-hidden select-none',
                        isOpenMobile ? 'translate-x-0 shadow-xl' : '-translate-x-full shadow-none',
                        'md:translate-x-0',
                        isCollapsed && !isOpenMobile && 'md:w-16'
                    )}
                >
                    {/* Brand Header */}
                    <div
                        className={cn(
                            'flex items-center h-16 border-b border-[#DCD6CB] px-3.5 shrink-0',
                            !showFull && 'justify-center px-0'
                        )}
                    >
                        {showFull ? (
                            <>
                                <Link
                                    href="/home/guestprofile"
                                    className="flex items-center gap-2.5 min-w-0"
                                >
                                    <div className="w-8 h-8 rounded-md bg-[#1A1916] text-[#EDE8DF] dark:bg-slate-800 dark:text-slate-100 dark:border dark:border-slate-700 flex items-center justify-center shrink-0 shadow-xs">
                                        <User size={16} />
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-bold text-[#1A1916] dark:text-slate-100 truncate tracking-tight">
                                            Guest Portal
                                        </span>
                                        <span className="text-[10px] text-[#686259] dark:text-slate-400 font-medium">Hostel In</span>
                                    </div>
                                </Link>

                                <button
                                    type="button"
                                    className="hidden md:flex ml-auto p-1.5 rounded-md text-[#686259] hover:text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                                    onClick={() => setIsCollapsed(true)}
                                    title="Collapse sidebar"
                                    aria-label="Collapse sidebar"
                                >
                                    <PanelLeftClose size={16} />
                                </button>
                            </>
                        ) : (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        className="hidden md:flex p-2 rounded-md text-[#686259] hover:text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                                        onClick={() => setIsCollapsed(false)}
                                        aria-label="Expand sidebar"
                                    >
                                        <PanelLeft size={18} />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="right" className="font-semibold text-xs">
                                    Expand sidebar
                                </TooltipContent>
                            </Tooltip>
                        )}
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 min-h-0 px-2 py-3 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth overscroll-contain">
                        {/* 1. OVERVIEW */}
                        {showFull && (
                            <p className="px-3 pt-1 pb-1.5 text-[10px] font-bold text-[#8C827A] uppercase tracking-wider">
                                Overview
                            </p>
                        )}
                        {overviewItems.map(renderNavLink)}

                        {/* 2. MY STAY */}
                        {showFull && (
                            <p className="px-3 pt-3.5 pb-1.5 text-[10px] font-bold text-[#8C827A] uppercase tracking-wider">
                                My Stay
                            </p>
                        )}
                        {myStayItems.map(renderNavLink)}

                        {/* 3. ACCOUNT */}
                        {showFull && accountItems.length > 0 && (
                            <p className="px-3 pt-3.5 pb-1.5 text-[10px] font-bold text-[#8C827A] uppercase tracking-wider">
                                Account
                            </p>
                        )}
                        {accountItems.map(renderNavLink)}
                    </nav>

                    {/* User Profile Trigger & Dropdown Menu */}
                    <div className="p-3 border-t border-[#DCD6CB] shrink-0">
                        {/* Persistently mounted notification modal */}
                        <NotificationBell
                            isOpen={isNotificationOpen}
                            onOpenChange={setIsNotificationOpen}
                            onUnreadCountChange={setUnreadCount}
                            className="hidden"
                        />

                        {/* Profile Dropdown Menu opened slightly to the right where the menu drop icon is */}
                        {isProfileMenuOpen && isMounted && typeof document !== 'undefined' && createPortal(
                            <div
                                ref={profileMenuRef}
                                style={{
                                    position: 'fixed',
                                    left: menuPosition?.left ?? 36,
                                    bottom: menuPosition?.bottom ?? 72,
                                    width: menuPosition?.width ?? 248,
                                }}
                                className="z-50 bg-[#EDE8DF] border border-[#DCD6CB] dark:bg-slate-900 dark:border-slate-800 dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] rounded-md shadow-[0_16px_40px_rgba(0,0,0,0.16)] p-1.5 space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 select-text"
                                role="menu"
                            >
                                {/* User Info Header */}
                                <div className="px-2.5 py-2 border-b border-[#DCD6CB] dark:border-slate-800 flex items-center gap-2.5 bg-[#E5DFD4]/60 dark:bg-slate-800/60 rounded-xs">
                                    <div className="w-8 h-8 rounded-full bg-[#1A1916] text-[#EDE8DF] dark:bg-slate-800 dark:text-slate-100 dark:border dark:border-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden shadow-xs">
                                        {isMounted && user?.profile_picture ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={toLocalMediaPath(user.profile_picture) || ''}
                                                alt={displayName}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span suppressHydrationWarning>{(displayName || 'G').charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span suppressHydrationWarning className="text-xs font-bold text-[#1A1916] dark:text-slate-100 truncate">
                                            {displayName}
                                        </span>
                                        <span className="text-[10px] text-[#686259] dark:text-slate-400 font-medium truncate">
                                            {user?.email || 'Guest Account'}
                                        </span>
                                    </div>
                                </div>

                                {/* Profile */}
                                <Link
                                    href="/home/guestprofile?tab=profile"
                                    onClick={() => {
                                        setIsProfileMenuOpen(false);
                                        setIsOpenMobile(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800/80 rounded-md transition-colors"
                                >
                                    <User size={15} className="text-[#686259] dark:text-slate-400 shrink-0" />
                                    <span>Profile</span>
                                </Link>

                                {/* Settings */}
                                <Link
                                    href="/home/guestprofile/settings"
                                    onClick={() => {
                                        setIsProfileMenuOpen(false);
                                        setIsOpenMobile(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800/80 rounded-md transition-colors"
                                >
                                    <SlidersHorizontal size={15} className="text-[#686259] dark:text-slate-400 shrink-0" />
                                    <span>Settings</span>
                                </Link>

                                {/* Notifications with Bell symbol & unread count badge */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsProfileMenuOpen(false);
                                        setIsNotificationOpen(true);
                                    }}
                                    className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800/80 rounded-md transition-colors cursor-pointer text-left"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Bell size={15} className="text-[#686259] dark:text-slate-400 shrink-0" />
                                        <span>Notifications</span>
                                    </div>
                                    {unreadCount > 0 && (
                                        <span className="px-1.5 py-0.2 text-[9.5px] font-bold rounded-md bg-red-500/10 text-red-600 border border-red-500/20">
                                            {unreadCount}
                                        </span>
                                    )}
                                </button>

                                {/* Theme Submenu Trigger */}
                                <button
                                    ref={themeButtonRef}
                                    type="button"
                                    onClick={() => {
                                        updateThemeMenuPosition();
                                        setIsThemeSubmenuOpen(!isThemeSubmenuOpen);
                                    }}
                                    onMouseEnter={() => {
                                        updateThemeMenuPosition();
                                        setIsThemeSubmenuOpen(true);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium text-[#1A1916] hover:bg-[#E2DCD1] dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800/80 rounded-md transition-colors cursor-pointer text-left",
                                        isThemeSubmenuOpen && "bg-[#E2DCD1] dark:bg-slate-800/80"
                                    )}
                                    aria-expanded={isThemeSubmenuOpen}
                                    aria-haspopup="menu"
                                >
                                    <div className="flex items-center gap-2.5">
                                        {resolvedTheme === 'dark' ? (
                                            <Moon size={15} className="text-indigo-400 shrink-0" />
                                        ) : theme === 'system' ? (
                                            <Laptop size={15} className="text-blue-500 shrink-0" />
                                        ) : (
                                            <Sun size={15} className="text-amber-500 shrink-0" />
                                        )}
                                        <span>Theme</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-[11px] text-[#686259] dark:text-slate-400 capitalize">
                                        <span>{theme}</span>
                                        <ChevronRight size={13} className={cn("transition-transform duration-150 shrink-0", isThemeSubmenuOpen && "translate-x-0.5")} />
                                    </div>
                                </button>

                                <div className="my-1 border-t border-[#DCD6CB] dark:border-slate-800" />

                                {/* Sign Out */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsProfileMenuOpen(false);
                                        logout();
                                    }}
                                    disabled={isLoggingOut}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
                                >
                                    {isLoggingOut ? (
                                        <Loader2 size={15} className="animate-spin text-red-600 shrink-0" />
                                    ) : (
                                        <LogOut size={15} className="shrink-0" />
                                    )}
                                    <span>{isLoggingOut ? 'Logging out...' : 'Sign Out'}</span>
                                </button>
                            </div>,
                            document.body
                        )}

                        {/* Theme Submenu Portal */}
                        {isProfileMenuOpen && isThemeSubmenuOpen && isMounted && typeof document !== 'undefined' && createPortal(
                            <div
                                ref={themeMenuRef}
                                style={{
                                    position: 'fixed',
                                    left: themeMenuPos?.left ?? 250,
                                    bottom: themeMenuPos?.bottom ?? 72,
                                    width: themeMenuPos?.width ?? 150,
                                }}
                                className="z-55 bg-[#EDE8DF] border border-[#DCD6CB] dark:bg-slate-900 dark:border-slate-800 dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] rounded-md shadow-[0_16px_40px_rgba(0,0,0,0.16)] p-1 space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 select-text"
                                role="menu"
                            >
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        setTheme('light', e);
                                        setIsThemeSubmenuOpen(false);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer text-left",
                                        theme === 'light'
                                            ? "bg-white text-slate-950 font-bold shadow-2xs border border-white/60 dark:bg-slate-800 dark:text-white dark:border-slate-700/60"
                                            : "text-[#1A1916] dark:text-slate-200 hover:bg-[#E2DCD1] dark:hover:bg-slate-800/80"
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        <Sun size={14} className="text-amber-500 shrink-0" />
                                        <span>Light</span>
                                    </div>
                                    {theme === 'light' && <Check size={14} className="text-slate-900 dark:text-white shrink-0" />}
                                </button>

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        setTheme('dark', e);
                                        setIsThemeSubmenuOpen(false);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer text-left",
                                        theme === 'dark'
                                            ? "bg-white text-slate-950 font-bold shadow-2xs border border-white/60 dark:bg-slate-800 dark:text-white dark:border-slate-700/60"
                                            : "text-[#1A1916] dark:text-slate-200 hover:bg-[#E2DCD1] dark:hover:bg-slate-800/80"
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        <Moon size={14} className="text-indigo-400 shrink-0" />
                                        <span>Dark</span>
                                    </div>
                                    {theme === 'dark' && <Check size={14} className="text-slate-900 dark:text-white shrink-0" />}
                                </button>

                                <button
                                    type="button"
                                    onClick={(e) => {
                                        setTheme('system', e);
                                        setIsThemeSubmenuOpen(false);
                                    }}
                                    className={cn(
                                        "w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer text-left",
                                        theme === 'system'
                                            ? "bg-white text-slate-950 font-bold shadow-2xs border border-white/60 dark:bg-slate-800 dark:text-white dark:border-slate-700/60"
                                            : "text-[#1A1916] dark:text-slate-200 hover:bg-[#E2DCD1] dark:hover:bg-slate-800/80"
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        <Laptop size={14} className="text-blue-500 shrink-0" />
                                        <span>System</span>
                                    </div>
                                    {theme === 'system' && <Check size={14} className="text-slate-900 dark:text-white shrink-0" />}
                                </button>
                            </div>,
                            document.body
                        )}

                        <div className="relative">
                            {showFull ? (
                                <button
                                    ref={profileButtonRef}
                                    type="button"
                                    onClick={() => {
                                        if (!isProfileMenuOpen) updateMenuPosition();
                                        setIsProfileMenuOpen(!isProfileMenuOpen);
                                    }}
                                    className={cn(
                                        'w-full bg-[#E5DFD4] border border-[#D2CABC]/80 rounded-md p-2.5 flex items-center justify-between gap-2 shadow-2xs hover:bg-[#DBD5C8] dark:bg-slate-900/60 dark:border-slate-800/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer text-left select-none',
                                        isProfileMenuOpen && 'bg-[#DBD5C8] ring-1 ring-[#D2CABC] dark:bg-slate-800 dark:ring-slate-700'
                                    )}
                                    aria-expanded={isProfileMenuOpen}
                                    aria-label="User profile and settings menu"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <div className="w-8 h-8 rounded-full bg-[#1A1916] text-[#EDE8DF] dark:bg-slate-800 dark:text-slate-100 dark:border dark:border-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden shadow-xs">
                                            {isMounted && user?.profile_picture ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={toLocalMediaPath(user.profile_picture) || ''}
                                                    alt={displayName}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span suppressHydrationWarning>{(displayName || 'G').charAt(0).toUpperCase()}</span>
                                            )}
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span suppressHydrationWarning className="text-xs font-bold text-[#1A1916] dark:text-slate-100 truncate">
                                                {displayName}
                                            </span>
                                            <span className="text-[10px] text-[#686259] dark:text-slate-400 font-medium truncate">
                                                Guest account
                                            </span>
                                        </div>
                                    </div>

                                    <ChevronUp
                                        size={15}
                                        className={cn(
                                            'text-[#686259] dark:text-slate-400 transition-transform duration-200 shrink-0',
                                            !isProfileMenuOpen && 'rotate-180'
                                        )}
                                    />
                                </button>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button
                                                ref={profileButtonRef}
                                                type="button"
                                                onClick={() => {
                                                    if (!isProfileMenuOpen) updateMenuPosition();
                                                    setIsProfileMenuOpen(!isProfileMenuOpen);
                                                }}
                                                className="w-8 h-8 rounded-full bg-[#1A1916] text-[#EDE8DF] dark:bg-slate-800 dark:text-slate-100 dark:border dark:border-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden cursor-pointer shadow-xs"
                                            >
                                                <span suppressHydrationWarning>{(displayName || 'G').charAt(0).toUpperCase()}</span>
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent side="right" className="font-semibold text-xs">
                                            {displayName} (Guest Menu)
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            )}
                        </div>
                    </div>
                </aside>

                {/* MOBILE BOTTOM APP DOCK */}
                <nav
                    aria-label="Mobile Guest Dock"
                    className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#EDE8DF]/95 backdrop-blur-md border-t border-[#D2CABC] px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
                >
                    <Link
                        href="/home/guestprofile"
                        className={cn(
                            'flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg transition-all select-none active:scale-95',
                            currentTab === 'dashboard' && pathname === '/home/guestprofile'
                                ? 'text-[#1F1E1B] font-bold'
                                : 'text-[#686259] hover:text-[#1A1916]'
                        )}
                    >
                        <div
                            className={cn(
                                'p-1.5 rounded-md transition-colors',
                                currentTab === 'dashboard' && pathname === '/home/guestprofile'
                                    ? 'bg-[#DBD5C8]'
                                    : 'bg-transparent'
                            )}
                        >
                            <LayoutDashboard size={19} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold">Overview</span>
                    </Link>

                    <Link
                        href="/home/guestprofile?tab=bookings"
                        className={cn(
                            'flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg transition-all select-none active:scale-95',
                            currentTab === 'bookings'
                                ? 'text-[#1F1E1B] font-bold'
                                : 'text-[#686259] hover:text-[#1A1916]'
                        )}
                    >
                        <div
                            className={cn(
                                'p-1.5 rounded-md transition-colors',
                                currentTab === 'bookings' ? 'bg-[#DBD5C8]' : 'bg-transparent'
                            )}
                        >
                            <CalendarCheck size={19} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold">Bookings</span>
                    </Link>

                    <Link
                        href="/home/guestprofile?tab=profile"
                        className={cn(
                            'flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg transition-all select-none active:scale-95',
                            currentTab === 'profile'
                                ? 'text-[#1F1E1B] font-bold'
                                : 'text-[#686259] hover:text-[#1A1916]'
                        )}
                    >
                        <div
                            className={cn(
                                'p-1.5 rounded-md transition-colors',
                                currentTab === 'profile' ? 'bg-[#DBD5C8]' : 'bg-transparent'
                            )}
                        >
                            <User size={19} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold">Profile</span>
                    </Link>

                    <Link
                        href="/hotels"
                        className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg transition-all select-none active:scale-95 text-[#686259] hover:text-[#1A1916]"
                    >
                        <div className="p-1.5 rounded-md bg-transparent">
                            <Compass size={19} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold">Explore</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => setIsOpenMobile(true)}
                        className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-lg text-[#686259] hover:text-[#1A1916] transition-all select-none cursor-pointer active:scale-95"
                    >
                        <div className="p-1.5 rounded-md bg-transparent">
                            <Menu size={19} />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold">More</span>
                    </button>
                </nav>
            </>
        </TooltipProvider>
    );
}
