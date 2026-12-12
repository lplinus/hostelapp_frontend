import { authApiClient } from "@/lib/api/auth-client";
import type {
    FinancialsOverviewResponse,
    PropertyExpenseApi,
} from "./financials.service";

export const getVacationFinancialsOverview = async (): Promise<FinancialsOverviewResponse> => {
    return authApiClient.get<FinancialsOverviewResponse>("/api/financials/vacation-rentals/overview/");
};

export const createVacationExpense = async (payload: {
    property_name: string;
    category: "housekeeping" | "maintenance" | "utilities" | "staff";
    description: string;
    amount: number;
    payment_mode?: "upi" | "bank_transfer" | "card";
}): Promise<PropertyExpenseApi> => {
    return authApiClient.post<PropertyExpenseApi>("/api/financials/vacation-rentals/expenses/", {
        ...payload,
        stream: "vacation_rental",
    });
};
