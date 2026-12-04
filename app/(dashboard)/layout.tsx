import Link from 'next/link'
import type { ReactNode } from 'react'
import { authenticated } from '@/lib/supabase/server'
import { logout } from '@/app/login/actions'
import { Button } from '@/components/ui/button'

const links = [
  ['/dashboard', 'ภาพรวม'],
  ['/properties', 'ทะเบียนทรัพย์'],
  ['/posting-today', 'ลงประกาศวันนี้'],
  ['/posting-history', 'ประวัติการลงประกาศ'],
]

export const dynamic = "force-dynamic"

export default async function Layout({ children }: { children: ReactNode }) {
  await authenticated()
  return <div className="min-h-screen md:grid md:grid-cols-[14rem_1fr]">
    <aside className="flex flex-col gap-5 bg-slate-900 p-5 text-white">
      <Link href="/dashboard" className="text-xl font-bold">RELMS</Link>
      <nav aria-label="เมนูหลัก" className="flex flex-wrap gap-2 md:flex-col">
        {links.map(([path, label]) => <Link key={path} href={path} className="rounded px-3 py-2 hover:bg-slate-700">{label}</Link>)}
      </nav>
      <form action={logout}><Button variant="outline">ออกจากระบบ</Button></form>
    </aside>
    <main className="min-w-0 p-5 md:p-8">{children}</main>
  </div>
}
