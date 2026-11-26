'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export type ThemeMode = 'light' | 'dark' | 'system';

export function isDashboardRoute(pathname: string | null): boolean {
    if (!pathname) return false;
    return (
        pathname === '/dashboard' ||
        pathname.startsWith('/dashboard/') ||
        pathname === '/settings' ||
        pathname.startsWith('/settings/') ||
        pathname === '/rooms' ||
        pathname.startsWith('/rooms/') ||
        pathname === '/bookings' ||
        pathname.startsWith('/bookings/') ||
        pathname === '/hotel' ||
        pathname.startsWith('/hotel/') ||
        pathname === '/hostel' ||
        pathname.startsWith('/hostel/') ||
        pathname === '/hotelbooking' ||
        pathname.startsWith('/hotelbooking/') ||
        pathname === '/vacanrentalbooking' ||
        pathname.startsWith('/vacanrentalbooking/') ||
        pathname === '/subscription' ||
        pathname.startsWith('/subscription/') ||
        pathname === '/notification' ||
        pathname.startsWith('/notification/') ||
        pathname === '/profile' ||
        pathname.startsWith('/profile/') ||
        pathname === '/Aiassitance' ||
        pathname.startsWith('/Aiassitance/') ||
        pathname === '/ratingreview' ||
        pathname.startsWith('/ratingreview/') ||
        pathname === '/adsense' ||
        pathname.startsWith('/adsense/') ||
        pathname === '/mydocuements' ||
        pathname.startsWith('/mydocuements/') ||
        pathname === '/operations' ||
        pathname.startsWith('/operations/') ||
        pathname === '/vacationrental' ||
        pathname.startsWith('/vacationrental/') ||
        pathname === '/vacationbooking' ||
        pathname.startsWith('/vacationbooking/') ||
        pathname === '/help&support' ||
        pathname.startsWith('/help&support/') ||
        pathname.startsWith('/vendordashboard') ||
        pathname.startsWith('/usermarketplace') ||
        pathname === '/home/guestprofile' ||
        pathname.startsWith('/home/guestprofile')
    );
}

let isTransitionRunning = false;

export function syncDocumentTheme(
    pathname: string | null,
    theme: ThemeMode,
    coordinates?: { x: number; y: number }
): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';

    const onDashboard = isDashboardRoute(pathname);
    if (!onDashboard) {
        document.documentElement.classList.remove('dark');
        return 'light';
    }

    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved: 'light' | 'dark' = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    const isChanging = (resolved === 'dark') !== isCurrentlyDark;

    const applyThemeClasses = () => {
        if (resolved === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    if (!isChanging) {
        return resolved;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsViewTransition = typeof document !== 'undefined' && 'startViewTransition' in document;

    // Fallback if reduced motion or view transitions unavailable or another transition is running
    if (prefersReducedMotion || !supportsViewTransition || isTransitionRunning) {
        document.documentElement.classList.add('theme-transition');
        applyThemeClasses();
        setTimeout(() => {
            document.documentElement.classList.remove('theme-transition');
        }, 350);
        return resolved;
    }

    // Telegram-style corner-to-corner circular wave transition
    // Starts right at the bottom-left corner (0px, window.innerHeight) where the user profile / theme button sits,
    // and sweeps diagonally across the entire screen all the way to the opposite top-right corner.
    const startX = 0;
    const startY = window.innerHeight;
    const endRadius = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight));

    isTransitionRunning = true;

    try {
        const transition = (document as any).startViewTransition(() => {
            applyThemeClasses();
        });

        transition.ready
            ?.then(() => {
                const anim = document.documentElement.animate(
                    {
                        clipPath: [
                            `circle(0px at ${startX}px ${startY}px)`,
                            `circle(${endRadius}px at ${startX}px ${startY}px)`,
                        ],
                    },
                    {
                        duration: 650,
                        easing: 'cubic-bezier(0.2, 0, 0, 1)',
                        pseudoElement: '::view-transition-new(root)',
                    }
                );
                anim?.finished?.catch(() => {});
            })
            ?.catch(() => {
                // Suppress AbortError
            });

        transition.finished
            ?.catch(() => {})
            ?.finally(() => {
                isTransitionRunning = false;
            });
    } catch {
        applyThemeClasses();
        isTransitionRunning = false;
    }

    return resolved;
}

export function useDashboardTheme(storageKey: string = 'owner-theme-preference') {
    const pathname = usePathname();
    const [theme, setThemeState] = useState<ThemeMode>('system');
    const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
    const [mounted, setMounted] = useState(false);

    // Initial load
    useEffect(() => {
        try {
            const saved = (localStorage.getItem(storageKey) as ThemeMode) || 'system';
            setThemeState(saved);
            const resolved = syncDocumentTheme(pathname, saved);
            setResolvedTheme(resolved);
        } catch (e) {
            console.error('Error reading theme from localStorage:', e);
        }
        setMounted(true);
    }, [storageKey, pathname]);

    // Handle system theme changes when theme === 'system'
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = () => {
            if (theme === 'system') {
                const resolved = syncDocumentTheme(pathname, 'system');
                setResolvedTheme(resolved);
            }
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme, pathname]);

    // Listen for custom theme updates across components
    useEffect(() => {
        const handleCustomUpdate = (e: Event) => {
            const detail = (e as CustomEvent)?.detail;
            if (detail?.storageKey === storageKey && detail?.theme) {
                setThemeState(detail.theme);
                const isCurrentlyDark = document.documentElement.classList.contains('dark');
                setResolvedTheme(isCurrentlyDark ? 'dark' : 'light');
            }
        };

        window.addEventListener('dashboard-theme-change', handleCustomUpdate);
        return () => window.removeEventListener('dashboard-theme-change', handleCustomUpdate);
    }, [storageKey]);

    const setTheme = useCallback(
        (newTheme: ThemeMode, e?: React.MouseEvent | { clientX: number; clientY: number }) => {
            setThemeState(newTheme);
            try {
                localStorage.setItem(storageKey, newTheme);
            } catch (err) {
                console.error('Error saving theme to localStorage:', err);
            }

            const coordinates = e ? { x: e.clientX, y: e.clientY } : undefined;
            const resolved = syncDocumentTheme(pathname, newTheme, coordinates);
            setResolvedTheme(resolved);

            window.dispatchEvent(
                new CustomEvent('dashboard-theme-change', {
                    detail: { theme: newTheme, storageKey, coordinates },
                })
            );
        },
        [storageKey, pathname]
    );

    return {
        theme,
        setTheme,
        resolvedTheme,
        mounted,
    };
}
