package com.finguard.finguard_api.publictools;

import com.finguard.finguard_api.publictools.LoanType;
import com.finguard.finguard_api.publictools.dto.PrequalifyRequest;
import com.finguard.finguard_api.publictools.dto.PrequalifyResponse;
import com.finguard.finguard_api.publictools.dto.ScheduleEntry;
import com.finguard.finguard_api.publictools.dto.SimulateLoanRequest;
import com.finguard.finguard_api.publictools.dto.SimulateLoanResponse;
import com.finguard.finguard_api.publictools.service.PublicLoanToolsService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PublicLoanToolsServiceTest {

    private static final BigDecimal TWO_THOUSAND = new BigDecimal("2000");
    private static final BigDecimal FIVE_HUNDRED = new BigDecimal("500");
    private final PublicLoanToolsService service = new PublicLoanToolsService();

    private SimulateLoanRequest request(BigDecimal amount, int months, LoanType type) {
        return new SimulateLoanRequest(amount, months, type);
    }

    private static void assertMoney(BigDecimal actual, BigDecimal expected) {
        assertEquals(0, actual.compareTo(expected));
    }

    @Test
    void simulatePersonalLoanUsesBigDecimalMath() {
        SimulateLoanResponse res = service.simulate(request(new BigDecimal("100000"), 12, LoanType.PERSONAL));

        assertMoney(res.requestedAmount(), new BigDecimal("100000"));
        assertEquals(12, res.repaymentMonths());
        assertEquals("PERSONAL", res.loanType());
        assertMoney(res.annualInterestRate(), new BigDecimal("12.00"));
        assertMoney(res.monthlyInterestRate(), new BigDecimal("0.01"));
        assertMoney(res.facilityFee(), new BigDecimal("2500"));
        assertMoney(res.exciseDuty(), new BigDecimal("500"));
        assertMoney(res.totalUpfrontCharges(), new BigDecimal("3000"));
        assertMoney(res.netDisbursementAmount(), new BigDecimal("97000"));
        assertTrue(res.monthlyInstallment().compareTo(new BigDecimal("8800")) >= 0);
        assertTrue(res.monthlyInstallment().compareTo(new BigDecimal("8900")) <= 0);
        assertEquals(0, res.totalRepayment().compareTo(res.totalCostOfCredit().add(res.netDisbursementAmount())));
        assertTrue(res.effectiveAnnualPercentageRate().compareTo(BigDecimal.ZERO) > 0);

        List<ScheduleEntry> schedule = res.amortizationSchedule();
        assertEquals(12, schedule.size());
        assertEquals(LocalDate.now().plusMonths(1), schedule.get(0).dueDate());
        assertMoney(schedule.get(0).interestComponent(), new BigDecimal("1000"));
        assertMoney(schedule.get(0).openingBalance(), new BigDecimal("100000"));
        assertEquals(0, schedule.get(11).closingBalance().compareTo(BigDecimal.ZERO));
        BigDecimal sum = schedule.stream()
                .map(ScheduleEntry::installmentAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, res.totalRepayment().compareTo(sum));
        assertEquals(0, res.totalRepayment().subtract(res.netDisbursementAmount()).compareTo(res.totalCostOfCredit()));

        for (ScheduleEntry e : schedule) {
            assertMoney(e.interestComponent(), e.openingBalance().multiply(new BigDecimal("0.01")).setScale(2, java.math.RoundingMode.HALF_UP));
            assertMoney(e.closingBalance(), e.openingBalance().subtract(e.principalComponent()).setScale(2, java.math.RoundingMode.HALF_UP));
        }
    }

    @Test
    void simulateLoanTypeDiffersByRateAndFee() {
        SimulateLoanResponse personal = service.simulate(request(new BigDecimal("100000"), 12, LoanType.PERSONAL));
        SimulateLoanResponse sme = service.simulate(request(new BigDecimal("100000"), 12, LoanType.SME_RESTOCK));
        SimulateLoanResponse salary = service.simulate(request(new BigDecimal("100000"), 12, LoanType.SALARY_ADVANCE));

        assertMoney(personal.facilityFee(), new BigDecimal("2500"));
        assertMoney(sme.facilityFee(), new BigDecimal("3000"));
        assertMoney(salary.facilityFee(), new BigDecimal("1500"));
        assertTrue(sme.monthlyInstallment().compareTo(personal.monthlyInstallment()) > 0);
        assertTrue(salary.monthlyInstallment().compareTo(personal.monthlyInstallment()) < 0);
        assertTrue(sme.effectiveAnnualPercentageRate().compareTo(salary.effectiveAnnualPercentageRate()) > 0);
    }

    @Test
    void shortTermLowerTotalCost() {
        SimulateLoanResponse six = service.simulate(request(new BigDecimal("100000"), 6, LoanType.PERSONAL));
        SimulateLoanResponse twelve = service.simulate(request(new BigDecimal("100000"), 12, LoanType.PERSONAL));

        assertEquals(6, six.amortizationSchedule().size());
        assertEquals(12, twelve.amortizationSchedule().size());
        assertTrue(six.totalCostOfCredit().compareTo(twelve.totalCostOfCredit()) < 0);
        assertTrue(six.monthlyInstallment().compareTo(twelve.monthlyInstallment()) > 0);
    }

    @Test
    void prequalifyPrimeTier() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("50000"), new BigDecimal("100000"), new BigDecimal("10000"), 12));

        assertTrue(res.eligible());
        assertEquals("PRIME", res.recommendedTier());
        assertEquals(92, res.approvalProbability());
        assertTrue(res.approvalProbability() >= 0 && res.approvalProbability() <= 100);
        assertTrue(res.maxEligibleAmount().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(res.explanation().toLowerCase().contains("no hard crb"));
        assertTrue(res.explanation().toLowerCase().contains("credit file footprint"));
    }

    @Test
    void prequalifyHighDtiDeclined() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("50000"), new BigDecimal("100000"), new BigDecimal("60000"), 12));

        assertFalse(res.eligible());
        assertEquals("DECLINED", res.recommendedTier());
        assertEquals(0, res.approvalProbability());
        assertEquals(0, res.maxEligibleAmount().compareTo(BigDecimal.ZERO));
        assertTrue(res.explanation().toLowerCase().contains("no hard crb"));
    }

    @Test
    void prequalifyStarterTier() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("20000"), new BigDecimal("100000"), new BigDecimal("38000"), 12));

        assertEquals("STARTER", res.recommendedTier());
        assertTrue(res.eligible());
        assertTrue(res.approvalProbability() > 0 && res.approvalProbability() < 70);
        assertTrue(res.explanation().toLowerCase().contains("no hard crb"));
    }

    @Test
    void prequalifyRequestedAmountAboveCapDowngradesFromPrime() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("500000"), new BigDecimal("100000"), new BigDecimal("10000"), 12));

        assertTrue(res.maxEligibleAmount().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(res.maxEligibleAmount().compareTo(new BigDecimal("500000")) < 0);
        assertFalse(res.eligible());
        assertTrue(res.explanation().toLowerCase().contains("no hard crb"));
    }

    @Test
    void prequalifyZeroIncomeDeclinedWithoutCrash() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("50000"), BigDecimal.ZERO, new BigDecimal("0"), 12));

        assertFalse(res.eligible());
        assertEquals("DECLINED", res.recommendedTier());
    }

    @Test
    void prequalifyDeclinedHasZeroMaxEligible() {
        PrequalifyResponse res = service.prequalify(new PrequalifyRequest(
                new BigDecimal("50000"), new BigDecimal("100000"), new BigDecimal("60000"), 12));

        assertFalse(res.eligible());
        assertEquals(0, res.maxEligibleAmount().compareTo(BigDecimal.ZERO));
        assertTrue(res.explanation().toLowerCase().contains("maximum supportable amount based on income: kes 0.00")
                || res.explanation().toLowerCase().contains("kes 0"));
    }

    @Test
    void prequalifyProbabilityAlwaysInRange() {
        PrequalifyResponse low = service.prequalify(new PrequalifyRequest(
                new BigDecimal("50000"), new BigDecimal("10000"), new BigDecimal("5000"), 24));
        PrequalifyResponse high = service.prequalify(new PrequalifyRequest(
                new BigDecimal("10000"), new BigDecimal("200000"), new BigDecimal("0"), 6));

        assertTrue(low.approvalProbability() >= 0 && low.approvalProbability() <= 100);
        assertTrue(high.approvalProbability() >= 0 && high.approvalProbability() <= 100);
        assertTrue(high.approvalProbability() > low.approvalProbability());
    }
}
