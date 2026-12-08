import type {ChildReport, ChildReportItem, ChildReportSummary} from "@models/child-report";
import {ApprovalStatus, type Transaction} from "@models/transaction";
import {GROWTH_ACTOR_ID} from "./growth-accrual";
import {hasCompletedLedgerBalances, type CompletedLedgerEntry} from "./ledger-entry";

export function buildChildReport(transactions: Transaction[]): ChildReport {
    const spendingItems = transactions
        .filter((transaction): transaction is CompletedLedgerEntry =>
            transaction.approved === ApprovalStatus.Approved
            && hasCompletedLedgerBalances(transaction))
        .map(toReportItem)
        .sort(newestFirst);
    const growthItems = transactions
        .filter((transaction): transaction is CompletedLedgerEntry =>
            transaction.actorId === GROWTH_ACTOR_ID
            && hasCompletedLedgerBalances(transaction))
        .map(toReportItem)
        .sort(newestFirst);

    return {
        spending: summarize(spendingItems),
        growth: summarize(growthItems),
    };
}

function toReportItem(transaction: CompletedLedgerEntry): ChildReportItem {
    return {
        id: transaction._id ?? `${transaction.childId}-${new Date(transaction.date).toISOString()}`,
        amount: transaction.amount,
        reason: transaction.reason,
        date: new Date(transaction.date).toISOString(),
        resultingBalance: transaction.finalBalance,
    };
}

function newestFirst(left: ChildReportItem, right: ChildReportItem): number {
    return new Date(right.date).getTime() - new Date(left.date).getTime();
}

function summarize(items: ChildReportItem[]): ChildReportSummary {
    return {
        total: roundCurrency(items.reduce((total, item) => total + item.amount, 0)),
        count: items.length,
        items,
    };
}

function roundCurrency(value: number): number {
    return Number(value.toFixed(2));
}
