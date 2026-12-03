'use server'

import { z } from 'zod'
import { client } from '@/lib/supabase/server'
import type { State } from '@/components/form'

export async function sendRecovery(_: State, form: FormData): Promise<State> {
  const email = z.email().safeParse(String(form.get('email') ?? '').trim())
  if (!email.success) return { message: 'กรอกอีเมลให้ถูกต้อง' }
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_BRANCH_URL ? 'https://' + process.env.VERCEL_BRANCH_URL : 'http://localhost:3000')
  const db = await client()
  const { error } = await db.auth.resetPasswordForEmail(email.data, {
    redirectTo: new URL('/auth/confirm?mode=recovery', site).href,
  })
  if (error?.status === 429) return { message: 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่' }
  if (error && error.status !== 400 && error.status !== 404) return { message: 'ส่งอีเมลไม่สำเร็จ กรุณาลองอีกครั้ง' }
  return { message: 'หากมีบัญชีที่ใช้อีเมลนี้ ให้ตรวจกล่องจดหมายและเปิดลิงก์จากเบราว์เซอร์ที่ส่งคำขอ' }
}
