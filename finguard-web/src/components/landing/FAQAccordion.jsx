import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ShieldCheck, FileText, Clock, Lock, Banknote } from 'lucide-react';

const FAQS = [
  {
    q: 'Will applying affect my CRB score?',
    icon: ShieldCheck,
    a: 'No. Pre-qualification is a soft check only — no hard CRB inquiry is triggered and no credit file footprint is left. A CRB check may only occur at final underwriting if you proceed to a full application.',
  },
  {
    q: 'Can I repay early?',
    icon: Clock,
    a: 'Yes. Early repayment is allowed at any time with no prepayment penalties. Interest is charged on a reducing balance, so repaying early reduces your total cost of credit.',
  },
  {
    q: 'How is disbursement done?',
    icon: Banknote,
    a: 'All approved loans are disbursed via Direct Bank Transfer / Instant Disbursement directly to your bank account. No mobile-money wallet or STK push is used at this stage.',
  },
  {
    q: 'What is the APR?',
    icon: FileText,
    a: 'Representative APR ranges from 12.0% to 29.0% p.a. depending on loan type and term. All fees — facility fee and 20% excise duty — are disclosed upfront in the simulator. No hidden charges.',
  },
  {
    q: 'Is my data secure?',
    icon: Lock,
    a: 'Yes. Sessions use 256-bit signed JWT tokens and passwords are hashed with BCrypt-12. FinGuard is CBK DCP-compliant as a Digital Credit Provider.',
  },
];

export default function FAQAccordion() {
  const [open, setOpen] = useState(null);

  return (
    <section id="faqs" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileInView={{ opacity: [0, 1], y: [20, 0] }}
        viewport={{ once: true }}
        className="max-w-3xl mx-auto text-center mb-16"
      >
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">Frequently asked questions</h2>
        <p className="text-slate-600">Everything you need to know before you apply.</p>
      </motion.div>

      <div className="max-w-2xl mx-auto space-y-2">
        {FAQS.map(({ q, icon: Icon, a }, i) => {
          const isOpen = open === i;
          return (
            <motion.div
              key={q}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="card-3d rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
            >
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-left transition"
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-medium text-slate-800">{q}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen && 'rotate-180'}`} />
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-slate-100/50 px-5 pb-4"
                  >
                    <p className="text-sm text-slate-600 leading-relaxed" id={`faq-${i}`}>
                      {a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
