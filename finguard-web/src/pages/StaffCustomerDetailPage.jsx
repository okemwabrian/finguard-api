import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CircleCheck,
  CircleDot,
  Clock3,
  Coins,
  FilePlus2,
  Pencil,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import RequestFeedback from '../components/RequestFeedback';
import { formatLoanStatus, getLoanStageIndex } from '../utils/loanProgress';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };
const stages = ['Pending', 'Approved', 'Disbursed'];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

function statusStyle(status) {
  if (status === 'DISBURSED') return 'bg-emerald-50 text-emerald-800';
  if (status === 'APPROVED') return 'bg-blue-50 text-blue-800';
  if (status === 'REJECTED') return 'bg-rose-50 text-rose-800';
  return 'bg-amber-50 text-amber-800';
}

function LoanProgress({ status }) {
  const currentStage = getLoanStageIndex(status);
  const isRejected = status === 'REJECTED';

  return (
    <div className="mt-5">
      {isRejected ? (
        <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800">Application rejected</span>
      ) : (
        <ol className="grid grid-cols-3 gap-2">
          {stages.map((stage, index) => {
            const complete = index < currentStage || (status === 'DISBURSED' && index === currentStage);
            const current = index === currentStage && status !== 'DISBURSED';
            const Icon = complete ? CircleCheck : current ? CircleDot : Clock3;
            return (
              <li key={stage} className={`flex items-center gap-1.5 text-xs ${complete || current ? 'text-emerald-800' : 'text-slate-400'}`}>
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="font-medium">{stage}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function StaffCustomerDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyLoanId, setBusyLoanId] = useState(null);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', nationalId: '', active: true });
  const { data, isPending, error } = useQuery({
    queryKey: ['staffCustomer', id],
    queryFn: async () => {
      const response = await api.get(`/api/staff/users/${id}/overview`);
      return response.data;
    },
  });

  const invalidateCustomerData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['staffCustomer', id] }),
      queryClient.invalidateQueries({ queryKey: ['staffCustomers'] }),
      queryClient.invalidateQueries({ queryKey: ['staffLoans'] }),
      queryClient.invalidateQueries({ queryKey: ['loanStats'] }),
    ]);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/api/staff/users/${id}`, form);
      showToast('Customer details updated and recorded.', 'success');
      setEditing(false);
      await invalidateCustomerData();
    } catch (requestError) {
      showToast(requestError.response?.data?.message || requestError.response?.data?.error || 'Could not update customer details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const reviewLoan = async (loan, newStatus) => {
    const reviewerNotes = window.prompt(`Add a review note to ${newStatus.toLowerCase()} loan #${loan.id}:`);
    if (reviewerNotes === null) return;
    if (!reviewerNotes.trim()) {
      showToast('A review note is required before recording a decision.', 'warning');
      return;
    }
    setBusyLoanId(loan.id);
    try {
      await api.patch(`/api/loans/${loan.id}/status`, { newStatus, reviewerNotes: reviewerNotes.trim() });
      showToast(`Loan #${loan.id} marked ${formatLoanStatus(newStatus)}.`, 'success');
      await invalidateCustomerData();
    } catch (requestError) {
      showToast(requestError.response?.data?.message || requestError.response?.data?.error || 'Could not update this loan.', 'error');
    } finally {
      setBusyLoanId(null);
    }
  };

  const disburseLoan = async (loan) => {
    const amount = Number(loan.approvedAmount || loan.requestedAmount);
    if (!window.confirm(`Disburse the approved amount of KES ${amount.toLocaleString()} for loan #${loan.id}?`)) return;
    setBusyLoanId(loan.id);
    try {
      await api.patch(`/api/loans/${loan.id}/disburse`, { disbursedAmount: amount });
      showToast(`Funds disbursed for loan #${loan.id}.`, 'success');
      await invalidateCustomerData();
    } catch (requestError) {
      showToast(requestError.response?.data?.message || requestError.response?.data?.error || 'Could not disburse funds.', 'error');
    } finally {
      setBusyLoanId(null);
    }
  };

  if (isPending) return <RequestFeedback loading={isPending} />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/staff/customers" className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700"><ArrowLeft {...iconProps} /> Customer directory</Link>
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error.response?.data?.message || error.response?.data?.error || 'Could not load this customer profile.'}
        </p>
      </div>
    );
  }

  const { user, loans = [], activity = [] } = data;
  const canEditCustomer = currentUser?.role === 'ADMIN' || user.role === 'USER';

  return (
    <div className="space-y-6">
      <Link to="/staff/customers" className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:text-emerald-800">
        <ArrowLeft {...iconProps} /> Customer directory
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
            <UserRound className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{user.fullName}</h1>
            <p className="mt-1 text-sm text-slate-500">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{user.role}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.active ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                {user.active ? 'Active' : 'Inactive'}
              </span>
              <span className="text-xs text-slate-500">Joined {formatDate(user.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/apply" state={{ borrower: user }} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            <FilePlus2 {...iconProps} /> New loan application
          </Link>
          {!editing && canEditCustomer && (
            <button type="button" onClick={() => {
              setForm({
                fullName: user.fullName || '',
                email: user.email || '',
                phone: user.phone || '',
                nationalId: user.nationalId || '',
                active: user.active,
              });
              setEditing(true);
            }} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Pencil {...iconProps} /> Edit details
            </button>
          )}
        </div>
      </header>

      {editing && (
        <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Correct customer details</h2>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel editing" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X {...iconProps} /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['fullName', 'Full name', 'text'],
              ['email', 'Email address', 'email'],
              ['phone', 'Phone / contact', 'tel'],
              ['nationalId', 'National ID / passport', 'text'],
            ].map(([field, label, type]) => (
              <label key={field} className="space-y-1.5 text-sm font-medium text-slate-700">
                {label}
                <input
                  type={type}
                  value={form[field]}
                  onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                  required={field === 'fullName' || field === 'email'}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.active} onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))} className="h-4 w-4 accent-emerald-700" />
            Account is active
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
              <Save {...iconProps} /> {saving ? 'Saving…' : 'Save corrections'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
          </div>
        </form>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Customer loans</h2>
          <p className="mt-1 text-sm text-slate-500">{loans.length} application{loans.length === 1 ? '' : 's'} on this account.</p>
        </div>
        {loans.length ? loans.map((loan) => {
          const canReview = ['PENDING', 'UNDER_REVIEW', 'CORRECTION_REQUIRED'].includes(loan.status);
          return (
            <article key={loan.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Loan #{loan.id} · KES {Number(loan.requestedAmount || 0).toLocaleString()}</h3>
                  <p className="mt-1 text-sm text-slate-500">{loan.purpose}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(loan.status)}`}>{formatLoanStatus(loan.status)}</span>
              </div>
              <LoanProgress status={loan.status} />
              <div className="mt-4 grid gap-2 text-xs text-slate-500 sm:grid-cols-3">
                <span>Submitted {formatDate(loan.createdAt)}</span>
                <span>Approved {formatDate(loan.approvedAt)}</span>
                <span>Disbursed {formatDate(loan.disbursedAt)}</span>
              </div>
              {canReview && loan.submittedByEmail !== currentUser?.email && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <button type="button" disabled={busyLoanId === loan.id} onClick={() => reviewLoan(loan, 'APPROVED')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    <Check {...iconProps} /> Approve
                  </button>
                  <button type="button" disabled={busyLoanId === loan.id} onClick={() => reviewLoan(loan, 'REJECTED')} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">
                    <X {...iconProps} /> Reject
                  </button>
                </div>
              )}
              {loan.status === 'APPROVED' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-4">
                  <p className="text-sm font-semibold text-emerald-900">Approved amount: KES {Number(loan.approvedAmount || loan.requestedAmount).toLocaleString()}</p>
                  <button type="button" disabled={busyLoanId === loan.id} onClick={() => disburseLoan(loan)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    <Coins {...iconProps} /> Disburse funds
                  </button>
                </div>
              )}
            </article>
          );
        }) : (
          <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No loan applications are linked to this account.</p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Activity timeline</h2>
        <p className="mt-1 text-sm text-slate-500">Account, profile, and loan events in chronological order.</p>
        {activity.length ? (
          <ol className="mt-5 space-y-0">
            {activity.map((event) => (
              <li key={event.id} className="relative border-l border-slate-200 pb-5 pl-5 last:border-l-transparent last:pb-0">
                <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-600 ring-4 ring-white" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{formatLoanStatus(event.action)}</h3>
                  <time className="text-xs text-slate-500">{formatDate(event.timestamp)}</time>
                </div>
                {event.details && <p className="mt-1 text-sm text-slate-600">{event.details}</p>}
                <p className="mt-1 text-xs text-slate-500">By {event.performedByEmail} · {event.performedByRole}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No account activity has been recorded yet.</p>
        )}
      </section>
    </div>
  );
}
