import type { Metadata } from 'next';
import { Newsreader, Inter, Josefin_Sans } from 'next/font/google';
import './globals.css';
import './editorial.css';
import './brand-system.css';
import './verdant.css';
import './motion.css';
import './premium.css';
import './neon-header.css';
import './neon-pages-auto.css';
import './neon-pages.css';
import './neon-auth.css';
import { site, siteUrl } from '@/lib/site';
import Providers from '@/components/Providers';

const display = Newsreader({ subsets: ['latin'], weight: ['300', '400', '500'], style: ['normal', 'italic'], variable: '--font-display-src', display: 'swap', preload: false });
const brand = Josefin_Sans({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-brand-src', display: 'swap' });
const sans = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-sans-src', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Video Editing Course in Bengaluru | RAKVIH Digital', template: `%s | ${site.name}` },
  description: '45-day Adobe Premiere Pro video editing course in Bengaluru with live project training and a certificate. Also: podcast studio and video production.',
  applicationName: site.name,
  openGraph: { type: 'website', siteName: site.name, locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  // No alternates.canonical here: every page sets its own, otherwise all pages would point at the home page.
  verification: {
    google: 'TFdRxG5lUUNLvteiT0HPNpEj8JqZ3DNmwpMj1Y9BMOw',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${brand.variable}`}>
    <head><meta name="theme-color" content="#f2efe6" /><meta name="color-scheme" content="light" /><script dangerouslySetInnerHTML={{ __html: "if(typeof Node==='function'){var R=Node.prototype.removeChild,I=Node.prototype.insertBefore;Node.prototype.removeChild=function(c){return c&&c.parentNode!==this?c:R.apply(this,arguments)};Node.prototype.insertBefore=function(n,r){return r&&r.parentNode!==this?I.call(this,n,null):I.apply(this,arguments)}};var d=document.documentElement;d.classList.add('js');var u=navigator.userAgent;if(/iP(hone|ad|od)/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)||(/Safari/.test(u)&&!/Chrome|Chromium|Edg|OPR|Android/.test(u)))d.classList.add('is-safari');if(!/^\\/(login|privacy|terms|dashboard|admin|auth)/.test(location.pathname))d.classList.add('hdr-media');if(/^\\/(courses|podcast-studio|upcoming|careers|contact|login|register|about|projects|admissions|privacy|terms)(\\/|$)/.test(location.pathname)){d.setAttribute('data-theme','dark');d.classList.add('neon');var tc=document.querySelector('meta[name=theme-color]');if(tc)tc.setAttribute('content','#05040d');var cs=document.querySelector('meta[name=color-scheme]');if(cs)cs.setAttribute('content','dark')}try{if(sessionStorage.getItem('rk-l'))d.classList.add('vl-skip');sessionStorage.setItem('rk-l','1')}catch(e){}" }} /></head>
    <body>
      <Providers>{children}</Providers>
    </body>
  </html>;
}
