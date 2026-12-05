'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { State } from '@/components/form'
import { postingWebsites, type PostingWebsiteId } from '@/lib/posting-websites'
import { additionalPropertyQuestions, parsePropertyAnswer } from '@/lib/form-property-fields'
import { authenticated } from '@/lib/supabase/server'
import { leadChannels, leadStatusSchema, outcomes, postingChannels, propertySchema, statuses, workflowStatuses } from '@/lib/properties'

const failure = { message: 'บันทึกไม่สำเร็จ กรุณาตรวจข้อมูลและสิทธิ์แล้วลองอีกครั้ง' }
const field = (data: FormData, key: string) => String(data.get(key) ?? '').trim()

export async function saveProperty(id: string | null, _: State, data: FormData): Promise<State> {
  const db = await authenticated()
  const parsed = propertySchema.safeParse(Object.fromEntries(Object.keys(propertySchema.shape).map((key) => [key, field(data, key)])))
  if (!parsed.success) return { message: 'ตรวจข้อมูลในช่อง: ' + parsed.error.issues.map((issue) => issue.path.join('.')).join(', ') }
  const formDetails: Record<string, string | number | null> = {}
  for (const [key, label, kind] of additionalPropertyQuestions) {
    try {
      formDetails[key] = parsePropertyAnswer(field(data, key), Array.isArray(kind) ? 'text' : kind)
    } catch {
      return { message: 'ตรวจข้อมูลในช่อง ' + label }
    }
  }
  const hasAdditionalDetails = Object.values(formDetails).some((value) => value !== null)
  const values = id || hasAdditionalDetails
    ? { ...parsed.data, form_details: formDetails }
    : parsed.data
  const operation = id ? db.from('properties').update(values).eq('id', id) : db.from('properties').insert(values)
  const { data: property, error } = await operation.select('id').single()
  if (error) return failure
  redirect('/properties/' + property.id)
}

export async function removeProperty(id: string, _: State, data: FormData): Promise<State> {
  if (data.get('confirm') !== 'yes') return { message: 'กรุณายืนยันการลบ' }
  const db = await authenticated()
  const { data: property, error: lookupError } = await db.from('properties').select('workspace_id').eq('id', id).maybeSingle()
  if (lookupError || !property) return failure
  const { data: files, error: fileError } = await db.storage.from('property-media').list(property.workspace_id + '/' + id, { limit: 1 })
  if (fileError) return failure
  if (files.length) return { message: 'กรุณาลบรูปที่อัปโหลดก่อนลบทรัพย์' }
  const { data: removed, error } = await db.from('properties').delete().eq('id', id).select('id').maybeSingle()
  if (error || !removed) return failure
  redirect('/properties')
}

export async function addOwner(_: State, data: FormData): Promise<State> {
  const db = await authenticated()
  const fullName = field(data, 'full_name')
  if (!fullName || fullName.length > 200) return { message: 'ระบุชื่อเจ้าของไม่เกิน 200 ตัวอักษร' }
  const { error } = await db.from('owners').insert({
    full_name: fullName, phone: field(data, 'phone').slice(0, 80) || null, line_id: field(data, 'line_id').slice(0, 100) || null,
  })
  if (error) return failure
  revalidatePath('/properties')
  return { message: 'เพิ่มเจ้าของทรัพย์แล้ว' }
}

export async function logCall(id: string, _: State, data: FormData): Promise<State> {
  const db = await authenticated()
  const result = field(data, 'result')
  const status = field(data, 'property_status')
  const next = field(data, 'next_followup_at')
  const followup = next ? z.iso.datetime({ offset: true }).safeParse(next + ':00+07:00') : null
  if (!Object.hasOwn(outcomes, result) || (status && !Object.hasOwn(workflowStatuses, status)) || (followup && !followup.success)) {
    return { message: 'ตรวจผลการโทร สถานะ และวันติดตาม' }
  }
  const { error } = await db.from('call_logs').insert({
    property_id: id, result, notes: field(data, 'notes').slice(0, 4000) || null,
    property_status: (status || null) as keyof typeof statuses | null,
    next_followup_at: followup?.data ?? null,
  })
  if (error) return failure
  revalidatePath('/properties/' + id)
  revalidatePath('/posting-today')
  revalidatePath('/dashboard')
  return { message: 'บันทึกการโทรและวันติดตามแล้ว' }
}

export async function addActivity(
  id: string, kind: 'listing' | 'coordination' | 'task', _: State, data: FormData,
): Promise<State> {
  const db = await authenticated()
  const title = field(data, 'title').slice(0, 200)
  const content = field(data, 'content').slice(0, 4000)
  if (!title || (kind === 'listing' && !content)) return { message: 'กรุณากรอกข้อมูลที่จำเป็น' }
  const { error } = kind === 'listing'
    ? await db.from('listings').insert({ property_id: id, title, content })
    : kind === 'coordination'
      ? await db.from('coordination_logs').insert({ property_id: id, subject: title, channel: field(data, 'channel') || 'อื่น ๆ', content })
      : await db.from('tasks').insert({ property_id: id, title })
  if (error) return failure
  revalidatePath('/properties/' + id)
  revalidatePath('/dashboard')
  return { message: 'บันทึกแล้ว' }
}

export async function finishTask(task: string, id: string): Promise<void> {
  const db = await authenticated()
  const { error } = await db.from('tasks').update({ status: 'done' }).eq('id', task).eq('property_id', id)
  if (error) throw new Error('Unable to update task')
  revalidatePath('/properties/' + id)
  revalidatePath('/dashboard')
}

export async function recordPost(id: string, listing: string, _: State, data: FormData): Promise<State> {
  const db = await authenticated()
  const url = z.httpUrl().safeParse(field(data, 'post_url'))
  const channel = z.enum(postingChannels).safeParse(field(data, 'channel'))
  if (!url.success || !channel.success) return { message: 'ระบุช่องทางและลิงก์โพสต์ที่ถูกต้อง' }
  const { data: exists, error: lookupError } = await db.from('listings').select('id').eq('property_id', id).eq('id', listing).maybeSingle()
  if (lookupError || !exists) return failure
  const { error } = await db.from('listing_posts').insert({listing_id: listing, channel: channel.data, post_url: url.data})
  if (error) return failure
  revalidatePath('/properties/' + id)
  revalidatePath('/properties')
  revalidatePath('/posting-history')
  revalidatePath('/dashboard')
  return { message: 'บันทึกช่องทางที่ลงประกาศแล้ว' }
}

export async function addLead(id: string, _: State, data: FormData): Promise<State> {
  const parsed = z.object({
    property_id: z.uuid(),
    listing_id: z.uuid().nullable(),
    full_name: z.string().min(1).max(200),
    phone: z.string().max(40).regex(/^\+?[0-9 ().-]+$/)
      .refine((value) => /^\d{7,15}$/.test(value.replace(/\D/g, ''))),
    source_channel: z.enum(leadChannels),
    status: leadStatusSchema,
    notes: z.string().max(4000).nullable(),
  }).safeParse({
    property_id: id,
    listing_id: field(data, 'listing_id') || null,
    full_name: field(data, 'full_name'),
    phone: field(data, 'phone'),
    source_channel: field(data, 'source_channel'),
    status: field(data, 'status'),
    notes: field(data, 'notes') || null,
  })
  if (!parsed.success) return { message: 'กรุณาตรวจชื่อ เบอร์โทร ช่องทาง และข้อมูลผู้สนใจ' }

  const db = await authenticated()
  const { error } = await db.from('leads').insert(parsed.data)
  if (error) return failure
  revalidatePath('/properties/' + id)
  revalidatePath('/properties')
  revalidatePath('/dashboard')
  return { message: 'บันทึกผู้สนใจแล้ว' }
}

export async function saveWebsitePost(
  propertyId: string, listingId: string, websiteId: PostingWebsiteId, _: State, data: FormData,
): Promise<State> {
  const postUrl = z.httpUrl().max(2048).safeParse(field(data, 'post_url'))
  const notes = z.string().max(4000).safeParse(field(data, 'notes'))
  if (!postUrl.success || !notes.success || !Object.hasOwn(postingWebsites, websiteId)) {
    return { message: 'กรุณาระบุลิงก์โพสต์ที่ถูกต้องและหมายเหตุไม่เกิน 4,000 ตัวอักษร' }
  }

  const db = await authenticated()
  const { error } = await db.rpc('relpos_save_website_post', {
    target_property: propertyId,
    target_listing: listingId,
    website_channel: postingWebsites[websiteId].name,
    website_post_url: postUrl.data,
    website_notes: notes.data || null,
  })
  if (error) return failure

  revalidatePath('/properties/' + propertyId)
  revalidatePath('/properties')
  revalidatePath('/posting-history')
  revalidatePath('/dashboard')
  return { message: 'บันทึกข้อมูลการลงประกาศแล้ว' }
}
