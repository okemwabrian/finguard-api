export const LOAN_STAGES = ['PENDING', 'APPROVED', 'DISBURSED'];

export function getLoanStageIndex(status) {
  if (status === 'DISBURSED') return 2;
  if (status === 'APPROVED') return 1;
  return 0;
}

export function formatLoanStatus(status) {
  return (status || 'PENDING').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}
