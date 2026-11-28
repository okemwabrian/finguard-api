package com.finguard.finguard_api.publictools;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.finguard.finguard_api.publictools.LoanType;
import com.finguard.finguard_api.publictools.dto.PrequalifyRequest;
import com.finguard.finguard_api.publictools.dto.SimulateLoanRequest;
import com.finguard.finguard_api.publictools.service.PublicLoanToolsService;
import org.junit.jupiter.api.Test;
import org.hamcrest.Matchers;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PublicLoanToolsControllerTest {

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(
            new PublicLoanToolsController(new PublicLoanToolsService())
    ).build();

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void simulateLoanValidRequestReturns200() throws Exception {
        SimulateLoanRequest request = new SimulateLoanRequest(
                new BigDecimal("100000"), 12, LoanType.PERSONAL);

        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loanType").value("PERSONAL"))
                .andExpect(jsonPath("$.requestedAmount").value(100000))
                .andExpect(jsonPath("$.repaymentMonths").value(12))
                .andExpect(jsonPath("$.facilityFee").value(2500))
                .andExpect(jsonPath("$.exciseDuty").value(500))
                .andExpect(jsonPath("$.netDisbursementAmount").value(97000))
                .andExpect(jsonPath("$.totalUpfrontCharges").value(3000))
                .andExpect(jsonPath("$.amortizationSchedule.length()").value(12))
                .andExpect(jsonPath("$.effectiveAnnualPercentageRate").value(Matchers.greaterThan(0.0)));
    }

    @Test
    void simulateLoanBelowMinimumAmountReturns400() throws Exception {
        SimulateLoanRequest request = new SimulateLoanRequest(
                new BigDecimal("1000"), 12, LoanType.PERSONAL);

        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simulateLoanAboveMaximumAmountReturns400() throws Exception {
        SimulateLoanRequest request = new SimulateLoanRequest(
                new BigDecimal("999999"), 12, LoanType.PERSONAL);

        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simulateLoanInvalidMonthsReturns400() throws Exception {
        SimulateLoanRequest request = new SimulateLoanRequest(
                new BigDecimal("50000"), 0, LoanType.PERSONAL);

        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());

        request = new SimulateLoanRequest(new BigDecimal("50000"), 25, LoanType.PERSONAL);
        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simulateLoanMissingLoanTypeReturns400() throws Exception {
        SimulateLoanRequest request = new SimulateLoanRequest(
                new BigDecimal("50000"), 12, null);

        mockMvc.perform(post("/api/v1/public/simulate-loan")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void prequalifyValidRequestReturns200() throws Exception {
        PrequalifyRequest request = new PrequalifyRequest(
                new BigDecimal("50000"), new BigDecimal("100000"), new BigDecimal("10000"), 12);

        mockMvc.perform(post("/api/v1/public/prequalify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eligible").value(true))
                .andExpect(jsonPath("$.recommendedTier").value("PRIME"))
                .andExpect(jsonPath("$.approvalProbability").value(92))
                .andExpect(jsonPath("$.maxEligibleAmount").value(Matchers.greaterThan(0.0)));
    }

    @Test
    void prequalifyZeroIncomeReturns400() throws Exception {
        PrequalifyRequest request = new PrequalifyRequest(
                new BigDecimal("50000"), BigDecimal.ZERO, new BigDecimal("0"), 12);

        mockMvc.perform(post("/api/v1/public/prequalify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void prequalifyMissingFieldsReturns400() throws Exception {
        PrequalifyRequest request = new PrequalifyRequest(
                null, new BigDecimal("100000"), new BigDecimal("0"), 12);

        mockMvc.perform(post("/api/v1/public/prequalify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsBytes(request)))
                .andExpect(status().isBadRequest());
    }
}
