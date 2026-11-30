import LandingNavbar from './LandingNavbar';
import LandingFooter from './LandingFooter';

export default function PublicPageLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 relative overflow-x-clip flex flex-col">
      <LandingNavbar />
      <main className="flex-1">{children}</main>
      <LandingFooter />
    </div>
  );
}
