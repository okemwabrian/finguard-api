package com.finguard.finguard_api.publictools.dto;

import java.math.BigDecimal;

public record PrequalifyResponse(
        Boolean eligible,
        Integer approvalProbability,
        String recommendedTier,
        BigDecimal maxEligibleAmount,
        BigDecimal debtToIncomeRatio,
        BigDecimal estimatedMonthlyInstallment,
        String explanation,
        String financialAdvice
) {
}
