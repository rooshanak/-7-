import type { Metadata } from 'next';
import { Vazirmatn, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'هفت شاهکار چاپ — بازی تاس و چاپخانه افست',
  description:
    'بازی رومیزی و استراتژیک الهام‌گرفته از 7 Wonders Dice با تم چاپخانه افست، ماشین‌آلات چاپ و شاهکارهای چاپی.',
  openGraph: {
    title: 'هفت شاهکار چاپ — بازی تاس و چاپخانه افست',
    description:
      'سینی ماشین‌آلات چاپ را تکان دهید، مواد اولیه افست را آماده کنید و شاهکار چاپی چاپخانه خود را بسازید.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'هفت شاهکار چاپ — بازی تاس و چاپخانه افست',
    description:
      'بازی رومیزی و استراتژیک الهام‌گرفته از 7 Wonders Dice با تم چاپخانه افست.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F4F2EC] text-[#18222D] antialiased selection:bg-[#0082B4]/20 selection:text-[#18222D] min-h-screen"
      >
        {children}
      </body>
    </html>
  );
}
