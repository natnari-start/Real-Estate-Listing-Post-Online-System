import Link from 'next/link'
import { ActionForm } from '@/components/form'
import { commissionBands, rentalCommissionRate } from '@/lib/employer-agreements'
import { authenticated } from '@/lib/supabase/server'
import { linkAgreement } from '../../employers/actions'
import { AgreementTerms } from '../../employers/agreement-terms'

export async function PropertyAgreement({ id, rent }: { id: string; rent: number | null }) {
  const db = await authenticated()
  const [claims, workspace] = await Promise.all([db.auth.getClaims(), db.rpc('relms_workspace')])
  if (workspace.error) throw new Error('Unable to verify workspace')
  if (!workspace.data || claims.data?.claims.sub !== workspace.data) return <p>ข้อมูลข้อตกลงสำหรับเจ้าของ Workspace</p>

  const assignment = await db.from('property_agreements').select('*').eq('property_id', id).maybeSingle()
  if (assignment.error) throw new Error('Unable to read property agreement')
  if (!assignment.data) {
    const employers = await db.from('employers').select('id,name').eq('active', true).order('name')
    if (employers.error) throw new Error('Unable to read employers')
    return <>
      <p>ทรัพย์นี้ยังไม่มีผู้ว่าจ้าง</p>
      {employers.data.length ? <ActionForm action={linkAgreement.bind(null, id)} label="ผูกข้อตกลงที่มีผลในวันรับงาน">
        <label>ผู้ว่าจ้าง<select name="employer" required defaultValue="">
          <option value="">เลือกผู้ว่าจ้าง</option>
          {employers.data.map(employer => <option key={employer.id} value={employer.id}>{employer.name}</option>)}
        </select></label>
        <label>วันที่รับงาน<input type="date" name="accepted_on" required /></label>
      </ActionForm> : <Link href="/employers" className="underline">เพิ่มผู้ว่าจ้างและข้อตกลง</Link>}
    </>
  }

  const agreement = await db.from('employer_agreements').select('*').eq('id', assignment.data.agreement_id).single()
  if (agreement.error) throw new Error('Unable to read assigned version')
  const [employer, terms, items] = await Promise.all([
    db.from('employers').select('name').eq('id', agreement.data.employer_id).single(),
    db.from('employer_conditions').select('*').eq('agreement_id', agreement.data.id),
    db.from('condition_items').select('*').order('category_code', { ascending: false }).order('code'),
  ])
  if (employer.error || terms.error || items.error) throw new Error('Unable to read assigned terms')
  const bands = commissionBands.safeParse(terms.data.find(term => term.item_code === 'rent_commission')?.value)
  const rate = rent !== null && bands.success ? rentalCommissionRate(rent, bands.data) : null
  return <>
    <Link href={'/employers?employer=' + agreement.data.employer_id} className="font-semibold underline">{employer.data.name}</Link>
    <p>รับงาน {assignment.data.accepted_on} · ใช้ข้อตกลงฉบับเริ่ม {agreement.data.effective_from}</p>
    {agreement.data.source_note && <p>{agreement.data.source_note}</p>}
    <AgreementTerms items={items.data} terms={terms.data} />
    {rate !== null && <p>อัตราค่าคอมตามค่าเช่าที่บันทึก {rate}%</p>}
    {rent !== null && bands.success && rate === null && <p>รอยืนยันเกณฑ์ค่าเช่าทศนิยม</p>}
  </>
}
