import PublicPageLayout from '../components/landing/PublicPageLayout';
import HeroSection from '../components/landing/HeroSection';
import DisbursementTicker from '../components/landing/DisbursementTicker';
import TrustStrip from '../components/landing/TrustStrip';
import PublicMarquee from '../components/landing/PublicMarquee';
import PreQualifyWidget from '../components/landing/PreQualifyWidget';
import LoanGrowthStepper from '../components/landing/LoanGrowthStepper';
import ThreeStepFlow from '../components/landing/ThreeStepFlow';
import UseCaseTabs from '../components/landing/UseCaseTabs';
import FAQAccordion from '../components/landing/FAQAccordion';

export default function LandingPage() {
  return (
    <PublicPageLayout>
      <HeroSection />
      <PublicMarquee />
      <DisbursementTicker />
      <TrustStrip />
      <PreQualifyWidget />
      <LoanGrowthStepper />
      <ThreeStepFlow />
      <UseCaseTabs />
      <FAQAccordion />
    </PublicPageLayout>
  );
}
