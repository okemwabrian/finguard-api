import { motion } from 'framer-motion';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Dot } from 'recharts';
import { User, CheckCircle2, Bot, SendHorizontal } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Verify ID & Bank Statement',
    desc: 'Upload your national ID and latest bank statement. Documents are encrypted and never shared with third parties.',
    icon: User,
    color: 'from-indigo-500 to-blue-600',
  },
  {
    number: '02',
    title: 'Quick Eligibility Check',
    desc: 'FinGuard reviews your application in seconds based on your income and existing commitments — no hard CRB check.',
    icon: Bot,
    color: 'from-amber-500 to-orange-500',
  },
  {
    number: '03',
    title: 'Direct Bank Disbursement',
    desc: 'Approved funds land in your bank account via Direct Bank Transfer / Instant Disbursement — no STK push, no mobile wallet.',
    icon: SendHorizontal,
    color: 'from-rose-500 to-red-600',
  },
];

const scoreHistory = [
  { month: 'Jun', score: 580 },
  { month: 'Jul', score: 640 },
  { month: 'Aug', score: 710 },
  { month: 'Sep', score: 680 },
  { month: 'Oct', score: 750 },
  { month: 'Nov', score: 810 },
];

export default function ThreeStepFlow() {
  return (
    <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        className="max-w-3xl mx-auto text-center mb-16"
      >
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">Three steps to funding</h2>
        <p className="text-slate-600">From application to disbursement, entirely online and stateless.</p>
      </motion.div>

      <div className="relative max-w-4xl mx-auto">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div className="w-1 h-[200px] bg-gradient-to-b from-slate-200 via-transparent to-slate-200" animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 4 }} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.15 }}
              whileInView={{ opacity: [0, 1], y: [20, 0] }}
              viewport={{ once: true }}
              className="card-3d rounded-3xl p-6 sm:p-8 border border-slate-200 bg-white shadow-sm flex flex-col h-full"
            >
              <div className="flex items-center justify-between mb-5">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${step.color} text-white shadow-lg`}>
                  {step.icon === User ? (
                    <User className="w-5 h-5" />
                  ) : step.icon === Bot ? (
                    <Bot className="w-5 h-5" />
                  ) : (
                    <SendHorizontal className="w-5 h-5" />
                  )}
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{step.number}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
              <p className="text-slate-600 text-sm mb-6 flex-1">{step.desc}</p>
              <div className={`w-full h-12 rounded-full border ${step.color} flex items-center px-2`}>
                <div className={`h-full rounded-full bg-gradient-to-r ${step.color} w-[var(--fill, 0%)]`} style={{ '--fill': i === 0 ? '100%' : '0%' }} />
              </div>
              {i === 1 && (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-semibold text-slate-700 mb-3">Credit Score Trend (illustrative)</div>
                  <div className="h-32">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={scoreHistory}>
                        <CartesianGrid strokeDasharray="3 3" className="text-slate-200" vertical={false} />
                        <XAxis dataKey="month" className="text-slate-400 text-[10px]" />
                        <YAxis hide domain={[400, 900]} />
                        <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0' }} />
                        <Dot />
                        <Line type="monotone" dataKey="score" stroke="#f59e0b" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              {i === 2 && (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 self-start" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
