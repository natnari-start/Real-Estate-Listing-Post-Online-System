import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { directPropertyKeys } from '@/lib/form-property-fields'
import { relposFormItems } from '@/lib/relpos-form-items'
import type { Json, Tables } from '@/lib/supabase/database.types'

const money = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 8 })
const attachmentNames = z.array(z.object({ name: z.string() }))

function answerText(value: Json | undefined) {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return 'ไม่ได้ระบุ'
}

// Call only with a property already read through the authenticated RLS client.
export async function FormResponse({ property }: { property: Tables<'properties'> }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVER_SECRET_KEY
  const details = property.form_details
  const answers = details && typeof details === 'object' && !Array.isArray(details) ? details : {}
  const receipt = url && secret
    ? await createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
      .from('relpos_form_submissions').select('attachments,submitted_at')
      .eq('workspace_id', property.workspace_id).eq('property_id', property.id)
      .order('submitted_at', { ascending: false }).limit(1).maybeSingle()
    : null
  if (!receipt?.data && !Object.keys(answers).length) return null
  const files = attachmentNames.safeParse(receipt?.data?.attachments)
  return <section className="space-y-4 rounded-2xl border border-emerald-900/12 bg-white p-5 shadow-sm">
    <h2 className="text-xl font-semibold">ข้อมูลจาก Google Forms</h2>
    {receipt?.data?.submitted_at && <p className="text-sm text-slate-600">
      ส่งเมื่อ {new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' })
        .format(new Date(receipt.data.submitted_at))}
    </p>}
    <dl className="grid gap-3 sm:grid-cols-2">
      {relposFormItems.map(([key, , label]) => {
        const column = directPropertyKeys.find(field => field === key)
        const value = column ? property[column] : answers[key]
        const href = key === 'map_location' || key === 'drive_photo_link' ? z.httpUrl().safeParse(value).data : undefined
        return <div key={key} className="min-w-0 rounded-lg border p-3">
          <dt className="font-medium">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words">
            {key === 'photos'
              ? files.success && files.data.length ? files.data.map(file => file.name).join('\n')
                : receipt?.data ? 'ไม่มีไฟล์แนบที่บันทึกจากฟอร์ม' : 'ตรวจรายการไฟล์แนบไม่ได้'
              : href ? <a className="text-teal-800 underline" href={href}>เปิดลิงก์</a>
              : key === 'price_sale' && typeof value === 'number' ? money.format(value / 1_000_000) : answerText(value)}
          </dd>
        </div>
      })}
    </dl>
  </section>
}
