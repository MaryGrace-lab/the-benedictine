import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import ELearningPageClient from './ELearningPageClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'E-Learning',
  description:
    'The Benedictine Academy digital classroom and e-learning platform is coming soon. Stay tuned for interactive online learning resources.',
  path: '/e-learning',
  noIndex: true,
});

export default function ELearningPage() {
  return <ELearningPageClient />;
}