import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, ArrowRight, Menu, X } from 'lucide-react';

const navLinks = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Rates & Fees', href: '#rates-fees' },
  { label: 'Pre-Qualify', href: '#prequalify' },
  { label: 'FAQs', href: '#faqs' },
];

export default function LandingNavbar({ scrollToPrequalify }) {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div
          className="flex items-center gap-2.5 group cursor-pointer"
          role="link"
          tabIndex={0}
          aria-label="Home"
        >
          <div className="p-2 rounded-xl bg-gradient-to-br from-[#1e1b4b] via-indigo-600 to-emerald-500 text-white shadow-sm group-hover:scale-110 transition-transform">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">FinGuard AI</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-slate-600 hover:text-rose-600 hover:underline transition"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm font-semibold text-slate-700 hover:text-rose-600 transition px-3 py-2"
          >
            Log In
          </Link>
          <button
            onClick={scrollToPrequalify}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition card-3d"
          >
            Check Your Limit <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </button>
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 text-slate-600 hover:bg-slate-50 rounded-lg transition"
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
          className="md:hidden border-t border-slate-200 bg-white px-4 pb-6 space-y-3"
        >
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block text-sm font-medium text-slate-600 hover:text-rose-600 py-2 px-3 rounded-lg transition"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/login"
            onClick={() => setOpen(false)}
            className="block text-sm font-medium text-slate-600 hover:text-rose-600 py-2 px-3 rounded-lg transition"
          >
            Log In
          </Link>
          <button
            onClick={() => {
              setOpen(false);
              scrollToPrequalify();
            }}
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white text-center transition card-3d"
          >
            Check Your Limit
          </button>
        </motion.div>
      )}
    </nav>
  );
}
