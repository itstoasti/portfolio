import { Traffic } from '@/src/components/shelf/Traffic';
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import '@/src/components/shelf/shelf.css';
import ThemeProvider from '../context/provider';

const domain =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : 'http://localhost:' + (process.env.PORT || 3000));

export const metadata: Metadata = {
  metadataBase: new URL(domain),
  title: { default: 'Dean Fields — Apps', template: '%s | Dean Fields' },
  description: 'Explore mobile apps and web projects by Dean Fields.',
  authors: [{ name: 'Dean Fields' }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={GeistSans.variable}
      data-scroll-behavior="smooth"
    >
      <head>
        <link
          rel="service-desc"
          type="application/vnd.oai.openapi+json"
          href="/openapi.json"
        />
        <link rel="help" type="text/plain" href="/llms.txt" />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
        >
          <Traffic />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
