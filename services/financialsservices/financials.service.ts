import { authApiClient } from "@/lib/api/auth-client";

export type FinancialStreamParam = "hotel" | "vacation_rental";

export interface FinancialTransactionApi {
    id: string | number;
    stream: FinancialStreamParam;
    reference: string;
    property_name: string;
    transaction_type: string;
    transaction_type_display?: string;
    amount: string | number;
    status: string;
    status_display?: string;
    transaction_date: string;
}

export interface PayoutBatchApi {
    id: string | number;
    stream: FinancialStreamParam;
    batch_id: string;
    property_summary: string;
    period: string;
    gross_amount: string | number;
    platform_fee: string | number;
    net_payout: string | number;
    bank_account: string;
    status: string;
    status_display?: string;
    payout_date: string;
}

export interface GstInvoiceApi {
    id: string | number;
    stream: FinancialStreamParam;
    invoice_no: string;
    guest_name: string;
    property_name: string;
    taxable_amount: string | number;
    gst_amount: string | number;
    total_amount: string | number;
    status: string;
    status_display?: string;
    invoice_date: string;
}

export interface PropertyExpenseApi {
    id: string | number;
    stream: FinancialStreamParam;
    property_name: string;
    category: "housekeeping" | "maintenance" | "utilities" | "staff";
    category_display?: string;
    description: string;
    amount: string | number;
    payment_mode: "upi" | "bank_transfer" | "card";
    payment_mode_display?: string;
    expense_date: string;
}

export interface FinancialsOverviewResponse {
    stream: FinancialStreamParam;
    gross_revenue: number;
    net_payouts: number;
    pending_settlement: number;
    gst_collected: number;
    total_expenses: number;
    transactions: FinancialTransactionApi[];
    payouts: PayoutBatchApi[];
    invoices: GstInvoiceApi[];
    expenses: PropertyExpenseApi[];
}

export const getFinancialsOverview = async (
    stream: FinancialStreamParam
): Promise<FinancialsOverviewResponse> => {
    return authApiClient.get<FinancialsOverviewResponse>("/api/financials/overview/", {
        params: { stream },
    });
};

export const createPropertyExpense = async (payload: {
    stream: FinancialStreamParam;
    property_name: string;
    category: "housekeeping" | "maintenance" | "utilities" | "staff";
    description: string;
    amount: number;
    payment_mode?: "upi" | "bank_transfer" | "card";
}): Promise<PropertyExpenseApi> => {
    return authApiClient.post<PropertyExpenseApi>("/api/financials/expenses/", payload);
};
