import { ActionForm } from '@/components/form'
import { postingSuitability, postingWebsites } from '@/lib/posting-websites'
import { authenticated } from '@/lib/supabase/server'
import { registrationStatuses, type RegistrationStatus } from '@/lib/website-accounts'
import { saveWebsiteAccount } from './actions'
import { PasswordReveal } from './password-reveal'

const statusStyle: Record<RegistrationStatus, string> = {
  active: 'bg-emerald-100 text-emerald-950',
  pending: 'bg-amber-100 text-amber-950',
  inactive: 'bg-slate-200 text-slate-800',
  not_registered: 'bg-slate-100 text-slate-700',
}

export default async function WebsiteRegister() {
  const db = await authenticated()
  const { data, error } = await db.rpc('relpos_list_website_accounts_v2')
  if (error) throw new Error('Unable to read website registration')
  const registrations = new Map(data.map(account => [account.site_id, account]))
  return <div className="grid gap-5">
    <header>
      <h1 className="text-3xl font-bold">ทะเบียนเว็บไซต์ลงประกาศ</h1>
      <p className="mt-2 text-sm text-slate-600">สถานะสมัครที่คุณบันทึกไว้ และข้อมูลบัญชีสำหรับเข้าแต่ละเว็บไซต์</p>
    </header>
    <ul className="grid items-start gap-4 lg:grid-cols-2">
      {Object.entries(postingWebsites).map(([id, site]) => {
        const account = registrations.get(id)
        const status = account?.registration_status ?? 'not_registered'
        return <li key={id} className="grid min-w-0 gap-3 rounded-2xl border border-emerald-900/12 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold"><a href={site.url} target="_blank" rel="noopener noreferrer" className="text-teal-800 underline">{site.name}</a></h2>
            <span className={statusStyle[status] + ' rounded-full px-3 py-1 text-xs font-semibold'}>{registrationStatuses[status]}</span>
          </div>
          <p className="text-sm text-slate-600">{postingSuitability[site.suitability]} · {site.note}</p>
          <a href={site.postingLink.url} target="_blank" rel="noopener noreferrer" className="w-fit text-sm text-teal-800 underline">{site.postingLink.label}</a>
          <div className="grid gap-2 border-t border-emerald-900/10 pt-3">
            <p className="break-all text-sm"><strong>ชื่อผู้ใช้</strong> {account?.username || 'ยังไม่ได้บันทึก'}</p>
            <p className="break-all text-sm"><strong>เบอร์โทรศัพท์ที่ใช้สมัคร</strong> {account?.phone || 'ยังไม่ได้บันทึก'}</p>
            {account?.has_password ? <PasswordReveal siteId={id} /> : <p className="text-sm text-slate-600">ยังไม่ได้บันทึกรหัสผ่าน</p>}
          </div>
          <details>
            <summary className="cursor-pointer font-semibold text-teal-800">{account ? 'แก้ไขข้อมูลการสมัคร' : 'บันทึกข้อมูลการสมัคร'}</summary>
            <div className="mt-3">
              <ActionForm action={saveWebsiteAccount.bind(null, id)} label="บันทึกข้อมูล">
                <label>สถานะสมัคร
                  <select name="status" defaultValue={status}>
                    {Object.entries(registrationStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label>ชื่อผู้ใช้หรืออีเมล<input name="username" defaultValue={account?.username ?? ''} maxLength={254} autoComplete="off" /></label>
                <label>เบอร์โทรศัพท์ที่ใช้สมัคร
                  <input type="tel" name="phone" defaultValue={account?.phone ?? ''} maxLength={40}
                    autoComplete="off" placeholder="เช่น 081-234-5678 หรือ +66 81 234 5678" />
                </label>
                <label>{account?.has_password ? 'รหัสผ่านใหม่ (เว้นว่างเพื่อใช้รหัสเดิม)' : 'รหัสผ่าน'}
                  <input type="password" name="site_password" maxLength={1024} autoComplete="new-password" />
                </label>
                {account?.has_password && <label className="flex items-center gap-2">
                  <input type="checkbox" name="clear_password" value="yes" className="!w-auto" />ลบรหัสผ่านที่บันทึก
                </label>}
              </ActionForm>
            </div>
          </details>
        </li>
      })}
    </ul>
  </div>
}
