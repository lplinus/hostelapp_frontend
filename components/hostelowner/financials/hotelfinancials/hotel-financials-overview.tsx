"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FinancialsLedgerView } from "../financials-ledger-view";
import {
    getHotelFinancialsOverview,
    createHotelExpense,
} from "@/services/financialsservices/hotel-financials.service";

export default function HotelFinancialsOverview() {
    const queryClient = useQueryClient();

    const { data: overviewData, isLoading } = useQuery({
        queryKey: ["hotelFinancialsOverview"],
        queryFn: getHotelFinancialsOverview,
    });

    const addExpenseMutation = useMutation({
        mutationFn: createHotelExpense,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["hotelFinancialsOverview"] });
            toast.success("Hotel expense recorded in ledger.");
        },
        onError: () => toast.error("Failed to save hotel expense."),
    });

    return (
        <FinancialsLedgerView
            streamLabel="Hotel"
            badgeLabel="Hotel Accounting"
            propertyNoun="Hotel"
            overviewData={overviewData}
            isLoading={isLoading}
            isAddingExpense={addExpenseMutation.isPending}
            onAddExpense={(payload) => addExpenseMutation.mutateAsync(payload)}
        />
    );
}
