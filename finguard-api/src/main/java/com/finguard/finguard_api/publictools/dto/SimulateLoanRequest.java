package com.finguard.finguard_api.publictools.dto;

import com.finguard.finguard_api.publictools.LoanType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record SimulateLoanRequest(
        @NotNull(message = "requestedAmount is required")
        @DecimalMin(value = "5000", message = "requestedAmount must be at least KES 5,000")
        @DecimalMax(value = "500000", message = "requestedAmount must not exceed KES 500,000")
        BigDecimal requestedAmount,

        @NotNull(message = "repaymentMonths is required")
        @Min(value = 1, message = "repaymentMonths must be between 1 and 24")
        @Max(value = 24, message = "repaymentMonths must be between 1 and 24")
        Integer repaymentMonths,

        @NotNull(message = "loanType is required")
        LoanType loanType
) {
}
