import { ActionForm } from '@/components/form'
import { PriceInput } from '@/components/price-input'
import { authenticated } from '@/lib/supabase/server'
import { statuses, workflowStatuses, type Property } from '@/lib/properties'
import { saveProperty } from './actions'

type Field = [keyof Property, string, ('text' | 'number' | 'integer' | 'textarea')?]

export async function PropertyForm({ property }: { property?: Property }) {
  const db = await authenticated()
  const { data: owners, error } = await db.from('owners').select('id,full_name').order('full_name')
  if (error) throw new Error('Unable to read owners')

  function fields(items: Field[]) {
    return items.map(([name, label, type = 'text']) => {
      const value = String(property?.[name] ?? '')
      return <label key={name}>{label}{type === 'textarea'
        ? <textarea name={name} defaultValue={value} rows={3} maxLength={4000} />
        : <input name={name} defaultValue={value} type={type === 'integer' ? 'number' : type}
            min={type === 'number' || type === 'integer' ? 0 : undefined} step={type === 'number' ? 'any' : undefined}
            required={name === 'title' || name === 'property_type'} />}</label>
    })
  }

  function section(title: string, items: Field[], extra?: React.ReactNode) {
    return <fieldset className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
      <legend className="px-2 font-semibold">{title}</legend>{fields(items)}{extra}
    </fieldset>
  }

  return <ActionForm action={saveProperty.bind(null, property?.id ?? null)} label="บันทึกทรัพย์">
    {section('ข้อมูลพื้นฐาน', [['title','ชื่อทรัพย์'], ['property_type','ประเภททรัพย์'], ['project_name','ชื่อโครงการ'], ['address','ที่อยู่'], ['province','จังหวัด'], ['district','อำเภอ / เขต']], <>
      <label>สภาพทรัพย์<select name="condition" defaultValue={property?.condition ?? ''}><option value="">ไม่ระบุ</option><option value="new">มือหนึ่ง</option><option value="resale">มือสอง</option></select></label>
      <label>สถานะ<select name="status" defaultValue={property?.status ?? 'pending_post'}>{Object.entries(statuses).filter(([key]) => Object.hasOwn(workflowStatuses, key) || key === property?.status).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </>)}
    {section('ราคาและเงื่อนไข', [], <>
      <label>ราคาขาย (ล้านบาท)<PriceInput name="price_sale" value={property?.price_sale} placeholder="เช่น 3.25" /></label>
      <label>ค่าเช่า (บาท/เดือน)<PriceInput name="price_rent" value={property?.price_rent} placeholder="เช่น 15,000" /></label>
      {fields([['terms','เงื่อนไข','textarea']])}
    </>)}
    {section('ขนาดและรายละเอียด', [['area_sqm','พื้นที่ใช้สอย (ตร.ม.)','number'],['land_area_sqwa','พื้นที่ดิน (ตร.ว.)','number'],['bedrooms','ห้องนอน','integer'],['bathrooms','ห้องน้ำ','integer'],['parking','ที่จอดรถ','integer'],['age_years','อายุทรัพย์ (ปี)','integer'],
      ['appliances','รายการเครื่องใช้ไฟฟ้า','textarea'], ['furniture','รายการเฟอร์นิเจอร์','textarea']])}
    {section('สิ่งอำนวยความสะดวกและจุดเด่น', [['facilities','สิ่งอำนวยความสะดวก','textarea'],['highlights','จุดเด่น','textarea']])}
    {section('ทำเลและการเดินทาง', [['transport','เส้นทางและจุดอ้างอิง','textarea']])}
    {section('รูปภาพและสื่อ', [['media_urls','ลิงก์ HTTP(S) หนึ่งรายการต่อบรรทัด','textarea']])}
    {section('สถานะเอกสาร', [['document_status','สถานะและหมายเหตุเอกสาร','textarea']])}
    {section('นัดชมและข้อมูลติดต่อ', [['viewing_instructions','วิธีนัดชม','textarea']], <label>เจ้าของทรัพย์
      <select name="owner_id" defaultValue={property?.owner_id ?? ''}><option value="">ยังไม่ระบุ</option>
        {owners.map((owner) => <option key={owner.id} value={owner.id}>{owner.full_name}</option>)}</select></label>)}
  </ActionForm>
}
