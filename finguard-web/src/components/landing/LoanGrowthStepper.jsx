import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Banknote } from 'lucide-react';
import { Link } from 'react-router-dom';

const STEPS = [
  {
    loan: '1st Loan',
    limit: 50000,
    rate: '12.0%',
    term: '6–12 months',
    icon: Banknote,
    note: 'Start small, build your repayment history.',
  },
  {
    loan: '2nd Loan',
    limit: 100000,
    rate: '11.0%',
    term: '6–18 months',
    icon: Banknote,
    note: 'On-time repayments unlock higher limits.',
  },
  {
    loan: '3rd Loan',
    limit: 250000,
    rate: '10.0%',
    term: '6–24 months',
    icon: Banknote,
    note: 'Proven borrowers get near-prime rates.',
  },
  {
    loan: '4th Loan',
    limit: 500000,
    rate: '9.0%',
    term: '12–24 months',
    icon: Banknote,
    note: 'Top tier: maximum limits, lowest rates.',
  },
];

export default function LoanGrowthStepper() {
  const [active, setActive] = useState(0);

  return (
    <section id="growth" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        className="max-w-3xl mx-auto text-center mb-12"
      >
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">Your credit grows with every loan</h2>
        <p className="text-slate-600">On-time repayments unlock higher limits and lower interest rates — up to KES 500,000.</p>
      </motion.div>

      <div className="max-w-md mx-auto space-y-3">
        {STEPS.map((step, i) => {
          const isActive = i === active;
          return (
            <motion.button
              key={step.loan}
              onClick={() => setActive(i)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border transition-all duration-300 ${
                isActive
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 card-3d'
              }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-xs border ${
                isActive ? 'border-white text-indigo-600 bg-white' : 'border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-300 bg-white dark:bg-slate-800'
              }`}>
                {i + 1}
              </div>
              <div className="flex-1 text-left">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold">{step.loan}</span>
                  <span className="text-xs font-mono text-slate-400">{step.term}</span>
                </div>
                <div className="text-xs text-slate-500">{step.note}</div>
              </div>
              <div className="text-right">
                <span className="font-bold font-mono">{money(step.limit)}</span>
                <div className="text-[10px] text-slate-400">{step.rate} p.a.</div>
              </div>
              <ArrowRight className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
            </motion.button>
          );
        })}
      </div>

      <div className="mt-12 max-w-3xl mx-auto rounded-3xl bg-indigo-600 border border-indigo-700 p-6 sm:p-8 text-white shadow-xl card-3d">
          <div className="flex items-center gap-3 mb-4">
            <Banknote className="w-5 h-5 text-indigo-200" />
            <h3 className="font-bold text-lg">Ready to grow?</h3>
        </div>
        <p className="text-indigo-100 text-sm mb-6">
          Maintain a clean repayment record on FinGuard and graduate to higher limits with lower pricing on every
          subsequent loan. Direct Bank Transfer / Instant Disbursement on approval.
        </p>
        <Link to="/register" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white text-sm font-semibold text-white hover:bg-white/10 transition card-3d">
          Start Application <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}

function money(v) {
  const num = Number(v);
  if (!Number.isFinite(num)) return 'KES 0';
  return `KES ${Math.round(num).toLocaleString('en-KE')}`;
}
