import { RealtimeRefresh } from '@/components/realtime-refresh'
import Link from 'next/link'
import { authenticated } from '@/lib/supabase/server'
import { bangkokToday, statuses } from '@/lib/properties'

export default async function Dashboard() {
  const db = await authenticated()
  const { start, end } = bangkokToday()
  const results = await Promise.all([
    ...Object.keys(statuses).map((status) => db.from('properties').select('id',{count:'exact',head:true}).eq('status', status as keyof typeof statuses)),
    db.from('tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']),
    db.from('call_logs').select('id',{count:'exact',head:true}).gte('called_at',start).lt('called_at',end),
  ])
  if (results.some(({error}) => error)) throw new Error('Unable to read metrics')
  const labels = [...Object.values(statuses), 'งานค้าง', 'การโทรวันนี้']
  return <div className="grid gap-5">
    <RealtimeRefresh />
    <h1 className="text-2xl font-bold">ภาพรวมงาน</h1>
    <Link href="/calls" className="font-semibold text-teal-800">เปิดรายการต้องโทรวันนี้</Link>
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {labels.map((label,i) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><dt>{label}</dt><dd className="mt-2 text-3xl font-bold">{results[i].count ?? 0}</dd></div>)}
    </dl>
  </div>
}
