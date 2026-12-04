import { RealtimeRefresh } from '@/components/realtime-refresh'
import Link from 'next/link'
import { authenticated } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { workflowStatuses } from '@/lib/properties'

export default async function Dashboard() {
  const db = await authenticated()
  const statuses = Object.entries(workflowStatuses) as [keyof typeof workflowStatuses, string][]
  const [channels, ...results] = await Promise.all([
    db.rpc('relpos_lead_channels'),
    ...statuses.map(([status]) => db.from('properties').select('id',{count:'exact',head:true}).eq('status', status)),
    db.from('listings').select('id,listing_posts!inner(id)', {count:'exact',head:true}),
    db.from('leads').select('id', {count:'exact',head:true}),
    db.from('tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']),
  ])
  if (channels.error || results.some(({error}) => error)) throw new Error('Unable to read metrics')
  const metrics = ['ประกาศที่ลงอย่างน้อยหนึ่งช่องทาง', 'ผู้สนใจทั้งหมด', 'งานค้าง']
  const topChannel = channels.data[0]
  return <div className="grid gap-7">
    <RealtimeRefresh />
    <header className="flex flex-wrap items-end justify-between gap-6 rounded-3xl bg-gradient-to-br from-[#103831] to-[#22644f] p-6 text-white shadow-sm sm:p-8">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">ภาพรวมงาน</h1>
        <p className="mt-2 text-emerald-50/90">ติดตามทรัพย์ ประกาศ และผู้สนใจในที่เดียว</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild className="bg-emerald-100 text-emerald-950 hover:bg-emerald-200"><Link href="/posting-today">ลงประกาศวันนี้</Link></Button>
        <Button asChild variant="outline" className="border-white/45 bg-transparent text-white hover:bg-white/15 hover:text-white"><Link href="/properties/new">เพิ่มทรัพย์</Link></Button>
      </div>
    </header>

    <section aria-labelledby="workflow-title" className="grid gap-3">
      <h2 id="workflow-title" className="text-lg font-bold">สถานะทรัพย์</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {statuses.map(([status, label], i) => <Link key={status} href={'/properties?status=' + status}
          className="rounded-2xl border border-emerald-900/12 bg-white p-4 shadow-sm transition hover:border-emerald-700/50 hover:bg-emerald-50">
          <span className="block text-sm font-semibold text-emerald-950/80">{label}</span>
          <strong className="mt-2 block text-3xl tabular-nums">{results[i].count ?? 0}</strong>
        </Link>)}
      </div>
    </section>

    <section aria-labelledby="performance-title" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="performance-title" className="text-lg font-bold">ผลการลงประกาศ</h2>
        <Link href="/posting-history" className="text-sm font-semibold text-teal-800 underline">ดูประวัติการลงประกาศ</Link>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((label, i) => <div key={label} className="rounded-2xl border border-emerald-900/12 bg-white p-4 shadow-sm">
          <dt className="text-sm font-medium">{label}</dt>
          <dd className="mt-2 text-3xl font-bold tabular-nums">{results[statuses.length + i].count ?? 0}</dd>
        </div>)}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <dt className="text-sm font-medium">ช่องทางที่ได้ผู้สนใจมากที่สุด</dt>
          <dd className="mt-2 font-bold">{topChannel ? topChannel.channel + ' · ' + topChannel.lead_count + ' ราย' : 'ยังไม่มีผู้สนใจ'}</dd>
        </div>
      </dl>
    </section>
  </div>
}
