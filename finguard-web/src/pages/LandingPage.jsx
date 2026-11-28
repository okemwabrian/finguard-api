import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import DisbursementTicker from '../components/landing/DisbursementTicker';
import TrustStrip from '../components/landing/TrustStrip';
import PreQualifyWidget from '../components/landing/PreQualifyWidget';
import LoanGrowthStepper from '../components/landing/LoanGrowthStepper';
import ThreeStepFlow from '../components/landing/ThreeStepFlow';
import UseCaseTabs from '../components/landing/UseCaseTabs';
import FAQAccordion from '../components/landing/FAQAccordion';
import LandingFooter from '../components/landing/LandingFooter';

export default function LandingPage() {
  const scrollToPrequalify = () => {
    const el = document.getElementById('prequalify');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page min-h-screen bg-white text-slate-900 relative overflow-x-clip">
      {/* Ambient floating orbs (amber / rose / blue) */}
      <div className="fixed -top-32 left-1/4 w-96 h-96 bg-amber-200/40 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed top-40 right-1/5 w-72 h-72 bg-rose-200/40 rounded-full blur-[90px] pointer-events-none -z-10" />
      <div className="fixed bottom-32 left-1/3 w-80 h-80 bg-blue-200/40 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed top-1/4 left-80 w-64 h-64 bg-amber-200/30 rounded-full blur-[80px] pointer-events-none -z-10" />

      <LandingNavbar scrollToPrequalify={scrollToPrequalify} />

      <HeroSection />
      <DisbursementTicker />
      <TrustStrip />
      <PreQualifyWidget />
      <LoanGrowthStepper />
      <ThreeStepFlow />
      <UseCaseTabs />
      <FAQAccordion />
      <LandingFooter />
    </div>
  );
}
