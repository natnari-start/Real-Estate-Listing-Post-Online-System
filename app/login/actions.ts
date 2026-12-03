'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { State } from '@/components/form'
import { client } from '@/lib/supabase/server'

export async function signIn(mode: 'login' | 'register', _: State, data: FormData): Promise<State> {
  const credentials = z.object({ email: z.email(), password: z.string().min(mode === 'register' ? 8 : 1).max(128) }).safeParse({
    email: String(data.get('email') ?? '').trim(), password: data.get('password'),
  })
  if (!credentials.success) return { message: 'ตรวจสอบอีเมลและรหัสผ่าน (สมัครใหม่ใช้อย่างน้อย 8 ตัวอักษร)' }
  const db = await client()
  if (mode === 'register') {
    const site = process.env.NEXT_PUBLIC_SITE_URL
    const { data: result, error } = await db.auth.signUp({
      ...credentials.data, options: site ? { emailRedirectTo: new URL('/auth/confirm', site).href } : undefined,
    })
    if (error) return { message: 'สมัครไม่สำเร็จ กรุณาตรวจข้อมูลหรือลองใหม่ภายหลัง' }
    if (!result.session) return { message: 'ตรวจอีเมลเพื่อยืนยันบัญชี แล้วกลับมาเข้าสู่ระบบ' }
  } else {
    const { error } = await db.auth.signInWithPassword(credentials.data)
    if (error) return { message: 'เข้าสู่ระบบไม่สำเร็จ ตรวจอีเมล รหัสผ่าน และการยืนยันบัญชี' }
  }
  redirect('/dashboard')
}

export async function logout() {
  const db = await client()
  const { error } = await db.auth.signOut({ scope: 'local' })
  if (error) throw new Error('Unable to sign out')
  redirect('/login')
}
