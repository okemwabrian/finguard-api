import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock3, Coins, Files } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import RequestFeedback from '../components/RequestFeedback';
import { formatLoanStatus } from '../utils/loanProgress';

const iconProps = { className: 'h-5 w-5', strokeWidth: 1.75 };

function money(value) {
  return `KES ${Number(value || 0).toLocaleString()}`;
}

export default function WorkspaceDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentLoans, setRecentLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN';
    const loansEndpoint = isStaff ? '/api/loans?page=0&size=5' : '/api/borrower/loans?page=0&size=5';

    Promise.all([api.get('/api/loans/stats'), api.get(loansEndpoint)])
      .then(([statsResponse, loansResponse]) => {
        if (!active) return;
        setStats(statsResponse.data);
        setRecentLoans(loansResponse.data.content || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'We could not load your overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  const cards = [
    { label: 'Total applications', value: stats?.totalLoansCount ?? 0, icon: Files },
    { label: 'Pending review', value: stats?.pendingCount ?? 0, icon: Clock3 },
    { label: 'Approved', value: stats?.approvedCount ?? 0, icon: CheckCircle2 },
    { label: 'Disbursed', value: stats?.disbursedCount ?? 0, icon: Coins },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Welcome back, {user?.fullName}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-slate-500">A clear view of your loan progress.</p>
        </div>
        <Link to="/apply" className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
          Start an application <ArrowRight {...iconProps} />
        </Link>
      </div>

      {loading ? <RequestFeedback loading={loading} /> : (
        <>
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loan summary">
            {cards.map(({ label, value, icon: Icon }) => (
              <article key={label} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-sm">{label}</span>
                  <Icon {...iconProps} />
                </div>
                <p className="mt-4 text-2xl font-semibold">{value}</p>
              </article>
            ))}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-semibold">Recent activity</h2>
                <p className="mt-1 text-sm text-slate-500">Latest loan applications and decisions.</p>
              </div>
              <Link to="/loans" className="text-sm font-medium text-indigo-700 hover:text-indigo-900">View all</Link>
            </div>
            {recentLoans.length ? (
              <div className="divide-y divide-slate-100">
                {recentLoans.map((loan) => (
                  <div key={loan.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-medium">Loan #{loan.id}</p>
                      <p className="mt-1 text-sm text-slate-500">{money(loan.requestedAmount)} · {loan.purpose}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{formatLoanStatus(loan.status)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="px-5 py-8 text-sm text-slate-500">No loan activity yet.</p>}
          </section>
        </>
      )}
    </div>
  );
}
