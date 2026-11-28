package com.finguard.finguard_api.publictools.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PrequalifyRequest(
        @NotNull(message = "requestedAmount is required")
        @DecimalMin(value = "0", inclusive = false, message = "requestedAmount must be greater than 0")
        BigDecimal requestedAmount,

        @NotNull(message = "monthlyIncome is required")
        @DecimalMin(value = "0", inclusive = false, message = "monthlyIncome must be greater than 0")
        BigDecimal monthlyIncome,

        @NotNull(message = "existingMonthlyDebt is required")
        @DecimalMin(value = "0", message = "existingMonthlyDebt must not be negative")
        BigDecimal existingMonthlyDebt,

        @NotNull(message = "repaymentMonths is required")
        @Min(value = 1, message = "repaymentMonths must be at least 1")
        @Max(value = 24, message = "repaymentMonths must not exceed 24")
        Integer repaymentMonths
) {
}
