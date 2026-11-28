import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, animate } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ArrowRight, Lightbulb } from 'lucide-react';
import api from '../../api/axios';
import { prequalifyLocally, money } from './calculations';

const DEBOUNCE_MS = 400;

const TIER_CLASSES = {
  PRIME: 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.25)]',
  STANDARD: 'bg-blue-50 text-blue-700 border-blue-200 shadow-[0_0_20px_rgba(59,130,246,0.25)]',
  STARTER: 'bg-amber-50 text-amber-700 border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.25)]',
  DECLINED: 'bg-rose-50 text-rose-700 border-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.25)]',
};

function tierClasses(tier) {
  return TIER_CLASSES[tier] || TIER_CLASSES.STANDARD;
}

export default function PreQualifyWidget() {
  const [amount, setAmount] = useState(100000);
  const [income, setIncome] = useState(100000);
  const [debt, setDebt] = useState(15000);
  const [months, setMonths] = useState(12);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const debounceRef = useRef(null);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const runCheck = useCallback(async () => {
    const payload = { requestedAmount: amount, monthlyIncome: income, existingMonthlyDebt: debt, repaymentMonths: months };
    setLoading(true);
    try {
      const response = await api.post('/api/v1/public/prequalify', payload);
      setResult(response.data);
    } catch {
      setResult(prequalifyLocally(payload));
    } finally {
      setLoading(false);
    }
  }, [amount, income, debt, months]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(runCheck, DEBOUNCE_MS);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [amount, income, debt, months, runCheck]);

  return (
    <section id="prequalify" className="relative max-w-7xl mx-auto px-4 sm:px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        className="max-w-2xl mx-auto text-center"
      >
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">See how much you can borrow</h2>
        <p className="text-slate-600 mb-8">Quick, casual soft check — won&apos;t touch your CRB score.</p>
      </motion.div>

      <div className="max-w-xl mx-auto card-3d rounded-3xl bg-white p-6 sm:p-8 shadow-xl border border-slate-200 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-blue-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-rose-200/30 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Gauge */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-full max-w-xs mx-auto"
          >
            <svg className="w-full h-auto mx-auto" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="58" stroke="slate-100" strokeWidth="12" fill="none" />
              <motion.circle
                cx="70"
                cy="70"
                r="58"
                stroke="url(#grad)"
                strokeWidth="12"
                fill="none"
                strokeLinecap="round"
                style={{
                  transform: 'rotate(-90deg) translateY(-58px)',
                  transformOrigin: '70px 70px',
                  strokeDasharray: result ? `${(result.approvalProbability / 100) * 364},364` : '0,364',
                  transition: 'stroke-dasharray 0.8s ease-out',
                }}
              />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
            </svg>
            <div className="mt-4 flex flex-col items-center">
              <NumberRollupWidget value={result?.approvalProbability ?? 0} format={(v) => v.toFixed(0) + '%'} />
              <span className="text-xs text-slate-500">approval probability</span>
            </div>
          </motion.div>

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className={`flex items-center justify-center gap-3 px-4 py-3 rounded-2xl border ${tierClasses(result.recommendedTier)}`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="font-semibold text-sm">{result.recommendedTier} tier</span>
              <span className="text-xs text-slate-500">• Max you can borrow: <span className="font-bold">{result.maxEligibleAmount > 0 ? money(result.maxEligibleAmount) : '—'}</span></span>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={(e) => { e.preventDefault(); runCheck(); }} className="space-y-5 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="How much do you want? (KES)"
                type="number"
                min="1000"
                max="1000000"
                value={amount}
                onChange={(e) => setAmount(Math.min(1000000, Math.max(1000, Number(e.target.value) || 1000)))}
              />
              <Field
                label="Monthly take-home (KES)"
                type="number"
                min="0"
                value={income}
                onChange={(e) => setIncome(Number(e.target.value) || 0)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Current monthly debts (KES)"
                type="number"
                min="0"
                value={debt}
                onChange={(e) => setDebt(Number(e.target.value) || 0)}
              />
              <Field
                label="Payback period (Months)"
                type="number"
                min="1"
                max="24"
                value={months}
                onChange={(e) => setMonths(Math.min(24, Math.max(1, Number(e.target.value) || 1)))}
              />
            </div>
            {offline && (
              <p className="text-[11px] text-amber-600 bg-amber-50 px-3 py-2 rounded border border-amber-200">
                Offline — showing a quick local estimate
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition disabled:opacity-70 card-3d flex items-center justify-center gap-2"
            >
              {loading ? 'Calculating your limit…' : 'Check My Limit'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Result detail + CTA */}
          {result && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-6 pt-6 border-t border-slate-100 space-y-3"
            >
              <div className="flex items-start gap-3 text-sm">
                <AlertCircle className="w-5 h-5 mt-0.5 text-slate-400 shrink-0" />
                <p className="text-slate-600 leading-relaxed">{result.explanation}</p>
              </div>
              {result.financialAdvice && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-indigo-50/70 border border-amber-200/80 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Smart Financial Advice</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{result.financialAdvice}</p>
                </div>
              )}
              {result.eligible && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition card-3d"
                >
                  Proceed to Full Application <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

function NumberRollupWidget({ value, format }) {
  const [display, setDisplay] = useState(typeof value === 'number' ? value : 0);
  const prev = useRef(typeof value === 'number' ? value : 0);
  useEffect(() => {
    const next = typeof value === 'number' ? value : 0;
    if (prev.current === next) return;
    const start = prev.current;
    const animation = animate(0, 1, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (p) => setDisplay(start + (next - start) * p),
    });
    prev.current = next;
    return () => animation.stop();
  }, [value]);
  return <span className="text-3xl font-mono font-bold text-indigo-600 tabular-nums">{format(display)}</span>;
}

function Field({ label, type, min, max, value, onChange }) {
  return (
    <div className="text-left">
      <label className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
        {label}
        <span className="font-mono text-indigo-600">{typeof value === 'number' ? value.toLocaleString() : value}</span>
      </label>
      <input
        type={type}
        min={min}
        max={max}
        value={value}
        onChange={onChange}
        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
    </div>
  );
}
