'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { revealWebsitePassword } from './actions'

export function PasswordReveal({ siteId }: { siteId: string }) {
  const [password, setPassword] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (password === null) return
    const timer = window.setTimeout(() => setPassword(null), 20_000)
    const hideWhenHidden = () => { if (document.hidden) setPassword(null) }
    document.addEventListener('visibilitychange', hideWhenHidden)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', hideWhenHidden)
    }
  }, [password])

  async function reveal() {
    setPending(true)
    setMessage('')
    try {
      const result = await revealWebsitePassword(siteId)
      if ('password' in result) {
        if (!document.hidden) setPassword(result.password)
      } else {
        setMessage(result.message)
      }
    } catch {
      setMessage('เปิดดูรหัสผ่านไม่สำเร็จ')
    } finally {
      setPending(false)
    }
  }

  return <div className="grid gap-2">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <span className="min-w-0 break-all text-sm text-slate-700">
        <strong>รหัสผ่าน</strong> {password === null ? '••••••••' : password}
      </span>
      <Button type="button" variant="outline" disabled={pending} onClick={password === null ? reveal : () => setPassword(null)}>
        {pending ? 'กำลังเปิด…' : password === null ? 'แสดงรหัสผ่าน' : 'ซ่อนรหัสผ่าน'}
      </Button>
    </div>
    {password !== null && <p className="text-xs text-slate-600">ซ่อนอัตโนมัติใน 20 วินาที</p>}
    {message && <p role="status" className="text-sm text-red-800">{message}</p>}
  </div>
}
