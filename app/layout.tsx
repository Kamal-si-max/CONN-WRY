import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { normalizeSiteUrl } from '@/lib/site-url'
import './globals.css'
import PageTransition from "@/components/page-transition"

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL(
    normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
      normalizeSiteUrl(process.env.BETTER_AUTH_URL) ||
      "https://connwry.com",
  ),
  title: "Conn-Wry — Discover.Participate.Connect",
  description: "Conn-Wry is the community platform for discovering events, joining activities, completing brand challenges, and earning rewards in INR.",
  openGraph: {
    type: "website",
    siteName: "CONN-WRY",
    title: "Conn-Wry — Discover.Participate.Connect",
    description:
      "Discover events, join activities, complete brand challenges, and earn rewards in INR with Conn-Wry.",
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        <PageTransition>
          {children}
        </PageTransition>
        
        <Toaster richColors position="top-center" />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
