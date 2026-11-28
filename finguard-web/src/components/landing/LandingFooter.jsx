import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, MapPin, Clock } from 'lucide-react';

const quickLinks = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Rates & Fees', href: '#rates-fees' },
  { label: 'Pre-Qualify', href: '#prequalify' },
  { label: 'FAQs', href: '#faqs' },
  { label: 'Log In', to: '/login' },
  { label: 'Register', to: '/register' },
];

export default function LandingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-xl bg-gradient-to-br from-[#1e1b4b] via-indigo-600 to-emerald-500 text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg tracking-tight text-slate-900">FinGuard AI</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
              Transparent digital credit with instant soft-check scoring and Direct Bank Transfer disbursement.
              Licensed Digital Credit Provider under CBK DCP regulations.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Product</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              {quickLinks.slice(0, 4).map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="hover:text-rose-600 transition">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Account</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              {quickLinks.slice(4).map((link, _i) => (
                <li key={link.label}>
                  {link.to ? (
                    <Link to={link.to} className="hover:text-rose-600 transition">
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className="hover:text-rose-600 transition">
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Contact</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <p className="leading-relaxed">FinGuard AI Ltd, Nairobi, Kenya</p>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <p>+254 700 000 000</p>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <p>support@finguard.ai</p>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <p>Mon–Fri 8am–6pm EAT</p>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} FinGuard AI. All rights reserved. Simulations and pre-qualifications are
            indicative soft checks only, not loan offers. Final terms subject to verification.
          </p>
          <div className="flex items-center gap-6">
            <a href="/privacy" className="hover:text-slate-900 transition">Privacy Policy</a>
            <a href="/terms" className="hover:text-slate-900 transition">Terms of Use</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
