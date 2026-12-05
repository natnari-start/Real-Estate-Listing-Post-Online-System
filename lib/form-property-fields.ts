export const propertyQuestions = [
  ['photos', 'อัปโหลดรูปภาพทรัพย์ (ปัจจุบันและตรงกับสภาพจริง)', 'files'],
  ['property_type', 'ประเภทอสังหาริมทรัพย์', ['บ้านเดี่ยว', 'ทาวน์โฮม', 'คอนโดมิเนียม', 'ที่ดิน', 'อาคารพาณิชย์', 'อื่นๆ']],
  ['project_name', 'ชื่อโครงการหรือชื่ออาคาร', 'text'],
  ['province', 'จังหวัด', 'text'],
  ['district', 'เขต/อำเภอ', 'text'],
  ['subdistrict', 'แขวง/ตำบล', 'text'],
  ['street', 'ถนนหรือซอย', 'text'],
  ['map_location', 'ตำแหน่งโดยสังเขป หรือ URL แผนที่', 'text'],
  ['physical_status', 'สถานะทรัพย์', ['มือหนึ่ง', 'มือสอง', 'สร้างเสร็จแล้ว', 'กำลังก่อสร้าง', 'อื่นๆ']],
  ['price_sale', 'ราคาขาย (บาท)', 'number'],
  ['negotiable', 'ราคาต่อรองได้หรือไม่', ['ต่อรองได้', 'ราคาสุทธิ']],
  ['transfer_terms', 'ค่าใช้จ่ายวันโอนและผู้รับผิดชอบ', 'text'],
  ['terms', 'เงื่อนไขเพิ่มเติม เช่น เฟอร์นิเจอร์ เครื่องใช้ไฟฟ้า หรือผู้เช่า', 'text'],
  ['tenancy', 'หากขายพร้อมผู้เช่า: ค่าเช่า ระยะเวลาสัญญา และผลตอบแทนโดยประมาณ', 'text'],
  ['land_area_sqwa', 'พื้นที่ดิน (ตร.ว.)', 'number'],
  ['area_sqm', 'พื้นที่ใช้สอย (ตร.ม.)', 'number'],
  ['bedrooms', 'จำนวนห้องนอน', 'integer'],
  ['bathrooms', 'จำนวนห้องน้ำ', 'integer'],
  ['other_rooms', 'จำนวนห้องอื่นๆ', 'integer'],
  ['floors', 'จำนวนชั้น', 'integer'],
  ['orientation', 'ทิศทางและตำแหน่งห้อง/แปลง', 'text'],
  ['parking', 'จำนวนที่จอดรถ', 'integer'],
  ['age_or_completion', 'อายุทรัพย์หรือปีที่สร้างเสร็จ', 'text'],
  ['renovations', 'สภาพหรือการปรับปรุง เช่น รีโนเวต ต่อเติม ไม่เคยเข้าอยู่', 'text'],
  ['facilities', 'สิ่งอำนวยความสะดวกภายในทรัพย์', 'text'],
  ['project_facilities', 'สิ่งอำนวยความสะดวกของโครงการ', 'text'],
  ['highlights', 'จุดเด่นเฉพาะของทรัพย์', 'text'],
  ['limitations', 'ข้อจำกัดหรือค่าใช้จ่ายที่ควรแจ้ง', 'text'],
  ['nearby', 'สถานที่สำคัญใกล้เคียงและระยะทาง/เวลาเดินทาง', 'text'],
  ['transport', 'เส้นทางเข้าออกและสภาพแวดล้อมโดยรอบ', 'text'],
  ['document_status', 'ข้อมูลเอกสารสิทธิ์/กรรมสิทธิ์โดยไม่เปิดเผยเลขสำคัญ', 'text'],
  ['encumbrance', 'สถานะปลอดภาระหรือจำนอง และค่าส่วนกลาง (ถ้าทราบ)', 'text'],
  ['handover', 'วันพร้อมเข้าอยู่หรือส่งมอบ', 'text'],
  ['viewing_time', 'วันและเวลาที่สะดวกนัดชม', 'text'],
  ['notice_days', 'ต้องแจ้งล่วงหน้ากี่วัน', 'integer'],
  ['contact_role', 'ผู้ติดต่อเป็น', ['เจ้าของ', 'นายหน้า', 'ผู้ดูแลทรัพย์']],
  ['contact_name', 'ชื่อผู้ติดต่อ', 'text'],
  ['contact_channel', 'เบอร์โทรศัพท์หรือช่องทางติดต่อ', 'text'],
  ['contact_time', 'ช่วงเวลาที่สะดวกติดต่อ', 'text'],
  ['co_broker', 'รับนายหน้าร่วมหรือไม่', ['รับ', 'ไม่รับ']],
  ['viewing_instructions', 'เงื่อนไขการเข้าชมหรือข้อควรทราบ', 'text'],
  ['drive_photo_link', 'ลิงก์ Google Drive ของรูปภาพ (กรอกหลังอัปโหลด หากใช้ช่องอัปโหลดรูปไม่ได้)', 'text'],
] as const

export const directPropertyKeys = [
  'property_type', 'project_name', 'province', 'district', 'price_sale', 'terms',
  'land_area_sqwa', 'area_sqm', 'bedrooms', 'bathrooms', 'parking', 'facilities',
  'highlights', 'transport', 'document_status', 'viewing_instructions',
] as const

const intakeOnlyQuestions = [
  ['unit_floor', 'ชั้นของห้องชุด', 'integer'],
  ['unit_position', 'ตำแหน่งห้องหรือแปลง', 'text'],
  ['parking_type', 'ประเภทที่จอดรถ', 'text'],
  ['parking_alternate', 'จำนวนรถที่จอดได้', 'integer'],
  ['parking_fee', 'ค่าใช้จ่ายที่จอดรถ', 'text'],
  ['parking_rights', 'สิทธิ์ที่จอดรถ', 'text'],
  ['ev_charging', 'จุดชาร์จรถยนต์ไฟฟ้า', 'text'],
  ['parking_restrictions', 'เงื่อนไขการจอดรถ', 'text'],
  ['furnishings', 'เฟอร์นิเจอร์และเครื่องใช้ไฟฟ้า', 'text'],
  ['occupants', 'ผู้อยู่อาศัยปัจจุบัน', 'text'],
  ['occupancy_status', 'สถานะผู้อยู่อาศัย', 'text'],
] as const

export const allPropertyQuestions = [...propertyQuestions, ...intakeOnlyQuestions] as const

export const additionalPropertyQuestions = allPropertyQuestions.filter(([key]) =>
  key !== 'photos' && !directPropertyKeys.some((column) => column === key))

export function parsePropertyAnswer(value: unknown, kind: typeof propertyQuestions[number][2]): string | number | null {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) return null
  if (typeof value !== 'string' && typeof value !== 'number') throw new Error('invalid_answer')
  const answer = String(value).trim()
  if (kind === 'number' || kind === 'integer') {
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(answer)) throw new Error('invalid_number')
    const number = Number(answer.replaceAll(',', ''))
    if (!Number.isFinite(number) || (kind === 'integer' && (!Number.isInteger(number) || number > 2147483647))) throw new Error('invalid_number')
    return number
  }
  if (answer.length > 4000 || (Array.isArray(kind) && !kind.includes(answer))) throw new Error('invalid_answer')
  return answer
}
