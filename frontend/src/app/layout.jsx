import { Geist, Geist_Mono, Nanum_Gothic_Coding } from 'next/font/google';
import { TooltipProvider } from '@/components/common/ui/tooltip';
import { getMetadataBase } from '@/lib/seo/site-url';
import { Providers } from './providers';
import 'katex/dist/katex.min.css';
import './globals.css';

const nanumGothicCoding = Nanum_Gothic_Coding({
  variable: '--font-nanum-gothic-coding',
  subsets: ['latin'],
  weight: ['400', '700'],
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const DEFAULT_DESCRIPTION = '개발자의 기술 기록을 지식 그래프와 화이트보드로 연결하고 탐색하는 블로그 플랫폼입니다.';

export const metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: 'Atlex — 지식 그래프로 연결되는 개발자 블로그',
    template: '%s | Atlex',
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: 'Atlex',
    title: 'Atlex — 지식 그래프로 연결되는 개발자 블로그',
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Atlex — 지식 그래프로 연결되는 개발자 블로그',
    description: DEFAULT_DESCRIPTION,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className={`${nanumGothicCoding.variable} ${geistSans.variable} ${geistMono.variable} antialiased`}>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  const savedTheme = localStorage.getItem("theme");
                  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

                  document.documentElement.classList.toggle(
                    "dark",
                    savedTheme === "dark" || (!savedTheme && systemDark)
                  );
                } catch (e) {}
              })();
            `,
          }}
        />
        <Providers>
          <TooltipProvider>{children}</TooltipProvider>
        </Providers>
      </body>
    </html>
  );
}
