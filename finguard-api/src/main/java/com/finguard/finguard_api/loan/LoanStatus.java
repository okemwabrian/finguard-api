package com.finguard.finguard_api.loan;

public enum LoanStatus {
    PENDING,
    UNDER_REVIEW,
    CORRECTION_REQUIRED,
    APPROVED,
    REJECTED,
    DISBURSED;

    public boolean canTransitionTo(LoanStatus next) {
        return switch (this) {
            case PENDING -> next == UNDER_REVIEW || next == APPROVED || next == REJECTED;
            case UNDER_REVIEW -> next == APPROVED || next == REJECTED || next == CORRECTION_REQUIRED;
            case CORRECTION_REQUIRED -> next == PENDING || next == UNDER_REVIEW;
            case APPROVED, REJECTED, DISBURSED -> false;
        };
    }
}
