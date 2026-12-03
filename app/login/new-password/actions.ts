'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { client } from '@/lib/supabase/server'
import type { State } from '@/components/form'

export async function changePassword(_: State, form: FormData): Promise<State> {
  const password = z.string().min(8).max(72).safeParse(form.get('password'))
  if (!password.success) return { message: 'ใช้รหัสผ่าน 8–72 ตัวอักษร' }
  if (password.data !== form.get('confirmation')) return { message: 'รหัสผ่านทั้งสองช่องต้องตรงกัน' }
  const db = await client()
  const { data, error: sessionError } = await db.auth.getClaims()
  if (sessionError || !data?.claims.sub) return { message: 'ลิงก์หมดอายุ กรุณาขอลิงก์ใหม่' }
  const { error } = await db.auth.updateUser({ password: password.data })
  if (error) return { message: 'ตั้งรหัสผ่านไม่สำเร็จ กรุณาใช้รหัสใหม่และตรวจเงื่อนไขรหัสผ่าน' }
  await db.auth.signOut({ scope: 'local' })
  redirect('/login?reset=success')
}
