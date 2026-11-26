import { authApiClient } from "@/lib/api/auth-client";
import type {
    HousekeepingTask,
    PropertyDateBlock,
    DigitalGuestAccess,
    SecurityDepositLedger,
    LiveCalendarMatrix,
    LiveOperationsAnalytics,
    LiveMealPlan,
    LiveSeasonalMultiplier,
    LiveMinStayRule,
    LivePromoCoupon,
} from "@/types/liveoperations.types";

const extractResults = <T>(data: any): T[] => {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
};

// ── 1. Calendar Matrix & Date Blocks ──────────────────────────────────────────

export const getLiveCalendarMatrix = async (params?: {
    stream?: string;
    start_date?: string;
    days?: number;
}): Promise<LiveCalendarMatrix> => {
    return authApiClient.get<LiveCalendarMatrix>("/api/liveoperations/calendar/", { params });
};

export const createPropertyDateBlock = async (
    data: Partial<PropertyDateBlock>
): Promise<PropertyDateBlock> => {
    return authApiClient.post<PropertyDateBlock>("/api/liveoperations/date-blocks/", data);
};

export const deletePropertyDateBlock = async (id: string | number): Promise<void> => {
    return authApiClient.delete<void>(`/api/liveoperations/date-blocks/${id}/`);
};

// ── 2. Housekeeping Operations ────────────────────────────────────────────────

export const getHousekeepingTasks = async (params?: {
    stream?: string;
    status?: string;
}): Promise<HousekeepingTask[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/housekeeping/", { params });
    return extractResults<HousekeepingTask>(data);
};

export const markHousekeepingReady = async (
    taskId: string | number
): Promise<{ message: string; task: HousekeepingTask }> => {
    return authApiClient.post<{ message: string; task: HousekeepingTask }>(
        `/api/liveoperations/housekeeping/${taskId}/mark-ready/`,
        {}
    );
};

export const updateHousekeepingTask = async (
    taskId: string | number,
    data: Partial<HousekeepingTask>
): Promise<HousekeepingTask> => {
    return authApiClient.patch<HousekeepingTask>(
        `/api/liveoperations/housekeeping/${taskId}/`,
        data
    );
};

// ── 3. Front Desk & Guest Access CRM ──────────────────────────────────────────

export const getDigitalGuestAccess = async (params?: {
    stream?: string;
}): Promise<DigitalGuestAccess[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/guest-access/", { params });
    return extractResults<DigitalGuestAccess>(data);
};

export const sendGuestAccessInstructions = async (
    id: string | number
): Promise<{ message: string; access: DigitalGuestAccess }> => {
    return authApiClient.post<{ message: string; access: DigitalGuestAccess }>(
        `/api/liveoperations/guest-access/${id}/send-instructions/`,
        {}
    );
};

// ── 4. Security Deposit Ledger ────────────────────────────────────────────────

export const getSecurityDeposits = async (): Promise<SecurityDepositLedger[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/security-deposits/");
    return extractResults<SecurityDepositLedger>(data);
};

export const releaseSecurityDeposit = async (
    id: string | number
): Promise<{ message: string; deposit: SecurityDepositLedger }> => {
    return authApiClient.post<{ message: string; deposit: SecurityDepositLedger }>(
        `/api/liveoperations/security-deposits/${id}/release/`,
        {}
    );
};

// ── 5. Operations Analytics & KPIs ────────────────────────────────────────────

export const getLiveOperationsAnalytics = async (params?: {
    stream?: string;
}): Promise<LiveOperationsAnalytics> => {
    return authApiClient.get<LiveOperationsAnalytics>("/api/liveoperations/analytics/", {
        params,
    });
};

// ── 6. Dynamic Rates (Meal Plans, Multipliers, MinLOS, Coupons) ───────────────

export const getLiveMealPlans = async (): Promise<LiveMealPlan[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/meal-plans/");
    return extractResults<LiveMealPlan>(data);
};

export const updateLiveMealPlan = async (
    id: number | string,
    data: Partial<LiveMealPlan>
): Promise<LiveMealPlan> => {
    return authApiClient.patch<LiveMealPlan>(`/api/liveoperations/meal-plans/${id}/`, data);
};

export const getLiveSeasonalMultipliers = async (): Promise<LiveSeasonalMultiplier[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/seasonal-multipliers/");
    return extractResults<LiveSeasonalMultiplier>(data);
};

export const getLiveMinStayRules = async (): Promise<LiveMinStayRule[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/min-stay-rules/");
    return extractResults<LiveMinStayRule>(data);
};

export const saveLiveMinStayRule = async (
    id: number | string | null,
    data: Partial<LiveMinStayRule>
): Promise<LiveMinStayRule> => {
    if (id) {
        return authApiClient.patch<LiveMinStayRule>(`/api/liveoperations/min-stay-rules/${id}/`, data);
    }
    return authApiClient.post<LiveMinStayRule>("/api/liveoperations/min-stay-rules/", data);
};

export const getLivePromoCoupons = async (): Promise<LivePromoCoupon[]> => {
    const data = await authApiClient.get<any>("/api/liveoperations/promo-coupons/");
    return extractResults<LivePromoCoupon>(data);
};

export const createLivePromoCoupon = async (
    data: Partial<LivePromoCoupon>
): Promise<LivePromoCoupon> => {
    return authApiClient.post<LivePromoCoupon>("/api/liveoperations/promo-coupons/", data);
};
