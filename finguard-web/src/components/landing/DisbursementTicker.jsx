import { motion } from 'framer-motion';

const DISBURSEMENTS = [
  { amount: '45,000', time: '48 seconds', bank: 'KCB Bank' },
  { amount: '120,000', time: '92 seconds', bank: 'Equity Bank' },
  { amount: '78,500', time: '110 seconds', bank: 'Co-op Bank' },
  { amount: '200,000', time: '150 seconds', bank: 'NCBA Bank' },
  { amount: '33,000', time: '44 seconds', bank: 'Stanbic Bank' },
  { amount: '150,000', time: '88 seconds', bank: 'ABSA Bank' },
  { amount: '92,000', time: '125 seconds', bank: 'KCB Bank' },
  { amount: '60,000', time: '76 seconds', bank: 'Equity Bank' },
];

export default function DisbursementTicker() {
  const items = DISBURSEMENTS;
  return (
    <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="relative overflow-hidden bg-white dark:bg-slate-900">
        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white dark:from-slate-900 via-white/80 dark:via-slate-900/80 to-transparent pointer-events-none z-10" />
        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-white dark:from-slate-900 via-white/80 dark:via-slate-900/80 to-transparent pointer-events-none z-10" />
        <motion.div
          className="flex whitespace-nowrap"
          style={{
            animation: 'marquee 25s linear infinite',
          }}
        >
          {[...items, ...items].flatMap((d, i) => [
            <motion.div
              key={`ticker-${i}`}
              className="inline-flex shrink-0 px-6 py-4 text-sm font-medium text-slate-600 dark:text-slate-300 items-center gap-2.5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.02, duration: 0.4 }}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="font-bold text-indigo-600 dark:text-indigo-400">KES {d.amount}</span>
              <span>disbursed via Bank Transfer in</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">{d.time}</span>
              <span>to {d.bank}</span>
            </motion.div>,
          ])}
        </motion.div>
      </div>
    </section>
  );
}
