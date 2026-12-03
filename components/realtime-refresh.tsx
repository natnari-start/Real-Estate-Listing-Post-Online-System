'use client'

import { useEffect, useId } from 'react'
import { useRouter } from 'next/navigation'
import { browserClient } from '@/lib/supabase/browser'

export function RealtimeRefresh() {
  const router = useRouter()
  const id = useId()
  useEffect(() => {
    const db = browserClient()
    const refresh = () => router.refresh()
    const channel = db.channel('relms-updates-' + id)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'properties'}, refresh)
      .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'call_logs'}, refresh)
      .subscribe()
    return () => { void db.removeChannel(channel) }
  }, [id, router])
  return null
}
