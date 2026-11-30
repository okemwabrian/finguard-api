import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Circle, Clock3 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import RequestFeedback from '../components/RequestFeedback';
import { formatLoanStatus, getLoanStageIndex, LOAN_STAGES } from '../utils/loanProgress';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };

function dateLabel(value) {
  return value ? new Date(value).toLocaleDateString() : 'Not yet';
}

export default function LoansPage() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const staffView = user?.role === 'STAFF' || user?.role === 'ADMIN';
    const endpoint = staffView ? `/api/loans?page=${page}&size=20` : `/api/borrower/loans?page=${page}&size=20`;

    api.get(endpoint)
      .then(({ data }) => {
        if (active) {
          setLoans(data.content || []);
          setTotalPages(data.totalPages || 0);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'We could not load your loans.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, user?.role]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Loans</h1>
        <p className="mt-1 text-sm text-slate-500">Track each application from review through disbursement.</p>
      </div>
      {loading && <RequestFeedback loading={loading} />}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {!loading && !error && !loans.length && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="font-semibold">No applications yet</h2>
          <p className="mt-2 text-sm text-slate-500">Your loan progress will appear here after you apply.</p>
        </div>
      )}
      <div className="space-y-4">
        {loans.map((loan) => {
          const currentStage = getLoanStageIndex(loan.status);
          const rejected = loan.status === 'REJECTED';
          return (
            <article key={loan.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">Loan #{loan.id}</h2>
                  <p className="mt-1 text-sm text-slate-500">{loan.purpose}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${rejected ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                  {formatLoanStatus(loan.status)}
                </span>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {LOAN_STAGES.map((stage, index) => {
                  const complete = !rejected && index <= currentStage;
                  const Icon = complete ? Check : index === currentStage + 1 ? Clock3 : Circle;
                  return (
                    <div key={stage} className="flex items-center gap-2 text-sm">
                      <span className={`grid h-7 w-7 place-items-center rounded-full ${complete ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                        <Icon {...iconProps} />
                      </span>
                      <span className={complete ? 'font-medium text-slate-800' : 'text-slate-500'}>{formatLoanStatus(stage)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
                <p><span className="text-slate-500">Requested:</span> KES {Number(loan.requestedAmount || 0).toLocaleString()}</p>
                <p><span className="text-slate-500">Approved:</span> {loan.approvedAmount ? `KES ${Number(loan.approvedAmount).toLocaleString()}` : 'Pending'}</p>
                <p><span className="text-slate-500">Disbursed:</span> {loan.disbursedAt ? dateLabel(loan.disbursedAt) : 'Pending'}</p>
              </div>
              <p className="mt-3 text-xs text-slate-500">Approved {dateLabel(loan.approvedAt)} · Disbursed {dateLabel(loan.disbursedAt)}</p>
              {loan.reviewerNotes && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{loan.reviewerNotes}</p>}
            </article>
          );
        })}
      </div>
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={page === 0} onClick={() => { setLoading(true); setPage((current) => current - 1); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">
            <ChevronLeft {...iconProps} /> Previous
          </button>
          <span className="text-sm text-slate-500">Page {page + 1} of {totalPages}</span>
          <button type="button" disabled={page + 1 >= totalPages} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">
            Next <ChevronRight {...iconProps} />
          </button>
        </div>
      )}
    </div>
  );
}
