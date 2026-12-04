import Link from 'next/link'
import type { ReactNode } from 'react'
import { authenticated } from '@/lib/supabase/server'
import { logout } from '@/app/login/actions'
import { DashboardNav } from '@/components/dashboard-nav'

export const dynamic = 'force-dynamic'

export default async function Layout({ children }: { children: ReactNode }) {
  await authenticated()
  return <div className="min-h-screen md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
    <aside className="flex flex-col gap-4 bg-[#103831] px-4 py-4 text-white md:sticky md:top-0 md:h-dvh md:gap-8 md:p-5">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 md:block">
        <Link href="/dashboard" className="inline-flex items-center gap-3">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl border border-emerald-100/30 bg-white/10 text-lg">⌂</span>
          <span><strong className="block text-xl leading-none tracking-wide">RELPOS</strong><span className="text-xs text-emerald-100/75">จัดการประกาศอสังหาฯ</span></span>
        </Link>
        <form action={logout} className="md:hidden"><button className="rounded-lg px-2 py-2 text-sm text-emerald-100 hover:bg-white/10">ออกจากระบบ</button></form>
      </div>
      <DashboardNav />
      <form action={logout} className="mt-auto hidden border-t border-white/15 pt-4 md:block">
        <button className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-emerald-100 hover:bg-white/10">ออกจากระบบ</button>
      </form>
    </aside>
    <main className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-7 md:py-8 lg:px-10">{children}</main>
  </div>
}
