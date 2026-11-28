import { ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';

const badges = [
  { icon: ShieldCheck, label: 'CBK Licensed', desc: 'Digital Credit Provider (DCP) compliant' },
  { icon: Lock, label: '256-bit JWT', desc: 'Signed access tokens on every session' },
  { icon: Lock, label: 'BCrypt-12', desc: 'Password hashing at rest' },
  { icon: CheckCircle2, label: 'No Hidden Fees', desc: 'Transparent APR & all charges disclosed' },
];

export default function TrustStrip() {
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8 text-sm">
          <div className="flex w-full flex-col md:flex-row md:items-center justify-between gap-3 md:gap-0">
            <span className="font-semibold text-slate-700">
              Representative APR <span className="text-indigo-600 font-mono">12.0% – 29.0% p.a.</span>
              <span className="text-slate-500"> • reducing balance, KES 5,000 – 500,000</span>
            </span>
          </div>
          <div className="flex flex-wrap justify-center md:justify-end gap-4">
            {badges.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-white shadow-sm card-3d">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">{label}</div>
                  <div className="text-[10px] text-slate-500">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6 text-[11px] text-slate-500 text-center max-w-2xl mx-auto leading-relaxed">
          FinGuard AI is a digital credit platform. Loan simulation and pre-qualification are instant soft checks only;
          final approval and disbursement are subject to full verification. Disbursements are made via Direct Bank
          Transfer / Instant Disbursement — no mobile money wallet or STK push is used at this stage.
        </p>
      </div>
    </section>
  );
}
