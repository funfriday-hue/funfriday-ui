import Navbar from '@/components/Navbar';
import './globals.css';
import type { Metadata } from 'next';
import Script from 'next/script';
import { ADSENSE_CLIENT } from '@/lib/adsense';

export const metadata: Metadata = {
  metadataBase: new URL('https://funfriday.co.in'),
  applicationName: 'FunFriday',
  title: {
    default: 'FunFriday | Online Quizzes, Crosswords & Logic Puzzles',
    template: '%s | FunFriday',
  },
  description:
    'Play online quizzes, themed crosswords, logic grid puzzles, Wordle Rush and Sudoku—solo or with friends—on FunFriday.',
  keywords: [
    'online quiz games',
    'multiplayer quiz',
    'crossword puzzles online',
    'logic grid puzzles',
    'Sudoku online',
    'Wordle game',
    'FunFriday',
  ],
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: '/',
    siteName: 'FunFriday',
    title: 'FunFriday | Online Quizzes, Crosswords & Logic Puzzles',
    description: 'Play online quizzes and brain games solo or with friends.',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'FunFriday' }],
  },
  twitter: {
    card: 'summary',
    title: 'FunFriday | Online Quizzes, Crosswords & Logic Puzzles',
    description: 'Play online quizzes and brain games solo or with friends.',
    images: ['/logo.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <head>
        <script
          async
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'FunFriday',
              url: 'https://funfriday.co.in/',
              description: 'Online quizzes and brain games for solo and multiplayer play.',
              inLanguage: 'en-IN',
            }),
          }}
        />
      </head>
      <body className="bg-slate-950 min-h-full flex flex-col text-white m-0 p-0">
        {/* Load AdSense after React hydrates: ad/privacy extensions commonly rewrite its server-side tag. */}
        <Script
          id="adsense-loader"
          async
          strategy="afterInteractive"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
        <Navbar />
        {/* This wrapper captures exactly 100% of the remaining viewport space */}
        <div className="flex-1 flex flex-col min-h-0 relative w-full">
          {children}
        </div>
      </body>
    </html>
  );
}
