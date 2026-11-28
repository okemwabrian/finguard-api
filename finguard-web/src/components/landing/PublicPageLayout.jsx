import LandingNavbar from './LandingNavbar';
import LandingFooter from './LandingFooter';

export default function PublicPageLayout({ children }) {
  return (
    <div className="landing-page min-h-screen bg-slate-50/70 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 relative overflow-x-clip flex flex-col transition-colors">
      {/* Balanced ambient orbs */}
      <div className="fixed -top-32 left-1/4 w-96 h-96 bg-indigo-200/35 dark:bg-indigo-900/20 rounded-full blur-[110px] pointer-events-none -z-10" />
      <div className="fixed top-44 right-1/5 w-72 h-72 bg-emerald-200/30 dark:bg-emerald-900/15 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-28 left-1/3 w-80 h-80 bg-amber-200/25 dark:bg-amber-900/10 rounded-full blur-[110px] pointer-events-none -z-10" />

      <LandingNavbar />
      <main className="flex-1">{children}</main>
      <LandingFooter />
    </div>
  );
}
