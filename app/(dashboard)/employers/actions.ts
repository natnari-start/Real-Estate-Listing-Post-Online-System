'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { State } from '@/components/form'
import { commissionBands } from '@/lib/employer-agreements'
import type { Json } from '@/lib/supabase/database.types'
import { authenticated } from '@/lib/supabase/server'

const employerSchema = z.object({
  name: z.string().trim().min(1).max(200),
  kind: z.enum(['owner', 'agency', 'coordinator', 'other']),
  contact: z.string().trim().max(500),
})

export async function saveEmployer(id: string | null, _: State, data: FormData): Promise<State> {
  const input = employerSchema.safeParse(Object.fromEntries(data))
  if (!input.success || (id && !z.uuid().safeParse(id).success)) return { message: 'ตรวจสอบข้อมูลผู้ว่าจ้าง' }
  const db = await authenticated()
  const fields = { ...input.data, contact: input.data.contact || null, active: data.has('active') }
  const query = id ? db.from('employers').update(fields).eq('id', id) : db.from('employers').insert(fields)
  const result = await query.select('id').single()
  if (result.error) return { message: 'บันทึกผู้ว่าจ้างไม่สำเร็จ ตรวจสอบสิทธิ์ใน Workspace' }
  revalidatePath('/employers')
  return { message: 'บันทึกผู้ว่าจ้างแล้ว' }
}

export async function publishAgreement(employer: string, _: State, data: FormData): Promise<State> {
  const startsOn = z.iso.date().safeParse(data.get('effective_from'))
  const reference = z.string().trim().max(2000).safeParse(data.get('source_note'))
  if (!startsOn.success || !reference.success || !z.uuid().safeParse(employer).success) {
    return { message: 'ตรวจสอบวันที่เริ่มมีผลและแหล่งอ้างอิง' }
  }
  const db = await authenticated()
  const catalog = await db.from('condition_items').select('code,value_kind')
  if (catalog.error) return { message: 'อ่านรายการเงื่อนไขไม่สำเร็จ' }
  const terms: Record<string, Json> = {}
  for (const item of catalog.data) {
    const raw = data.get(item.code)
    if (typeof raw !== 'string' || !raw.trim()) continue
    try {
      switch (item.value_kind) {
        case 'text':
          terms[item.code] = z.string().trim().min(1).max(4000).parse(raw)
          break
        case 'boolean':
          terms[item.code] = z.enum(['true', 'false']).parse(raw) === 'true'
          break
        case 'price_bands':
          terms[item.code] = commissionBands.parse(JSON.parse(raw))
          break
        default:
          terms[item.code] = z.number().nonnegative().max(item.value_kind === 'percentage' ? 100 : Number.MAX_SAFE_INTEGER).parse(Number(raw))
      }
    } catch {
      return { message: 'รูปแบบเงื่อนไขไม่ถูกต้อง · ' + item.code }
    }
  }
  if (!Object.keys(terms).length) return { message: 'ระบุเงื่อนไขอย่างน้อยหนึ่งรายการ' }
  const { error } = await db.rpc('publish_employer_agreement', {
    target_employer: employer, starts_on: startsOn.data, terms, reference_note: reference.data,
  })
  if (error) return { message: 'สร้างฉบับไม่สำเร็จ ตรวจสอบสิทธิ์ วันที่เริ่มมีผล และช่วงค่าคอม' }
  revalidatePath('/employers')
  return { message: 'บันทึกข้อตกลงฉบับใหม่แล้ว' }
}

export async function linkAgreement(property: string, _: State, data: FormData): Promise<State> {
  const input = z.object({ employer: z.uuid(), accepted_on: z.iso.date() }).safeParse(Object.fromEntries(data))
  if (!input.success || !z.uuid().safeParse(property).success) return { message: 'เลือกผู้ว่าจ้างและวันที่รับงาน' }
  const db = await authenticated()
  const { error } = await db.rpc('assign_property_agreement', {
    target_property: property, target_employer: input.data.employer, received_on: input.data.accepted_on,
  })
  if (error) return { message: 'ผูกทรัพย์ไม่สำเร็จ ตรวจสอบข้อตกลงที่มีผลในวันที่รับงานและสิทธิ์ Workspace' }
  revalidatePath('/properties/' + property)
  return { message: 'ผูกข้อตกลงกับทรัพย์แล้ว' }
}
