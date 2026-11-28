const RATES = { PERSONAL: 12, SME_RESTOCK: 14.5, SALARY_ADVANCE: 9.5 };
const FEES = { PERSONAL: 2.5, SME_RESTOCK: 3.0, SALARY_ADVANCE: 1.5 };
const EXCISE = 0.20;

export function money(v) {
  const num = Number(v);
  if (!Number.isFinite(num)) return 'KES 0';
  return `KES ${Math.round(num).toLocaleString('en-KE')}`;
}

export function simulateLocally(input = {}) {
  const amount = Number(input.requestedAmount ?? input.amount ?? 100000);
  const months = Math.max(1, Number(input.repaymentMonths ?? input.months ?? 12));
  const type = RATES[input.loanType ?? input.type] ? (input.loanType ?? input.type) : 'PERSONAL';
  const annualRate = RATES[type];
  const monthlyRate = annualRate / 100 / 12;
  const facilityFee = Math.round((amount * (FEES[type] / 100)) * 100) / 100;
  const exciseDuty = Math.round((facilityFee * EXCISE) * 100) / 100;
  const totalUpfront = facilityFee + exciseDuty;
  const netDisbursement = amount - totalUpfront;

  let emi;
  if (monthlyRate === 0) emi = amount / months;
  else {
    const f = Math.pow(1 + monthlyRate, months);
    emi = (amount * (monthlyRate * f)) / (f - 1);
  }
  emi = Math.round(emi * 100) / 100;

  let balance = amount;
  const schedule = [];
  const today = new Date();
  for (let i = 1; i <= months; i++) {
    const interest = Math.round(balance * monthlyRate * 100) / 100;
    const principalComponent = i === months ? balance : emi - interest;
    const closing = i === months ? 0 : Math.round((balance - principalComponent) * 100) / 100;
    const installment = i === months ? interest + balance : emi;
    const dueDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
    schedule.push({
      installmentNumber: i,
      dueDate,
      openingBalance: balance,
      installmentAmount: installment,
      interestComponent: interest,
      principalComponent: i === months ? balance : emi - interest,
      closingBalance: closing,
    });
    balance = closing;
  }

  const totalRepayment = Math.round(schedule.reduce((s, e) => s + e.installmentAmount, 0) * 100) / 100;
  const totalCostOfCredit = totalRepayment - netDisbursement;
  const apr = (totalCostOfCredit / netDisbursement) * (12 / months) * 100;

  return {
    requestedAmount: amount,
    repaymentMonths: months,
    loanType: type,
    annualInterestRate: annualRate,
    monthlyInterestRate: monthlyRate,
    principal: amount,
    facilityFee,
    exciseDuty,
    totalUpfrontCharges: totalUpfront,
    netDisbursementAmount: netDisbursement,
    monthlyInstallment: emi,
    totalRepayment,
    totalCostOfCredit,
    effectiveAnnualPercentageRate: Math.round(apr * 100) / 100,
    amortizationSchedule: schedule,
  };
}

export function prequalifyLocally({ requestedAmount, monthlyIncome, existingMonthlyDebt, repaymentMonths }) {
  const income = monthlyIncome;
  const debt = existingMonthlyDebt;
  const requested = requestedAmount;
  const months = repaymentMonths;
  const hasIncome = income > 0;

  const dti = hasIncome ? (debt / income) * 100 : 100;

  const monthlyRate = RATES.PERSONAL / 100 / 12;
  let estimatedEmi;
  if (monthlyRate === 0) estimatedEmi = requested / months;
  else {
    const f = Math.pow(1 + monthlyRate, months);
    estimatedEmi = (requested * (monthlyRate * f)) / (f - 1);
  }

  const totalDebtRatio = hasIncome ? ((debt + estimatedEmi) / income) * 100 : 100;

  const affordableEmi = hasIncome ? income * 0.4 - debt : 0;
  let maxEligible = 0;
  if (affordableEmi > 0) {
    const f = Math.pow(1 + monthlyRate, months);
    const denominator = 1 - 1 / f;
    maxEligible = (affordableEmi * denominator) / monthlyRate;
    if (maxEligible < 0) maxEligible = 0;
  }

  let tier, probability, eligible;
  if (!hasIncome || dti > 50 || totalDebtRatio > 50 || maxEligible <= 0) {
    tier = 'DECLINED';
    probability = 0;
    eligible = false;
  } else if (dti <= 20 && totalDebtRatio <= 30) {
    tier = 'PRIME';
    probability = 92;
    eligible = true;
  } else if (dti <= 35 && totalDebtRatio <= 40) {
    tier = 'STANDARD';
    probability = 72;
    eligible = true;
  } else {
    tier = 'STARTER';
    probability = 45;
    eligible = true;
  }

  if (eligible && requested > maxEligible) {
    if (tier === 'PRIME') { tier = 'STANDARD'; probability = 60; }
    else if (tier === 'STANDARD') { tier = 'STARTER'; probability = 40; }
    else { tier = 'DECLINED'; probability = 10; eligible = false; }
  }

  const roundedMax = Math.round(maxEligible * 100) / 100;
  const explanation = eligible
    ? `Looking good! You're in our ${tier} tier, and based on your numbers you can comfortably borrow up to ${money(roundedMax)}. Just a heads-up: this is a quick soft check only — no hard CRB check.`
    : `Looks like this amount is a bit tight for your current budget (${tier}). Based on your income, the most you can borrow right now is ${money(roundedMax)}. No hard CRB check was run.`;

  const financialAdvice = eligible
    ? dti <= 20
      ? `Your debt load is super healthy (${Math.round(dti)}% of income). Picking a ${months}-month plan keeps monthly payments comfortable—if you can pay a bit extra early, you'll save even more on reducing-balance interest.`
      : `You're in a solid spot, though existing debt is ${Math.round(dti)}% of your income. Try keeping this loan well below ${money(roundedMax)} so you still have breathing room for savings and emergencies.`
    : `Right now, existing debt takes up a big slice of your income. Consider paying down a bit of current debt first or stretching the term to 18–24 months to lower monthly payments.`;

  return { eligible, approvalProbability: probability, recommendedTier: tier, maxEligibleAmount: roundedMax, dti, estimatedMonthlyInstallment: Math.round(estimatedEmi * 100) / 100, explanation, financialAdvice };
}
