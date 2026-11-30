import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Coins, FilePlus2, UserPlus, UsersRound, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import RequestFeedback from '../components/RequestFeedback';
import { formatLoanStatus } from '../utils/loanProgress';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };

export default function StaffPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState({});
  const [page, setPage] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const {
    data: loanPage,
    isPending: loading,
    error: loadError,
  } = useQuery({
    queryKey: ['staffLoans', page],
    queryFn: async () => {
      const { data } = await api.get(`/api/loans?page=${page}&size=20&sort=createdAt,desc`);
      return data;
    },
    staleTime: 30_000,
  });
  const loans = loanPage?.content || [];
  const totalPages = loanPage?.totalPages || 0;

  const changeStatus = async (loan, newStatus) => {
    const reviewerNotes = (notes[loan.id] || '').trim();
    if (!reviewerNotes) {
      showToast('Add a short review note before recording a decision.', 'warning');
      return;
    }
    setBusyId(loan.id);
    try {
      await api.patch(`/api/loans/${loan.id}/status`, { newStatus, reviewerNotes });
      showToast(`Loan #${loan.id} marked ${formatLoanStatus(newStatus)}.`, 'success');
      await queryClient.invalidateQueries({ queryKey: ['staffLoans'] });
    } catch (requestError) {
      showToast(requestError.response?.data?.message || requestError.response?.data?.error || 'Could not update this loan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const disburse = async (loan) => {
    if (!window.confirm(`Disburse the full approved amount of KES ${Number(loan.approvedAmount || loan.requestedAmount).toLocaleString()} for loan #${loan.id}?`)) return;
    setBusyId(loan.id);
    try {
      await api.patch(`/api/loans/${loan.id}/disburse`, {
        disbursedAmount: Number(loan.approvedAmount || loan.requestedAmount),
      });
      showToast(`Funds disbursed for loan #${loan.id}.`, 'success');
      await queryClient.invalidateQueries({ queryKey: ['staffLoans'] });
    } catch (requestError) {
      showToast(requestError.response?.data?.message || requestError.response?.data?.error || 'Could not disburse funds.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
            <p className="mt-1 text-sm text-slate-500">Review applications, record a decision, then disburse approved loans separately.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/apply" state={{ createCustomer: true }} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
              <UserPlus {...iconProps} /> Create customer account
            </Link>
            <Link to="/apply" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
              <FilePlus2 {...iconProps} /> New loan application
            </Link>
            <Link to="/staff/customers" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <UsersRound {...iconProps} /> Customers
            </Link>
          </div>
        </div>
      </header>
      {loading && <RequestFeedback loading={loading} />}
      {loadError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError.response?.data?.message || 'Could not load the review queue.'}</p>}
      {!loading && !loadError && !loans.length && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No loans in this queue.</p>}

      <section className="space-y-4">
        {loans.map((loan) => {
          const canReview = ['PENDING', 'UNDER_REVIEW', 'CORRECTION_REQUIRED'].includes(loan.status);
          return (
            <article key={loan.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{loan.borrowerName} · Loan #{loan.id}</h2>
                  <p className="mt-1 text-sm text-slate-500">{loan.purpose} · Requested KES {Number(loan.requestedAmount || 0).toLocaleString()}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{formatLoanStatus(loan.status)}</span>
              </div>

              {canReview && (
                <div className="mt-4 space-y-3">
                  <textarea
                    value={notes[loan.id] || ''}
                    onChange={(event) => setNotes((current) => ({ ...current, [loan.id]: event.target.value }))}
                    rows={2}
                    placeholder="Add review notes"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    aria-label={`Review notes for loan ${loan.id}`}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busyId === loan.id} onClick={() => changeStatus(loan, 'APPROVED')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      <Check {...iconProps} /> Approve
                    </button>
                    <button type="button" disabled={busyId === loan.id} onClick={() => changeStatus(loan, 'REJECTED')} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">
                      <X {...iconProps} /> Reject
                    </button>
                  </div>
                </div>
              )}

              {loan.status === 'APPROVED' && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-4">
                  <div className="text-sm text-emerald-900">
                    <p className="font-semibold">Approved amount: KES {Number(loan.approvedAmount || loan.requestedAmount).toLocaleString()}</p>
                    <p className="mt-1 text-xs">Approval is complete. Disbursement is a separate action.</p>
                  </div>
                  <button type="button" disabled={busyId === loan.id} onClick={() => disburse(loan)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    <Coins {...iconProps} /> Disburse funds
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">
            <ChevronLeft {...iconProps} /> Previous
          </button>
          <span className="text-sm text-slate-500">Page {page + 1} of {totalPages}</span>
          <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">
            Next <ChevronRight {...iconProps} />
          </button>
        </div>
      )}
    </div>
  );
}
