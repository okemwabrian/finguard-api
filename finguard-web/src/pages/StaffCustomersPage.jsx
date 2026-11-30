import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FilePlus2, Search, UsersRound } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import RequestFeedback from '../components/RequestFeedback';

const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };

function statusStyle(active) {
  return active
    ? 'bg-emerald-50 text-emerald-800'
    : 'bg-slate-100 text-slate-600';
}

export default function StaffCustomersPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isPending, error } = useQuery({
    queryKey: ['staffCustomers', debouncedSearch, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        size: '20',
        sort: 'createdAt,desc',
      });
      if (debouncedSearch) params.set('search', debouncedSearch);
      const response = await api.get(`/api/staff/users?${params}`);
      return response.data;
    },
    staleTime: 30_000,
  });

  const users = data?.content || [];
  const totalPages = data?.totalPages || 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Customer directory</h1>
          <p className="mt-1 text-sm text-slate-500">Search customer records and open their complete account history.</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <div className="relative sm:w-72">
            <Search {...iconProps} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search name or email"
              aria-label="Search customers by name or email"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <Link to="/apply" className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
            <FilePlus2 {...iconProps} /> New application
          </Link>
        </div>
      </header>

      {isPending && <RequestFeedback loading={isPending} />}
      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error.response?.data?.message || error.response?.data?.error || 'Could not load customer records.'}
        </p>
      )}
      {!isPending && !error && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {users.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Role</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Joined</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900">{customer.fullName}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{customer.email}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{customer.role}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(customer.active)}`}>
                          {customer.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link to={`/staff/customers/${customer.id}`} className="font-semibold text-emerald-700 hover:text-emerald-800">
                          View profile
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <UsersRound className="mx-auto h-8 w-8 text-slate-400" strokeWidth={1.75} />
              <p className="mt-3 text-sm font-medium text-slate-700">No matching customer accounts</p>
              <p className="mt-1 text-xs text-slate-500">Try a different name or email address.</p>
            </div>
          )}
        </section>
      )}

      {!isPending && !error && totalPages > 1 && (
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
