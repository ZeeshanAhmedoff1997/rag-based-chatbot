import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { StoreProvider } from '@/providers/StoreProvider'
import { ToastProvider } from '@/providers/ToastProvider'
import { QueryProvider } from '@/providers/QueryProvider'
import { APP_CONFIG } from '@/lib/constants'
import "./globals.css"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    default: APP_CONFIG.NAME,
    template: `%s | ${APP_CONFIG.NAME}`,
  },
  description: "AI-powered chatbot with retrieval-augmented generation for intelligent conversations about fintech services.",
  keywords: ["AI", "chatbot", "RAG", "fintech", "customer support", "artificial intelligence"],
  authors: [{ name: "Eloquent AI Team" }],
  creator: "Eloquent AI",
  publisher: "Eloquent AI",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://eloquent-ai.com",
    siteName: APP_CONFIG.NAME,
    title: APP_CONFIG.NAME,
    description: "AI-powered chatbot with retrieval-augmented generation for intelligent conversations.",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_CONFIG.NAME,
    description: "AI-powered chatbot with retrieval-augmented generation for intelligent conversations.",
    creator: "@eloquent_ai",
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-theme="light">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryProvider>
          <StoreProvider>
            {children}
            <ToastProvider />
          </StoreProvider>
        </QueryProvider>
      </body>
    </html>
  )
}
