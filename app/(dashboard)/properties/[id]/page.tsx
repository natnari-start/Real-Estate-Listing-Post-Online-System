import { PropertyMedia } from '@/components/property-media'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { authenticated } from '@/lib/supabase/server'
import { displayDate, leadChannels, leadStatuses, outcomes, postingChannels, statuses, workflowStatuses } from '@/lib/properties'
import { ActionForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { addActivity, addLead, finishTask, logCall, recordPost, removeProperty } from '../actions'
import { PropertyForm } from '../property-form'
import { FormResponse } from './form-response'
import { PostingTab } from './posting-tab'
import { PropertyAgreement } from './agreement-panel'

const panel = 'rounded-2xl border border-emerald-900/12 bg-white p-5 shadow-sm space-y-4'
const currency = new Intl.NumberFormat('th-TH')

export default async function PropertyDetail({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string; leadPage?: string; listing?: string }>
}) {
  const [{ id }, { tab, leadPage, listing: selectedListingId }] = await Promise.all([params, searchParams])
  const showAgreement = tab === 'agreement'
  const showPosting = tab === 'posting'
  const postingHref = '/properties/' + id + '?tab=posting'
  const showInterestedCustomers = tab === 'interested-customers'
  const leadPageNumber = /^\d+$/.test(leadPage ?? '') ? Math.max(1, Math.min(50000, Number(leadPage))) : 1
  const leadPageSize = 25
  const leadHref = '/properties/' + id + '?tab=interested-customers'
  const db = await authenticated()
  if (!z.uuid().safeParse(id).success) notFound()
  const result = await db.from('properties').select('*').eq('id', id).maybeSingle()
  if (result.error) throw new Error('Unable to read property')
  if (!result.data) notFound()
  const property = result.data
  const [owner, calls, listings, coordination, tasks, leads, channels] = await Promise.all([
    property.owner_id ? db.from('owners').select('full_name,phone,line_id').eq('id',property.owner_id).maybeSingle() : Promise.resolve({data:null,error:null}),
    db.from('call_logs').select('*').eq('property_id', id).order('called_at',{ascending:false}).limit(50),
    db.from('listings').select('id,title,content,status,listing_posts(id,channel,post_url,posted_at)').eq('property_id', id).order('created_at',{ascending:false}).order('id').limit(50),
    db.from('coordination_logs').select('*').eq('property_id', id).order('occurred_at',{ascending:false}).limit(50),
    db.from('tasks').select('*').eq('property_id', id).order('status').limit(50),
    db.from('leads').select('id,full_name,phone,source_channel,status,notes,created_at,listings(title)', { count: 'exact' })
      .eq('property_id', id).order('created_at', { ascending: false }).order('id')
      .range((leadPageNumber - 1) * leadPageSize, leadPageNumber * leadPageSize - 1),
    db.rpc('relpos_property_channels', { target_property: id }),
  ])
  if (owner.error || calls.error || listings.error || coordination.error || tasks.error || leads.error || channels.error) throw new Error('Unable to read related records')
  const requestedListing = z.uuid().safeParse(selectedListingId)
  const selectedListing = listings.data.find(listing => listing.id === requestedListing.data) ?? listings.data[0]
  const postingRecords = showPosting && selectedListing
    ? await db.from('listing_posts').select('id,channel,post_url,posted_at,notes')
        .eq('listing_id', selectedListing.id).order('posted_at', { ascending: false }).order('id', { ascending: false })
    : null
  if (postingRecords?.error) throw new Error('Unable to read website posts')

  const next = property.next_followup_at
    ? new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(new Date(property.next_followup_at)).replace(' ','T')
    : ''
  return <div className="grid gap-5">
    <Link href="/properties" className="text-teal-800">กลับไปทะเบียนทรัพย์</Link>
    <header className={panel + " border-t-4 border-t-emerald-700 sm:p-7"}>
      <h1 className="break-words text-3xl font-bold">{property.title}</h1>
      <p>{property.property_type} · {statuses[property.status]} · นัดถัดไป {displayDate(property.next_followup_at)}</p>
      <p>ราคาขาย {property.price_sale === null ? '—' : currency.format(property.price_sale) + ' บาท'} · ค่าเช่า {property.price_rent === null ? '—' : currency.format(property.price_rent) + ' บาท/เดือน'}</p>
      <p>{channels.data.length ? 'ช่องทางที่ลงแล้ว · ' + channels.data.map(({ channel }) => channel).join(' · ') : 'ยังไม่มีช่องทางที่ลงประกาศ'}</p>
      {owner.data && <p>เจ้าของ {owner.data.full_name} · โทร {owner.data.phone ?? '—'} · LINE {owner.data.line_id ?? '—'}</p>}
      {property.media_urls?.split(/\s+/).filter(url => z.httpUrl().safeParse(url).success).map((url,i) => <a key={i} href={url} className="mr-4 inline-block text-teal-800 underline">สื่อ {i + 1}</a>)}
    </header>
    <nav aria-label="ข้อมูลทรัพย์" className="flex flex-wrap gap-1 rounded-2xl border border-emerald-900/12 bg-white p-1.5">
      <Link href={'/properties/' + id} aria-current={!showInterestedCustomers && !showPosting && !showAgreement ? 'page' : undefined}
        className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-950">
        รายละเอียดทรัพย์
      </Link>
      <Link href={postingHref} aria-current={showPosting ? 'page' : undefined}
        className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-950">
        ลงประกาศทรัพย์
      </Link>
      <Link href={leadHref} aria-current={showInterestedCustomers ? 'page' : undefined}
        className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-950">
        ข้อมูลลูกค้าสนใจประกาศนี้
      </Link>
      <Link href={'/properties/' + id + '?tab=agreement'} aria-current={showAgreement ? 'page' : undefined}
        className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-emerald-50 aria-[current=page]:bg-emerald-100 aria-[current=page]:text-emerald-950">
        ผู้ว่าจ้างและข้อตกลง
      </Link>
    </nav>
    {showAgreement ? <section className={panel}>
      <h2 className="text-xl font-semibold">ผู้ว่าจ้างและข้อตกลง</h2>
      <PropertyAgreement id={id} rent={property.price_rent} />
    </section> : showPosting ? <PostingTab propertyId={id} listings={listings.data} listing={selectedListing} posts={postingRecords?.data ?? []} />
    : showInterestedCustomers ? <>
      <section className={panel} id="leads">
        <h2 className="text-xl font-semibold">ผู้สนใจ ({leads.count ?? 0})</h2>
        <ActionForm action={addLead.bind(null, id)} label="บันทึกผู้สนใจ">
          <label>ชื่อผู้สนใจ<input name="full_name" required maxLength={200} /></label>
          <label>เบอร์โทร<input name="phone" type="tel" required maxLength={40} /></label>
          <label>ช่องทาง<select name="source_channel" required><option value="">เลือกช่องทาง</option>{leadChannels.map(channel => <option key={channel}>{channel}</option>)}</select></label>
          <label>ประกาศ<select name="listing_id"><option value="">ไม่ระบุประกาศ</option>{listings.data.map(listing => <option key={listing.id} value={listing.id}>{listing.title}</option>)}</select></label>
          <label>สถานะผู้สนใจ<select name="status" defaultValue="new">{Object.entries(leadStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>หมายเหตุ<textarea name="notes" rows={2} maxLength={4000} /></label>
        </ActionForm>
        <ul className="divide-y">{leads.data.map(lead => <li className="py-3" key={lead.id}>
          <p className="font-semibold">{lead.full_name} · <a className="text-teal-800 underline" href={'tel:' + lead.phone.replace(/[^+0-9]/g, '')}>{lead.phone}</a></p>
          <p>{lead.source_channel} · {Object.hasOwn(leadStatuses, lead.status) ? leadStatuses[lead.status as keyof typeof leadStatuses] : lead.status} · {displayDate(lead.created_at)}</p>
          {lead.listings && <p>ประกาศ {lead.listings.title}</p>}
          {lead.notes && <p className="whitespace-pre-wrap">{lead.notes}</p>}
        </li>)}</ul>
        {!leads.data.length && <p>ไม่มีผู้สนใจในหน้านี้</p>}
        <div className="flex gap-4">
          {leadPageNumber > 1 && <Link href={leadHref + '&leadPage=' + (leadPageNumber - 1) + '#leads'}>หน้าก่อน</Link>}
          {(leads.count ?? 0) > leadPageNumber * leadPageSize && <Link href={leadHref + '&leadPage=' + (leadPageNumber + 1) + '#leads'}>หน้าถัดไป</Link>}
        </div>
      </section>
      <section id="call" className={panel}>
        <h2 className="text-xl font-semibold">บันทึกการโทร</h2>
        <ActionForm action={logCall.bind(null, id)} label="บันทึกผลการโทร">
          <label>ผลการโทร<select name="result" required><option value="">เลือกผลการโทร</option>{Object.entries(outcomes).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>อัปเดตสถานะทรัพย์<select name="property_status"><option value="">คงสถานะเดิม</option>{Object.entries(workflowStatuses).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>นัดโทรครั้งถัดไป (เวลาไทย เว้นว่างเพื่อล้างนัด)<input name="next_followup_at" type="datetime-local" defaultValue={next} /></label>
          <label>หมายเหตุ<textarea name="notes" rows={2} maxLength={4000} /></label>
        </ActionForm>
        <h3 className="font-semibold">ประวัติการโทรล่าสุด</h3>
        <ul className="divide-y">{calls.data.map((call) => <li className="py-2" key={call.id}>{displayDate(call.called_at)} · {outcomes[call.result as keyof typeof outcomes]}<p>{call.notes}</p><p>นัดถัดไป {displayDate(call.next_followup_at)}</p></li>)}</ul>
        {!calls.data.length && <p>ยังไม่มีประวัติการโทร</p>}
      </section>
    </> : <>
      <FormResponse property={property} />
      <details className={panel}><summary className="cursor-pointer font-semibold">รายละเอียดและแก้ไขข้อมูลทรัพย์</summary><PropertyForm property={property} /></details>
      <PropertyMedia folder={property.workspace_id + "/" + id} />
      <section className={panel}>
        <h2 className="text-xl font-semibold">ประกาศและลิงก์โพสต์</h2>
        <Link className="text-teal-800 underline" href={leadHref + '#leads'}>ดูและบันทึกผู้สนใจ ({leads.count ?? 0})</Link>
        <ActionForm action={addActivity.bind(null,id,'listing')} label="บันทึกร่างประกาศ"><label>หัวข้อ<input name="title" required /></label><label>เนื้อหา<textarea name="content" required /></label></ActionForm>
        {listings.data.map((listing) => <article key={listing.id} className="space-y-3 border-t pt-3">
          <h3 className="font-semibold">{listing.title}</h3><p className="whitespace-pre-wrap">{listing.content}</p>
          {listing.listing_posts.map((post) => <p key={post.id}>{post.channel} · {displayDate(post.posted_at)} {post.post_url && z.httpUrl().safeParse(post.post_url).success && <a className="text-teal-800 underline" href={post.post_url}>เปิดโพสต์</a>}</p>)}
          <Link href={postingHref + '&listing=' + listing.id} className="text-teal-800 underline">เลือกเว็บไซต์ลงประกาศ</Link>
          <details><summary className="cursor-pointer">บันทึกโพสต์ช่องทางอื่น</summary><ActionForm action={recordPost.bind(null,id,listing.id)} label="บันทึกช่องทางและลิงก์">
            <label>ช่องทาง<select name="channel" required><option value="">เลือกช่องทาง</option>{postingChannels.map(channel => <option key={channel}>{channel}</option>)}</select></label><label>ลิงก์โพสต์<input name="post_url" type="url" required /></label>
          </ActionForm></details>
        </article>)}
      </section>
      <section className={panel}>
        <h2 className="text-xl font-semibold">ประสานงาน</h2>
        <ActionForm action={addActivity.bind(null,id,'coordination')} label="บันทึกการประสานงาน">
          <label>หัวข้อ<input name="title" required /></label><label>ช่องทาง<select name="channel"><option>โทร</option><option>LINE</option><option>นัดหมาย</option><option>อีเมล</option><option>อื่น ๆ</option></select></label><label>รายละเอียด<textarea name="content" /></label>
        </ActionForm>
        <ul className="divide-y">{coordination.data.map((item) => <li key={item.id} className="py-2">{displayDate(item.occurred_at)} · {item.channel} · {item.subject}<p>{item.content}</p></li>)}</ul>
      </section>
      <section className={panel}>
        <h2 className="text-xl font-semibold">งานติดตามทรัพย์</h2>
        <ActionForm action={addActivity.bind(null,id,'task')} label="เพิ่มงาน"><label>ชื่องาน<input name="title" required /></label></ActionForm>
        <ul className="divide-y">{tasks.data.map((task) => <li key={task.id} className="flex items-center justify-between gap-3 py-2">
          {task.title}{task.status === 'done' ? <span>เสร็จแล้ว</span> : task.status === 'cancelled' ? <span>ยกเลิก</span> : <form action={finishTask.bind(null,task.id,id)}><Button variant="outline">ทำเสร็จแล้ว</Button></form>}
        </li>)}</ul>
      </section>
      <details className={panel}><summary className="cursor-pointer text-red-800">ลบทรัพย์</summary>
        <ActionForm action={removeProperty.bind(null,id)} label="ลบทรัพย์" danger>
          <p>การลบจะลบประวัติการโทร ประกาศ โพสต์ ผู้สนใจ งาน และการประสานงานของทรัพย์นี้ด้วย</p>
          <label>พิมพ์ yes เพื่อยืนยัน<input name="confirm" pattern="yes" required /></label>
        </ActionForm>
      </details>
    </>}
  </div>
}
