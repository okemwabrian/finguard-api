import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };
const steps = ['Applicant', 'Loan details', 'Review'];

export default function ApplyPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    borrowerName: user?.fullName || '',
    borrowerNationalId: user?.nationalId || '',
    monthlyIncome: '',
    existingMonthlyDebt: '0',
    requestedAmount: '',
    repaymentMonths: '12',
    purpose: '',
  });

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        monthlyIncome: Number(form.monthlyIncome),
        existingMonthlyDebt: Number(form.existingMonthlyDebt),
        requestedAmount: Number(form.requestedAmount),
        repaymentMonths: Number(form.repaymentMonths),
      };
      const endpoint = user?.role === 'USER' ? '/api/borrower/loans' : '/api/loans';
      await api.post(endpoint, payload);
      showToast('Your loan application was submitted for review.', 'success');
      navigate('/loans');
    } catch (error) {
      showToast(error.response?.data?.message || error.response?.data?.error || 'Could not submit your application.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const applicantValid = form.borrowerName.trim() && form.borrowerNationalId.trim();
  const loanValid = Number(form.monthlyIncome) > 0
    && Number(form.existingMonthlyDebt) >= 0
    && Number(form.requestedAmount) >= 100
    && Number(form.repaymentMonths) > 0
    && form.purpose.trim();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Apply for a loan</h1>
        <p className="mt-1 text-sm text-slate-500">Complete a few details to send your application for review.</p>
      </header>

      <ol className="grid grid-cols-3 gap-2" aria-label="Application steps">
        {steps.map((label, index) => (
          <li key={label} className={`border-t-2 pt-2 text-xs font-medium sm:text-sm ${index <= step ? 'border-indigo-600 text-indigo-700' : 'border-slate-200 text-slate-400'}`}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Applicant details</h2>
            <Field label="Full name" name="borrowerName" value={form.borrowerName} onChange={update} required />
            <Field label="National ID" name="borrowerNationalId" value={form.borrowerNationalId} onChange={update} required />
            <p className="text-xs leading-5 text-slate-500">
              Applications are linked to an active FinGuard borrower account. Staff submitting on behalf of a borrower must enter that account&apos;s registered National ID.
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Loan and financial details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Monthly income (KES)" name="monthlyIncome" type="number" min="1" value={form.monthlyIncome} onChange={update} required />
              <Field label="Existing monthly debt (KES)" name="existingMonthlyDebt" type="number" min="0" value={form.existingMonthlyDebt} onChange={update} required />
              <Field label="Requested amount (KES)" name="requestedAmount" type="number" min="100" value={form.requestedAmount} onChange={update} required />
              <Field label="Repayment term (months)" name="repaymentMonths" type="number" min="1" max="360" value={form.repaymentMonths} onChange={update} required />
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Purpose
              <textarea name="purpose" value={form.purpose} onChange={update} required maxLength={500} rows={3} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500" />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Review your application</h2>
            <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <Summary label="Applicant" value={form.borrowerName} />
              <Summary label="National ID" value={form.borrowerNationalId} />
              <Summary label="Requested amount" value={`KES ${Number(form.requestedAmount).toLocaleString()}`} />
              <Summary label="Repayment term" value={`${form.repaymentMonths} months`} />
              <Summary label="Monthly income" value={`KES ${Number(form.monthlyIncome).toLocaleString()}`} />
              <Summary label="Existing monthly debt" value={`KES ${Number(form.existingMonthlyDebt).toLocaleString()}`} />
              <Summary label="Purpose" value={form.purpose} />
            </dl>
            <p className="text-sm text-slate-500">Your application will be submitted as Pending. Approval and fund disbursement are separate steps.</p>
          </div>
        )}

        <div className="mt-7 flex justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={step === 0 || saving}
            onClick={() => setStep((current) => current - 1)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:invisible"
          >
            <ArrowLeft {...iconProps} /> Back
          </button>
          {step < 2 ? (
            <button
              type="button"
              disabled={(step === 0 && !applicantValid) || (step === 1 && !loanValid)}
              onClick={() => setStep((current) => current + 1)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue <ArrowRight {...iconProps} />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Check {...iconProps} /> {saving ? 'Submitting...' : 'Submit application'}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, name, value, onChange, type = 'text', ...props }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
        {...props}
      />
    </label>
  );
}

function Summary({ label, value }) {
  return <div><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 font-medium text-slate-800">{value}</dd></div>;
}
