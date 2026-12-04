import Form from 'next/form'
import { z } from 'zod'
import { ActionForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { postingSuitability, postingWebsites, type PostingWebsiteId } from '@/lib/posting-websites'
import { displayDate } from '@/lib/properties'
import type { Tables } from '@/lib/supabase/database.types'
import { addActivity, saveWebsitePost } from '../actions'

type ListingOption = Pick<Tables<'listings'>, 'id' | 'title'>
type Post = Pick<Tables<'listing_posts'>, 'id' | 'channel' | 'post_url' | 'posted_at' | 'notes'>
const cards = Object.entries(postingWebsites) as [PostingWebsiteId, (typeof postingWebsites)[PostingWebsiteId]][]

export function PostingTab({ propertyId, listings, listing, posts }: {
  propertyId: string
  listings: ListingOption[]
  listing: ListingOption | undefined
  posts: Post[]
}) {
  // The query supplies newest posts first, including any legacy duplicates.
  const latestByChannel = new Map<string, Post>()
  for (const post of posts) {
    const channel = post.channel.trim().toLowerCase()
    if (!latestByChannel.has(channel)) latestByChannel.set(channel, post)
  }

  return <section aria-labelledby="posting-title" className="grid gap-5">
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 id="posting-title" className="text-xl font-semibold">ลงประกาศทรัพย์</h2>
      <p className="mt-1 text-sm text-slate-600">ข้อมูลเว็บไซต์ตรวจเมื่อ 4 ธ.ค. 2569</p>
      {listing ? <Form action={'/properties/' + propertyId} className="mt-3 flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value="posting" />
        <label className="min-w-48 flex-1">เลือกจาก 50 ประกาศล่าสุด
          <select name="listing" key={listing.id} defaultValue={listing.id}>
            {listings.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}
          </select>
        </label>
        <Button variant="outline">เปิดประกาศ</Button>
      </Form> : <>
        <p className="my-3">สร้างร่างประกาศเพื่อเริ่มบันทึกลิงก์โพสต์</p>
        <ActionForm action={addActivity.bind(null, propertyId, 'listing')} label="บันทึกร่างประกาศ">
          <label>หัวข้อ<input name="title" maxLength={200} required /></label>
          <label>เนื้อหา<textarea name="content" maxLength={4000} required /></label>
        </ActionForm>
      </>}
    </div>

    <div className="grid items-start gap-4 md:grid-cols-2">
      {cards.map(([websiteId, website]) => {
        const post = latestByChannel.get(website.name.toLowerCase())
        const actualUrl = z.httpUrl().safeParse(post?.post_url)
        return <article key={websiteId} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-semibold">
              <a href={website.url} target="_blank" rel="noopener noreferrer" className="text-teal-800 underline">{website.name}</a>
            </h3>
            <span className={post
              ? 'rounded-full bg-teal-100 px-3 py-1 text-sm text-teal-900'
              : 'rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700'}>{post ? 'ลงแล้ว' : 'ยังไม่ลง'}</span>
          </div>
          <p className="text-sm"><strong>{postingSuitability[website.suitability]}</strong> · {website.note}</p>
          <a href={website.postingLink.url} target="_blank" rel="noopener noreferrer" className="w-fit text-sm text-teal-800 underline">{website.postingLink.label}</a>
          {post && <div className="grid gap-1 border-t border-slate-200 pt-3 text-sm">
            <p>บันทึกเมื่อ {displayDate(post.posted_at)}</p>
            {actualUrl.success && <a href={actualUrl.data} target="_blank" rel="noopener noreferrer" className="w-fit text-teal-800 underline">เปิดโพสต์จริง</a>}
            {post.notes && <p className="whitespace-pre-wrap break-words">{post.notes}</p>}
          </div>}
          {listing && <details key={listing.id}>
            <summary className="cursor-pointer text-sm font-semibold text-teal-800">{post ? 'แก้ไขข้อมูลโพสต์' : 'บันทึกว่าลงแล้ว'}</summary>
            <div className="mt-3">
              <ActionForm action={saveWebsitePost.bind(null, propertyId, listing.id, websiteId)} label={post ? 'บันทึกการแก้ไข' : 'บันทึกการลงประกาศ'}>
                <label>ลิงก์โพสต์จริง<input type="url" name="post_url" defaultValue={post?.post_url ?? ''} maxLength={2048} required /></label>
                <label>หมายเหตุ<textarea name="notes" defaultValue={post?.notes ?? ''} maxLength={4000} rows={2} /></label>
              </ActionForm>
            </div>
          </details>}
        </article>
      })}
    </div>
  </section>
}
