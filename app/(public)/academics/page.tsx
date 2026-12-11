import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import AcademicsClient from './AcademicsClient';
import { curriculumSections } from './_data/curriculum';

export const metadata: Metadata = buildPageMetadata({
  title: 'Academics',
  description:
    'Explore our comprehensive Primary and Secondary curriculum (JSS 1–3 and SSS 1–3 Art & Science) designed for academic excellence and character formation in Benin City.',
  path: '/academics',
});

export default function AcademicsPage() {
  return <AcademicsClient sections={curriculumSections} />;
}