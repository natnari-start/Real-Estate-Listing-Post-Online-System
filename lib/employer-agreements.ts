import { z } from 'zod'

export const employerKinds = {
  owner: 'เจ้าของทรัพย์',
  agency: 'บริษัทนายหน้า',
  coordinator: 'ผู้ประสานงาน',
  other: 'อื่น ๆ',
}

export const commissionBands = z.array(z.object({
  min: z.number().nonnegative(),
  max: z.number().positive().nullable(),
  percent: z.number().min(0).max(100),
})).min(1).max(30)

export function rentalCommissionRate(rent: number, bands: z.infer<typeof commissionBands>) {
  // The business rule for fractional rents has not been confirmed.
  if (!Number.isSafeInteger(rent) || rent < 0) return null
  return bands.find(({ min, max }) => rent >= min && (max === null || rent < max))?.percent ?? null
}

export const novixExample = {
  scope: 'เลือกทรัพย์ → โพสต์ Facebook → ตอบแชต → ส่งต่อเคสให้ทีม NOVIX',
  viewing_confirmation: true,
  salary: false,
  application_fee: 0,
  rent_commission: [
    { min: 0, max: 10000, percent: 20 },
    { min: 10000, max: 20000, percent: 25 },
    { min: 20000, max: null, percent: 30 },
  ],
  sale_commission: 20,
  payment_terms: 'ปิดดีลสำเร็จ + NOVIX ได้รับค่าคอม + ตรวจสอบสิทธิ์ลูกค้าเรียบร้อยแล้ว',
}
