import { useState } from 'react';
import { ChevronLeft, ChevronRight, Globe2, UserPlus } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import RequestFeedback from '../components/RequestFeedback';
import PublicSiteSettingsPanel from '../components/PublicSiteSettingsPanel';

const ROLES = ['USER', 'STAFF', 'ADMIN'];
const iconProps = { className: 'h-4 w-4', strokeWidth: 1.75 };

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [roles, setRoles] = useState({});
  const [page, setPage] = useState(0);
  const [form, setForm] = useState({ fullName: '', email: '', temporaryPassword: '', role: 'STAFF' });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('accounts');
  const {
    data: userPage,
    isPending: loading,
    error: loadError,
  } = useQuery({
    queryKey: ['adminUsers', page],
    queryFn: async () => {
      const { data } = await api.get(`/api/admin/users?page=${page}&size=20&sort=createdAt,desc`);
      return data;
    },
    staleTime: 30_000,
  });
  const users = userPage?.content || [];
  const totalPages = userPage?.totalPages || 0;

  const createUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/admin/users', form);
      setForm({ fullName: '', email: '', temporaryPassword: '', role: 'STAFF' });
      showToast('User account created.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    } catch (error) {
      showToast(error.response?.data?.error || error.response?.data?.message || 'Could not create the account.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateRole = async (target) => {
    const role = roles[target.id] || target.role;
    if (role === target.role) return;
    setSaving(true);
    try {
      await api.put(`/api/admin/users/${target.id}`, { fullName: target.fullName, email: target.email, role });
      showToast(`Role updated to ${role}.`, 'success');
      await queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    } catch (error) {
      showToast(error.response?.data?.error || error.response?.data?.message || 'Could not update the role.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (target) => {
    try {
      await api.patch(`/api/admin/users/${target.id}/status`, { active: !target.active });
      showToast(target.active ? 'Account suspended.' : 'Account reactivated.', 'success');
      await queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not update the account status.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">User administration</h1>
        <p className="mt-1 text-sm text-slate-500">Manage accounts, staff access, and public site details.</p>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="Administration sections">
        <button type="button" onClick={() => setActiveTab('accounts')} aria-current={activeTab === 'accounts' ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === 'accounts' ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'}`}>
          <UserPlus {...iconProps} /> Accounts
        </button>
        <button type="button" onClick={() => setActiveTab('site')} aria-current={activeTab === 'site' ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === 'site' ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'}`}>
          <Globe2 {...iconProps} /> Public site
        </button>
      </nav>

      {activeTab === 'accounts' && <div className="space-y-8">
      <form onSubmit={createUser} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 xl:grid-cols-5">
        <h2 className="flex items-center gap-2 font-semibold sm:col-span-2 xl:col-span-5"><UserPlus {...iconProps} /> Add user or staff</h2>
        <input required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="Full name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input required minLength={6} type="password" value={form.temporaryPassword} onChange={(event) => setForm({ ...form, temporaryPassword: event.target.value })} placeholder="Temporary password" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
        <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Create account</button>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Accounts</h2>
        </div>
        {loading ? <div className="p-5"><RequestFeedback loading={loading} /></div> : (
          <div className="divide-y divide-slate-100">
            {users.map((target) => (
              <div key={target.id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_150px_120px_100px] md:items-center">
                <div className="min-w-0">
                  <p className="truncate font-medium">{target.fullName}</p>
                  <p className="truncate text-sm text-slate-500">{target.email}</p>
                </div>
                <select value={roles[target.id] || target.role} onChange={(event) => setRoles((current) => ({ ...current, [target.id]: event.target.value }))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                  {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>
                <button type="button" disabled={saving || (target.email === currentUser?.email && target.active)} onClick={() => updateRole(target)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-40">Save role</button>
                <button type="button" disabled={target.email === currentUser?.email} onClick={() => toggleStatus(target)} className="rounded-lg px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-40">
                  {target.active ? 'Suspend' : 'Reactivate'}
                </button>
              </div>
            ))}
            {!users.length && <p className="p-6 text-sm text-slate-500">No user accounts found.</p>}
          </div>
        )}
      </section>
      {loadError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError.response?.data?.message || 'Could not load user accounts.'}</p>}

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button type="button" disabled={page === 0} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft {...iconProps} /> Previous</button>
          <span className="text-sm text-slate-500">Page {page + 1} of {totalPages}</span>
          <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">Next <ChevronRight {...iconProps} /></button>
        </div>
      )}
      </div>}

      {activeTab === 'site' && <PublicSiteSettingsPanel />}
    </div>
  );
}
