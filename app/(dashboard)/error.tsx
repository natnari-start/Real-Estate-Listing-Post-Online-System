'use client'

import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div role="alert" className="space-y-3"><p>โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง</p><Button onClick={reset}>ลองใหม่</Button></div>
}
