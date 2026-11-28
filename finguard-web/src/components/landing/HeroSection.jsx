import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  CheckCircle,
} from 'lucide-react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';
import NumberRollup from './NumberRollup';
import { simulateLocally, money } from './calculations';

const LOAN_TYPES = [
  { id: 'PERSONAL', label: 'Personal Loan' },
  { id: 'SME_RESTOCK', label: 'SME Restock' },
  { id: 'SALARY_ADVANCE', label: 'Salary Advance' },
];

const DEBOUNCE_MS = 400;

export default function HeroSection() {
  const [amount, setAmount] = useState(100000);
  const [months, setMonths] = useState(12);
  const [type, setType] = useState('PERSONAL');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [expanded, setExpanded] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const runSimulation = useCallback(async () => {
    const payload = { requestedAmount: amount, repaymentMonths: months, loanType: type };
    setLoading(true);
    try {
      const response = await api.post('/api/v1/public/simulate-loan', payload);
      setResult(response.data);
    } catch {
      setResult(simulateLocally(payload));
    } finally {
      setLoading(false);
    }
  }, [amount, months, type]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(runSimulation, DEBOUNCE_MS);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [amount, months, type, runSimulation]);

  const schedule = result?.amortizationSchedule ?? [];

  return (
    <section id="hero" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      >
        <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 shadow-sm text-slate-700">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Live What-If Simulator
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Instant loans.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-500">
              Transparent pricing, disbursed to your bank.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
            Simulate your loan in real time: principal, facility fee, 20% excise duty, net disbursement, and a full
            reducing-balance repayment calendar. Direct Bank Transfer / Instant Disbursement — no mobile-money wallet
            or STK push required.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-4">
            <Link
              to="/check-limit"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition card-3d"
            >
              Check Your Limit <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-sm shadow-xs transition card-3d">
              Log In
            </Link>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-500" /> Instant DTI Scoring</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-indigo-500" /> Bank Transfer Disbursal</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-amber-500" /> No Hidden Charges</span>
          </div>
        </div>

        <div className="lg:col-span-6 relative">
          <div className="card-3d relative rounded-3xl bg-white p-6 sm:p-8 shadow-xl border border-slate-200 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-amber-200/40 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-rose-200/30 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-indigo-600" />
                  Live What-If Simulator
                </h3>
                {offline ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                    Offline — local estimate
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                    Live API
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    Loan Amount (KES)
                    <span className="font-mono text-indigo-600">{money(amount)}</span>
                  </label>
                  <div className="flex items-end gap-2">
                    <input
                      type="range"
                      min="5000"
                      max="500000"
                      step="1000"
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>
                  <input
                    type="number"
                    min="5000"
                    max="500000"
                    step="1000"
                    value={amount}
                    onChange={(e) => setAmount(Math.min(500000, Math.max(5000, Number(e.target.value) || 5000)))}
                    className="w-full mt-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    Repayment Term
                    <span className="font-mono text-indigo-600">{months} months</span>
                  </label>
                  <div className="flex items-end gap-2">
                    <input
                      type="range"
                      min="1"
                      max="24"
                      value={months}
                      onChange={(e) => setMonths(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-500"
                    />
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={months}
                    onChange={(e) => setMonths(Math.min(24, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-full mt-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {LOAN_TYPES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setType(t.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                      type === t.id
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {loading && (
                <p className="text-xs text-slate-500 italic">Calculating…</p>
              )}

              {result && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                    <KpiTile label="Net Disbursement" value={result.netDisbursementAmount} accent="emerald" />
                    <KpiTile label="Monthly Installment" value={result.monthlyInstallment} accent="indigo" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <KpiTile label="Facility Fee" value={result.facilityFee} accent="amber" />
                    <KpiTile label="Excise Duty (20%)" value={result.exciseDuty} accent="rose" />
                    <KpiTile label="Est. APR" value={result.effectiveAnnualPercentageRate} format={(v) => v.toFixed(2) + '%'} accent="blue" />
                  </div>

                  <button
                    onClick={() => setExpanded(!expanded)}
                    className="mt-4 flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition card-3d"
                  >
                    {expanded ? <ChevronDown className="w-4 h-4 rotate-180 transition-transform" /> : <ChevronDown className="w-4 h-4 transition-transform" />}
                    {expanded ? 'Hide Repayment Calendar' : `Show Repayment Calendar (${months} installments)`}
                  </button>

                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-4 overflow-hidden border border-slate-200 rounded-2xl bg-white/50"
                    >
                      <table className="w-full text-xs border-collapse divide-y divide-slate-100">
                        <thead>
                          <tr className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                            <th className="py-2.5 px-4 text-left">Due</th>
                            <th className="py-2.5 px-4 text-right">Installment</th>
                            <th className="py-2.5 px-4 text-right">Principal</th>
                            <th className="py-2.5 px-4 text-right">Interest</th>
                            <th className="py-2.5 px-4 text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {schedule.slice(0, 6).map((row) => (
                            <tr key={row.installmentNumber} className="hover:bg-slate-25/50">
                              <td className="py-2 px-4 font-medium text-slate-700">{row.dueDate ? new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short' }).format(new Date(row.dueDate)) : '—'}</td>
                              <td className="py-2 px-4 text-right font-mono text-slate-900">{money(row.installmentAmount)}</td>
                              <td className="py-2 px-4 text-right font-mono text-emerald-600">{money(row.principalComponent)}</td>
                              <td className="py-2 px-4 text-right font-mono text-amber-600">{money(row.interestComponent)}</td>
                              <td className="py-2 px-4 text-right font-mono text-slate-500">{money(row.closingBalance)}</td>
                            </tr>
                          ))}
                          {schedule.length > 6 && (
                            <tr>
                              <td colSpan={5} className="py-2 px-4 text-[10px] text-center text-slate-400 italic">
                                Showing first 6 of {schedule.length} installments
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </motion.div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function KpiTile({ label, value, format, accent = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 text-emerald-600',
    amber: 'bg-amber-50 text-amber-700 border-amber-200 text-amber-600',
    rose: 'bg-rose-50 text-rose-700 border-rose-200 text-rose-600',
    blue: 'bg-blue-50 text-blue-700 border-blue-200 text-blue-600',
  };
  return (
    <div className={`p-4 rounded-xl border ${colors[accent]}`}>
      <div className="text-[10px] uppercase tracking-wider font-semibold">{label}</div>
      <NumberRollup
        value={value}
        format={(v) => format ? format(v) : money(v)}
      />
    </div>
  );
}
