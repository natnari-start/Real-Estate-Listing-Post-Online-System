import Link from 'next/link'
import { RealtimeRefresh } from '@/components/realtime-refresh'
import { authenticated } from '@/lib/supabase/server'

const pageSize = 25

export default async function PostingToday({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const db = await authenticated()
  const { page } = await searchParams
  const index = /^\d+$/.test(page ?? '') ? Math.max(1, Math.min(50000, Number(page))) : 1
  const { data, count, error } = await db.from('properties')
    .select('id,title,property_type', { count: 'exact' })
    .eq('status', 'pending_post')
    .order('created_at')
    .order('id')
    .range((index - 1) * pageSize, index * pageSize - 1)
  if (error) throw new Error('Unable to read pending properties')

  return <div className="grid gap-4">
    <RealtimeRefresh />
    <h1 className="text-3xl font-bold">ลงประกาศวันนี้</h1>
    <p>ทรัพย์ที่รอลงประกาศ {count ?? 0} รายการ เรียงจากรายการที่บันทึกก่อน</p>
    <ul className="divide-y divide-emerald-900/10 rounded-2xl border border-emerald-900/12 bg-white shadow-sm">
      {data.map(property => <li key={property.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div><p className="font-semibold">{property.title}</p><p className="text-sm text-slate-600">{property.property_type}</p></div>
        <Link className="font-semibold text-teal-800 underline" href={'/properties/' + property.id + '?tab=posting'}
          aria-label={'ลงประกาศทรัพย์ ' + property.title}>ลงประกาศทรัพย์</Link>
      </li>)}
      {!data.length && <li className="p-4">{index === 1 ? 'ไม่มีทรัพย์ที่รอลงประกาศ' : 'ไม่มีรายการในหน้านี้'}</li>}
    </ul>
    <nav aria-label="หน้ารายการลงประกาศ" className="flex gap-4">
      {index > 1 && <Link href={'/posting-today?page=' + (index - 1)}>หน้าก่อน</Link>}
      {(count ?? 0) > index * pageSize && <Link href={'/posting-today?page=' + (index + 1)}>หน้าถัดไป</Link>}
    </nav>
  </div>
}
