import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Zap, TrendingUp, Clock } from 'lucide-react';

const TABS = [
  { id: 'emergency', label: 'Emergency Cash', icon: Zap, type: 'PERSONAL', color: 'from-rose-500 to-rose-600' },
  { id: 'sme', label: 'SME Inventory Restock', icon: TrendingUp, type: 'SME_RESTOCK', color: 'from-amber-500 to-orange-500' },
  { id: 'salary', label: 'Salary Advance', icon: Clock, type: 'SALARY_ADVANCE', color: 'from-blue-500 to-blue-600' },
];

const TAB_CONTENT = {
  emergency: {
    title: 'Emergency Cash',
    desc: 'Fast unsecured personal credit for medical emergencies, urgent school fees, or unexpected expenses.',
    example: 'KES 50,000 • 12 months • 12.0% p.a.',
    feeLine: 'Facility fee 2.5% + 20% excise duty, deducted upfront. Net disbursement to your bank account.',
  },
  sme: {
    title: 'SME Inventory Restock',
    desc: 'Working capital for stock replenishment. Repay as sales come in with flexible 6–24 month terms.',
    example: 'KES 200,000 • 18 months • 14.5% p.a.',
    feeLine: 'Facility fee 3.0% + 20% excise duty. Transparent APR, reducing-balance interest.',
  },
  salary: {
    title: 'Salary Advance',
    desc: 'Access part of your earned salary before payday. Lowest pricing tier for salaried borrowers.',
    example: 'KES 80,000 • 3 months • 9.5% p.a.',
    feeLine: 'Facility fee 1.5% + 20% excise duty. Fastest disbursal — often same business day.',
  },
};

const FEE_TABLE = [
  { item: 'Interest type', detail: 'Reducing balance (interest charged only on outstanding principal)' },
  { item: 'Facility fee', detail: 'PERSONAL 2.5% • SME_RESTOCK 3.0% • SALARY_ADVANCE 1.5% of requested amount' },
  { item: 'Excise duty', detail: '20% of the facility fee (statutory), deducted upfront' },
  { item: 'Net disbursement', detail: 'Requested amount minus facility fee and excise duty — paid by Direct Bank Transfer' },
  { item: 'Early repayment', detail: 'Allowed at any time; no prepayment penalties. Interest stops accruing on repaid principal.' },
  { item: 'Rollovers / extensions', detail: 'Not offered automatically. Restructuring requests are reviewed case by case.' },
  { item: 'Hidden charges', detail: 'None. All costs are shown in the simulator before you apply.' },
];

export default function UseCaseTabs() {
  const [active, setActive] = useState('emergency');

  return (
    <section id="rates-fees" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        className="max-w-3xl mx-auto text-center mb-16"
      >
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">Choose your purpose</h2>
        <p className="text-slate-600">Transparent, plain-English pricing for every loan type.</p>
      </motion.div>

      <div className="max-w-3xl mx-auto mb-16">
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {TABS.map((tab) => {
            const isActive = active === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActive(tab.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all card-3d cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                }`}
              >
                <tab.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-indigo-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start"
          >
            <div className="space-y-4">
              {(() => {
                const tab = TABS.find((t) => t.id === active);
                return (
                  <motion.div
                    key={active}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2"
                  >
                    <div className={`p-2.5 rounded-xl bg-gradient-to-br ${tab.color} text-white shadow-sm`}>
                      {tab.icon === Zap ? <Zap className="w-5 h-5" /> : tab.icon === TrendingUp ? <TrendingUp className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">{tab.type}</span>
                  </motion.div>
                );
              })()}
              <h3 className="text-xl font-bold text-slate-900">{TAB_CONTENT[active].title}</h3>
              <p className="text-slate-600">{TAB_CONTENT[active].desc}</p>
              <p className="text-sm font-mono text-indigo-600">{TAB_CONTENT[active].example}</p>
              <p className="text-sm text-slate-600">{TAB_CONTENT[active].feeLine}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <table className="w-full text-left divide-y divide-slate-100">
                <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Charge</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {FEE_TABLE.map((row) => (
                    <tr key={row.item}>
                      <td className="py-3 px-4 font-medium text-slate-700">{row.item}</td>
                      <td className="py-3 px-4 text-sm text-slate-600">{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
