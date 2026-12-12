'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { refreshAccessToken, isBackendUnavailable } from '@/lib/auth';
import { tokenManager } from '@/lib/token';
import VisitorActivityTracker from '@/components/leads/VisitorActivityTracker';

interface ProvidersProps {
    children: React.ReactNode;
    isAuthenticated?: boolean;
}

function getLoginRedirectPath(pathname: string): string | null {
    if (pathname.startsWith('/admin')) return '/owner/login';
    if (
        pathname.startsWith('/owner') &&
        !pathname.startsWith('/owner/login') &&
        !pathname.startsWith('/owner/register')
    ) {
        return '/owner/login';
    }
    if (
        pathname.startsWith('/dashboard') ||
        pathname.startsWith('/profile') ||
        (pathname.startsWith('/hostel') && !pathname.startsWith('/hostels')) ||
        (pathname.startsWith('/hotel') && !pathname.startsWith('/hotels')) ||
        pathname.startsWith('/vacationrental') ||
        pathname.startsWith('/rooms') ||
        pathname.startsWith('/bookings') ||
        pathname.startsWith('/ratingreview') ||
        pathname.startsWith('/settings') ||
        pathname.startsWith('/help') ||
        pathname.startsWith('/usermarketplace') ||
        pathname.startsWith('/subscription') ||
        pathname.startsWith('/notification') ||
        pathname.startsWith('/financials') ||
        pathname.startsWith('/operations') ||
        pathname.startsWith('/mydocuements') ||
        pathname.startsWith('/Aiassitance') ||
        pathname.startsWith('/adsense') ||
        pathname.startsWith('/hotelbooking') ||
        pathname.startsWith('/vacationbooking') ||
        pathname.startsWith('/vacanrentalbooking') ||
        pathname.startsWith('/home/guestprofile') ||
        pathname.startsWith('/vendordashboard')
    ) {
        return '/login';
    }
    return null;
}

export default function Providers({ children, isAuthenticated }: ProvidersProps) {
    const [queryClient] = useState(() => new QueryClient());

    // If the server detected an authenticated session (via HttpOnly cookies),
    // proactively hydrate the auth state into React Query's cache AND refresh.
    useEffect(() => {
        const handleAuthFailure = () => {
            if (isBackendUnavailable()) return;

            queryClient.setQueryData(['authUser'], null);
            queryClient.invalidateQueries({ queryKey: ['authUser'] });

            // Force clear cookies JS can access
            document.cookie = 'auth_status=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax';
            document.cookie = 'user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax';

            const loginPath = getLoginRedirectPath(window.location.pathname);
            if (loginPath) {
                window.location.replace(loginPath);
            }
        };

        if (isAuthenticated) {
            // Set a placeholder state ONLY if we don't already have one.
            // This prevents flickering Header for returning users.
            const existingUser = queryClient.getQueryData(['authUser']);
            if (!existingUser) {
                queryClient.setQueryData(['authUser'], { id: -1, username: 'placeholder', isPlaceholder: true });
            }

            refreshAccessToken().then((token) => {
                if (!token) {
                    handleAuthFailure();
                }
            });
        }

        const verifyOnResume = () => {
            if (document.visibilityState === 'hidden') return;
            const loginPath = getLoginRedirectPath(window.location.pathname);
            if (!loginPath) return;

            const currentToken = tokenManager.getAccessToken();
            if (!tokenManager.isTokenValid(currentToken)) {
                refreshAccessToken().then((token) => {
                    if (!token) {
                        handleAuthFailure();
                    }
                });
            }
        };

        document.addEventListener('visibilitychange', verifyOnResume);
        window.addEventListener('pageshow', verifyOnResume);
        return () => {
            document.removeEventListener('visibilitychange', verifyOnResume);
            window.removeEventListener('pageshow', verifyOnResume);
        };
    }, [isAuthenticated, queryClient]);

    return (
        <QueryClientProvider client={queryClient}>
            <VisitorActivityTracker />
            {children}
        </QueryClientProvider>
    );
}
