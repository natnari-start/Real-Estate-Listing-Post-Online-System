import Link from 'next/link'
import { z } from 'zod'
import { displayDate } from '@/lib/properties'
import { authenticated } from '@/lib/supabase/server'

const pageSize = 25

export default async function PostingHistory({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const db = await authenticated()
  const { page } = await searchParams
  const index = /^\d+$/.test(page ?? '') ? Math.max(1, Math.min(50000, Number(page))) : 1
  const { data, count, error } = await db.from('listing_posts')
    .select('id,channel,post_url,posted_at,notes,listings!inner(id,title,properties!inner(id,title))', { count: 'exact' })
    .order('posted_at', { ascending: false })
    .order('id', { ascending: false })
    .range((index - 1) * pageSize, index * pageSize - 1)
  if (error) throw new Error('Unable to read posting history')

  return <div className="grid gap-4">
    <h1 className="text-3xl font-bold">ประวัติการลงประกาศ</h1>
    <p>โพสต์ที่บันทึกแล้ว {count ?? 0} รายการ เรียงจากล่าสุด</p>
    <ul className="divide-y divide-emerald-900/10 rounded-2xl border border-emerald-900/12 bg-white shadow-sm">
      {data.map(post => {
        const listing = post.listings
        const property = listing.properties
        const postingHref = '/properties/' + property.id + '?tab=posting&listing=' + listing.id
        const postUrl = z.httpUrl().safeParse(post.post_url)
        return <li key={post.id} className="grid gap-2 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link href={postingHref} className="font-semibold text-teal-800 underline">{property.title}</Link>
            <time dateTime={post.posted_at} className="text-sm text-slate-600">{displayDate(post.posted_at)}</time>
          </div>
          <p className="text-sm">{listing.title} · <strong>{post.channel}</strong></p>
          {post.notes && <p className="whitespace-pre-wrap break-words text-sm">{post.notes}</p>}
          {postUrl.success && <a href={postUrl.data} target="_blank" rel="noopener noreferrer"
            className="w-fit text-sm text-teal-800 underline">เปิดโพสต์จริง</a>}
        </li>
      })}
      {!data.length && <li className="p-4">{index === 1 ? 'ยังไม่มีประวัติการลงประกาศ' : 'ไม่มีรายการในหน้านี้'}</li>}
    </ul>
    <nav aria-label="หน้าประวัติการลงประกาศ" className="flex gap-4">
      {index > 1 && <Link href={'/posting-history?page=' + (index - 1)}>หน้าก่อน</Link>}
      {(count ?? 0) > index * pageSize && <Link href={'/posting-history?page=' + (index + 1)}>หน้าถัดไป</Link>}
    </nav>
  </div>
}
