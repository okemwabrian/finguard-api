package com.finguard.finguard_api.publictools.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SimulateLoanResponse(
        BigDecimal requestedAmount,
        Integer repaymentMonths,
        String loanType,
        BigDecimal annualInterestRate,
        BigDecimal monthlyInterestRate,
        BigDecimal principal,
        BigDecimal facilityFee,
        BigDecimal exciseDuty,
        BigDecimal totalUpfrontCharges,
        BigDecimal netDisbursementAmount,
        BigDecimal monthlyInstallment,
        BigDecimal totalRepayment,
        BigDecimal totalCostOfCredit,
        BigDecimal effectiveAnnualPercentageRate,
        List<ScheduleEntry> amortizationSchedule
) {
}
