import { Link } from 'react-router-dom';
import { ShieldCheck, Mail, Phone, MessageCircle } from 'lucide-react';
import usePublicSiteSettings from '../../hooks/usePublicSiteSettings';

const CURRENT_YEAR = new Date().getFullYear();

export default function LandingFooter() {
  const { data: settings } = usePublicSiteSettings();
  const phone = settings.phoneNumber || '+254112549445';
  const whatsapp = (settings.whatsappNumber || '+254112549445').replace(/\D/g, '');

  return (
    <footer className="border-t border-slate-200 bg-white pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12 mb-12">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-xl bg-emerald-700 text-white">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <span className="font-bold text-lg tracking-tight text-slate-900">{settings.companyName}</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
              Clear, responsible financing with straightforward applications and helpful customer support.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Quick links</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/" className="hover:text-emerald-700 transition">Home</Link></li>
              <li><Link to="/apply" className="hover:text-emerald-700 transition">Apply</Link></li>
              <li><Link to="/login" className="hover:text-emerald-700 transition">Login</Link></li>
              <li><Link to="/register" className="hover:text-emerald-700 transition">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Contact</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li>
                <a href={`tel:${phone}`} className="inline-flex items-center gap-3 hover:text-emerald-700">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
                  <span>Call: {phone}</span>
                </a>
              </li>
              <li>
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-3 hover:text-emerald-700">
                  <MessageCircle className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
                  <span>WhatsApp: {settings.whatsappNumber}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${settings.contactEmail}`} className="inline-flex items-center gap-3 hover:text-emerald-700">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
                  <span>{settings.contactEmail}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {CURRENT_YEAR} {settings.companyName}. All rights reserved. Loan applications are subject to review and verification.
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
