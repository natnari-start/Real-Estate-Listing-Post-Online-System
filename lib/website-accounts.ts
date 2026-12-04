export const registrationStatuses = {
  not_registered: 'ยังไม่สมัคร',
  pending: 'รอยืนยัน',
  active: 'สมัครแล้ว',
  inactive: 'เลิกใช้งาน',
} as const

export type RegistrationStatus = keyof typeof registrationStatuses
