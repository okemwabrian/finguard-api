import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, ArrowRight, Menu, X, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import usePublicSiteSettings from '../../hooks/usePublicSiteSettings';

const navLinks = [
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Rates & Fees', to: '/rates' },
  { label: 'Check Limit', to: '/check-limit' },
  { label: 'FAQs', to: '/faqs' },
];

export default function LandingNavbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { data: settings } = usePublicSiteSettings();

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 group cursor-pointer"
          aria-label="Home"
        >
          <div className="p-2 rounded-xl bg-emerald-700 text-white shadow-sm group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">{settings.companyName}</span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className={`hover:text-emerald-700 transition ${
                pathname === link.to ? 'text-emerald-700 font-semibold' : 'text-slate-600'
              }`}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-emerald-700 transition px-3 py-2"
            >
              <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
              Go to Dashboard
            </Link>
          ) : (
            <Link to="/login" className="hidden sm:inline-flex text-sm font-semibold text-slate-700 hover:text-emerald-700 transition px-3 py-2">
              Log In
            </Link>
          )}
          <Link
            to="/check-limit"
            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition"
          >
            <span>Check Limit</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            aria-expanded={open}
            aria-label="Open menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-6 space-y-2"
        >
          {navLinks.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              onClick={() => setOpen(false)}
              className={`block text-sm font-medium py-2 px-3 rounded-lg transition ${
                pathname === link.to
                  ? 'text-emerald-800 bg-emerald-50'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to={user ? '/dashboard' : '/login'}
            onClick={() => setOpen(false)}
            className="block text-sm font-medium text-slate-600 hover:text-emerald-700 py-2 px-3 rounded-lg transition"
          >
            {user ? 'Go to Dashboard' : 'Log In'}
          </Link>
          <Link
            to="/check-limit"
            onClick={() => setOpen(false)}
            className="block w-full py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 text-white text-center transition"
          >
            Check Your Limit
          </Link>
        </motion.div>
      )}
    </nav>
  );
}
