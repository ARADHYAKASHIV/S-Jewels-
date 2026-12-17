import type { Metadata, Viewport } from 'next';
import { Newsreader, Red_Hat_Display } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import { BRAND_CONFIG } from '@/config/brand';
import { getSiteUrl } from '@/lib/site';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['300', '400'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const redHatDisplay = Red_Hat_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const siteTitle = 'S JEWELL — Elegance That Speaks In Silver';
const siteDescription =
  'Interactive 3D luxury 925 sterling silver jewelry flagship storefront.';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: siteTitle,
  description: siteDescription,
  alternates: {
    canonical: '/',
  },
  keywords: [
    BRAND_CONFIG.name,
    '925 sterling silver',
    'interactive 3D jewelry',
    'bespoke silver pendants',
    'India',
  ],
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: 'website',
    locale: 'en_IN',
    siteName: BRAND_CONFIG.name,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      data-theme="dark"
      className={`${newsreader.variable} ${redHatDisplay.variable}`}
    >
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="min-h-screen bg-bg text-ink font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
