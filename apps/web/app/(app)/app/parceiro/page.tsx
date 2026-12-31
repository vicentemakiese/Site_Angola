import type { Metadata } from 'next';
import { PartnerHubClient } from '@/modules/parceiro/components/PartnerHubClient';

export const metadata: Metadata = {
  title: 'Área do Parceiro',
  robots: { index: false, follow: false },
};

export default function PartnerHubPage() {
  return <PartnerHubClient />;
}
