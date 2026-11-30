package com.finguard.finguard_api.user;

public enum Role {
    USER,
    STAFF,
    ADMIN,
    /**
     * Legacy roles retained so existing database rows continue to deserialize.
     */
    @Deprecated
    LOAN_OFFICER,
    @Deprecated
    CREDIT_ANALYST,
    @Deprecated
    AUDITOR,
    @Deprecated
    SUPER_ADMIN,
    @Deprecated
    BORROWER;

    public boolean isBorrower() {
        return canonical(this) == USER;
    }

    public boolean isStaff() {
        return canonical(this) == STAFF;
    }

    public static Role canonical(Role role) {
        if (role == null) {
            return null;
        }
        return switch (role) {
            case BORROWER -> USER;
            case LOAN_OFFICER, CREDIT_ANALYST, AUDITOR -> STAFF;
            case SUPER_ADMIN -> ADMIN;
            default -> role;
        };
    }
}
