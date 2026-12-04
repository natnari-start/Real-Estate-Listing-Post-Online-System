import { RealtimeRefresh } from '@/components/realtime-refresh'
import Link from 'next/link'
import { authenticated } from '@/lib/supabase/server'
import { bangkokToday, displayDate, statuses } from '@/lib/properties'

export default async function DueCalls({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const db = await authenticated()
  const { page } = await searchParams
  const index = /^\d+$/.test(page ?? '') ? Math.max(1, Math.min(50000, Number(page))) : 1
  const { start, end } = bangkokToday()
  const { data, count, error } = await db.from('properties').select('id,title,status,next_followup_at', {count:'exact'})
    .lt('next_followup_at',end).order('next_followup_at').order('id').range((index - 1) * 25, index * 25 - 1)
  if (error) throw new Error('Unable to read follow-ups')
  return <div className="grid gap-4">
    <RealtimeRefresh />
    <h1 className="text-2xl font-bold">ต้องโทรวันนี้</h1><p>รวมรายการโทรที่เลยกำหนด ตามเวลาประเทศไทย</p>
    <ul className="divide-y divide-slate-200 rounded-lg bg-white">
      {data.map((row) => <li key={row.id} className="p-4"><Link className="font-semibold text-teal-800" href={'/properties/' + row.id + '?tab=interested-customers#call'}>{row.title}</Link><p>{displayDate(row.next_followup_at)} · {statuses[row.status]} {row.next_followup_at && row.next_followup_at < start && '· เลยกำหนด'}</p></li>)}
      {!data.length && <li className="p-4">ไม่มีรายการถึงกำหนดในหน้านี้</li>}
    </ul>
    <div className="flex gap-4">
      {index > 1 && <Link href={'/calls?page=' + (index - 1)}>หน้าก่อน</Link>}
      {(count ?? 0) > index * 25 && <Link href={'/calls?page=' + (index + 1)}>หน้าถัดไป</Link>}
    </div>
  </div>
}
