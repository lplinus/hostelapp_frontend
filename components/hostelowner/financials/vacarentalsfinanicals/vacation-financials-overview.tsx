"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FinancialsLedgerView } from "../financials-ledger-view";
import {
    getVacationFinancialsOverview,
    createVacationExpense,
} from "@/services/financialsservices/vacation-financials.service";

export default function VacationFinancialsOverview() {
    const queryClient = useQueryClient();

    const { data: overviewData, isLoading } = useQuery({
        queryKey: ["vacationFinancialsOverview"],
        queryFn: getVacationFinancialsOverview,
    });

    const addExpenseMutation = useMutation({
        mutationFn: createVacationExpense,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["vacationFinancialsOverview"] });
            toast.success("Vacation rental expense recorded in ledger.");
        },
        onError: () => toast.error("Failed to save vacation rental expense."),
    });

    return (
        <FinancialsLedgerView
            streamLabel="Vacation Rental"
            badgeLabel="Vacation Rental Accounting"
            propertyNoun="Property"
            overviewData={overviewData}
            isLoading={isLoading}
            isAddingExpense={addExpenseMutation.isPending}
            onAddExpense={(payload) => addExpenseMutation.mutateAsync(payload)}
        />
    );
}
