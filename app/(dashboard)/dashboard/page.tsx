import { RealtimeRefresh } from '@/components/realtime-refresh'
import Link from 'next/link'
import { authenticated } from '@/lib/supabase/server'
import { bangkokToday, workflowStatuses } from '@/lib/properties'

export default async function Dashboard() {
  const db = await authenticated()
  const { start, end } = bangkokToday()
  const [channels, ...results] = await Promise.all([
    db.rpc('relpos_lead_channels'),
    ...Object.keys(workflowStatuses).map((status) => db.from('properties').select('id',{count:'exact',head:true}).eq('status', status as keyof typeof workflowStatuses)),
    db.from('listings').select('id,listing_posts!inner(id)', {count:'exact',head:true}),
    db.from('leads').select('id', {count:'exact',head:true}),
    db.from('tasks').select('id',{count:'exact',head:true}).in('status',['pending','in_progress']),
    db.from('call_logs').select('id',{count:'exact',head:true}).gte('called_at',start).lt('called_at',end),
  ])
  if (channels.error || results.some(({error}) => error)) throw new Error('Unable to read metrics')
  const labels = [...Object.values(workflowStatuses), 'ประกาศที่ลงอย่างน้อยหนึ่งช่องทาง', 'ผู้สนใจทั้งหมด', 'งานค้าง', 'การโทรวันนี้']
  return <div className="grid gap-5">
    <RealtimeRefresh />
    <h1 className="text-2xl font-bold">ภาพรวมงาน</h1>
    <Link href="/posting-today" className="font-semibold text-teal-800">เปิดรายการลงประกาศวันนี้</Link>
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {labels.map((label,i) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><dt>{label}</dt><dd className="mt-2 text-3xl font-bold">{results[i].count ?? 0}</dd></div>)}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <dt>ช่องทางที่ได้ผู้สนใจมากที่สุด</dt>
        <dd className="mt-2 font-bold">{channels.data[0] ? channels.data[0].channel + ' · ' + channels.data[0].lead_count + ' ราย' : 'ยังไม่มีผู้สนใจ'}</dd>
      </div>
    </dl>
  </div>
}
