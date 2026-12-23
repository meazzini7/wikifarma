import { Suspense } from 'react';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import GAListener from '@/components/GAListener';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import AdSense from '@/components/AdSense';
import { SITE_URL } from '@/lib/constants';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'WikiFarma: farmaci, sintomi, rimedi e benessere',
  description: 'Schede dei medicinali, guide sui disturbi comuni, calcolatori e consigli di benessere.',
  applicationName: 'WikiFarma',
  icons: { apple: '/apple-touch-icon.png' },
};

export const viewport = { themeColor: '#0a6e42' };

export default function RootLayout({ children }) {
  return (
    <html lang="it" data-scroll-behavior="smooth">
      <body>
        <a href="#contenuto" className="skip-link">Vai al contenuto</a>
        <GoogleAnalytics />
        <AdSense />
        <Suspense fallback={null}>
          <GAListener />
        </Suspense>
        <div className="page-wrapper">
          <Navbar />
          <main id="contenuto">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
