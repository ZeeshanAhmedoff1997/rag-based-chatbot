import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { StoreProvider } from '@/providers/StoreProvider'
import { ToastProvider } from '@/providers/ToastProvider'
import { QueryProvider } from '@/providers/QueryProvider'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { APP_CONFIG } from '@/lib/constants'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: {
    default: APP_CONFIG.NAME,
    template: `%s | ${APP_CONFIG.NAME}`,
  },
  description:
    'AI-powered chatbot with retrieval-augmented generation for intelligent conversations about fintech services.',
  keywords: ['AI', 'chatbot', 'RAG', 'fintech', 'customer support', 'artificial intelligence'],
  authors: [{ name: 'Eloquent AI Team' }],
  creator: 'Eloquent AI',
  publisher: 'Eloquent AI',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://eloquent-ai.com',
    siteName: APP_CONFIG.NAME,
    title: APP_CONFIG.NAME,
    description:
      'AI-powered chatbot with retrieval-augmented generation for intelligent conversations.',
  },
  twitter: {
    card: 'summary_large_image',
    title: APP_CONFIG.NAME,
    description:
      'AI-powered chatbot with retrieval-augmented generation for intelligent conversations.',
    creator: '@eloquent_ai',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0910' },
    { media: '(prefers-color-scheme: light)', color: '#fafafb' },
  ],
}

/**
 * Applies the stored theme before first paint so a light-mode user never sees
 * a dark flash. Dark is the default when nothing is stored.
 */
const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider>
          <QueryProvider>
            <StoreProvider>
              {children}
              <ToastProvider />
            </StoreProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
