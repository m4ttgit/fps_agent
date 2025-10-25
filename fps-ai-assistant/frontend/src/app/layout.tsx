import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

import { Providers } from '@/components/providers'
import { Toaster } from '@/components/ui/toaster'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'FPS AI Assistant',
    template: '%s | FPS AI Assistant'
  },
  description: 'AI-powered Facts, Problems, Solutions application for structured critical thinking and decision-making.',
  keywords: ['AI', 'assistant', 'facts', 'problems', 'solutions', 'critical thinking', 'decision making'],
  authors: [{ name: 'FPS AI Assistant Team' }],
  creator: 'FPS AI Assistant',
  publisher: 'FPS AI Assistant',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    title: 'FPS AI Assistant',
    description: 'AI-powered Facts, Problems, Solutions application for structured critical thinking and decision-making.',
    siteName: 'FPS AI Assistant',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FPS AI Assistant',
    description: 'AI-powered Facts, Problems, Solutions application for structured critical thinking and decision-making.',
    creator: '@fpsaiassistant',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
  },
}

interface RootLayoutProps {
  children: React.ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <div>
          <div className="relative flex min-h-screen flex-col bg-background text-foreground">
            <main className="flex-1">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  )
}