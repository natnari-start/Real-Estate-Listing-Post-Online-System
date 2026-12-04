'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { State } from '@/components/form'
import { postingWebsites } from '@/lib/posting-websites'
import { authenticated } from '@/lib/supabase/server'

const formSchema = z.object({
  status: z.enum(['not_registered', 'pending', 'active', 'inactive']),
  username: z.string().trim().max(254),
  phone: z.string().trim().max(40).refine(value => !value || (
    /^\+?[0-9 ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))
  )),
  password: z.string().max(1024),
  clearPassword: z.boolean(),
})

export async function saveWebsiteAccount(siteId: string, _: State, form: FormData): Promise<State> {
  const result = formSchema.safeParse({
    status: form.get('status'),
    username: form.get('username') ?? '',
    phone: form.get('phone') ?? '',
    password: form.get('site_password') ?? '',
    clearPassword: form.get('clear_password') === 'yes',
  })
  if (!Object.hasOwn(postingWebsites, siteId)) return { message: 'ไม่พบเว็บไซต์' }
  if (!result.success) return {
    message: result.error.issues.some(issue => issue.path[0] === 'phone')
      ? 'กรุณาระบุเบอร์โทรศัพท์ 7–15 หลัก หรือเว้นว่าง'
      : 'กรุณาตรวจข้อมูลก่อนบันทึก',
  }
  const { status, username, phone, password, clearPassword } = result.data
  if (clearPassword && password) return { message: 'เลือกเปลี่ยนรหัสผ่านหรือลบรหัสผ่านอย่างใดอย่างหนึ่ง' }

  const db = await authenticated()
  const { error } = await db.rpc('relpos_save_website_account', {
    target_site: siteId,
    new_status: status,
    new_username: username,
    new_phone: phone || null,
    new_password: password || null,
    clear_password: clearPassword,
  })
  if (error) return { message: 'บันทึกข้อมูลบัญชีไม่สำเร็จ' }
  revalidatePath('/posting-websites')
  return { message: 'บันทึกข้อมูลบัญชีแล้ว' }
}

export async function revealWebsitePassword(siteId: string): Promise<{ password: string } | { message: string }> {
  if (!Object.hasOwn(postingWebsites, siteId)) return { message: 'ไม่พบเว็บไซต์' }
  const db = await authenticated()
  const { data, error } = await db.rpc('relpos_reveal_website_password', { target_site: siteId })
  if (error || data === null) return { message: 'ไม่พบรหัสผ่านที่บันทึก หรือเปิดดูไม่ได้' }
  return { password: data }
}
