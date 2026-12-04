import Link from 'next/link'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { postingSuitability, postingWebsites, type PostingWebsiteId } from '@/lib/posting-websites'
import { displayDate } from '@/lib/properties'
import { authenticated } from '@/lib/supabase/server'

const pageSize = 25
const websites = Object.entries(postingWebsites)
const websiteByChannel = new Map(websites.map(([, website]) => [website.name.toLowerCase(), website]))

export default async function PostingHistory({ searchParams }: { searchParams: Promise<{ page?: string; website?: string }> }) {
  const db = await authenticated()
  const { page, website } = await searchParams
  const selectedId = website && Object.hasOwn(postingWebsites, website) ? website as PostingWebsiteId : undefined
  const selectedWebsite = selectedId ? postingWebsites[selectedId] : undefined
  const historyPage = (pageNumber: number) => '/posting-history?' + new URLSearchParams({
    page: String(pageNumber),
    ...(selectedId ? { website: selectedId } : {}),
  })
  const index = /^\d+$/.test(page ?? '') ? Math.max(1, Math.min(50000, Number(page))) : 1
  const history = db.from('listing_posts')
    .select('id,channel,post_url,posted_at,notes,listings!inner(id,title,properties!inner(id,title))', { count: 'exact' })
  if (selectedWebsite) history.ilike('channel', selectedWebsite.name)
  const { data, count, error } = await history
    .order('posted_at', { ascending: false })
    .order('id', { ascending: false })
    .range((index - 1) * pageSize, index * pageSize - 1)
  if (error) throw new Error('Unable to read posting history')

  return <div className="grid gap-4">
    <h1 className="text-3xl font-bold">ประวัติการลงประกาศ</h1>
    <form action="/posting-history" className="flex flex-wrap items-end gap-3 rounded-2xl border border-emerald-900/12 bg-white p-4">
      <label className="min-w-44 flex-1 sm:max-w-xs">เว็บไซต์ลงประกาศ
        <select name="website" defaultValue={selectedId ?? ''}>
          <option value="">ทุกช่องทาง</option>
          {websites.map(([id, site]) => <option key={id} value={id}>{site.name}</option>)}
        </select>
      </label>
      <Button type="submit">กรอง</Button>
      {selectedId && <Button asChild variant="outline"><Link href="/posting-history">ล้างตัวกรอง</Link></Button>}
    </form>
    <p>{selectedWebsite ? selectedWebsite.name + ' · ' : ''}โพสต์ที่บันทึกแล้ว {count ?? 0} รายการ เรียงจากล่าสุด</p>
    <ul className="divide-y divide-emerald-900/10 rounded-2xl border border-emerald-900/12 bg-white shadow-sm">
      {data.map(post => {
        const listing = post.listings
        const property = listing.properties
        const postingHref = '/properties/' + property.id + '?tab=posting&listing=' + listing.id
        const site = websiteByChannel.get(post.channel.trim().toLowerCase())
        const postUrl = z.httpUrl().safeParse(post.post_url)
        return <li key={post.id} className="grid gap-2 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link href={postingHref} className="font-semibold text-teal-800 underline">{property.title}</Link>
            <time dateTime={post.posted_at} className="text-sm text-slate-600">{displayDate(post.posted_at)}</time>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <p>{listing.title}</p>
            {site ? <>
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-teal-800 underline">{site.name}</a>
              <span className="text-slate-600">{postingSuitability[site.suitability]}</span>
              <a href={site.postingLink.url} target="_blank" rel="noopener noreferrer" className="text-teal-800 underline">{site.postingLink.label}</a>
            </> : <strong>{post.channel}</strong>}
          </div>
          {post.notes && <p className="whitespace-pre-wrap break-words text-sm">{post.notes}</p>}
          {postUrl.success && <a href={postUrl.data} target="_blank" rel="noopener noreferrer"
            className="w-fit text-sm text-teal-800 underline">เปิดโพสต์จริง</a>}
        </li>
      })}
      {!data.length && <li className="p-4">{index === 1 ? (selectedWebsite ? 'ยังไม่มีประวัติสำหรับเว็บไซต์นี้' : 'ยังไม่มีประวัติการลงประกาศ') : 'ไม่มีรายการในหน้านี้'}</li>}
    </ul>
    <nav aria-label="หน้าประวัติการลงประกาศ" className="flex gap-4">
      {index > 1 && <Link href={historyPage(index - 1)}>หน้าก่อน</Link>}
      {(count ?? 0) > index * pageSize && <Link href={historyPage(index + 1)}>หน้าถัดไป</Link>}
    </nav>
  </div>
}
