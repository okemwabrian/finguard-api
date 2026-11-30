import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, UserPlus } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };
const steps = ['Applicant', 'Loan details', 'Review'];

export default function ApplyPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const [selectedBorrower, setSelectedBorrower] = useState(location.state?.borrower || null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showCreateCustomer, setShowCreateCustomer] = useState(Boolean(location.state?.createCustomer));
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState('');
  const [newCustomer, setNewCustomer] = useState({ fullName: '', email: '', phone: '', nationalId: '' });
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    borrowerName: selectedBorrower?.fullName || user?.fullName || '',
    borrowerNationalId: selectedBorrower?.nationalId || user?.nationalId || '',
    monthlyIncome: '',
    existingMonthlyDebt: '0',
    requestedAmount: '',
    repaymentMonths: '12',
    purpose: '',
  });
  const {
    data: borrowerPage,
    isPending: loadingBorrowers,
    error: borrowerError,
  } = useQuery({
    queryKey: ['staffBorrowerPicker', debouncedSearch],
    enabled: isStaff,
    queryFn: async () => {
      const params = new URLSearchParams({ page: '0', size: '10', sort: 'createdAt,desc' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      const { data } = await api.get(`/api/staff/users/borrowers?${params}`);
      return data;
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(customerSearch.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [customerSearch]);

  const chooseBorrower = (borrower) => {
    setSelectedBorrower(borrower);
    setForm((current) => ({
      ...current,
      borrowerName: borrower.fullName || '',
      borrowerNationalId: borrower.nationalId || '',
    }));
    setCreatedCredentials('');
  };

  const createCustomer = async (event) => {
    event.preventDefault();
    setCreatingCustomer(true);
    try {
      const { data } = await api.post('/api/staff/users', newCustomer);
      chooseBorrower(data.user);
      setCreatedCredentials(data.temporaryPassword || '');
      setNewCustomer({ fullName: '', email: '', phone: '', nationalId: '' });
      setShowCreateCustomer(false);
      showToast('Customer account created and selected.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['staffBorrowerPicker'] });
    } catch (error) {
      showToast(error.response?.data?.message || error.response?.data?.error || 'Could not create the customer account.', 'error');
    } finally {
      setCreatingCustomer(false);
    }
  };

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
      if (isStaff && selectedBorrower?.id) payload.borrowerId = selectedBorrower.id;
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

  const applicantValid = form.borrowerName.trim()
    && form.borrowerNationalId.trim()
    && (!isStaff || selectedBorrower?.id);
  const loanValid = Number(form.monthlyIncome) > 0
    && Number(form.existingMonthlyDebt) >= 0
    && Number(form.requestedAmount) >= 100
    && Number(form.repaymentMonths) > 0
    && form.purpose.trim();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Apply for a loan</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isStaff ? 'Choose a customer account, then complete the application for them.' : 'Complete a few details to send your application for review.'}
        </p>
      </header>

      <ol className="grid grid-cols-3 gap-2" aria-label="Application steps">
        {steps.map((label, index) => (
          <li key={label} className={`border-t-2 pt-2 text-xs font-medium sm:text-sm ${index <= step ? 'border-emerald-600 text-emerald-800' : 'border-slate-200 text-slate-400'}`}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        {step === 0 && (
          <div className="space-y-4">
            {isStaff && (
              <section className="space-y-4 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-900">Customer account</h2>
                    <p className="mt-1 text-xs text-slate-600">Search for a borrower or create an account before continuing.</p>
                  </div>
                  <button type="button" onClick={() => setShowCreateCustomer((shown) => !shown)} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    <UserPlus {...iconProps} /> Create customer account
                  </button>
                </div>

                {selectedBorrower && (
                  <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2.5 text-sm">
                    <span className="font-semibold text-slate-900">{selectedBorrower.fullName}</span>
                    <span className="ml-2 text-slate-500">{selectedBorrower.email}</span>
                    <button type="button" onClick={() => setSelectedBorrower(null)} className="ml-3 text-xs font-semibold text-emerald-800 hover:underline">Change</button>
                  </div>
                )}

                {!selectedBorrower && (
                  <>
                    <input type="search" value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="Search customers by name or email" aria-label="Search customers" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600" />
                    {loadingBorrowers && <p className="text-xs text-slate-500">Loading customer accounts…</p>}
                    {borrowerError && <p role="alert" className="text-xs text-rose-700">{borrowerError.response?.data?.message || 'Could not load customer accounts.'}</p>}
                    {!loadingBorrowers && !borrowerError && (
                      <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                        {(borrowerPage?.content || []).map((borrower) => (
                          <button key={borrower.id} type="button" onClick={() => chooseBorrower(borrower)} className="block w-full px-3 py-2.5 text-left hover:bg-emerald-50">
                            <span className="block text-sm font-medium text-slate-900">{borrower.fullName}</span>
                            <span className="text-xs text-slate-500">{borrower.email}</span>
                          </button>
                        ))}
                        {!borrowerPage?.content?.length && <p className="px-3 py-4 text-sm text-slate-500">No matching active customer accounts.</p>}
                      </div>
                    )}
                  </>
                )}

                {showCreateCustomer && (
                  <form onSubmit={createCustomer} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
                    <h3 className="font-semibold sm:col-span-2">Create borrower account</h3>
                    <input required maxLength={120} value={newCustomer.fullName} onChange={(event) => setNewCustomer((current) => ({ ...current, fullName: event.target.value }))} placeholder="Full name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input required type="email" maxLength={255} value={newCustomer.email} onChange={(event) => setNewCustomer((current) => ({ ...current, email: event.target.value }))} placeholder="Email address" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input required type="tel" maxLength={30} value={newCustomer.phone} onChange={(event) => setNewCustomer((current) => ({ ...current, phone: event.target.value }))} placeholder="Phone number" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <input maxLength={50} value={newCustomer.nationalId} onChange={(event) => setNewCustomer((current) => ({ ...current, nationalId: event.target.value }))} placeholder="National ID (optional)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <button type="submit" disabled={creatingCustomer} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{creatingCustomer ? 'Creating…' : 'Create and select'}</button>
                      <button type="button" onClick={() => setShowCreateCustomer(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Cancel</button>
                    </div>
                  </form>
                )}

                {createdCredentials && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                    <p className="font-semibold">One-time temporary password</p>
                    <p className="mt-1 break-all font-mono text-xs">{createdCredentials}</p>
                    <p className="mt-1 text-xs">Share it securely. The borrower will be asked to change it after signing in.</p>
                  </div>
                )}
              </section>
            )}
            <h2 className="text-lg font-semibold">Applicant details</h2>
            <Field label="Full name" name="borrowerName" value={form.borrowerName} onChange={update} readOnly={isStaff && Boolean(selectedBorrower)} required />
            <Field label="National ID" name="borrowerNationalId" value={form.borrowerNationalId} onChange={update} required />
            <p className="text-xs leading-5 text-slate-500">
              {isStaff ? 'Applications are linked to the selected active customer account.' : 'Your application is linked to your active FinGuard account.'}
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
              <textarea name="purpose" value={form.purpose} onChange={update} required maxLength={500} rows={3} className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue <ArrowRight {...iconProps} />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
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
