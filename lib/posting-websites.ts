type PostingWebsite = {
  name: string
  url: string
  suitability: 'sale' | 'rent' | 'both'
  note: string
  postingLink: { label: string; url: string }
}

export const postingWebsites = {
  propertyhub: {
    name: 'PropertyHub',
    url: 'https://propertyhub.in.th/',
    suitability: 'both',
    note: 'เหมาะกับคอนโด บ้าน และที่ดิน มีสิทธิ์ลงฟรีตามเงื่อนไขบัญชีและการยืนยันตัวตน',
    postingLink: { label: 'ดูคู่มือการลงประกาศ', url: 'https://blog.propertyhub.in.th/HT04--user-guide-propertyhub' },
  },
  renthub: {
    name: 'Renthub',
    url: 'https://www.renthub.in.th/',
    suitability: 'rent',
    note: 'เหมาะกับหอพักและอพาร์ตเมนต์ให้เช่า โดยเฉพาะผู้ดูแลที่พักหลายห้อง',
    postingLink: { label: 'ดูคู่มือเจ้าของที่พัก', url: 'https://blog.renthub.in.th/category/user-guide' },
  },
  hipflat: {
    name: 'Hipflat',
    url: 'https://www.hipflat.co.th/',
    suitability: 'both',
    note: 'เหมาะกับคอนโดและบ้านที่ระบุชื่อโครงการหรือทำเลชัดเจน ระบบลงประกาศเชื่อมกับ Proppit',
    postingLink: { label: 'ลงประกาศผ่าน Proppit', url: 'https://info.proppit.com/en/list-your-property-thai' },
  },
  livinginsider: {
    name: 'LivingInsider',
    url: 'https://www.livinginsider.com/',
    suitability: 'both',
    note: 'เหมาะกับการขายและให้เช่าคอนโดหรือบ้าน ตรวจเงื่อนไขเครดิตของบัญชีก่อนลง',
    postingLink: { label: 'ดูวิธีลงประกาศ', url: 'https://www.livinginsider.com/manual?action=Mw%3D%3D' },
  },
  ddproperty: {
    name: 'DDproperty',
    url: 'https://www.ddproperty.com/',
    suitability: 'both',
    note: 'เหมาะกับงานขายและเช่าของนายหน้าที่มีบัญชีสมาชิก AgentNet',
    postingLink: { label: 'ดูคู่มือ AgentNet', url: 'https://www.agentofferings.ddproperty.com/help-centre/collection/ยินดีต้อนรับสู่ระบบ-agentnet-welcome-to-agentnet/' },
  },
  fazwaz: {
    name: 'FazWaz',
    url: 'https://www.fazwaz.co.th/',
    suitability: 'both',
    note: 'เหมาะกับบ้านหรือคอนโดที่พร้อมส่งข้อมูลทรัพย์และผู้ประสานงานให้ทีม FazWaz',
    postingLink: { label: 'ส่งข้อมูลทรัพย์ให้ FazWaz', url: 'https://www.fazwaz.co.th/list-with-us' },
  },
  'thailand-property': {
    name: 'Thailand-Property',
    url: 'https://www.thailand-property.com/',
    suitability: 'both',
    note: 'เหมาะกับนายหน้าที่ต้องการเข้าถึงผู้ค้นหาทั้งไทยและต่างประเทศ ควรเตรียมข้อมูลภาษาอังกฤษ',
    postingLink: { label: 'ดูช่องทางฝากลงประกาศ', url: 'https://www.thailand-property.com/upload-your-property' },
  },
  'kaidee-property': {
    name: 'Kaidee Property',
    url: 'https://www.kaidee.com/property',
    suitability: 'both',
    note: 'เหมาะกับบ้าน คอนโด และที่ดินที่ต้องการเข้าถึงผู้ใช้ตลาดประกาศทั่วไป',
    postingLink: { label: 'ดูวิธีลงประกาศบนเว็บ', url: 'https://support.kaidee.com/hc/th/articles/360053301194' },
  },
} as const satisfies Record<string, PostingWebsite>

export type PostingWebsiteId = keyof typeof postingWebsites

export const postingSuitability = {
  sale: 'ขาย',
  rent: 'ให้เช่า',
  both: 'ขายและให้เช่า',
} satisfies Record<PostingWebsite['suitability'], string>
