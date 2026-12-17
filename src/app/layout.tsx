import type { Metadata, Viewport } from "next";
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/noto-sans-arabic';
import "./globals.css";
import "./motion.css";
import AppToaster from '@/components/AppToaster';
import FirebaseErrorBoundary from '@/components/FirebaseErrorBoundary';

export const metadata: Metadata = {
  title: "PairBudget — Shared Expense Tracking for Two",
  description: "Real-time, role-based budget tracking for couples and partners.",
  keywords: "expense tracking, budget management, shared expenses, family budget, couples finance",
  authors: [{ name: "PairBudget" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  minimumScale: 1,
  userScalable: true,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f3f5fa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body data-locale="en" suppressHydrationWarning>
        {/* Suppress Firebase SDK's undefined promise rejections before any JS loads */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                var locale=(location.pathname.match(/^\\/(ar|fr|en)(?:\\/|$)/)||[])[1]||'en';
                document.documentElement.lang=locale;
                document.documentElement.dir=locale==='ar'?'rtl':'ltr';
                document.body&&document.body.setAttribute('data-locale',locale);
              })();
              window.addEventListener('unhandledrejection',function(e){if(e.reason===undefined||e.reason===null){e.preventDefault();e.stopImmediatePropagation();}},true);
            `,
          }}
        />
        <FirebaseErrorBoundary>
          {children}
          <AppToaster />
        </FirebaseErrorBoundary>
      </body>
    </html>
  );
}
