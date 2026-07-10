import type { Metadata, Viewport } from "next"
import "./globals.css"
import { Toaster } from "react-hot-toast"
import { SessionProvider } from "@/components/providers/SessionProvider"
import { BottomNavbar } from "@/components/layout/BottomNavbar"
import { FloatingChatButton } from "@/components/layout/FloatingChatButton"
import { auth } from "@/lib/auth"
import { FingerprintInitializer } from "@/components/layout/FingerprintInitializer"
import PWAInstallBanner from "@/components/layout/PWAInstallBanner"

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}

export const metadata: Metadata = {
  title: "CuanFlix - Platform Microtask Terpercaya",
  description: "Kerjakan tugas sederhana dan dapatkan penghasilan. Follow Instagram, TikTok, Share Link, dan masih banyak lagi di CuanFlix.",
  keywords: "freelance, microtask, penghasilan tambahan, follow instagram, follow tiktok, cuanflix",
  manifest: "/manifest.json",
  icons: {
    icon: "/api/system/favicon",
    shortcut: "/api/system/favicon",
    apple: "/api/system/favicon",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CuanFlix",
  },
  openGraph: {
    title: "CuanFlix - Platform Microtask Terpercaya",
    description: "Kerjakan tugas sederhana dan dapatkan penghasilan di CuanFlix.",
    type: "website",
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#10b981" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="CuanFlix" />
        <link rel="apple-touch-icon" href="/logo-default.png" />
        <meta name="theme-color" content="#090d16" />
        <meta name="google-site-verification" content="aiLtxrRH6Uyg3og-7jae-IrjRNDR0bnxN1M_Yo5Hbvg" />
        <script dangerouslySetInnerHTML={{ __html: `
          // Registrasi Service Worker untuk PWA
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js').catch(function(err) {
                console.warn('SW registration failed:', err);
              });
            });
          }

          window.addEventListener('error', function(event) {
            fetch('/api/log-error', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: "raw_global_error",
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error?.stack || String(event.error)
              })
            }).catch(function() {});
          });
          window.addEventListener('unhandledrejection', function(event) {
            fetch('/api/log-error', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: "raw_unhandled_rejection",
                message: event.reason?.message || "Promise rejection",
                error: event.reason?.stack || String(event.reason)
              })
            }).catch(function() {});
          });
        ` }} />
      </head>
      <body>
        <SessionProvider session={session}>
          <FingerprintInitializer />
          {children}
          <PWAInstallBanner />
          <BottomNavbar />
          <FloatingChatButton />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                fontSize: '14px',
              },
              success: {
                iconTheme: { primary: '#10B981', secondary: 'var(--bg-card)' },
              },
              error: {
                iconTheme: { primary: '#EF4444', secondary: 'var(--bg-card)' },
              },
            }}
          />
          <script
            dangerouslySetInnerHTML={{
              __html: `
                var _Hasync = _Hasync || [];
                _Hasync.push(['Histats.start', '1,7353646,4,0,0,0,00000000']);
                _Hasync.push(['Histats.fasi', '1']);
                _Hasync.push(['Histats.track_hits', '']);
                (function() {
                  var hs = document.createElement('script');
                  hs.type = 'text/javascript'; hs.async = true;
                  hs.src = 'https://histats.com/js/ihstats.js';
                  var s = document.getElementsByTagName('script')[0];
                  s.parentNode.insertBefore(hs, s);
                })();
              `
            }}
          />
          {/* CPM Network Ad — berlaku untuk semua user (VIP hanya bebas iklan untuk film) */}
          <script
            src="https://pl29429558.effectivecpmnetwork.com/82/24/c4/8224c42340e4d16455652554fa3261c8.js"
            async
          />
        </SessionProvider>
      </body>
    </html>
  )
}
