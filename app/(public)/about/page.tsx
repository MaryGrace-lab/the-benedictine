import HeroSection from './_components/HeroSection';
import HistorySection from './_components/HistorySection';
import MissionVisionSection from './_components/MissionVisionSection';
import CoreValuesSection from './_components/CoreValuesSection';
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us',
  description:
    'Learn about The Benedictine Academy, a Catholic education centre in Benin City, Edo State. Discover our history, mission, vision, and core values.',
  path: '/about',
});


const AboutPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      <HistorySection />
      <MissionVisionSection />
      <CoreValuesSection />
    </div>
  );
};

export default AboutPage;