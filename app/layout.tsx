/**
 * app/layout.tsx
 * ============================================================================
 * Root layout for Next.js App Router. Sets up metadata, viewport, and fonts.
 * ============================================================================
 */

import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Caveat, Quicksand, Nunito } from 'next/font/google';
import './globals.css';
import PWARegistration from './PWARegistration';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  weight: ['400', '500', '600'],
});

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
  weight: ['500', '600', '700'],
});

const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-quicksand',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
  display: 'swap',
  weight: ['400', '600', '800'],
  style: ['normal', 'italic'],
});

export const metadata: Metadata = {
  title: 'Yajat & Nush — 2026 Recap & Our Infinite Universe',
  description: 'Our 2026 year in review — from the Indore Hackathon win and Food Fest to Samvitya fairy lights and our first solo outing on Dec 25, 2026.',
  keywords: ['anniversary', 'love', 'vit bhopal', 'yajat and nush', '2026 recap', 'midnight romance'],
  authors: [{ name: 'Yajat Kataria' }],
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Yajat & Nush',
  },
  openGraph: {
    title: 'Yajat & Nush — 2026 Recap & Our Infinite Universe',
    description: 'Our 2026 year in review — six unforgettable months wrapped into one quiet keepsake.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#211713',
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('scicalc-storage');var t='dark';if(s){var p=JSON.parse(s);if(p&&p.state&&p.state.theme){t=p.state.theme;}}var r=document.documentElement;r.setAttribute('data-theme',t);if(t==='dark'){r.classList.add('dark');}else{r.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`dark ${inter.variable} ${jetbrainsMono.variable} ${caveat.variable} ${quicksand.variable} ${nunito.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <PWARegistration />
        {children}
      </body>
    </html>
  );
}
