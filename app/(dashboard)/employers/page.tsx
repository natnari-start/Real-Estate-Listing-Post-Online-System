import Link from 'next/link'
import { z } from 'zod'
import { ActionForm } from '@/components/form'
import { authenticated } from '@/lib/supabase/server'
import { employerKinds, novixExample } from '@/lib/employer-agreements'
import { AgreementTerms } from './agreement-terms'
import { publishAgreement, saveEmployer } from './actions'

const card = 'grid gap-4 rounded-2xl border bg-white p-5'

function EmployerFields({ employer }: {
  employer?: { name: string; kind: string; contact: string | null; active: boolean }
}) {
  return <>
    <label>ชื่อผู้ว่าจ้าง<input name="name" required maxLength={200} defaultValue={employer?.name} /></label>
    <label>ประเภท<select name="kind" defaultValue={employer?.kind ?? 'agency'}>
      {Object.entries(employerKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <label>ช่องทางติดต่อ<input name="contact" maxLength={500} defaultValue={employer?.contact ?? ''} /></label>
    <label className="flex items-center gap-2"><input className="!w-auto" type="checkbox" name="active" defaultChecked={employer?.active ?? true} /> เปิดรับงาน</label>
  </>
}

export default async function EmployersPage({ searchParams }: {
  searchParams: Promise<{ employer?: string; on?: string; example?: string }>
}) {
  const params = await searchParams
  const db = await authenticated()
  const [claims, workspace] = await Promise.all([db.auth.getClaims(), db.rpc('relms_workspace')])
  if (workspace.error) throw new Error('Unable to verify workspace')
  if (!workspace.data || claims.data?.claims.sub !== workspace.data) {
    return <p>เมนูนี้สำหรับเจ้าของ Workspace</p>
  }
  const employers = await db.from('employers').select('*').order('name').order('id')
  if (employers.error) throw new Error('Unable to read employers')
  const employer = employers.data.find(row => row.id === params.employer)
  const query = employer
    ? await Promise.all([
      db.from('employer_agreements').select('*').eq('employer_id', employer.id).order('effective_from', { ascending: false }),
      db.from('condition_items').select('*').order('category_code', { ascending: false }).order('code'),
    ])
    : null
  if (query?.some(result => result.error)) throw new Error('Unable to read agreements')
  const history = query?.[0].data ?? []
  const items = query?.[1].data ?? []
  const on = z.iso.date().safeParse(params.on)
  const current = on.success ? history.find(entry => entry.effective_from <= on.data) : undefined
  const visible = on.success ? current ? [current] : [] : history
  const terms = visible.length
    ? await db.from('employer_conditions').select('agreement_id,item_code,value').in('agreement_id', visible.map(entry => entry.id))
    : null
  if (terms?.error) throw new Error('Unable to read agreement terms')
  const root = employer ? '/employers?employer=' + employer.id : '/employers'
  const demo = params.example === 'novix'
  return <div className="grid gap-5">
    <h1 className="text-3xl font-bold">ผู้ว่าจ้างและเงื่อนไขการจ้างงาน</h1>
    <section className={card}>
      <h2 className="text-xl font-semibold">ทะเบียนผู้ว่าจ้าง</h2>
      <ul className="flex flex-wrap gap-4">
        {employers.data.map(row => <li key={row.id}><Link className="underline" href={'/employers?employer=' + row.id}>{row.name}</Link></li>)}
      </ul>
      {!employers.data.length && <p>ยังไม่มีผู้ว่าจ้าง</p>}
      <details>
        <summary className="cursor-pointer">เพิ่มผู้ว่าจ้าง</summary>
        <ActionForm action={saveEmployer.bind(null, null)} label="บันทึกผู้ว่าจ้าง"><EmployerFields /></ActionForm>
      </details>
    </section>
    {employer && <>
      <section className={card}>
        <h2 className="text-xl font-semibold">{employer.name}</h2>
        <ActionForm key={employer.id} action={saveEmployer.bind(null, employer.id)} label="บันทึกการแก้ไข">
          <EmployerFields employer={employer} />
        </ActionForm>
      </section>
      {employer.active && <section className={card}>
        <h2 className="text-xl font-semibold">เพิ่มข้อตกลงฉบับใหม่</h2>
        <p>กรอกเงื่อนไขครบตามที่ตกลงสำหรับฉบับนี้ ฉบับก่อนหน้ายังดูย้อนหลังได้</p>
        <Link href={demo ? root : root + '&example=novix'} className="underline">
          {demo ? 'ล้างค่าแบบสาธิต' : 'กรอกตัวอย่าง NOVIX'}
        </Link>
        <ActionForm key={employer.id + String(demo)} action={publishAgreement.bind(null, employer.id)} label="บันทึกข้อตกลง">
          <label>วันที่เริ่มมีผล<input type="date" name="effective_from" required /></label>
          <label>แหล่งอ้างอิง / ข้อมูลรอยืนยัน<input name="source_note" maxLength={2000}
            defaultValue={demo ? 'ตัวอย่าง NOVIX · รอยืนยันวันเริ่มมีผล ฐานคำนวณ และกติกาค่าเช่าทศนิยม' : ''} /></label>
          {items.map(item => {
            const sample = demo ? novixExample[item.code as keyof typeof novixExample] : undefined
            return <label key={item.code}>{item.label}
              {item.value_kind === 'boolean' ? <select name={item.code} defaultValue={sample === undefined ? '' : String(sample)}>
                <option value="">ไม่ระบุ</option><option value="true">ใช่</option><option value="false">ไม่ใช่</option>
              </select> : item.value_kind === 'price_bands' ? <textarea name={item.code} rows={4}
                placeholder='[{"min":0,"max":10000,"percent":20},{"min":10000,"max":null,"percent":25}]'
                defaultValue={sample === undefined ? '' : JSON.stringify(sample)} />
              : item.value_kind === 'text' ? <textarea name={item.code} maxLength={4000} defaultValue={sample as string | undefined} />
              : <input name={item.code} type="number" min="0" step="any"
                max={item.value_kind === 'percentage' ? 100 : undefined} defaultValue={sample as number | undefined} />}
            </label>
          })}
        </ActionForm>
      </section>}
      <section className={card}>
        <h2 className="text-xl font-semibold">ประวัติข้อตกลง</h2>
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="employer" value={employer.id} />
          <label>ค้นหาฉบับที่มีผล ณ วันที่<input name="on" type="date" defaultValue={on.data} required /></label>
          <button className="rounded border px-3 py-2">ค้นหา</button>
          <Link href={root} className="underline">ดูทุกฉบับ</Link>
        </form>
        {!visible.length && <p>ไม่มีข้อตกลงในช่วงที่เลือก</p>}
        {visible.map(version => <article className="rounded-xl border p-4" key={version.id}>
          <h3 className="font-semibold">เริ่มมีผล {version.effective_from}</h3>
          {version.source_note && <p>{version.source_note}</p>}
          <AgreementTerms items={items} terms={terms?.data?.filter(term => term.agreement_id === version.id) ?? []} />
        </article>)}
      </section>
    </>}
  </div>
}
