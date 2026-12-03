import Link from 'next/link'
import { ActionForm } from '@/components/form'
import { sendRecovery } from './actions'

export default function Recovery() {
  return <main className="mx-auto mt-20 max-w-md space-y-4 rounded-xl bg-white p-8 shadow-sm">
    <h1 className="text-2xl font-bold">ขอตั้งรหัสผ่านใหม่</h1>
    <ActionForm action={sendRecovery} label="ส่งลิงก์ตั้งรหัสผ่าน">
      <label>อีเมล<input name="email" type="email" autoComplete="email" required /></label>
    </ActionForm>
    <Link href="/login" className="text-teal-800 underline">กลับไปเข้าสู่ระบบ</Link>
  </main>
}
