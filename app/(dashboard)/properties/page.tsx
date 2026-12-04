import Link from 'next/link'
import { authenticated } from '@/lib/supabase/server'
import { statuses } from '@/lib/properties'
import { ActionForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { addOwner, removeProperty } from './actions'

export default async function Properties({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  const { page, status } = await searchParams
  const index = /^\d+$/.test(page ?? '') ? Math.max(1, Math.min(50000, Number(page))) : 1
  const db = await authenticated()
  let query = db.from('properties').select('id,title,property_type,status,province', {count:'exact'})
  if (status && Object.hasOwn(statuses, status)) query = query.eq('status', status as keyof typeof statuses)
  const { data, error, count } = await query.order('created_at', {ascending:false}).order('id').range((index - 1) * 25, index * 25 - 1)
  if (error) throw new Error('Unable to read properties')
  const nextLink = (n: number) => '/properties?' + new URLSearchParams({ page: String(n), ...(status ? { status } : {}) })
  return <div className="grid gap-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold">ทะเบียนทรัพย์</h1><p className="mt-1 text-sm text-slate-600">{count ?? 0} รายการ</p></div><Button asChild><Link href="/properties/new">เพิ่มทรัพย์</Link></Button></header>
    <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-emerald-900/12 bg-white p-4"><label>สถานะ<select name="status" defaultValue={status ?? ''}><option value="">ทั้งหมด</option>{Object.entries(statuses).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label><Button variant="outline">กรอง</Button></form>
    <ul className="grid gap-3 sm:grid-cols-2">
      {data.map((property) => <li key={property.id} className="min-w-0 space-y-3 rounded-2xl border border-emerald-900/12 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link href={'/properties/' + property.id} className="min-w-0 break-words font-bold text-teal-800 underline-offset-4 hover:underline">{property.title}</Link>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">{statuses[property.status]}</span>
        </div>
        <p className="text-sm text-slate-600">{property.property_type} · {property.province ?? 'ไม่ระบุจังหวัด'}</p>
        <details>
          <summary className="cursor-pointer text-sm font-medium text-red-800">ลบทรัพย์</summary>
          <div className="mt-3 max-w-md rounded-md border border-red-200 p-3">
            <ActionForm action={removeProperty.bind(null, property.id)} label="ยืนยันลบทรัพย์" danger>
              <p>การลบ «{property.title}» จะลบประวัติการโทร ประกาศ โพสต์ งาน และการประสานงานของทรัพย์นี้ด้วย</p>
              <p>หากมีรูปที่อัปโหลด ให้ลบรูปจากหน้ารายละเอียดทรัพย์ก่อน</p>
              <label>พิมพ์ yes เพื่อยืนยัน<input name="confirm" pattern="yes" required /></label>
            </ActionForm>
          </div>
        </details>
      </li>)}
      {!data.length && <li className="rounded-2xl border border-dashed border-emerald-900/20 bg-white p-6 text-slate-600 sm:col-span-2">ไม่พบทรัพย์ในรายการนี้</li>}
    </ul>
    <div className="flex gap-4">
      {index > 1 && <Link href={nextLink(index - 1)}>หน้าก่อน</Link>}
      {(count ?? 0) > index * 25 && <Link href={nextLink(index + 1)}>หน้าถัดไป</Link>}
    </div>
    <details className="rounded-lg bg-white p-4"><summary className="cursor-pointer font-semibold">เพิ่มเจ้าของทรัพย์</summary>
      <div className="mt-4"><ActionForm action={addOwner} label="บันทึกเจ้าของ">
        <label>ชื่อ<input name="full_name" maxLength={200} required /></label><label>โทรศัพท์<input name="phone" type="tel" /></label><label>LINE ID<input name="line_id" /></label>
      </ActionForm></div>
    </details>
  </div>
}
