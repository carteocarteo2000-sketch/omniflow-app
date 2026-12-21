import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OmniFlow — Plateforme SaaS Omnicanale',
  description: 'Gérez WhatsApp, Instagram, Messenger, Email et Chat Web depuis un espace de travail unifié.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
