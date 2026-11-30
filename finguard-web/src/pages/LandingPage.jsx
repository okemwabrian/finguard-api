import PublicPageLayout from '../components/landing/PublicPageLayout';
import HeroSection from '../components/landing/HeroSection';
import DisbursementTicker from '../components/landing/DisbursementTicker';
import TrustStrip from '../components/landing/TrustStrip';
import PublicMarquee from '../components/landing/PublicMarquee';

export default function LandingPage() {
  return (
    <PublicPageLayout>
      <HeroSection />
      <PublicMarquee />
      <DisbursementTicker />
      <TrustStrip />
    </PublicPageLayout>
  );
}
