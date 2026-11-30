import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FilePlus2, Files, ClipboardCheck, Users, LogOut, Globe2, ContactRound, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const iconProps = { className: 'h-4 w-4 shrink-0', strokeWidth: 1.75 };

export default function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN';

  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/apply', label: 'Apply', icon: FilePlus2 },
    { to: '/loans', label: 'Loans', icon: Files },
    { to: '/assistant', label: 'Assistant', icon: MessageCircle },
    ...(isStaff ? [{ to: '/staff', label: 'Review queue', icon: ClipboardCheck }] : []),
    ...(isStaff ? [{ to: '/staff/customers', label: 'Customers', icon: ContactRound }] : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Administration', icon: Users }] : []),
    ...(isStaff ? [{ to: '/', label: 'Public site', icon: Globe2 }] : []),
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white px-4 py-6 lg:flex">
        <Link to="/dashboard" className="mb-9 text-xl font-bold tracking-tight text-slate-900">FinGuard</Link>
        <nav className="flex-1 space-y-1" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon {...iconProps} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-4">
          <div className="truncate text-sm font-semibold">{user?.fullName}</div>
          <div className="mb-3 text-xs text-slate-500">{user?.role}</div>
          <button type="button" onClick={handleLogout} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
            <LogOut {...iconProps} /> Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between">
          <Link to="/dashboard" className="font-bold tracking-tight">FinGuard</Link>
          <button type="button" onClick={handleLogout} className="rounded-lg p-2 text-slate-600" aria-label="Sign out">
            <LogOut {...iconProps} />
          </button>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-medium ${
                isActive ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Icon {...iconProps} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 pb-10 sm:px-6 lg:ml-60 lg:px-8 lg:py-9">
        <div className="mb-6 hidden justify-end lg:flex">
          {isStaff && (
            <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800">
              <Globe2 {...iconProps} /> View public site
            </Link>
          )}
        </div>
        <Outlet />
      </main>
    </div>
  );
}
