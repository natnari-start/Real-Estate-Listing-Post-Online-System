import { ActionForm } from '@/components/form'
import { PriceInput } from '@/components/price-input'
import { authenticated } from '@/lib/supabase/server'
import { statuses, workflowStatuses, type Property } from '@/lib/properties'
import { additionalPropertyQuestions } from '@/lib/form-property-fields'
import { saveProperty } from './actions'

export const propertySections = [
  ['basics', 'ข้อมูลพื้นฐาน'],
  ['pricing', 'ราคาและเงื่อนไข'],
  ['dimensions', 'ขนาดและรายละเอียด'],
  ['features', 'สิ่งอำนวยความสะดวกและจุดเด่น'],
  ['location', 'ทำเลและการเดินทาง'],
  ['media', 'รูปภาพและสื่อ'],
  ['documents', 'สถานะเอกสาร'],
  ['contact', 'นัดชมและข้อมูลติดต่อ'],
  ['form-details', 'ข้อมูลเพิ่มเติมจากแบบฟอร์มประกาศขาย'],
] as const

type SectionId = typeof propertySections[number][0]
type Field = [keyof Property, string, ('text' | 'number' | 'integer' | 'textarea')?]

export async function PropertyForm({ property }: { property?: Property }) {
  const db = await authenticated()
  const { data: owners, error } = await db.from('owners').select('id,full_name').order('full_name')
  if (error) throw new Error('Unable to read owners')

  function fields(items: Field[]) {
    return items.map(([name, label, type = 'text']) => {
      const value = String(property?.[name] ?? '')
      const required = name === 'title' || name === 'property_type'
      return <label key={name} className={!property && type === 'textarea' ? 'sm:col-span-2' : undefined}>
        <span>{label}{!property && required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}</span>{type === 'textarea'
        ? <textarea name={name} defaultValue={value} rows={3} maxLength={4000} />
        : <input name={name} defaultValue={value} type={type === 'integer' ? 'number' : type}
            min={type === 'number' || type === 'integer' ? 0 : undefined} step={type === 'number' ? 'any' : undefined}
            required={required} />}</label>
    })
  }

  function section(id: SectionId, items: Field[], extra?: React.ReactNode) {
    const title = propertySections.find(([key]) => key === id)?.[1]
    if (property) {
      return <fieldset className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <legend className="px-2 font-semibold">{title}</legend>{fields(items)}{extra}
      </fieldset>
    }

    if (id === 'form-details') {
      return <details id={id} className="scroll-mt-6 rounded-2xl border border-emerald-900/10 bg-white p-5">
        <summary className="cursor-pointer font-semibold">{title}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">{extra}</div>
      </details>
    }

    return <section id={id} aria-labelledby={id + '-title'} className="scroll-mt-6 rounded-2xl border border-emerald-900/10 bg-white p-5 sm:p-6">
      <h2 id={id + '-title'} className="mb-4 border-b border-emerald-900/10 pb-3 text-lg font-semibold">{title}</h2>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">{fields(items)}{extra}</div>
    </section>
  }

  const formDetails = property?.form_details
  const additionalDetails = formDetails && typeof formDetails === 'object' && !Array.isArray(formDetails)
    ? formDetails
    : {}

  return <ActionForm action={saveProperty.bind(null, property?.id ?? null)} label="บันทึกทรัพย์" sticky={!property}>
    {section('basics', [['title','ชื่อทรัพย์'], ['property_type','ประเภททรัพย์'], ['project_name','ชื่อโครงการ'], ['address','ที่อยู่'], ['province','จังหวัด'], ['district','อำเภอ / เขต']], <>
      <label>สภาพทรัพย์<select name="condition" defaultValue={property?.condition ?? ''}><option value="">ไม่ระบุ</option><option value="new">มือหนึ่ง</option><option value="resale">มือสอง</option></select></label>
      <label>สถานะ<select name="status" defaultValue={property?.status ?? 'pending_post'}>{Object.entries(statuses).filter(([key]) => Object.hasOwn(workflowStatuses, key) || key === property?.status).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </>)}
    {section('pricing', [], <>
      <label>ราคาขาย (ล้านบาท)<PriceInput name="price_sale" value={property?.price_sale} placeholder="เช่น 3.25" /></label>
      <label>ค่าเช่า (บาท/เดือน)<PriceInput name="price_rent" value={property?.price_rent} placeholder="เช่น 15,000" /></label>
      {fields([['terms','เงื่อนไข','textarea']])}
    </>)}
    {section('dimensions', [['area_sqm','พื้นที่ใช้สอย (ตร.ม.)','number'],['land_area_sqwa','พื้นที่ดิน (ตร.ว.)','number'],['bedrooms','ห้องนอน','integer'],['bathrooms','ห้องน้ำ','integer'],['parking','ที่จอดรถ','integer'],['age_years','อายุทรัพย์ (ปี)','integer'],
      ['appliances','รายการเครื่องใช้ไฟฟ้า','textarea'], ['furniture','รายการเฟอร์นิเจอร์','textarea']])}
    {section('features', [['facilities','สิ่งอำนวยความสะดวก','textarea'],['highlights','จุดเด่น','textarea']])}
    {section('location', [['transport','เส้นทางและจุดอ้างอิง','textarea']])}
    {section('media', [['media_urls','ลิงก์ HTTP(S) หนึ่งรายการต่อบรรทัด','textarea']])}
    {section('documents', [['document_status','สถานะและหมายเหตุเอกสาร','textarea']])}
    {section('contact', [['viewing_instructions','วิธีนัดชม','textarea']], <label>เจ้าของทรัพย์
      <select name="owner_id" defaultValue={property?.owner_id ?? ''}><option value="">ยังไม่ระบุ</option>
        {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.full_name}</option>)}</select></label>)}
    {section('form-details', [], additionalPropertyQuestions.map(([key, label, kind]) => {
      const value = String(additionalDetails[key] ?? '')
      return <label key={key}>{label}{Array.isArray(kind)
        ? <select name={key} defaultValue={value}><option value="">ไม่ระบุ</option>
            {value && !kind.some((option: string) => option === value) && <option>{value}</option>}
            {kind.map((option: string) => <option key={option}>{option}</option>)}
          </select>
        : kind === 'integer'
          ? <input name={key} type="number" min={0} step={1} defaultValue={value} />
          : <textarea name={key} defaultValue={value} rows={2} maxLength={4000} />}
      </label>
    }))}
  </ActionForm>
}
