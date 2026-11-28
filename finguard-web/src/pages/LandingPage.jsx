import PublicPageLayout from '../components/landing/PublicPageLayout';
import HeroSection from '../components/landing/HeroSection';
import DisbursementTicker from '../components/landing/DisbursementTicker';
import TrustStrip from '../components/landing/TrustStrip';

export default function LandingPage() {
  return (
    <PublicPageLayout>
      <HeroSection />
      <DisbursementTicker />
      <TrustStrip />
    </PublicPageLayout>
  );
}
