import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Lock, FileCheck2, TrendingUp, ArrowLeft } from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthLayout({ title, subtitle, children }) {
  const features = [
    {
      icon: Sparkles,
      title: 'Automated Credit Risk Scoring',
      desc: 'Automated 0–100 risk grading with deterministic Debt-to-Income fallback.',
      accent: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    },
    {
      icon: Lock,
      title: 'Enterprise RBAC & Audit Trail',
      desc: 'Staff review and manage customer applications, with full oversight for administrators.',
      accent: 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800',
    },
    {
      icon: FileCheck2,
      title: 'Instant Receipts & Transparency',
      desc: 'Track each loan and generate application receipts.',
      accent: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
    },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white relative overflow-hidden">

      {/* Left Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative z-10 p-12 flex-col justify-between border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="p-2.5 rounded-xl bg-emerald-700 text-white">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 block">FinGuard</span>
              <span className="text-xs text-slate-500">Digital lending platform</span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          </div>
        </div>

        {/* Product overview */}
        <div className="max-w-xl space-y-7 my-auto py-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
              Responsible digital lending
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
              Smarter lending decisions, powered by{' '}
              <span className="text-emerald-700">
                clear analysis
              </span>
              .
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Apply for loans, score credit risk in seconds, and maintain a tamper-proof compliance trail—all in one clean workspace.
            </p>
          </div>

          <div className="space-y-3.5">
            {features.map(({ icon: Icon, title: featTitle, desc, accent }) => (
              <div
                key={featTitle}
                className="flex items-start gap-3.5 p-4 rounded-xl bg-white border border-slate-200"
              >
                <div className={`p-2.5 rounded-xl border shrink-0 ${accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{featTitle}</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-200 pt-5">
          <span>Trusted Digital Lending</span>
          <span>© {CURRENT_YEAR} FinGuard</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 relative z-10 flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="flex lg:hidden items-center justify-between mb-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-700 text-white">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">FinGuard</span>
            </Link>
            <Link to="/" className="text-xs font-semibold text-emerald-700">Home</Link>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h2>
              <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
