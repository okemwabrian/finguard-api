package com.finguard.finguard_api.publictools.service;

import com.finguard.finguard_api.publictools.LoanType;
import com.finguard.finguard_api.publictools.dto.PrequalifyRequest;
import com.finguard.finguard_api.publictools.dto.PrequalifyResponse;
import com.finguard.finguard_api.publictools.dto.ScheduleEntry;
import com.finguard.finguard_api.publictools.dto.SimulateLoanRequest;
import com.finguard.finguard_api.publictools.dto.SimulateLoanResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class PublicLoanToolsService {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.model:gemini-2.5-flash}")
    private String model;

    public PublicLoanToolsService() {
        this.restClient = null;
        this.objectMapper = null;
    }

    @Autowired
    public PublicLoanToolsService(ObjectMapper objectMapper) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.restClient = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .requestFactory(factory)
                .build();
        this.objectMapper = objectMapper;
    }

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

        BigDecimal finalMaxEligible = maxEligibleAmount;
        String explanation = buildExplanation(tier, dti, totalDebtRatio, eligible, requested, finalMaxEligible);
        String financialAdvice = buildFinancialAdvice(tier, dti, totalDebtRatio, eligible, months, finalMaxEligible);

        GeminiBorrowLimitResult aiResult = consultGeminiBorrowLimit(
                income, debt, requested, months, tier, dti, totalDebtRatio, eligible, maxEligibleAmount
        );
        if (aiResult != null) {
            if (aiResult.maxBorrowAmount() != null && eligible && maxEligibleAmount.signum() > 0) {
                // Keep AI estimate within safe bounds of deterministic affordability (50% to 105% of cap)
                BigDecimal minBound = maxEligibleAmount.multiply(new BigDecimal("0.50"));
                BigDecimal maxBound = maxEligibleAmount.multiply(new BigDecimal("1.05"));
                BigDecimal aiMax = aiResult.maxBorrowAmount().setScale(2, RoundingMode.HALF_UP);
                if (aiMax.compareTo(minBound) >= 0 && aiMax.compareTo(maxBound) <= 0) {
                    finalMaxEligible = aiMax;
                }
            }
            if (aiResult.casualExplanation() != null && !aiResult.casualExplanation().isBlank()) {
                explanation = aiResult.casualExplanation().trim();
            }
            if (aiResult.financialAdvice() != null && !aiResult.financialAdvice().isBlank()) {
                financialAdvice = aiResult.financialAdvice().trim();
            }
        }

        return new PrequalifyResponse(
                eligible,
                probability,
                tier,
                finalMaxEligible.setScale(2, RoundingMode.HALF_UP),
                dti.setScale(2, RoundingMode.HALF_UP),
                estimatedEmi.setScale(2, RoundingMode.HALF_UP),
                explanation,
                financialAdvice
        );
    }

    private GeminiBorrowLimitResult consultGeminiBorrowLimit(
            BigDecimal income, BigDecimal debt, BigDecimal requested, int months,
            String tier, BigDecimal dti, BigDecimal totalDebtRatio, boolean eligible, BigDecimal deterministicMax
    ) {
        if (restClient == null || objectMapper == null || apiKey == null || apiKey.isBlank()) {
            return null;
        }

        String systemPrompt = """
                You are a friendly, casual digital lending & personal finance advisor at FinGuard.
                Calculate the maximum loan amount (in KES) the user can comfortably borrow over their chosen months, keeping total monthly debt under 40% of their monthly income at ~12% p.a. reducing balance.
                Return ONLY a JSON object with:
                - "maxBorrowAmount": number (0 if not eligible, otherwise realistic max KES amount close to the affordable limit)
                - "casualExplanation": string (2-3 warm, casual, plain-English sentences talking directly to "you", mentioning their max KES limit, that it's just a quick soft check with no hard CRB check and no credit file footprint).
                - "financialAdvice": string (2-3 practical, casual personal finance tips tailored to their income, existing debt %, and loan term — e.g. emergency buffer, keeping DTI healthy, or optimizing repayment period).
                """;

        String userPrompt = """
                Monthly income: KES %s
                Existing monthly debt: KES %s
                Requested loan: KES %s over %d months
                Current debt-to-income ratio: %s%%
                Total debt ratio with this loan: %s%%
                Baseline tier: %s, Eligible: %s, Baseline max affordable amount: KES %s
                """.formatted(
                format(income != null ? income : ZERO),
                format(debt != null ? debt : ZERO),
                format(requested),
                months,
                format(dti),
                format(totalDebtRatio),
                tier,
                eligible,
                format(deterministicMax)
        );

        Map<String, Object> requestBody = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                "contents", List.of(Map.of("parts", List.of(Map.of("text", userPrompt)))),
                    "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "temperature", 0.3,
                        "maxOutputTokens", 360,
                        "thinkingConfig", Map.of("thinkingBudget", 0)
                )
        );

        try {
            String activeModel = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model;
            String rawResponse = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", activeModel)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(rawResponse);
            String jsonText = root.path("candidates").get(0)
                    .path("content").path("parts").get(0)
                    .path("text").asText();

            return objectMapper.readValue(jsonText, GeminiBorrowLimitResult.class);
        } catch (Exception ex) {
            log.warn("Gemini prequalify limit calculation failed ({}); using deterministic fallback.", ex.getMessage());
            return null;
        }
    }

    private record GeminiBorrowLimitResult(BigDecimal maxBorrowAmount, String casualExplanation, String financialAdvice) {}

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
        if (eligible) {
            sb.append("Looking good! You're in our ").append(tier).append(" tier. ");
            sb.append("Right now your existing debt takes up ").append(format(dti)).append("% of your monthly income (about ")
                    .append(format(totalDebtRatio)).append("% with this loan). ");
            sb.append("Based on your numbers, the most you can comfortably borrow is KES ").append(format(maxEligible)).append(". ");
        } else {
            sb.append("Looks like this amount is a bit tight for your current budget (").append(tier).append("). ");
            sb.append("With your current obligations at ").append(format(dti)).append("% of income, ");
            sb.append("the maximum supportable amount based on income: KES ").append(format(maxEligible)).append(". ");
        }
        sb.append("Just a heads-up: this is a quick soft check only — no hard CRB check was triggered and no credit file footprint is left.");
        return sb.toString().trim();
    }

    private String buildFinancialAdvice(String tier, BigDecimal dti, BigDecimal totalDebtRatio,
                                         boolean eligible, int months, BigDecimal maxEligible) {
        if (!eligible) {
            return "Tip: Your current monthly debt is taking up a big slice of your income (" + format(dti)
                    + "%). Paying down a small portion of existing debt first or choosing a longer repayment window will open up higher borrowing room.";
        }
        if ("PRIME".equals(tier)) {
            return "You're in great financial shape with a low " + format(dti)
                    + "% debt-to-income ratio. Even though you qualify for up to KES " + format(maxEligible)
                    + ", only borrow what you actually need and consider early top-ups to cut reducing-balance interest.";
        }
        return "Your total monthly commitments with this loan sit around " + format(totalDebtRatio)
                + "% of income. Keeping a small emergency cushion aside and sticking to a " + months
                + "-month schedule will help you graduate to lower rates on your next loan.";
    }

    private String format(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString();
    }
}
