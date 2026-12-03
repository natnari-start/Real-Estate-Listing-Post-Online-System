import { ActionForm } from '@/components/form'
import { authenticated } from '@/lib/supabase/server'
import { changePassword } from './actions'

export const dynamic = 'force-dynamic'

export default async function NewPassword() {
  await authenticated()
  return <main className="mx-auto mt-20 max-w-md space-y-4 rounded-xl bg-white p-8 shadow-sm">
    <h1 className="text-2xl font-bold">ตั้งรหัสผ่านใหม่</h1>
    <ActionForm action={changePassword} label="บันทึกรหัสผ่านใหม่">
      <label>รหัสผ่านใหม่<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
      <label>ยืนยันรหัสผ่านใหม่<input name="confirmation" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
    </ActionForm>
  </main>
}
