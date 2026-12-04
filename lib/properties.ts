import { z } from 'zod'
import type { Database, Tables } from './supabase/database.types'

export const workflowStatuses = {
  pending_post: 'รอลงประกาศ',
  posted: 'ลงประกาศแล้ว',
  has_leads: 'มีผู้สนใจ',
  closed: 'ปิดงาน',
  withdrawn: 'ถอนประกาศ',
}

export const statuses = {
  ...workflowStatuses,
  available: 'ว่าง', selling: 'กำลังขาย', renting: 'กำลังให้เช่า',
  reserved: 'จอง', sold: 'ขายแล้ว', rented: 'ให้เช่าแล้ว',
} satisfies Record<Database['public']['Enums']['property_status'], string>
export const postingChannels = ['Facebook Page', 'Facebook Group', 'LINE OA', 'Website', 'อื่น ๆ'] as const
export const leadChannels = [...postingChannels, 'โทรศัพท์', 'แนะนำต่อ'] as const
export const leadStatuses = { new: 'ใหม่', contacted: 'ติดต่อแล้ว', viewing: 'นัดชมทรัพย์', closed: 'ปิดเคส' }
export const leadStatusSchema = z.enum(['new', 'contacted', 'viewing', 'closed'])

export const outcomes = {
  connected: 'ติดต่อได้', no_answer: 'ไม่รับสาย', wrong_number: 'เบอร์ผิด',
  still_available: 'ยังว่าง', sold: 'ขายแล้ว', rented: 'ให้เช่าแล้ว',
  changed_mind: 'เปลี่ยนใจ', appointment: 'นัดหมาย',
}
export type Property = Tables<'properties'>

const optionalText = z.string().trim().max(4000).transform((value) => value || null)
const optionalNumber = z.union([z.literal('').transform(() => null), z.coerce.number().finite().nonnegative()])
function optionalPrice(powerOfTen: number) {
  return z.union([
    z.literal('').transform(() => null),
    z.string()
      .regex(/^(?:(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]*)?|\.[0-9]+)$/)
      .transform((value) => Number(value.replaceAll(',', '') + 'e' + powerOfTen))
      .pipe(z.number().finite().nonnegative()),
  ])
}
const optionalInteger = z.union([z.literal('').transform(() => null), z.coerce.number().int().min(0).max(2147483647)])
export const propertySchema = z.object({
  title: z.string().trim().min(1).max(200), property_type: z.string().trim().min(1).max(100),
  status: z.enum(Object.keys(statuses) as [keyof typeof statuses, ...Array<keyof typeof statuses>]),
  condition: z.enum(['', 'new', 'resale']).transform((value) => value || null),
  owner_id: z.union([z.literal('').transform(() => null), z.uuid()]),
  project_name: optionalText, address: optionalText, province: optionalText, district: optionalText,
  price_sale: optionalPrice(6), price_rent: optionalPrice(0), terms: optionalText,
  area_sqm: optionalNumber, land_area_sqwa: optionalNumber, bedrooms: optionalInteger,
  bathrooms: optionalInteger, parking: optionalInteger, age_years: optionalInteger,
  appliances: optionalText, furniture: optionalText,
  facilities: optionalText, highlights: optionalText, transport: optionalText,
  media_urls: optionalText.refine((value) => !value || value.split(/\s+/).every((url) => z.httpUrl().safeParse(url).success)),
  document_status: optionalText, viewing_instructions: optionalText,
})

export function bangkokToday() {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok' }).format(new Date())
  const start = new Date(date + 'T00:00:00+07:00')
  return { start: start.toISOString(), end: new Date(start.getTime() + 86_400_000).toISOString() }
}
export function displayDate(value: string | null) {
  return value ? new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok',
  }).format(new Date(value)) : '—'
}
