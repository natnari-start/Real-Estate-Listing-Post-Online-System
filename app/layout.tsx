import './globals.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'RELPOS | ระบบจัดการประกาศอสังหาริมทรัพย์',
  description: 'ระบบจัดการงานลงขายและให้เช่าอสังหาริมทรัพย์ออนไลน์',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  )
}
