import Link from 'next/link'
import { ActionForm } from '@/components/form'
import { signIn } from './actions'

export default async function Login({ searchParams }: { searchParams: Promise<{ mode?: string; error?: string; reset?: string }> }) {
  const params = await searchParams
  const register = params.mode === 'register'
  return <main className="mx-auto mt-20 max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
    <p className="font-semibold text-teal-800">RELMS</p>
    <h1 className="my-4 text-2xl font-bold">{register ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</h1>
    {params.reset === 'success' && <p role="status">ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบ</p>}
    {params.error && <p role="alert" className="mb-4">ลิงก์ยืนยันใช้ไม่ได้ กรุณาลองใหม่</p>}
    <ActionForm action={signIn.bind(null, register ? 'register' : 'login')} label={register ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}>
      <label>อีเมล<input id="email" name="email" type="email" autoComplete={register ? 'email' : 'username'} required /></label>
      <label>รหัสผ่าน<input id="password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : 1} required /></label>
    </ActionForm>
    <Link className="mt-5 inline-block text-teal-800 underline" href={register ? '/login' : '/login?mode=register'}>{register ? 'กลับไปเข้าสู่ระบบ' : 'สมัครสมาชิก'}</Link>
    {!register && <Link className="ml-5 text-teal-800 underline" href="/login/recovery">ลืมรหัสผ่าน</Link>}
  </main>
}
