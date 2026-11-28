package com.finguard.finguard_api.publictools.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ScheduleEntry(
        Integer installmentNumber,
        LocalDate dueDate,
        BigDecimal openingBalance,
        BigDecimal installmentAmount,
        BigDecimal interestComponent,
        BigDecimal principalComponent,
        BigDecimal closingBalance,
        BigDecimal cumulativeRepayment
) {
}
