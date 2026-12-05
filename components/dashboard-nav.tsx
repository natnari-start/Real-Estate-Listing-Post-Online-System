'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  ['/dashboard', 'ภาพรวม'],
  ['/properties', 'ทะเบียนทรัพย์'],
  ['/employers', 'ผู้ว่าจ้างและเงื่อนไขการจ้างงาน'],
  ['/posting-today', 'ลงประกาศวันนี้'],
  ['/posting-history', 'ประวัติการลงประกาศ'],
  ['/posting-websites', 'ทะเบียนเว็บไซต์ลงประกาศ'],
] as const

export function DashboardNav() {
  const pathname = usePathname()
  return <nav aria-label="เมนูหลัก" className="grid grid-cols-2 gap-1 md:grid-cols-1">
    {links.map(([path, label]) => {
      const active = pathname === path || pathname.startsWith(path + '/')
      return <Link key={path} href={path} aria-current={active ? 'page' : undefined}
        className="rounded-xl border border-transparent px-3 py-2.5 text-sm font-semibold text-emerald-50/80 transition-colors hover:bg-white/8 hover:text-white aria-[current=page]:border-emerald-200/35 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-950">
        {label}
      </Link>
    })}
  </nav>
}
