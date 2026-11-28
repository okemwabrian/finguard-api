package com.finguard.finguard_api.publictools.service;

import com.finguard.finguard_api.publictools.LoanType;
import com.finguard.finguard_api.publictools.dto.PrequalifyRequest;
import com.finguard.finguard_api.publictools.dto.PrequalifyResponse;
import com.finguard.finguard_api.publictools.dto.ScheduleEntry;
import com.finguard.finguard_api.publictools.dto.SimulateLoanRequest;
import com.finguard.finguard_api.publictools.dto.SimulateLoanResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PublicLoanToolsService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal TWELVE = new BigDecimal("12");
    private static final BigDecimal ZERO = BigDecimal.ZERO;
    private static final BigDecimal ONE = BigDecimal.ONE;
    private static final BigDecimal EXCISE_DUTY_PERCENT = new BigDecimal("20"); // 20% excise duty on facility fee
    private static final BigDecimal DEBT_SERVICE_CAP = new BigDecimal("40"); // 40% of income may service debt

    private static final Map<LoanType, BigDecimal> ANNUAL_INTEREST_RATE = Map.of(
            LoanType.PERSONAL, new BigDecimal("12.00"),
            LoanType.SME_RESTOCK, new BigDecimal("14.50"),
            LoanType.SALARY_ADVANCE, new BigDecimal("9.50")
    );

    private static final Map<LoanType, BigDecimal> FACILITY_FEE_PERCENT = Map.of(
            LoanType.PERSONAL, new BigDecimal("2.50"),
            LoanType.SME_RESTOCK, new BigDecimal("3.00"),
            LoanType.SALARY_ADVANCE, new BigDecimal("1.50")
    );

    public SimulateLoanResponse simulate(SimulateLoanRequest request) {
        BigDecimal principal = request.requestedAmount();
        int months = request.repaymentMonths();
        LoanType loanType = request.loanType();

        BigDecimal annualRate = ANNUAL_INTEREST_RATE.get(loanType);
        BigDecimal monthlyRate = annualRate.divide(HUNDRED, 10, RoundingMode.HALF_UP)
                .divide(TWELVE, 10, RoundingMode.HALF_UP);

        BigDecimal facilityFee = principal
                .multiply(FACILITY_FEE_PERCENT.get(loanType))
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal exciseDuty = facilityFee
                .multiply(EXCISE_DUTY_PERCENT)
                .divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal totalUpfrontCharges = facilityFee.add(exciseDuty);
        BigDecimal netDisbursementAmount = principal.subtract(totalUpfrontCharges);

        BigDecimal monthlyInstallment = computeInstallment(principal, monthlyRate, months);

        List<ScheduleEntry> schedule = buildSchedule(principal, monthlyRate, monthlyInstallment, months);

        BigDecimal totalRepayment = schedule.stream()
                .map(ScheduleEntry::installmentAmount)
                .reduce(ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalCostOfCredit = totalRepayment.subtract(netDisbursementAmount);
        BigDecimal apr = totalCostOfCredit
                .divide(netDisbursementAmount, 6, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("12"))
                .divide(new BigDecimal(months), 4, RoundingMode.HALF_UP)
                .multiply(HUNDRED)
                .setScale(2, RoundingMode.HALF_UP);

        return new SimulateLoanResponse(
                principal,
                months,
                loanType.name(),
                annualRate,
                monthlyRate.setScale(6, RoundingMode.HALF_UP),
                principal,
                facilityFee,
                exciseDuty,
                totalUpfrontCharges,
                netDisbursementAmount,
                monthlyInstallment,
                totalRepayment,
                totalCostOfCredit,
                apr,
                schedule
        );
    }

    public PrequalifyResponse prequalify(PrequalifyRequest request) {
        BigDecimal income = request.monthlyIncome();
        BigDecimal debt = request.existingMonthlyDebt();
        BigDecimal requested = request.requestedAmount();
        int months = request.repaymentMonths();

        boolean hasIncome = income != null && income.signum() > 0;

        BigDecimal dti = hasIncome
                ? debt.divide(income, 6, RoundingMode.HALF_UP).multiply(HUNDRED)
                : new BigDecimal("100");

        BigDecimal annualRate = ANNUAL_INTEREST_RATE.get(LoanType.PERSONAL);
        BigDecimal monthlyRate = annualRate.divide(HUNDRED, 10, RoundingMode.HALF_UP).divide(TWELVE, 10, RoundingMode.HALF_UP);
        BigDecimal estimatedEmi = computeInstallment(requested, monthlyRate, months);

        BigDecimal totalDebtRatio = hasIncome
                ? debt.add(estimatedEmi).divide(income, 6, RoundingMode.HALF_UP).multiply(HUNDRED)
                : new BigDecimal("100");

        BigDecimal affordableEmi = hasIncome
                ? income.multiply(DEBT_SERVICE_CAP).divide(HUNDRED, 2, RoundingMode.HALF_UP).subtract(debt)
                : ZERO;

        BigDecimal maxEligibleAmount = ZERO;
        if (affordableEmi.signum() > 0) {
            BigDecimal onePlusR = ONE.add(monthlyRate);
            BigDecimal discountFactor = onePlusR.pow(months);
            BigDecimal denominator = ONE.subtract(ONE.divide(discountFactor, 12, RoundingMode.HALF_UP));
            maxEligibleAmount = affordableEmi.multiply(denominator).divide(monthlyRate, 2, RoundingMode.HALF_UP);
            if (maxEligibleAmount.signum() < 0) {
                maxEligibleAmount = ZERO;
            }
        }

        String tier;
        Integer probability;
        boolean eligible;

        if (!hasIncome || dti.compareTo(new BigDecimal("50")) > 0
                || totalDebtRatio.compareTo(new BigDecimal("50")) > 0
                || maxEligibleAmount.compareTo(ZERO) <= 0) {
            tier = "DECLINED";
            probability = 0;
            eligible = false;
        } else if (dti.compareTo(new BigDecimal("20")) <= 0 && totalDebtRatio.compareTo(new BigDecimal("30")) <= 0) {
            tier = "PRIME";
            probability = 92;
            eligible = true;
        } else if (dti.compareTo(new BigDecimal("35")) <= 0 && totalDebtRatio.compareTo(new BigDecimal("40")) <= 0) {
            tier = "STANDARD";
            probability = 72;
            eligible = true;
        } else {
            tier = "STARTER";
            probability = 45;
            eligible = true;
        }

        if (eligible && requested.compareTo(maxEligibleAmount) > 0) {
            if ("PRIME".equals(tier)) {
                tier = "STANDARD";
                probability = 60;
            } else if ("STANDARD".equals(tier)) {
                tier = "STARTER";
                probability = 40;
            } else {
                tier = "DECLINED";
                probability = 10;
                eligible = false;
            }
        }

        String explanation = buildExplanation(tier, dti, totalDebtRatio, eligible, requested, maxEligibleAmount);

        return new PrequalifyResponse(
                eligible,
                probability,
                tier,
                maxEligibleAmount.setScale(2, RoundingMode.HALF_UP),
                dti.setScale(2, RoundingMode.HALF_UP),
                estimatedEmi.setScale(2, RoundingMode.HALF_UP),
                explanation
        );
    }

    private BigDecimal computeInstallment(BigDecimal principal, BigDecimal monthlyRate, int months) {
        if (monthlyRate.signum() <= 0) {
            return principal.divide(new BigDecimal(months), 2, RoundingMode.HALF_UP);
        }
        BigDecimal onePlusR = ONE.add(monthlyRate);
        BigDecimal discountFactor = onePlusR.pow(months);
        BigDecimal denominator = ONE.subtract(ONE.divide(discountFactor, 12, RoundingMode.HALF_UP));
        return principal.multiply(monthlyRate).divide(denominator, 2, RoundingMode.HALF_UP);
    }

    private List<ScheduleEntry> buildSchedule(BigDecimal principal, BigDecimal monthlyRate,
                                              BigDecimal installment, int months) {
        List<ScheduleEntry> schedule = new ArrayList<>();
        BigDecimal balance = principal;
        BigDecimal cumulative = ZERO;
        LocalDate dueDate = LocalDate.now().plusMonths(1);

        for (int i = 1; i <= months; i++) {
            BigDecimal interest = balance.multiply(monthlyRate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal principalComponent;
            BigDecimal closingBalance;
            BigDecimal amount;
            if (i == months) {
                principalComponent = balance;
                closingBalance = ZERO;
                amount = interest.add(balance).setScale(2, RoundingMode.HALF_UP);
            } else {
                principalComponent = installment.subtract(interest).setScale(2, RoundingMode.HALF_UP);
                closingBalance = balance.subtract(principalComponent).setScale(2, RoundingMode.HALF_UP);
                amount = installment;
            }
            cumulative = cumulative.add(amount).setScale(2, RoundingMode.HALF_UP);
            schedule.add(new ScheduleEntry(
                    i,
                    dueDate,
                    balance,
                    amount,
                    interest,
                    principalComponent,
                    closingBalance,
                    cumulative
            ));
            balance = closingBalance;
            dueDate = dueDate.plusMonths(1);
        }
        return schedule;
    }

    private String buildExplanation(String tier, BigDecimal dti, BigDecimal totalDebtRatio,
                                    boolean eligible, BigDecimal requested, BigDecimal maxEligible) {
        StringBuilder sb = new StringBuilder();
        sb.append("Instant soft-check result: ").append(tier).append(". ");
        sb.append("Your debt-to-income ratio is ").append(format(dti)).append("% of monthly income, ");
        sb.append("and estimated total debt service (including this loan) is ").append(format(totalDebtRatio)).append("%. ");
        sb.append("This is a pre-qualification indication only; no hard CRB (credit reference bureau) check was triggered ");
        sb.append("and no credit file footprint is left. ");
        if (eligible) {
            sb.append("Based on your income, you appear eligible to proceed. ");
            sb.append("Maximum supportable amount at this tier: KES ").append(format(maxEligible)).append(".");
        } else {
            sb.append("Based on your current income and debt obligations, the requested amount is not supported. ");
            sb.append("Maximum supportable amount based on income: KES ").append(format(maxEligible)).append(".");
        }
        return sb.toString().trim();
    }

    private String format(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString();
    }
}
