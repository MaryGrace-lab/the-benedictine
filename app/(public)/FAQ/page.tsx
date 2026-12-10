import { Metadata } from 'next';
import FAQPageClient from './FAQPageClient';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description:
    'Find answers to common questions about admissions, fees, facilities, and life at The Benedictine Academy.',
};

export default function FAQPage() {
  return <FAQPageClient />;
}